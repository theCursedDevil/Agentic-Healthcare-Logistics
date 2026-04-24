import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

/* ── tiny inline styles (no Tailwind dependency) ───────────────────────────── */
const S = {
  page: {
    minHeight: '100vh',
    background: 'var(--bg-primary)',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    fontFamily: 'var(--font-body)',
  },
  /* left hero panel */
  hero: {
    background: 'linear-gradient(145deg, #0a1a24 0%, #0d2035 60%, #091520 100%)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    padding: '3rem',
    position: 'relative',
    overflow: 'hidden',
    borderRight: '1px solid var(--border)',
  },
  heroBg: {
    position: 'absolute',
    inset: 0,
    background: `
      radial-gradient(circle at 20% 30%, rgba(0,229,160,0.08) 0%, transparent 50%),
      radial-gradient(circle at 80% 70%, rgba(74,158,255,0.06) 0%, transparent 50%)
    `,
    pointerEvents: 'none',
  },
  heroOrb: (x, y, color, size) => ({
    position: 'absolute',
    left: x, top: y,
    width: size, height: size,
    borderRadius: '50%',
    background: color,
    filter: 'blur(60px)',
    opacity: 0.25,
    pointerEvents: 'none',
  }),
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '3rem',
  },
  logoDot: {
    width: 36, height: 36,
    borderRadius: '50%',
    background: 'var(--teal)',
    boxShadow: '0 0 20px var(--teal)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 18,
  },
  logoText: {
    fontFamily: 'var(--font-display)',
    fontSize: '1rem',
    fontWeight: 700,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: 'var(--text-primary)',
  },
  heroHeading: {
    fontFamily: 'var(--font-display)',
    fontSize: 'clamp(2rem, 3.5vw, 3.2rem)',
    fontWeight: 800,
    lineHeight: 1.1,
    marginBottom: '1.5rem',
    letterSpacing: '-0.02em',
  },
  heroAccent: { color: 'var(--teal)' },
  heroSub: {
    color: 'var(--text-secondary)',
    fontSize: '1rem',
    lineHeight: 1.7,
    maxWidth: 420,
    marginBottom: '2.5rem',
  },
  featureList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  featureItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    color: 'var(--text-secondary)',
    fontSize: '0.875rem',
  },
  featureDot: (color) => ({
    width: 8, height: 8,
    borderRadius: '50%',
    background: color,
    flexShrink: 0,
    boxShadow: `0 0 8px ${color}`,
  }),
  /* right form panel */
  formPanel: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '3rem 2rem',
    background: 'var(--bg-secondary)',
  },
  formBox: {
    width: '100%',
    maxWidth: 440,
  },
  formTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.75rem',
    fontWeight: 700,
    marginBottom: '0.5rem',
    letterSpacing: '-0.01em',
  },
  formSub: {
    color: 'var(--text-secondary)',
    fontSize: '0.875rem',
    marginBottom: '2rem',
  },
  tabRow: {
    display: 'flex',
    background: 'var(--bg-card)',
    borderRadius: 'var(--radius)',
    padding: 4,
    marginBottom: '2rem',
    border: '1px solid var(--border)',
  },
  tab: (active) => ({
    flex: 1,
    padding: '0.5rem',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    fontFamily: 'var(--font-body)',
    fontSize: '0.875rem',
    fontWeight: 500,
    transition: 'all 0.2s',
    background: active ? 'var(--teal)' : 'transparent',
    color: active ? '#080d12' : 'var(--text-secondary)',
  }),
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  label: {
    display: 'block',
    fontSize: '0.75rem',
    fontFamily: 'var(--font-mono)',
    letterSpacing: '0.08em',
    color: 'var(--text-secondary)',
    marginBottom: '0.4rem',
    textTransform: 'uppercase',
  },
  input: {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    outline: 'none',
  },
  row2: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1rem',
  },
  roleSelect: {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    outline: 'none',
    cursor: 'pointer',
  },
  submitBtn: (loading) => ({
    width: '100%',
    padding: '0.875rem',
    background: loading ? 'var(--teal-dim)' : 'var(--teal)',
    border: 'none',
    borderRadius: 'var(--radius)',
    color: '#080d12',
    fontSize: '0.9rem',
    fontWeight: 700,
    fontFamily: 'var(--font-display)',
    letterSpacing: '0.05em',
    cursor: loading ? 'not-allowed' : 'pointer',
    transition: 'transform 0.15s, box-shadow 0.15s',
    boxShadow: loading ? 'none' : '0 4px 20px rgba(0,229,160,0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  }),
  divider: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    margin: '1.5rem 0',
    color: 'var(--text-muted)',
    fontSize: '0.75rem',
    fontFamily: 'var(--font-mono)',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    background: 'var(--border)',
  },
  errorBox: {
    background: 'var(--red-glow)',
    border: '1px solid var(--red-dim)',
    borderRadius: 'var(--radius)',
    padding: '0.75rem 1rem',
    color: 'var(--red)',
    fontSize: '0.85rem',
    marginBottom: '1rem',
    fontFamily: 'var(--font-mono)',
  },
  bottomText: {
    textAlign: 'center',
    marginTop: '1.5rem',
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
  },
  bottomLink: {
    color: 'var(--teal)',
    textDecoration: 'none',
    fontWeight: 600,
  },
};

/* ── component ─────────────────────────────────────────────────────────────── */
export default function LoginPage() {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  /* form states */
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    firstName: '', lastName: '',
    email: '', password: '', confirmPassword: '',
    role: 'patient', phone: '',
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!loginForm.email || !loginForm.password) {
      setError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    try {
      const user = await login(loginForm.email, loginForm.password);
      toast.success(`Welcome back, ${user.firstName}!`);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (regForm.password !== regForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (regForm.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      const user = await register(regForm);
      toast.success(`Account created! Welcome, ${user.firstName}!`);
      navigate('/onboarding');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { label: 'AI-powered patient journey planning', color: 'var(--teal)' },
    { label: 'Voice-first, zero-typing interface', color: 'var(--blue)' },
    { label: 'Cryptographic Fast Pass QR tokens', color: 'var(--amber)' },
    { label: 'Real-time scam & fare fraud detection', color: 'var(--red)' },
    { label: 'Multi-language support (Hindi, Marathi)', color: 'var(--purple)' },
  ];

  return (
    <>
      {/* Responsive styles injected via <style> */}
      <style>{`
        .login-page {
          min-height: 100vh;
          background: var(--bg-primary);
          display: grid;
          grid-template-columns: 1fr 1fr;
          font-family: var(--font-body);
        }
        @media (max-width: 768px) {
          .login-page { grid-template-columns: 1fr; }
          .login-hero { display: none !important; }
          .login-form-panel { padding: 2rem 1.25rem !important; }
        }
        @media (min-width: 769px) and (max-width: 1024px) {
          .login-hero { padding: 2rem !important; }
          .login-form-panel { padding: 2rem 1.5rem !important; }
        }
        .login-input:focus {
          border-color: var(--teal) !important;
          box-shadow: 0 0 0 3px var(--teal-glow) !important;
        }
        .submit-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 6px 28px rgba(0,229,160,0.4) !important;
        }
        .submit-btn:active:not(:disabled) {
          transform: translateY(0);
        }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
        @media (max-width: 400px) {
          .grid-2 { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="login-page">
        {/* ── Left Hero ────────────────────────────────── */}
        <div className="login-hero" style={S.hero}>
          <div style={S.heroBg} />
          <div style={S.heroOrb('-60px', '-60px', 'var(--teal)', '280px')} />
          <div style={S.heroOrb('auto', 'auto', 'var(--blue)', '200px')} />

          {/* Logo */}
          <div style={S.logo}>
            <div style={S.logoDot}>✚</div>
            <span style={S.logoText}>Agentic Healthcare</span>
          </div>

          {/* Heading */}
          <h1 style={S.heroHeading}>
            Zero-Middleman<br />
            <span style={S.heroAccent}>Care Coordination</span>
          </h1>
          <p style={S.heroSub}>
            An AI-powered logistics platform that helps rural patients navigate
            their entire healthcare journey — from village to hospital — automatically.
          </p>

          {/* Feature list */}
          <div style={S.featureList}>
            {features.map((f, i) => (
              <div key={i} style={S.featureItem}>
                <div style={S.featureDot(f.color)} />
                {f.label}
              </div>
            ))}
          </div>

          {/* Bottom tag */}
          <div style={{ marginTop: '3rem', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>
            MERN · LANGGRAPH · FASTAPI · DOCKER
          </div>
        </div>

        {/* ── Right Form Panel ─────────────────────────── */}
        <div className="login-form-panel" style={S.formPanel}>
          <div style={S.formBox}>
            <h2 style={S.formTitle}>
              {mode === 'login' ? 'Welcome back' : 'Create account'}
            </h2>
            <p style={S.formSub}>
              {mode === 'login'
                ? 'Sign in to access your patient dashboard'
                : 'Register to start your care journey'}
            </p>

            {/* Login / Register Tabs */}
            <div style={S.tabRow}>
              <button style={S.tab(mode === 'login')} onClick={() => { setMode('login'); setError(''); }}>
                Sign In
              </button>
              <button style={S.tab(mode === 'register')} onClick={() => { setMode('register'); setError(''); }}>
                Register
              </button>
            </div>

            {/* Error Box */}
            {error && <div style={S.errorBox}>⚠ {error}</div>}

            {/* ── Login Form ── */}
            {mode === 'login' && (
              <form onSubmit={handleLogin} noValidate>
                <div style={S.fieldGroup}>
                  <div>
                    <label style={S.label}>Email Address</label>
                    <input
                      className="login-input"
                      type="email"
                      placeholder="patient@example.com"
                      value={loginForm.email}
                      onChange={e => setLoginForm(p => ({ ...p, email: e.target.value }))}
                      style={S.input}
                      autoComplete="email"
                      required
                    />
                  </div>
                  <div>
                    <label style={S.label}>Password</label>
                    <input
                      className="login-input"
                      type="password"
                      placeholder="••••••••"
                      value={loginForm.password}
                      onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}
                      style={S.input}
                      autoComplete="current-password"
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.5rem' }}>
                  <a href="#" style={{ color: 'var(--teal)', fontSize: '0.8rem', textDecoration: 'none' }}>
                    Forgot password?
                  </a>
                </div>

                <button type="submit" className="submit-btn" disabled={loading} style={S.submitBtn(loading)}>
                  {loading ? (
                    <>
                      <span style={{ width: 16, height: 16, border: '2px solid #080d12', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                      Authenticating...
                    </>
                  ) : 'Sign In →'}
                </button>

                {/* Demo credentials hint */}
                <div style={{ ...S.divider }}>
                  <div style={S.dividerLine} /> DEMO <div style={S.dividerLine} />
                </div>
                <button
                  type="button"
                  onClick={() => setLoginForm({ email: 'demo@healthcare.in', password: 'Demo@1234' })}
                  style={{ ...S.submitBtn(false), background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', boxShadow: 'none' }}
                >
                  Fill Demo Credentials
                </button>
              </form>
            )}

            {/* ── Register Form ── */}
            {mode === 'register' && (
              <form onSubmit={handleRegister} noValidate>
                <div style={S.fieldGroup}>
                  <div className="grid-2">
                    <div>
                      <label style={S.label}>First Name</label>
                      <input
                        className="login-input"
                        type="text"
                        placeholder="Arjun"
                        value={regForm.firstName}
                        onChange={e => setRegForm(p => ({ ...p, firstName: e.target.value }))}
                        style={S.input}
                        required
                      />
                    </div>
                    <div>
                      <label style={S.label}>Last Name</label>
                      <input
                        className="login-input"
                        type="text"
                        placeholder="Sharma"
                        value={regForm.lastName}
                        onChange={e => setRegForm(p => ({ ...p, lastName: e.target.value }))}
                        style={S.input}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label style={S.label}>Email Address</label>
                    <input
                      className="login-input"
                      type="email"
                      placeholder="patient@example.com"
                      value={regForm.email}
                      onChange={e => setRegForm(p => ({ ...p, email: e.target.value }))}
                      style={S.input}
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div className="grid-2">
                    <div>
                      <label style={S.label}>Phone</label>
                      <input
                        className="login-input"
                        type="tel"
                        placeholder="+91 9876543210"
                        value={regForm.phone}
                        onChange={e => setRegForm(p => ({ ...p, phone: e.target.value }))}
                        style={S.input}
                      />
                    </div>
                    <div>
                      <label style={S.label}>Role</label>
                      <select
                        value={regForm.role}
                        onChange={e => setRegForm(p => ({ ...p, role: e.target.value }))}
                        style={S.roleSelect}
                      >
                        <option value="patient">Patient</option>
                        <option value="doctor">Doctor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid-2">
                    <div>
                      <label style={S.label}>Password</label>
                      <input
                        className="login-input"
                        type="password"
                        placeholder="Min. 8 characters"
                        value={regForm.password}
                        onChange={e => setRegForm(p => ({ ...p, password: e.target.value }))}
                        style={S.input}
                        required
                      />
                    </div>
                    <div>
                      <label style={S.label}>Confirm</label>
                      <input
                        className="login-input"
                        type="password"
                        placeholder="Repeat password"
                        value={regForm.confirmPassword}
                        onChange={e => setRegForm(p => ({ ...p, confirmPassword: e.target.value }))}
                        style={S.input}
                        required
                      />
                    </div>
                  </div>
                </div>

                <button type="submit" className="submit-btn" disabled={loading} style={S.submitBtn(loading)}>
                  {loading ? (
                    <>
                      <span style={{ width: 16, height: 16, border: '2px solid #080d12', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                      Creating account...
                    </>
                  ) : 'Create Account →'}
                </button>
              </form>
            )}

            <p style={S.bottomText}>
              By continuing, you agree to our{' '}
              <a href="#" style={S.bottomLink}>Terms</a> &{' '}
              <a href="#" style={S.bottomLink}>Privacy Policy</a>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
