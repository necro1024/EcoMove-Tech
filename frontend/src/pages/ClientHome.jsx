import React from 'react';

const formatDate = (value) => {
  if (!value) return 'Fecha no disponible';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';
  return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
};

const statusClass = (status) => {
  if (status === 'Finalizado') return 'client-status-done';
  if (status === 'Pendiente') return 'client-status-pending';
  return 'client-status-progress';
};

export default function ClientHome({
  nombreLimpio, vehiculos, solicitudes, historial, numActivos, numOperativos,
  onNuevaSolicitud, onVerVehiculos, onVerSeguimiento, onVerHistorial, onAgregarVehiculo
}) {
  const fechaActual = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long', day: 'numeric', month: 'long'
  }).format(new Date());
  const solicitudesRecientes = [...solicitudes]
    .sort((a, b) => new Date(b.fecha_solicitud || 0) - new Date(a.fecha_solicitud || 0))
    .slice(0, 3);
  const vehiculoPrincipal = vehiculos[0];

  return (
    <div className="container-fluid client-home px-3 px-lg-4 py-4">
      <section className="client-welcome-panel mb-4">
        <div className="client-welcome-content">
          <span className="client-eyebrow"><i className="bi bi-grid-1x2-fill me-2" /> PANEL DEL CLIENTE</span>
          <p className="client-current-date mb-2">{fechaActual}</p>
          <h1>¡Hola, {nombreLimpio}!</h1>
          <p className="client-welcome-copy">Este es el resumen de tu movilidad. Consulta tus vehículos, revisa tus servicios y mantente al tanto de cada atención.</p>
          <div className="d-flex flex-wrap gap-2 mt-4">
            <button onClick={onNuevaSolicitud} className="btn btn-electric rounded-pill px-4 py-2"><i className="bi bi-plus-circle-fill me-2" />Solicitar reparación</button>
            <button onClick={onVerSeguimiento} className="btn client-welcome-secondary rounded-pill px-4 py-2">Ver seguimiento <i className="bi bi-arrow-right ms-2" /></button>
          </div>
        </div>
        <div className="client-welcome-art" aria-hidden="true">
          <div className="client-art-ring client-art-ring-one" />
          <div className="client-art-ring client-art-ring-two" />
          <div className="client-art-icon"><i className="bi bi-lightning-charge-fill" /></div>
          <span className="client-art-tag"><i className="bi bi-leaf-fill me-2" />Muévete mejor</span>
        </div>
      </section>

      <section className="row g-3 mb-4" aria-label="Resumen de cuenta">
        <div className="col-6 col-xl-3"><article className="client-stat-card">
          <span className="client-stat-icon client-stat-green"><i className="bi bi-scooter" /></span>
          <div><small>Mis vehículos</small><strong>{vehiculos.length}</strong><span>Unidades registradas</span></div>
          <button onClick={onVerVehiculos} aria-label="Ver mis vehículos"><i className="bi bi-arrow-up-right" /></button>
        </article></div>
        <div className="col-6 col-xl-3"><article className="client-stat-card">
          <span className="client-stat-icon client-stat-amber"><i className="bi bi-activity" /></span>
          <div><small>Servicios activos</small><strong>{numActivos}</strong><span>Atenciones en curso</span></div>
          <button onClick={onVerSeguimiento} aria-label="Ver servicios activos"><i className="bi bi-arrow-up-right" /></button>
        </article></div>
        <div className="col-6 col-xl-3"><article className="client-stat-card">
          <span className="client-stat-icon client-stat-blue"><i className="bi bi-check2-circle" /></span>
          <div><small>Servicios completados</small><strong>{historial.length}</strong><span>En tu historial técnico</span></div>
          <button onClick={onVerHistorial} aria-label="Ver historial técnico"><i className="bi bi-arrow-up-right" /></button>
        </article></div>
        <div className="col-6 col-xl-3"><article className="client-stat-card">
          <span className="client-stat-icon client-stat-violet"><i className="bi bi-battery-charging" /></span>
          <div><small>Vehículos disponibles</small><strong>{numOperativos}</strong><span>Sin servicio en curso</span></div>
          <button onClick={onVerVehiculos} aria-label="Ver vehículos disponibles"><i className="bi bi-arrow-up-right" /></button>
        </article></div>
      </section>

      <div className="row g-4">
        <div className="col-xl-8">
          <section className="client-panel h-100">
            <div className="client-panel-heading">
              <div><span className="client-section-kicker">MOVIMIENTO DE TU CUENTA</span><h2>Actividad reciente</h2><p>Consulta el estado de tus últimas solicitudes de servicio.</p></div>
              <button onClick={onVerSeguimiento} className="client-link-button">Ver todas <i className="bi bi-arrow-right ms-1" /></button>
            </div>
            {solicitudesRecientes.length > 0 ? (
              <div className="client-recent-list">
                {solicitudesRecientes.map((solicitud) => (
                  <article className="client-recent-item" key={solicitud.id}>
                    <div className="client-recent-icon"><i className={solicitud.tipo_vehiculo?.includes('Bicicleta') ? 'bi bi-bicycle' : 'bi bi-scooter'} /></div>
                    <div className="client-recent-main">
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <strong>{solicitud.marca} {solicitud.modelo}</strong>
                        <span className={'client-status-pill ' + statusClass(solicitud.estado_servicio)}>{solicitud.estado_servicio || 'Pendiente'}</span>
                      </div>
                      <small>Orden OT-{solicitud.id} <span className="mx-1">·</span> {solicitud.modalidad || 'Servicio técnico'}</small>
                    </div>
                    <div className="client-recent-date">{formatDate(solicitud.fecha_solicitud)}</div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="client-empty-state">
                <span><i className="bi bi-clipboard2-plus" /></span>
                <h3>Aún no tienes solicitudes</h3>
                <p>Cuando registres un servicio, aquí podrás consultar su avance.</p>
                <button onClick={onNuevaSolicitud} className="btn btn-electric rounded-pill px-4">Crear primera solicitud</button>
              </div>
            )}
          </section>
        </div>

        <div className="col-xl-4">
          <section className="client-panel client-vehicle-panel h-100">
            <div className="client-panel-heading">
              <div><span className="client-section-kicker">TU GARAJE</span><h2>Mi vehículo</h2><p>Acceso rápido a tus unidades.</p></div>
              <span className="client-panel-symbol"><i className="bi bi-garage" /></span>
            </div>
            {vehiculoPrincipal ? (
              <div className="client-featured-vehicle">
                <div className="client-vehicle-illustration"><i className={vehiculoPrincipal.tipo_vehiculo?.includes('Bicicleta') ? 'bi bi-bicycle' : 'bi bi-scooter'} /></div>
                <span className="client-vehicle-label">VEHÍCULO REGISTRADO</span>
                <h3>{vehiculoPrincipal.marca} {vehiculoPrincipal.modelo}</h3>
                <div className="client-vehicle-specs">
                  <span><i className="bi bi-upc-scan me-2" />{vehiculoPrincipal.numero_serie || 'Serie no registrada'}</span>
                  <span><i className="bi bi-lightning-charge me-2" />{vehiculoPrincipal.voltaje_bateria || '—'} V nominal</span>
                </div>
                <button onClick={onVerVehiculos} className="btn btn-dark w-100 rounded-pill mt-3">Administrar mis vehículos <i className="bi bi-arrow-right ms-2" /></button>
              </div>
            ) : (
              <div className="client-empty-vehicle">
                <i className="bi bi-scooter" /><h3>Registra tu primer vehículo</h3>
                <p>Agrega sus datos para vincularlo fácilmente con tus solicitudes de reparación.</p>
                <button onClick={onAgregarVehiculo} className="btn btn-electric rounded-pill px-4">Agregar vehículo</button>
              </div>
            )}
          </section>
        </div>
      </div>

      <section className="client-bottom-callout mt-4">
        <div className="client-bottom-icon"><i className="bi bi-tools" /></div>
        <div><strong>¿Tu vehículo necesita atención?</strong><p className="mb-0">Registra el problema y consulta el avance desde tu panel.</p></div>
        <button onClick={onNuevaSolicitud} className="btn btn-outline-dark rounded-pill ms-auto">Crear solicitud <i className="bi bi-arrow-up-right ms-1" /></button>
      </section>
    </div>
  );
}
