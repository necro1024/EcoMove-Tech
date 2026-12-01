import React from 'react';

const servicios = [
  {
    icono: 'bi-battery-charging',
    titulo: 'Diagnóstico de baterías',
    texto: 'Evaluación del sistema eléctrico, batería y controladores para detectar fallas y prevenir averías.',
    imagen: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=900&q=85',
    alt: 'Técnico revisando componentes de movilidad eléctrica'
  },
  {
    icono: 'bi-tools',
    titulo: 'Mantenimiento especializado',
    texto: 'Revisión de frenos, neumáticos, motor y componentes esenciales de scooters y bicicletas eléctricas.',
    imagen: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=900&q=85',
    alt: 'Bicicleta preparada para mantenimiento'
  },
  {
    icono: 'bi-geo-alt',
    titulo: 'Asistencia a domicilio',
    texto: 'Solicita atención en taller o en la ubicación que indiques y consulta el avance de tu servicio.',
    imagen: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=85',
    alt: 'Movilidad urbana sobre dos ruedas'
  }
];

export default function LandingPage({ onOpenLogin, onOpenRegister }) {
  return (
    <div className="eco-landing">
      <nav className="eco-nav navbar navbar-expand-lg sticky-top">
        <div className="container py-2">
          <a className="navbar-brand d-flex align-items-center gap-2 text-white" href="#inicio">
            <span className="eco-brand-icon"><i className="bi bi-lightning-charge-fill" /></span>
            <span className="d-flex flex-column">
              <strong className="lh-1">EcoMove Tech</strong>
              <small>Movilidad eléctrica, mejor cuidada</small>
            </span>
          </a>
          <div className="d-flex align-items-center gap-2 ms-auto">
            <div className="d-none d-md-flex align-items-center gap-4 me-3">
              <a href="#servicios">Servicios</a>
              <a href="#nosotros">Nosotros</a>
              <a href="#sedes">Contacto</a>
            </div>
            <button onClick={onOpenLogin} className="btn btn-outline-light rounded-pill px-3">Ingresar</button>
            <button onClick={onOpenRegister} className="btn btn-electric rounded-pill px-3">Crear cuenta</button>
          </div>
        </div>
      </nav>

      <header id="inicio" className="eco-hero">
        <div className="eco-hero-shade" />
        <div className="container eco-hero-content">
          <div className="row align-items-center min-vh-75">
            <div className="col-lg-7 py-5">
              <span className="eco-eyebrow"><span /> SERVICIO TÉCNICO DE MICROMOVILIDAD</span>
              <h1>Tu movilidad eléctrica merece <em>un cuidado inteligente.</em></h1>
              <p className="eco-hero-copy">Mantenimiento y diagnóstico para scooters y bicicletas eléctricas. Gestiona tus solicitudes y consulta el historial técnico de tu vehículo desde un solo lugar.</p>
              <div className="d-flex flex-wrap gap-3 mt-4">
                <button onClick={onOpenRegister} className="btn btn-electric btn-lg rounded-pill px-4">Solicitar un servicio <i className="bi bi-arrow-up-right ms-2" /></button>
                <button onClick={onOpenLogin} className="btn btn-hero-ghost btn-lg rounded-pill px-4">Acceder al portal</button>
              </div>
              <div className="eco-trust-row">
                <span><i className="bi bi-check-circle-fill" /> Seguimiento de solicitudes</span>
                <span><i className="bi bi-check-circle-fill" /> Historial por vehículo</span>
              </div>
            </div>
            <div className="col-lg-5 d-none d-lg-block">
              <div className="eco-floating-note">
                <span className="eco-note-icon"><i className="bi bi-battery-charging" /></span>
                <div><strong>Cuidado integral</strong><small>Diagnóstico · mantenimiento · seguimiento</small></div>
              </div>
            </div>
          </div>
        </div>
        <div className="eco-hero-bottom"><span>01</span><div /><span>Movilidad urbana sostenible</span></div>
      </header>

      <section id="servicios" className="eco-section container py-5">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <span className="eco-section-kicker">QUÉ HACEMOS</span>
            <h2 className="eco-section-title">Todo lo que tu vehículo necesita.</h2>
          </div>
          <p className="eco-section-intro">Atención técnica organizada, transparente y pensada para alargar la vida útil de tu vehículo.</p>
        </div>
        <div className="row g-4">
          {servicios.map((servicio, index) => (
            <div className="col-md-6 col-lg-4" key={servicio.titulo}>
              <article className="eco-service-card h-100">
                <div className="eco-service-image">
                  <img src={servicio.imagen} alt={servicio.alt} loading="lazy" />
                  <span className="eco-service-number">0{index + 1}</span>
                </div>
                <div className="p-4">
                  <div className="eco-service-icon"><i className={`bi ${servicio.icono}`} /></div>
                  <h3>{servicio.titulo}</h3>
                  <p>{servicio.texto}</p>
                  <button onClick={onOpenRegister} className="eco-text-link">Conocer el servicio <i className="bi bi-arrow-right" /></button>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>

      <section id="nosotros" className="eco-about py-5">
        <div className="container py-lg-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <img className="eco-about-image" src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=85" alt="Movilidad eléctrica para la ciudad" loading="lazy" />
            </div>
            <div className="col-lg-6">
              <span className="eco-section-kicker">SOBRE ECOMOVE TECH</span>
              <h2 className="eco-section-title">Tecnología al servicio de una movilidad más confiable.</h2>
              <p className="eco-about-copy">Conectamos a los usuarios con la gestión de mantenimiento de sus vehículos eléctricos ligeros. Nuestra plataforma organiza la atención, registra diagnósticos y facilita la trazabilidad de cada servicio.</p>
              <div className="eco-value-list">
                <div><i className="bi bi-clipboard2-check" /><span><strong>Información organizada</strong><small>Consulta solicitudes y servicios registrados.</small></span></div>
                <div><i className="bi bi-wrench-adjustable" /><span><strong>Atención especializada</strong><small>Gestión de técnicos y trabajos realizados.</small></span></div>
                <div><i className="bi bi-clock-history" /><span><strong>Historial digital</strong><small>Registro de intervenciones por vehículo.</small></span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="sedes" className="container py-5">
        <div className="eco-contact-panel p-4 p-lg-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <span className="eco-section-kicker">ESTAMOS PARA AYUDARTE</span>
              <h2>¿Listo para poner tu vehículo a punto?</h2>
              <p className="mb-0">Registra tu cuenta y gestiona tu primera solicitud de servicio.</p>
              <small className="d-block mt-3 text-white-50"><i className="bi bi-geo-alt me-2" />Taller Central: Av. La Marina 2401, San Miguel, Lima</small>
            </div>
            <div className="col-lg-4 text-lg-end">
              <button onClick={onOpenRegister} className="btn btn-electric btn-lg rounded-pill px-4">Comenzar ahora <i className="bi bi-arrow-up-right ms-2" /></button>
            </div>
          </div>
        </div>
      </section>

      <footer className="eco-footer py-4">
        <div className="container d-flex flex-wrap justify-content-between gap-2">
          <span>© 2026 EcoMove Tech Perú</span>
          <span>Movilidad eléctrica · Servicio técnico · Trazabilidad digital</span>
        </div>
      </footer>
    </div>
  );
}
