import React, { useState } from 'react';
import LandingPage from './pages/LandingPage.jsx';
import RegisterModal from './components/RegisterModal.jsx';
import Header from './components/Header.jsx';
import ClientDashboard from './pages/ClientDashboard.jsx';
import AdminDispatch from './pages/AdminDispatch.jsx';
import TechnicianWorkspace from './pages/TechnicianWorkspace.jsx';
import './ClientePortal.css';
import { API_BASE_URL, getHeaders } from "@/apiConfig.js";

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('sesion_activa');
    if (!saved) return null;
    try {
      const session = JSON.parse(saved);
      return session.token ? session : null;
    } catch {
      localStorage.removeItem('sesion_activa');
      localStorage.removeItem('access_token');
      return null;
    }
  });

  const [modalLogin, setModalLogin] = useState(false);
  const [modalRegistro, setModalRegistro] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loginLoading) return;
    setErrorMsg('');
    setLoginLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ email: emailInput.trim(), password: passwordInput })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) throw new Error('El correo o la contraseña no son correctos.');
        if (res.status === 429) throw new Error('Has realizado demasiados intentos. Espera unos minutos y vuelve a intentarlo.');
        if (res.status >= 500) throw new Error('El servicio no está disponible temporalmente. Inténtalo más tarde.');
        throw new Error(data.error || 'No se pudo iniciar sesión. Revisa los datos ingresados.');
      }
      if (!data.token || !data.user) throw new Error('El servidor respondió sin una sesión válida.');
      setUser({ ...data.user, token: data.token });
      localStorage.setItem('access_token', data.token);
      localStorage.setItem('sesion_activa', JSON.stringify({ ...data.user, token: data.token }));
      setPasswordInput('');
      setModalLogin(false);
    } catch (err) {
      const isNetworkError = err instanceof TypeError;
      setErrorMsg(isNetworkError
        ? 'No pudimos conectar con el servidor. Comprueba tu conexión e inténtalo nuevamente.'
        : (err.message || 'Ocurrió un error inesperado. Inténtalo nuevamente.'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('sesion_activa');
    localStorage.removeItem('access_token');
  };

  const selectPreset = (email) => {
    setEmailInput(email);
    setPasswordInput('123456');
    setErrorMsg('');
  };

  if (!user) {
    return (
      <>
        <LandingPage
          onOpenLogin={() => { setErrorMsg(''); setModalLogin(true); }}
          onOpenRegister={() => setModalRegistro(true)}
        />
        {modalRegistro && (
          <RegisterModal
            onClose={() => setModalRegistro(false)}
            onSuccess={() => { setModalRegistro(false); setModalLogin(true); }}
          />
        )}
        {modalLogin && (
          <div className="modal fade show d-block eco-login-backdrop" tabIndex={-1} role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content eco-login-modal border-0 rounded-4 shadow-lg p-3">
                <div className="modal-header border-0 pb-0">
                  <h5 className="modal-title fw-bold text-white">Acceso al sistema</h5>
                  <button type="button" className="btn-close btn-close-white" aria-label="Cerrar" onClick={() => setModalLogin(false)} />
                </div>
                <div className="modal-body p-4 text-center">
                  <div className="eco-login-mark"><i className="bi bi-lightning-charge-fill" /></div>
                  <h4 className="fw-bold text-white mt-2">Bienvenido de nuevo</h4>
                  <p className="text-secondary-custom small mb-4">Ingresa para gestionar tus servicios.</p>
                  {errorMsg && <div className="alert alert-danger py-2 small text-start" role="alert" aria-live="polite"><i className="bi bi-exclamation-triangle-fill me-2" />{errorMsg}</div>}
                  <form onSubmit={handleLogin} className="text-start">
                    <div className="mb-3">
                      <label className="form-label small fw-bold text-white" htmlFor="login-email">Correo electrónico</label>
                      <input id="login-email" type="email" autoComplete="username" className="form-control eco-login-input" value={emailInput} onChange={e => setEmailInput(e.target.value)} placeholder="usuario@correo.com" required disabled={loginLoading} />
                    </div>
                    <div className="mb-4">
                      <label className="form-label small fw-bold text-white" htmlFor="login-password">Contraseña</label>
                      <input id="login-password" type="password" autoComplete="current-password" className="form-control eco-login-input" value={passwordInput} onChange={e => setPasswordInput(e.target.value)} placeholder="Tu contraseña" required disabled={loginLoading} />
                    </div>
                    <button type="submit" className="btn btn-electric w-100 py-2 rounded-3" disabled={loginLoading}>
                      {loginLoading ? <><span className="spinner-border spinner-border-sm me-2" role="status" />Validando acceso...</> : <><i className="bi bi-box-arrow-in-right me-2" />Ingresar</>}
                    </button>
                  </form>
                  <div className="mt-3"><span className="text-secondary-custom small">¿No tienes cuenta? </span><button onClick={() => { setModalLogin(false); setModalRegistro(true); }} className="btn btn-link p-0 text-electric small fw-bold text-decoration-none">Regístrate aquí</button></div>
                  <div className="mt-3 pt-3 border-top border-secondary text-start">
                    <label className="text-secondary-custom small fw-bold mb-2 d-block">Cuentas de demostración</label>
                    <div className="d-flex flex-column gap-2">
                      <button type="button" onClick={() => selectPreset('cliente@test.com')} className="btn btn-outline-light btn-sm text-start"> <i className="bi bi-person me-2" />Cliente demo</button>
                      <button type="button" onClick={() => selectPreset('admin@test.com')} className="btn btn-outline-light btn-sm text-start"><i className="bi bi-shield-check me-2" />Administrador demo</button>
                      <button type="button" onClick={() => selectPreset('tecnico@test.com')} className="btn btn-outline-light btn-sm text-start"><i className="bi bi-tools me-2" />Técnico demo</button>
                    </div>
                    <small className="text-secondary-custom d-block mt-2">Credenciales de demostración configuradas para el entorno de pruebas.</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-vh-100" style={{ backgroundColor: 'var(--color-section-bg)' }}>
      <Header user={user} onLogout={handleLogout} />
      <main>
        {user.rol === 'cliente' && <ClientDashboard user={user} />}
        {user.rol === 'administrador' && <AdminDispatch user={user} />}
        {user.rol === 'tecnico' && <TechnicianWorkspace user={user} />}
      </main>
    </div>
  );
}
