const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

app.set('trust proxy', 1);

app.use(express.json({ limit: '50kb' }));

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET debe estar configurado en Railway y tener al menos 32 caracteres.');
}

app.use(helmet({
  crossOriginResourcePolicy: false
}));

const origenesPermitidos = [
  'https://necro1024.github.io',
  'http://localhost:5173',
  ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',').map(value => value.trim()) : [])
];

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origenesPermitidos.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else if (!origin) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }

  next();
});

const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { error: 'Límite de solicitudes excedido desde esta IP. Intenta más tarde.' },
  validate: { xForwardedForHeader: false }
});
app.use('/api/', limitador);
app.use('/api/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos de inicio de sesión. Intenta más tarde.' }
}));

// Login y registro son públicos; el resto de la API requiere un JWT válido.
const rolesPermitidosPorRuta = (req, res, next) => {
  const { method, path } = req;
  let roles = [];
  if (path.startsWith('/solicitudes/admin') || path === '/tecnicos' || path.endsWith('/asignar') || path.endsWith('/stock')) roles = ['admin', 'administrador'];
  else if (path.startsWith('/solicitudes/tecnico') || path === '/repuestos' || path.endsWith('/estado') || path.endsWith('/finalizar')) roles = ['tecnico', 'admin', 'administrador'];
  else if (path.startsWith('/vehiculos/cliente') || path.startsWith('/solicitudes/cliente') || path === '/solicitudes' || path.startsWith('/historial') || path === '/vehiculos' || path.startsWith('/vehiculos/')) roles = ['cliente'];
  if (roles.length > 0 && !roles.includes(String(req.user.rol || '').toLowerCase())) {
    return res.status(403).json({ error: 'No tienes permisos para realizar esta acción.' });
  }
  if (req.user.rol === 'cliente' && method === 'GET' && (path.startsWith('/vehiculos/cliente/') || path.startsWith('/solicitudes/cliente/') || path.startsWith('/historial/'))) {
    const requestedId = path.split('/').pop();
    if (String(requestedId) !== String(req.user.referencia_id)) return res.status(403).json({ error: 'No puedes consultar información de otro cliente.' });
  }
  if (req.user.rol === 'tecnico' && path.startsWith('/solicitudes/tecnico/')) {
    const requestedId = path.split('/').pop();
    if (String(requestedId) !== String(req.user.referencia_id)) return res.status(403).json({ error: 'No puedes consultar órdenes de otro técnico.' });
  }
  next();
};

app.use('/api', (req, res, next) => {
  if (req.method === 'OPTIONS' || req.path === '/login' || req.path === '/registro-cliente' || req.path === '/health') return next();
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Autenticación requerida.' });
  try {
    req.user = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'], issuer: 'ecomove-api', audience: 'ecomove-frontend' });
    return rolesPermitidosPorRuta(req, res, next);
  } catch (error) {
    return res.status(401).json({ error: 'Sesión inválida o expirada. Inicia sesión nuevamente.' });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.post('/api/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) return res.status(400).json({ error: 'Email y contraseña requeridos.' });

    const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ? LIMIT 1', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Credenciales inválidas.' });
    const usuario = rows[0];
    let passwordValida = false;
    try { passwordValida = await bcrypt.compare(password, usuario.password); } catch (_) { passwordValida = false; }
    // Migración transparente: convierte la contraseña antigua en texto plano a bcrypt al primer acceso correcto.
    if (!passwordValida && usuario.password === password) {
      const hash = await bcrypt.hash(password, 12);
      await db.query('UPDATE usuarios SET password = ? WHERE id = ?', [hash, usuario.id]);
      passwordValida = true;
    }
    if (!passwordValida) return res.status(401).json({ error: 'Credenciales inválidas.' });

    const user = {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: String(usuario.rol || '').toLowerCase(),
      referencia_id: usuario.referencia_id || usuario.id
    };
    const token = jwt.sign(user, JWT_SECRET, { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '8h', issuer: 'ecomove-api', audience: 'ecomove-frontend' });
    return res.json({ token, tokenType: 'Bearer', expiresIn: process.env.JWT_EXPIRES_IN || '8h', user });
  } catch (error) {
    console.error('Error en login:', error.message);
    return res.status(500).json({ error: 'No se pudo iniciar sesión.' });
  }
});

app.post('/api/registro-cliente', async (req, res) => {
  const { nombre, email, password, telefono, direccion, dni } = req.body || {};
  if (![nombre, email, password, telefono, direccion, dni].every(value => String(value || '').trim())) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
  }
  if (String(password).length < 8) return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres.' });
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const normalizedEmail = String(email).trim().toLowerCase();
    const [existing] = await connection.query('SELECT id FROM usuarios WHERE email = ? LIMIT 1', [normalizedEmail]);
    if (existing.length) { await connection.rollback(); return res.status(409).json({ error: 'El correo ya está registrado.' }); }
    const [clienteResult] = await connection.query(
      'INSERT INTO clientes (nombre, email, telefono, direccion, dni) VALUES (?, ?, ?, ?, ?)',
      [String(nombre).trim(), normalizedEmail, telefono, direccion, dni]
    );
    const passwordHash = await bcrypt.hash(password, 12);
    await connection.query(
      'INSERT INTO usuarios (nombre, email, password, rol, referencia_id) VALUES (?, ?, ?, ?, ?)',
      [String(nombre).trim(), normalizedEmail, passwordHash, 'cliente', clienteResult.insertId]
    );
    await connection.commit();
    return res.status(201).json({ message: 'Usuario y cliente registrado exitosamente.', clienteId: clienteResult.insertId });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Error al registrar cliente:', error.message);
    return res.status(500).json({ error: 'No se pudo completar el registro.' });
  } finally {
    if (connection) connection.release();
  }
});

app.get('/api/vehiculos/cliente/:clienteId', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM vehiculos WHERE cliente_id = ? ORDER BY id DESC',
      [req.params.clienteId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vehiculos', async (req, res) => {
  const { tipo_vehiculo, marca, modelo, numero_serie, voltaje_bateria } = req.body;
  const cliente_id = req.user.referencia_id;
  try {
    const [result] = await db.query(
      'INSERT INTO vehiculos (cliente_id, tipo_vehiculo, marca, modelo, numero_serie, voltaje_bateria) VALUES (?, ?, ?, ?, ?, ?)',
      [cliente_id, tipo_vehiculo, marca, modelo, numero_serie, voltaje_bateria]
    );
    res.json({ id: result.insertId, message: 'Vehículo registrado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/vehiculos/:id', async (req, res) => {
  const { tipo_vehiculo, marca, modelo, numero_serie, voltaje_bateria } = req.body;
  try {
    await db.query(
      'UPDATE vehiculos SET tipo_vehiculo = ?, marca = ?, modelo = ?, numero_serie = ?, voltaje_bateria = ? WHERE id = ? AND cliente_id = ?',
      [tipo_vehiculo, marca, modelo, numero_serie, voltaje_bateria, req.params.id, req.user.referencia_id]
    );
    res.json({ message: 'Vehículo actualizado con éxito' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/vehiculos/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM vehiculos WHERE id = ? AND cliente_id = ?', [req.params.id, req.user.referencia_id]);
    res.json({ message: 'Vehículo dado de baja correctamente' });
  } catch (err) {
    res.status(500).json({ error: 'No se puede eliminar: tiene servicios vinculados' });
  }
});

app.get('/api/solicitudes/cliente/:clienteId', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, 
            v.marca, v.modelo, v.tipo_vehiculo, v.numero_serie, v.voltaje_bateria,
            t.nombre AS tecnico_nombre,
            u.direccion_servicio, u.referencia
      FROM solicitudes_servicio s
      JOIN vehiculos v ON s.vehiculo_id = v.id
      LEFT JOIN tecnicos t ON s.tecnico_id = t.id
      LEFT JOIN ubicaciones u ON u.solicitud_id = s.id
      WHERE s.cliente_id = ?
      ORDER BY s.id DESC
    `, [req.params.clienteId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/solicitudes', async (req, res) => {
  const { vehiculo_id, modalidad, falla_reportada, direccion, referencia, metodo_pago } = req.body;
  const cliente_id = req.user.referencia_id;
  try {
    const [vehiculoPropio] = await db.query('SELECT id FROM vehiculos WHERE id = ? AND cliente_id = ? LIMIT 1', [vehiculo_id, cliente_id]);
    if (!vehiculoPropio.length) return res.status(403).json({ error: 'El vehículo seleccionado no pertenece a tu cuenta.' });
    const [resSol] = await db.query(
      'INSERT INTO solicitudes_servicio (cliente_id, vehiculo_id, modalidad, falla_reportada, metodo_pago, estado_servicio) VALUES (?, ?, ?, ?, ?, "Pendiente")',
      [cliente_id, vehiculo_id, modalidad, falla_reportada, metodo_pago || 'Efectivo_Taller']
    );
    const solicitud_id = resSol.insertId;

    if (modalidad === 'Domicilio' && direccion) {
      await db.query(
        'INSERT INTO ubicaciones (solicitud_id, direccion_servicio, referencia) VALUES (?, ?, ?)',
        [solicitud_id, direccion, referencia || '']
      );
    }
    res.json({ id: solicitud_id, message: 'Solicitud creada con éxito' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/solicitudes/admin', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, 
            c.nombre AS cliente_nombre, 
            v.marca, v.modelo, v.tipo_vehiculo,
            t.nombre AS tecnico_nombre,
            u.direccion_servicio, u.referencia
      FROM solicitudes_servicio s
      JOIN clientes c ON s.cliente_id = c.id
      JOIN vehiculos v ON s.vehiculo_id = v.id
      LEFT JOIN tecnicos t ON s.tecnico_id = t.id
      LEFT JOIN ubicaciones u ON u.solicitud_id = s.id
      ORDER BY s.id DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/solicitudes/:id/asignar', async (req, res) => {
  const { tecnico_id } = req.body;
  try {
    await db.query(
      'UPDATE solicitudes_servicio SET tecnico_id = ?, estado_servicio = "Asignado" WHERE id = ?',
      [tecnico_id, req.params.id]
    );
    res.json({ message: 'Técnico asignado exitosamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/tecnicos', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        t.id,
        t.nombre,
        t.especialidad,
        t.telefono,
        t.disponibilidad,
        CAST(COALESCE(SUM(CASE WHEN s.estado_servicio IN ('Asignado', 'En camino', 'Recibido') THEN 1 ELSE 0 END), 0) AS UNSIGNED) AS trabajos_pendientes
      FROM tecnicos t
      LEFT JOIN solicitudes_servicio s ON s.tecnico_id = t.id
      GROUP BY t.id, t.nombre, t.especialidad, t.telefono, t.disponibilidad
      ORDER BY trabajos_pendientes ASC, t.nombre ASC
    `);

    const tecnicosLimpios = rows.map(t => ({
      ...t,
      trabajos_pendientes: parseInt(t.trabajos_pendientes, 10) || 0
    }));

    res.json(tecnicosLimpios);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/repuestos', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT r.*, c.nombre as categoria_nombre 
      FROM repuestos r
      LEFT JOIN categorias_repuesto c ON r.categoria_id = c.id
      `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.put('/api/repuestos/:id/stock', async (req, res) => {
  const stock = Number(req.body?.stock_disponible);
  if (!Number.isInteger(stock) || stock < 0) {
    return res.status(400).json({ error: 'El stock debe ser un número entero igual o mayor que cero.' });
  }
  try {
    const [result] = await db.query(
      'UPDATE repuestos SET stock_disponible = ? WHERE id = ?',
      [stock, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'No se encontró la pieza solicitada.' });
    return res.json({ message: 'Stock actualizado correctamente.', stock_disponible: stock });
  } catch (err) {
    return res.status(500).json({ error: 'No se pudo actualizar el stock.' });
  }
});

app.get('/api/solicitudes/tecnico/:tecnicoId', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, 
            c.nombre AS cliente_nombre, 
            v.marca, v.modelo, v.tipo_vehiculo,
            u.direccion_servicio, u.referencia
      FROM solicitudes_servicio s
      JOIN clientes c ON s.cliente_id = c.id
      JOIN vehiculos v ON s.vehiculo_id = v.id
      LEFT JOIN ubicaciones u ON u.solicitud_id = s.id
      WHERE s.tecnico_id = ?
      ORDER BY s.id DESC
    `, [req.params.tecnicoId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/solicitudes/:id/estado', async (req, res) => {
  const { estado_servicio } = req.body;
  try {
    await db.query(
      'UPDATE solicitudes_servicio SET estado_servicio = ? WHERE id = ? AND tecnico_id = ?',
      [estado_servicio, req.params.id, req.user.referencia_id]
    );
    res.json({ message: 'Estado actualizado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/solicitudes/:id/finalizar', async (req, res) => {
  const { id } = req.params;
  const { 
    estado_bateria, 
    estado_motor, 
    estado_frenos, 
    trabajo_realizado, 
    costo_mano_obra, 
    costo_final, 
    periodo_garantia,
    repuestos_usados 
  } = req.body;

  try {
    const [ordenPropia] = await db.query('SELECT id FROM solicitudes_servicio WHERE id = ? AND tecnico_id = ? AND estado_servicio <> \'Finalizado\' LIMIT 1', [id, req.user.referencia_id]);
    if (!ordenPropia.length) return res.status(403).json({ error: 'La orden no está asignada a tu usuario o ya fue finalizada.' });
    await db.query(
      'INSERT INTO diagnosticos (solicitud_id, estado_bateria, estado_motor, estado_frenos) VALUES (?, ?, ?, ?)',
      [id, estado_bateria, estado_motor, estado_frenos]
    );

    const [repResult] = await db.query(
      'INSERT INTO reparaciones (solicitud_id, trabajo_realizado, costo_mano_obra, costo_final, periodo_garantia_meses) VALUES (?, ?, ?, ?, ?)',
      [id, trabajo_realizado, costo_mano_obra, costo_final, periodo_garantia || 3]
    );
    const reparacionId = repResult.insertId;

    if (Array.isArray(repuestos_usados) && repuestos_usados.length > 0) {
      for (const item of repuestos_usados) {
        await db.query(
          'INSERT INTO reparacion_repuestos (reparacion_id, repuesto_id, cantidad, subtotal) VALUES (?, ?, ?, ?)',
          [reparacionId, item.id, item.cantidad, item.subtotal]
        );
        await db.query(
          'UPDATE repuestos SET stock_disponible = stock_disponible - ? WHERE id = ?',
          [item.cantidad, item.id]
        );
      }
    }

    await db.query(
      'UPDATE solicitudes_servicio SET estado_servicio = "Finalizado" WHERE id = ?',
      [id]
    );

    res.json({ message: 'Atención finalizada con repuestos asentados' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/historial/:clienteId', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        s.id AS orden_id,
        s.fecha_solicitud,
        s.modalidad,
        s.falla_reportada AS problema,
        s.estado_servicio,
        v.marca,
        v.modelo,
        v.tipo_vehiculo,
        v.numero_serie,
        v.voltaje_bateria,
        t.nombre AS tecnico_nombre,
        COALESCE(r.trabajo_realizado, 'Diagnóstico preventivo') AS trabajo_realizado,
        COALESCE(r.costo_final, 60.00) AS costo,
        COALESCE(d.estado_bateria, v.voltaje_bateria) AS bateria_medida,
        COALESCE(d.estado_motor, 'Operativo') AS estado_motor,
        COALESCE(d.estado_frenos, 'Calibrado') AS estado_frenos
      FROM solicitudes_servicio s
      JOIN vehiculos v ON s.vehiculo_id = v.id
      LEFT JOIN tecnicos t ON s.tecnico_id = t.id
      LEFT JOIN diagnosticos d ON d.solicitud_id = s.id
      LEFT JOIN reparaciones r ON r.solicitud_id = s.id
      WHERE s.cliente_id = ?
      ORDER BY s.id DESC
    `, [req.params.clienteId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Servidor seguro corriendo en puerto ${PORT}`));