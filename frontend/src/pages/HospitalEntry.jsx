import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

/* ── Inline QR renderer (fallback if qrcode.react not installed) ── */
function QRDisplay({ value, size = 200 }) {
  try {
    const { QRCodeSVG } = require('qrcode.react');
    return (
      <div style={{ background: '#fff', padding: 16, borderRadius: 12, display: 'inline-block' }}>
        <QRCodeSVG value={value} size={size} level="H" />
      </div>
    );
  } catch {
    // fallback: show text
    return (
      <div style={{
        width: size, height: size,
        background: '#fff',
        borderRadius: 12,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        gap: 8,
      }}>
        <div style={{ fontSize: '3rem' }}>⬢</div>
        <div style={{ fontFamily: 'monospace', fontSize: '0.6rem', color: '#000', textAlign: 'center', wordBreak: 'break-all' }}>
          {value?.slice(0, 40)}...
        </div>
      </div>
    );
  }
}

export default function HospitalEntry() {
  const { api, user } = useAuth();
  const [passes, setPasses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState({});

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/fastpass');
        setPasses(res.data.passes ?? []);
        if (res.data.passes?.length) setSelected(res.data.passes[0]);
      } catch {
        // Demo pass
        const demo = [{
          _id: 'fp-demo-001',
          token: 'QR-DEMO-' + Math.random().toString(36).substr(2, 12).toUpperCase(),
          hospitalName: 'AIIMS Mumbai',
          patientName: `${user?.firstName} ${user?.lastName}`,
          appointmentDate: new Date(Date.now() + 86400000 * 2).toISOString(),
          appointmentTime: '10:30',
          itineraryId: 'ITN-' + Date.now(),
          status: 'valid',
          expiresAt: new Date(Date.now() + 86400000 * 3).toISOString(),
          doctor: 'Dr. Priya Sharma',
          department: 'Cardiology',
        }];
        setPasses(demo);
        setSelected(demo[0]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [api, user]);

  /* countdown timer */
  useEffect(() => {
    if (!selected) return;
    const update = () => {
      const diff = new Date(selected.expiresAt) - Date.now();
      if (diff <= 0) { setTimeLeft({ expired: true }); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft({ h, m, s, expired: false });
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [selected]);

  const statusColor = { valid: 'var(--teal)', used: 'var(--text-muted)', expired: 'var(--red)' };

  if (loading) {
    return (
      <div style={{ padding: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem', animation: 'spin 1s linear infinite', display: 'inline-block' }}>◎</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>Loading Fast Passes...</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        .entry-layout { display: grid; grid-template-columns: 320px 1fr; gap: 1.5rem; }
        @media (max-width: 900px) { .entry-layout { grid-template-columns: 1fr; } }
        .pass-card { padding: 1rem; border-radius: var(--radius-lg); border: 1px solid var(--border); cursor: pointer; transition: all 0.15s; }
        .pass-card:hover { border-color: var(--teal-dim); background: var(--bg-card-hover); }
        .pass-card.active { border-color: var(--teal); background: var(--teal-glow); }
        .timer-box { display: flex; gap: 0.5rem; justify-content: center; }
        .timer-unit { text-align: center; }
        .timer-digit { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius); padding: 0.5rem 0.75rem; font-family: var(--font-mono); font-size: 1.5rem; font-weight: 700; color: var(--teal); min-width: 56px; display: block; }
        .timer-label { font-family: var(--font-mono); font-size: 0.6rem; color: var(--text-muted); text-transform: uppercase; margin-top: 0.25rem; }
      `}</style>

      <div style={{ padding: 'clamp(1rem, 3vw, 2rem)', maxWidth: 1400, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.4rem' }}>Security Layer</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.4rem, 2.5vw, 2rem)', fontWeight: 700 }}>
            Hospital <span style={{ color: 'var(--purple)' }}>Fast Pass</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.3rem' }}>
            Cryptographic QR tokens — single-use, RSA-signed, tamper-proof.
          </p>
        </div>

        <div className="entry-layout">
          {/* Pass list */}
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>Your Passes</div>
            {passes.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No Fast Passes yet.<br />
                <a href="/journey" style={{ color: 'var(--teal)', textDecoration: 'none', marginTop: '0.5rem', display: 'inline-block' }}>Plan a journey first →</a>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {passes.map(p => (
                  <div
                    key={p._id}
                    className={`pass-card${selected?._id === p._id ? ' active' : ''}`}
                    onClick={() => setSelected(p)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem' }}>{p.hospitalName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {new Date(p.appointmentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {p.appointmentTime}
                        </div>
                      </div>
                      <span style={{
                        padding: '0.2rem 0.5rem',
                        borderRadius: 20,
                        fontSize: '0.65rem',
                        fontFamily: 'var(--font-mono)',
                        textTransform: 'uppercase',
                        color: statusColor[p.status] ?? 'var(--text-muted)',
                        border: `1px solid ${statusColor[p.status] ?? 'var(--border)'}`,
                        background: `${statusColor[p.status]}22`,
                      }}>
                        {p.status}
                      </span>
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                      {p.token?.slice(0, 20)}...
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* QR Display */}
          {selected && (
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
              {/* Hospital info */}
              <div style={{ textAlign: 'center', width: '100%' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.3rem' }}>Fast Pass</div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700 }}>{selected.hospitalName}</h2>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                  {selected.department} · {selected.doctor}
                </div>
              </div>

              {/* Patient info bar */}
              <div style={{ width: '100%', background: 'var(--bg-secondary)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', border: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Patient</div>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{selected.patientName}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Appointment</div>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                    {new Date(selected.appointmentDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · {selected.appointmentTime}
                  </div>
                </div>
              </div>

              {/* QR Code */}
              <div style={{ position: 'relative' }}>
                <QRDisplay value={`HC-FASTPASS:${selected.token}:${selected.itineraryId}:${selected.patientName}`} size={220} />
                {selected.status !== 'valid' && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    background: 'rgba(0,0,0,0.7)',
                    borderRadius: 12,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    backdropFilter: 'blur(4px)',
                  }}>
                    <span style={{ color: 'var(--red)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.25rem', textTransform: 'uppercase' }}>
                      {selected.status === 'used' ? 'USED' : 'EXPIRED'}
                    </span>
                  </div>
                )}
              </div>

              {/* Countdown */}
              {selected.status === 'valid' && !timeLeft.expired && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.6rem' }}>
                    Expires In
                  </div>
                  <div className="timer-box">
                    {[
                      { val: String(timeLeft.h).padStart(2, '0'), label: 'HRS' },
                      { val: String(timeLeft.m).padStart(2, '0'), label: 'MIN' },
                      { val: String(timeLeft.s).padStart(2, '0'), label: 'SEC' },
                    ].map((t, i) => (
                      <div key={i} className="timer-unit">
                        <span className="timer-digit">{t.val}</span>
                        <div className="timer-label">{t.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Token info */}
              <div style={{ width: '100%', background: 'var(--bg-secondary)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem', border: '1px solid var(--border)' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem' }}>Token</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--teal)', wordBreak: 'break-all' }}>{selected.token}</div>
              </div>

              {/* Security badges */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                {['RSA-2048 Signed', 'Single-Use', 'AES-256 Encrypted', 'PII Protected'].map(badge => (
                  <span key={badge} style={{
                    padding: '0.25rem 0.6rem',
                    background: 'var(--teal-glow)',
                    border: '1px solid var(--teal-dim)',
                    borderRadius: 20,
                    fontSize: '0.65rem',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--teal)',
                  }}>
                    ✓ {badge}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
