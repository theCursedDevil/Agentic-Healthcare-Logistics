import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  Mic,
  ShieldCheck,
  QrCode,
  Home,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'patient',
    phone: '',
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!loginForm.email || !loginForm.password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const user = await login(loginForm.email, loginForm.password);
      toast.success(`Welcome back, ${user.firstName}`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (!regForm.firstName || !regForm.lastName || !regForm.email) {
      setError('Please complete all required fields.');
      return;
    }
    if (regForm.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const user = await register(regForm);
      toast.success(`Account created. Welcome, ${user.firstName}!`);
      navigate('/onboarding');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const highlights = [
    { icon: Mic, title: 'Voice-Guided Planning', desc: 'Speak in Hindi, Marathi, Tamil, or English.' },
    { icon: ShieldCheck, title: 'Fair-Fare Protection', desc: 'Automatic alerts if a travel fare looks overpriced.' },
    { icon: Home, title: 'Verified Hospital Stays', desc: 'Free Dharamshalas & trusted guest houses nearby.' },
    { icon: QrCode, title: 'Instant Gate Fast Pass', desc: 'Single-use QR code for seamless hospital entry.' },
  ];

  return (
    <>
      <style>{`
        .login-layout {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 1.05fr 1fr;
          background: var(--bg-primary);
        }
        .login-brand-panel {
          background: linear-gradient(160deg, #F0FDFA 0%, #EFF6FF 55%, #FFFFFF 100%);
          border-right: 1px solid var(--border);
          padding: clamp(2rem, 4vw, 4rem);
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .login-brand-inner {
          max-width: 480px;
          margin: 0 auto;
        }
        .login-form-panel {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(1.5rem, 4vw, 3rem);
          background: var(--bg-primary);
        }
        .login-card {
          width: 100%;
          max-width: 430px;
          background: #FFFFFF;
          border: 1px solid var(--border);
          border-radius: var(--radius-xl);
          box-shadow: var(--shadow-md);
          padding: clamp(1.5rem, 3vw, 2.25rem);
        }
        .auth-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: var(--bg-subtle);
          padding: 4px;
          border-radius: var(--radius);
          margin-bottom: 1.5rem;
        }
        .auth-tab {
          padding: 0.55rem;
          border: none;
          border-radius: 7px;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          background: transparent;
          color: var(--text-secondary);
          transition: all 0.15s ease;
        }
        .auth-tab.active {
          background: #FFFFFF;
          color: var(--text-primary);
          box-shadow: var(--shadow-xs);
        }
        .form-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.85rem;
        }
        .mobile-brand-header {
          display: none;
          align-items: center;
          gap: 0.65rem;
          margin-bottom: 1.25rem;
        }
        @media (max-width: 860px) {
          .login-layout { grid-template-columns: 1fr; }
          .login-brand-panel { display: none; }
          .mobile-brand-header { display: flex; }
        }
        @media (max-width: 440px) {
          .form-grid-2 { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="login-layout">
        {/* Left Informational Panel */}
        <section className="login-brand-panel">
          <div className="login-brand-inner">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.7rem', marginBottom: '2.25rem' }}>
              <div style={{
                width: 40, height: 40, borderRadius: 12,
                background: 'var(--teal)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(13, 148, 136, 0.25)',
              }}>
                <HeartPulse size={22} />
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                  Agentic Healthcare
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Zero-Middleman Care Logistics
                </div>
              </div>
            </div>

            <h1 style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.9rem, 3.2vw, 2.65rem)',
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
              marginBottom: '1rem',
            }}>
              Healthcare travel,{' '}
              <span style={{ color: 'var(--teal)' }}>made simple.</span>
            </h1>

            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.65, marginBottom: '2rem' }}>
              Plan safe transport, find verified stays near government hospitals, and receive a digital Fast Pass — all in one place.
            </p>

            <div style={{ display: 'grid', gap: '1rem' }}>
              {highlights.map(({ icon: Icon, title, desc }) => (
                <div key={title} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: '#FFFFFF', border: '1px solid var(--border)',
                    color: 'var(--teal)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, boxShadow: 'var(--shadow-xs)',
                  }}>
                    <Icon size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{title}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Authentication Card */}
        <section className="login-form-panel">
          <div className="login-card fade-in-up">
            <div className="mobile-brand-header">
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: 'var(--teal)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <HeartPulse size={18} />
              </div>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem' }}>
                Agentic Healthcare
              </span>
            </div>

            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.35rem', letterSpacing: '-0.02em' }}>
              {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              {mode === 'login'
                ? 'Access your journeys, stays, and hospital Fast Pass.'
                : 'Get started in under a minute.'}
            </p>

            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`auth-tab${mode === 'login' ? ' active' : ''}`}
                onClick={() => { setMode('login'); setError(''); }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={`auth-tab${mode === 'register' ? ' active' : ''}`}
                onClick={() => { setMode('register'); setError(''); }}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                background: 'var(--red-glow)', border: '1px solid var(--red-border)',
                color: 'var(--red)', borderRadius: 'var(--radius)',
                padding: '0.7rem 0.9rem', fontSize: '0.84rem', marginBottom: '1.15rem',
              }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} noValidate>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.25rem' }}>
                  <div>
                    <label className="field-label" htmlFor="login-email">Email address</label>
                    <input
                      id="login-email"
                      className="field-input"
                      type="email"
                      placeholder="name@example.com"
                      value={loginForm.email}
                      onChange={e => setLoginForm(p => ({ ...p, email: e.target.value }))}
                      autoComplete="email"
                      required
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="login-password">Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="login-password"
                        className="field-input"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={loginForm.password}
                        onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}
                        autoComplete="current-password"
                        style={{ paddingRight: '2.5rem' }}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(s => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        style={{
                          position: 'absolute', right: '0.7rem', top: '50%', transform: 'translateY(-50%)',
                          background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex',
                        }}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '0.8rem' }}>
                  {loading ? 'Signing in...' : <>Sign In <ArrowRight size={16} /></>}
                </button>

                <div style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                  margin: '1.25rem 0', color: 'var(--text-muted)', fontSize: '0.75rem',
                }}>
                  <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                  <span>Quick preview</span>
                  <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                </div>

                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => setLoginForm({ email: 'demo@healthcare.in', password: 'Demo@1234' })}
                >
                  Fill Demo Patient Credentials
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} noValidate>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', marginBottom: '1.25rem' }}>
                  <div className="form-grid-2">
                    <div>
                      <label className="field-label" htmlFor="reg-first">First name</label>
                      <input
                        id="reg-first"
                        className="field-input"
                        type="text"
                        placeholder="Arjun"
                        value={regForm.firstName}
                        onChange={e => setRegForm(p => ({ ...p, firstName: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="reg-last">Last name</label>
                      <input
                        id="reg-last"
                        className="field-input"
                        type="text"
                        placeholder="Sharma"
                        value={regForm.lastName}
                        onChange={e => setRegForm(p => ({ ...p, lastName: e.target.value }))}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="field-label" htmlFor="reg-email">Email address</label>
                    <input
                      id="reg-email"
                      className="field-input"
                      type="email"
                      placeholder="name@example.com"
                      value={regForm.email}
                      onChange={e => setRegForm(p => ({ ...p, email: e.target.value }))}
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div className="form-grid-2">
                    <div>
                      <label className="field-label" htmlFor="reg-phone">Phone (optional)</label>
                      <input
                        id="reg-phone"
                        className="field-input"
                        type="tel"
                        placeholder="+91 9876543210"
                        value={regForm.phone}
                        onChange={e => setRegForm(p => ({ ...p, phone: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="reg-role">Account type</label>
                      <select
                        id="reg-role"
                        className="field-input"
                        value={regForm.role}
                        onChange={e => setRegForm(p => ({ ...p, role: e.target.value }))}
                      >
                        <option value="patient">Patient</option>
                        <option value="doctor">Doctor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div>
                      <label className="field-label" htmlFor="reg-pass">Password</label>
                      <input
                        id="reg-pass"
                        className="field-input"
                        type="password"
                        placeholder="Min. 8 characters"
                        value={regForm.password}
                        onChange={e => setRegForm(p => ({ ...p, password: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="reg-confirm">Confirm password</label>
                      <input
                        id="reg-confirm"
                        className="field-input"
                        type="password"
                        placeholder="Repeat password"
                        value={regForm.confirmPassword}
                        onChange={e => setRegForm(p => ({ ...p, confirmPassword: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '0.8rem' }}>
                  {loading ? 'Creating account...' : <>Create Account <ArrowRight size={16} /></>}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
