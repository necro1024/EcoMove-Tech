import React, { useState, useEffect } from 'react';
import { API_BASE_URL, getHeaders } from "@/apiConfig.js";

export default function TechnicianWorkspace({ user }) {
  const [ordenes, setOrdenes] = useState([]);
  const [catalogoRepuestos, setCatalogoRepuestos] = useState([]);
  const [diag, setDiag] = useState({});
  const [repuestosSeleccionados, setRepuestosSeleccionados] = useState({});
  const [repuestoActivo, setRepuestoActivo] = useState('');
  const [ordenALiquidar, setOrdenALiquidar] = useState(null);

  const fetchData = async () => {
    try {
      const [resOrd, resRep] = await Promise.all([
        fetch(`${API_BASE_URL}/solicitudes/tecnico/${user.referencia_id}`, { headers: getHeaders() }).then(r => r.json()),
        fetch(`${API_BASE_URL}/repuestos`, { headers: getHeaders() }).then(r => r.json())
      ]);
      setOrdenes(Array.isArray(resOrd) ? resOrd : []);
      setCatalogoRepuestos(Array.isArray(resRep) ? resRep : []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleUpdateEstado = async (id, nuevoEstado) => {
    await fetch(`${API_BASE_URL}/solicitudes/${id}/estado`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ estado_servicio: nuevoEstado })
    });
    fetchData();
  };

  const agregarRepuestoAOrden = (ordenId) => {
    if (!repuestoActivo) return;
    const item = catalogoRepuestos.find(r => r.id === parseInt(repuestoActivo));
    if (!item) return;
    const listaActual = repuestosSeleccionados[ordenId] || [];
    const existe = listaActual.find(r => r.id === item.id);
    const nuevaLista = existe
      ? listaActual.map(r => r.id === item.id
        ? { ...r, cantidad: r.cantidad + 1, subtotal: (r.cantidad + 1) * r.precio_unitario }
        : r)
      : [...listaActual, { ...item, cantidad: 1, subtotal: item.precio_unitario }];
    setRepuestosSeleccionados({ ...repuestosSeleccionados, [ordenId]: nuevaLista });
  };

  const eliminarRepuestoDeOrden = (ordenId, repuestoId) => {
    const listaActual = repuestosSeleccionados[ordenId] || [];
    setRepuestosSeleccionados({
      ...repuestosSeleccionados,
      [ordenId]: listaActual.filter(r => r.id !== repuestoId)
    });
  };

  const solicitarConfirmacionCierre = (s) => {
    const d = diag[s.id] || {};
    const repuestos = repuestosSeleccionados[s.id] || [];
    const subtotalRep = repuestos.reduce((acc, curr) => acc + curr.subtotal, 0);
    const manoObra = parseFloat(d.manoObra) || 40.0;
    const total = manoObra + subtotalRep;
    setOrdenALiquidar({
      orden: s,
      datos: {
        bateria: parseFloat(d.bateria) || 36.0,
        motor: d.motor || 'Operativo con escobillas limpias',
        frenos: d.frenos || 'Pastillas calibradas',
        trabajo: d.trabajo || 'Mantenimiento integral y calibración de sistema motriz',
        manoObra,
        repuestos,
        subtotalRep,
        total
      }
    });
  };

  const ejecutarLiquidacionFinal = async () => {
    if (!ordenALiquidar) return;
    const { orden, datos } = ordenALiquidar;
    await fetch(`${API_BASE_URL}/solicitudes/${orden.id}/finalizar`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        estado_bateria: datos.bateria,
        estado_motor: datos.motor,
        estado_frenos: datos.frenos,
        trabajo_realizado: datos.trabajo,
        costo_mano_obra: datos.manoObra,
        costo_final: datos.total,
        periodo_garantia: 3,
        repuestos_usados: datos.repuestos
      })
    });
    setOrdenALiquidar(null);
    fetchData();
  };

  const pendientes = ordenes.filter(o => !['Finalizado', 'En camino', 'Recibido'].includes(o.estado_servicio)).length;
  const enAtencion = ordenes.filter(o => ['En camino', 'Recibido'].includes(o.estado_servicio)).length;
  const finalizadas = ordenes.filter(o => o.estado_servicio === 'Finalizado').length;

  const estadoClass = (estado) => {
    if (estado === 'Finalizado') return 'tech-status-done';
    if (estado === 'Recibido') return 'tech-status-received';
    if (estado === 'En camino') return 'tech-status-route';
    return 'tech-status-pending';
  };

  return (
    <div className="tech-workspace">
      <div className="tech-page-shell">
        <header className="tech-hero">
          <div className="tech-hero-copy">
            <span className="tech-eyebrow"><i className="bi bi-tools me-2" />ESPACIO DE TRABAJO</span>
            <h1>Panel del técnico</h1>
            <p>Consulta tus órdenes y registra cada intervención desde un solo lugar.</p>
          </div>
          <button onClick={fetchData} className="tech-refresh-btn">
            <i className="bi bi-arrow-clockwise me-2" />Actualizar órdenes
          </button>
          <div className="tech-hero-symbol"><i className="bi bi-wrench-adjustable-circle" /></div>
        </header>

        <section className="tech-summary" aria-label="Resumen de órdenes">
          <div className="tech-summary-card">
            <span className="tech-summary-icon tech-icon-pending"><i className="bi bi-clipboard2" /></span>
            <div><small>Por atender</small><strong>{pendientes}</strong></div>
          </div>
          <div className="tech-summary-card">
            <span className="tech-summary-icon tech-icon-active"><i className="bi bi-gear-wide-connected" /></span>
            <div><small>En atención</small><strong>{enAtencion}</strong></div>
          </div>
          <div className="tech-summary-card">
            <span className="tech-summary-icon tech-icon-done"><i className="bi bi-check2-circle" /></span>
            <div><small>Finalizadas</small><strong>{finalizadas}</strong></div>
          </div>
          <div className="tech-summary-card tech-summary-total">
            <span className="tech-summary-icon"><i className="bi bi-inboxes" /></span>
            <div><small>Total asignadas</small><strong>{ordenes.length}</strong></div>
          </div>
        </section>

        <div className="tech-section-heading">
          <div>
            <span className="tech-section-kicker">GESTIÓN DIARIA</span>
            <h2>Mis órdenes de trabajo</h2>
          </div>
          <span className="tech-order-count">{ordenes.length} {ordenes.length === 1 ? 'orden' : 'órdenes'}</span>
        </div>

        <div className="tech-orders-list">
          {ordenes.length === 0 ? (
            <div className="tech-empty-state">
              <div className="tech-empty-icon"><i className="bi bi-clipboard2-check" /></div>
              <h3>No tienes órdenes asignadas</h3>
              <p>Cuando el administrador te asigne un servicio, aparecerá aquí.</p>
              <button onClick={fetchData} className="tech-empty-refresh"><i className="bi bi-arrow-clockwise me-2" />Comprobar nuevamente</button>
            </div>
          ) : ordenes.map(s => {
            const form = diag[s.id] || {};
            const listaRep = repuestosSeleccionados[s.id] || [];
            const subtotalRep = listaRep.reduce((acc, curr) => acc + curr.subtotal, 0);
            const manoObra = parseFloat(form.manoObra) || 40.0;
            const totalEstimado = manoObra + subtotalRep;

            return (
              <article key={s.id} className="tech-order-card">
                <div className="tech-order-top">
                  <div>
                    <span className="tech-order-number">ORDEN #{s.id}</span>
                    <h3>{s.marca} {s.modelo}</h3>
                    <p><i className="bi bi-person me-2" />{s.cliente_nombre}</p>
                  </div>
                  <span className={`tech-status ${estadoClass(s.estado_servicio)}`}>
                    <span />{s.estado_servicio}
                  </span>
                </div>

                <div className="tech-order-body">
                  <section className="tech-info-panel">
                    <div className="tech-info-label"><i className="bi bi-chat-square-text me-2" />FALLA REPORTADA</div>
                    <p>{s.falla_reportada || 'Sin descripción registrada.'}</p>
                    {s.direccion_servicio && <div className="tech-address"><i className="bi bi-geo-alt-fill me-2" />{s.direccion_servicio}</div>}
                  </section>

                  {s.estado_servicio !== 'Finalizado' ? (
                    <>
                      <section className="tech-step-section">
                        <div className="tech-subheading"><span>01</span><div><h4>Estado del servicio</h4><p>Actualiza el avance de la atención.</p></div></div>
                        <div className="tech-status-actions">
                          <button onClick={() => handleUpdateEstado(s.id, 'En camino')} className={s.estado_servicio === 'En camino' ? 'is-selected' : ''}>
                            <i className="bi bi-bicycle" />En camino
                          </button>
                          <button onClick={() => handleUpdateEstado(s.id, 'Recibido')} className={s.estado_servicio === 'Recibido' ? 'is-selected' : ''}>
                            <i className="bi bi-box-seam" />Recibido
                          </button>
                        </div>
                      </section>

                      <section className="tech-step-section">
                        <div className="tech-subheading"><span>02</span><div><h4>Diagnóstico técnico</h4><p>Registra las condiciones de los componentes.</p></div></div>
                        <div className="row g-3">
                          <div className="col-md-4">
                            <label className="tech-field-label">Batería <small>(Voltios)</small></label>
                            <input type="number" className="form-control tech-input" placeholder="Ej. 36" value={form.bateria ?? ''} onChange={e => setDiag({ ...diag, [s.id]: { ...form, bateria: e.target.value } })} />
                          </div>
                          <div className="col-md-4">
                            <label className="tech-field-label">Motor</label>
                            <input type="text" className="form-control tech-input" placeholder="Estado del motor" value={form.motor ?? ''} onChange={e => setDiag({ ...diag, [s.id]: { ...form, motor: e.target.value } })} />
                          </div>
                          <div className="col-md-4">
                            <label className="tech-field-label">Frenos</label>
                            <input type="text" className="form-control tech-input" placeholder="Estado de los frenos" value={form.frenos ?? ''} onChange={e => setDiag({ ...diag, [s.id]: { ...form, frenos: e.target.value } })} />
                          </div>
                        </div>
                      </section>

                      <section className="tech-step-section">
                        <div className="tech-subheading"><span>03</span><div><h4>Repuestos utilizados</h4><p>Selecciona las piezas necesarias del inventario.</p></div></div>
                        <div className="tech-parts-picker">
                          <select className="form-select tech-input" value={repuestoActivo} onChange={e => setRepuestoActivo(e.target.value)}>
                            <option value="">Seleccionar repuesto del catálogo...</option>
                            {catalogoRepuestos.map(r => (
                              <option key={r.id} value={r.id}>[{r.codigo_pieza}] {r.nombre} — S/ {Number(r.precio_unitario).toFixed(2)} (Stock: {r.stock_disponible})</option>
                            ))}
                          </select>
                          <button type="button" onClick={() => agregarRepuestoAOrden(s.id)} className="tech-add-part"><i className="bi bi-plus-lg me-1" />Añadir</button>
                        </div>
                        {listaRep.length > 0 && (
                          <div className="table-responsive tech-parts-table-wrap">
                            <table className="table tech-parts-table align-middle mb-0">
                              <thead><tr><th>Repuesto</th><th className="text-center">Cant.</th><th className="text-end">Subtotal</th><th /></tr></thead>
                              <tbody>{listaRep.map(r => (
                                <tr key={r.id}>
                                  <td>{r.nombre}</td><td className="text-center">{r.cantidad}</td><td className="text-end">S/ {r.subtotal.toFixed(2)}</td>
                                  <td className="text-end"><button type="button" onClick={() => eliminarRepuestoDeOrden(s.id, r.id)} className="tech-remove-part" aria-label={`Quitar ${r.nombre}`}><i className="bi bi-trash3" /></button></td>
                                </tr>
                              ))}</tbody>
                            </table>
                          </div>
                        )}
                      </section>

                      <section className="tech-step-section">
                        <div className="tech-subheading"><span>04</span><div><h4>Trabajo y liquidación</h4><p>Describe la reparación y revisa el importe.</p></div></div>
                        <label className="tech-field-label">Trabajo realizado</label>
                        <textarea className="form-control tech-input mb-3" rows={3} placeholder="Describe detalladamente la reparación efectuada..." value={form.trabajo ?? ''} onChange={e => setDiag({ ...diag, [s.id]: { ...form, trabajo: e.target.value } })} />
                        <div className="tech-cost-row">
                          <div><label className="tech-field-label">Mano de obra (S/)</label><input type="number" className="form-control tech-input" placeholder="40.00" value={form.manoObra ?? ''} onChange={e => setDiag({ ...diag, [s.id]: { ...form, manoObra: e.target.value } })} /></div>
                          <div className="tech-total-preview"><small>TOTAL ESTIMADO</small><strong>S/ {totalEstimado.toFixed(2)}</strong></div>
                        </div>
                        <button onClick={() => solicitarConfirmacionCierre(s)} className="tech-finish-btn"><i className="bi bi-check2-circle me-2" />Revisar y cerrar servicio</button>
                      </section>
                    </>
                  ) : (
                    <div className="tech-finished-note"><i className="bi bi-patch-check-fill" /><div><strong>Servicio finalizado</strong><span>La atención técnica quedó registrada en el sistema.</span></div></div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {ordenALiquidar && (
        <div className="modal fade show d-block tech-modal-backdrop" tabIndex={-1} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content tech-confirm-modal">
              <div className="tech-modal-header">
                <div><small>CONFIRMACIÓN DE SERVICIO</small><h5>Orden #{ordenALiquidar.orden.id}</h5></div>
                <button type="button" className="tech-modal-close" aria-label="Cerrar" onClick={() => setOrdenALiquidar(null)}><i className="bi bi-x-lg" /></button>
              </div>
              <div className="modal-body p-4">
                <div className="tech-confirm-warning"><i className="bi bi-info-circle-fill" /><span>Al confirmar, la orden quedará finalizada, se actualizará el stock de repuestos y se registrará la hoja de vida técnica del vehículo.</span></div>
                <div className="row g-3 mb-3">
                  <div className="col-md-6"><div className="tech-confirm-panel"><small>CLIENTE Y VEHÍCULO</small><strong>{ordenALiquidar.orden.cliente_nombre}</strong><span>{ordenALiquidar.orden.marca} {ordenALiquidar.orden.modelo}</span></div></div>
                  <div className="col-md-6"><div className="tech-confirm-panel"><small>DIAGNÓSTICO</small><span><b>Batería:</b> {ordenALiquidar.datos.bateria} V</span><span><b>Motor:</b> {ordenALiquidar.datos.motor}</span><span><b>Frenos:</b> {ordenALiquidar.datos.frenos}</span></div></div>
                </div>
                <div className="tech-confirm-panel mb-3">
                  <small>RESUMEN DE COSTOS</small>
                  <div className="tech-confirm-cost"><span>Mano de obra</span><strong>S/ {ordenALiquidar.datos.manoObra.toFixed(2)}</strong></div>
                  <div className="tech-confirm-cost"><span>Repuestos ({ordenALiquidar.datos.repuestos.length} ítems)</span><strong>S/ {ordenALiquidar.datos.subtotalRep.toFixed(2)}</strong></div>
                  <div className="tech-confirm-total"><span>Total a cobrar</span><strong>S/ {ordenALiquidar.datos.total.toFixed(2)}</strong></div>
                </div>
                <div className="tech-confirm-work"><small>TRABAJO DOCUMENTADO</small><p>{ordenALiquidar.datos.trabajo}</p></div>
              </div>
              <div className="modal-footer tech-modal-footer">
                <button type="button" className="tech-cancel-btn" onClick={() => setOrdenALiquidar(null)}>Volver a revisar</button>
                <button type="button" className="tech-confirm-btn" onClick={ejecutarLiquidacionFinal}>Sí, liquidar y finalizar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
