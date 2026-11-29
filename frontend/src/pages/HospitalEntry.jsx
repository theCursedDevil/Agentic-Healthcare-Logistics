import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { QrCode, ShieldCheck, Clock, ArrowRight, Navigation, ExternalLink, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import OfflineBanner from '../components/OfflineBanner';
import RouteMap from '../components/RouteMap';

function QRDisplay({ value, size = 210 }) {
  try {
    const { QRCodeSVG } = require('qrcode.react');
    return (
      <div style={{
        background: '#FFFFFF',
        padding: 16,
        borderRadius: 16,
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-xs)',
        display: 'inline-block',
      }}>
        <QRCodeSVG value={value} size={size} level="H" />
      </div>
    );
  } catch {
    return (
      <div style={{
        width: size, height: size,
        background: '#FFFFFF', borderRadius: 16, border: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: 16, gap: 8,
      }}>
        <QrCode size={40} color="var(--teal)" />
        <div className="mono" style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textAlign: 'center', wordBreak: 'break-all' }}>
          {value?.slice(0, 36)}
        </div>
      </div>
    );
  }
}

const STATUS_BADGE = {
  valid:   { label: 'Valid',   color: 'var(--teal-hover)', bg: 'var(--teal-glow)', border: 'var(--teal-border)' },
  used:    { label: 'Used',    color: 'var(--text-secondary)', bg: 'var(--bg-subtle)', border: 'var(--border)' },
  expired: { label: 'Expired', color: 'var(--red)', bg: 'var(--red-glow)', border: 'var(--red-border)' },
  revoked: { label: 'Revoked', color: 'var(--red)', bg: 'var(--red-glow)', border: 'var(--red-border)' },
};

export default function HospitalEntry() {
  const { api, user } = useAuth();
  const [passes, setPasses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [timeLeft, setTimeLeft] = useState({});
  const [showMap, setShowMap] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const autoRegenAttemptedRef = useRef(new Set());

  const handleRegeneratePass = useCallback(async (targetPass, silent = false) => {
    if (!targetPass) return;
    setRegenerating(true);
    try {
      let freshPass;
      if (isDemo) {
        freshPass = {
          ...targetPass,
          _id: 'fp-demo-' + Date.now(),
          token: 'QR-DEMO-' + Math.random().toString(36).slice(2, 14).toUpperCase(),
          status: 'valid',
          expiresAt: new Date(Date.now() + 86400000 * 3).toISOString(),
        };
      } else {
        const res = await api.post(`/fastpass/${targetPass._id}/regenerate`);
        freshPass = res.data.fastPass;
      }
      if (freshPass) {
        setPasses(prev => [freshPass, ...prev.filter(p => p._id !== targetPass._id && p._id !== freshPass._id)]);
        setSelected(freshPass);
        if (!silent) toast.success('Fast Pass regenerated for your active trip.');
      }
    } catch (err) {
      if (!silent) {
        toast.error(err.response?.data?.message || 'Unable to regenerate Fast Pass.');
      }
    } finally {
      setRegenerating(false);
    }
  }, [api, isDemo]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/fastpass');
        const list = res.data.passes ?? [];
        setPasses(list);
        if (list.length) setSelected(list[0]);
      } catch {
        setIsDemo(true);
        const demo = [{
          _id: 'fp-demo-001',
          token: 'QR-DEMO-' + Math.random().toString(36).slice(2, 14).toUpperCase(),
          hospitalName: 'AIIMS Mumbai',
          patientName: `${user?.firstName || 'Demo'} ${user?.lastName || 'Patient'}`,
          appointmentDate: new Date(Date.now() + 86400000 * 2).toISOString(),
          appointmentTime: '10:30 AM',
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

  useEffect(() => {
    if (!selected) return;
    const update = () => {
      const diff = new Date(selected.expiresAt) - Date.now();
      if (diff <= 0) {
        setTimeLeft({ expired: true });
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft({ h, m, s, expired: false });
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [selected]);

  useEffect(() => {
    if (!selected) return;
    const isTripActive = ['active', 'pending'].includes(selected.tripStatus);
    const needsRegen = isTripActive && (selected.status === 'expired' || (selected.status === 'valid' && timeLeft.expired));
    if (needsRegen && !regenerating && !autoRegenAttemptedRef.current.has(selected._id)) {
      autoRegenAttemptedRef.current.add(selected._id);
      handleRegeneratePass(selected, false);
    }
  }, [selected, timeLeft.expired, regenerating, handleRegeneratePass]);

  if (loading) {
    return (
      <div className="page-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          <div style={{
            width: 34, height: 34, margin: '0 auto 0.75rem',
            border: '3px solid var(--border)', borderTopColor: 'var(--teal)',
            borderRadius: '50%', animation: 'spin 0.85s linear infinite',
          }} />
          <div style={{ fontSize: '0.88rem' }}>Loading your Fast Passes…</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        .entry-layout {
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: 1.5rem;
          align-items: start;
        }
        .pass-list-item {
          width: 100%;
          text-align: left;
          padding: 1rem;
          border-radius: var(--radius-lg);
          border: 1.5px solid var(--border);
          background: #FFFFFF;
          cursor: pointer;
          transition: border-color 0.15s ease, background-color 0.15s ease;
        }
        .pass-list-item:hover {
          border-color: var(--border-bright);
        }
        .pass-list-item.active {
          border-color: var(--teal);
          background: var(--teal-glow);
        }
        .timer-digit {
          background: var(--bg-primary);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 0.45rem 0.75rem;
          font-family: var(--font-mono);
          font-size: 1.35rem;
          font-weight: 700;
          color: var(--text-primary);
          min-width: 56px;
          display: block;
        }
        @media (max-width: 900px) {
          .entry-layout { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="page-shell fade-in-up">
        <div className="page-header">
          <div>
            <div className="page-eyebrow">Digital Gate Pass</div>
            <h1 className="page-title">Hospital Fast Pass</h1>
            <p className="page-subtitle">
              Show this verified single-use QR pass at the hospital reception gate.
            </p>
          </div>
        </div>

        {isDemo && <OfflineBanner />}

        <div className="entry-layout">
          {/* Left: Pass Selector */}
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.7rem' }}>
              Your Passes ({passes.length})
            </div>
            {passes.length === 0 ? (
              <div className="card" style={{ padding: '2rem 1.25rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                No Fast Passes yet.
                <div style={{ marginTop: '0.75rem' }}>
                  <Link to="/journey" className="btn btn-primary" style={{ fontSize: '0.84rem' }}>
                    Plan a Journey <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {passes.map(p => {
                  const badge = STATUS_BADGE[p.status] || STATUS_BADGE.valid;
                  return (
                    <button
                      key={p._id}
                      type="button"
                      className={`pass-list-item${selected?._id === p._id ? ' active' : ''}`}
                      onClick={() => setSelected(p)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                            {p.hospitalName}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                            {new Date(p.appointmentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {p.appointmentTime}
                          </div>
                        </div>
                        <span style={{
                          padding: '0.2rem 0.6rem', borderRadius: 999,
                          fontSize: '0.72rem', fontWeight: 600,
                          color: badge.color, background: badge.bg, border: `1px solid ${badge.border}`,
                        }}>
                          {badge.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Digital Pass Card */}
          {selected && (
            <div className="card" style={{ overflow: 'hidden' }}>
              <div style={{
                background: 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
                color: '#FFFFFF',
                padding: '1.25rem 1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.88 }}>
                    Verified Hospital Entry
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, marginTop: '0.15rem' }}>
                    {selected.hospitalName}
                  </h2>
                  <div style={{ fontSize: '0.84rem', opacity: 0.92 }}>
                    {selected.department} · {selected.doctor}
                  </div>
                </div>
                <span style={{
                  padding: '0.3rem 0.75rem', borderRadius: 999,
                  background: 'rgba(255,255,255,0.18)', fontSize: '0.76rem', fontWeight: 600,
                  textTransform: 'uppercase',
                }}>
                  {selected.status}
                </span>
              </div>

              <div style={{ padding: 'clamp(1.25rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.35rem' }}>
                <div style={{
                  width: '100%',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: '0.85rem 1.1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Patient</div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{selected.patientName}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Appointment</div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                      {new Date(selected.appointmentDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · {selected.appointmentTime}
                    </div>
                  </div>
                </div>

                {/* QR */}
                <div style={{ position: 'relative' }}>
                  <QRDisplay
                    value={JSON.stringify({
                      token: selected.token,
                      signature: selected.signature || null,
                      itineraryId: selected.itineraryId,
                      hospital: selected.hospitalName,
                      patient: selected.patientName,
                      appointmentDate: selected.appointmentDate,
                    })}
                    size={210}
                  />
                  {selected.status !== 'valid' && (
                    <div style={{
                      position: 'absolute', inset: 0,
                      background: 'rgba(248, 250, 252, 0.85)',
                      borderRadius: 16,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      backdropFilter: 'blur(3px)',
                    }}>
                      <span style={{ color: 'var(--red)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem', textTransform: 'uppercase' }}>
                        {selected.status}
                      </span>
                    </div>
                  )}
                </div>

                {/* Countdown */}
                {selected.status === 'valid' && !timeLeft.expired && (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      <Clock size={14} /> Valid for
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                      {[
                        { val: String(timeLeft.h ?? 0).padStart(2, '0'), label: 'HRS' },
                        { val: String(timeLeft.m ?? 0).padStart(2, '0'), label: 'MIN' },
                        { val: String(timeLeft.s ?? 0).padStart(2, '0'), label: 'SEC' },
                      ].map(t => (
                        <div key={t.label} style={{ textAlign: 'center' }}>
                          <span className="timer-digit">{t.val}</span>
                          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.2rem', fontWeight: 600 }}>{t.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selected.status === 'revoked' && (
                  <div style={{
                    width: '100%', padding: '0.75rem 1rem', borderRadius: 'var(--radius)',
                    background: 'var(--red-glow)', border: '1px solid var(--red-border)',
                    color: 'var(--red)', fontSize: '0.82rem', fontWeight: 500, textAlign: 'center',
                  }}>
                    This Fast Pass was revoked because the associated trip was completed or cancelled.
                  </div>
                )}

                {(selected.status === 'expired' || (selected.status === 'valid' && timeLeft.expired)) &&
                  ['active', 'pending'].includes(selected.tripStatus) && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={regenerating}
                      onClick={() => handleRegeneratePass(selected)}
                    >
                      <RefreshCw size={15} style={regenerating ? { animation: 'spin 0.85s linear infinite' } : undefined} />
                      {regenerating ? 'Regenerating Pass…' : 'Regenerate Active Fast Pass'}
                    </button>
                )}

                <div style={{
                  width: '100%', background: 'var(--bg-primary)',
                  border: '1px solid var(--border)', borderRadius: 'var(--radius)',
                  padding: '0.75rem 1rem', textAlign: 'center',
                }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                    Pass Token
                  </div>
                  <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--teal-hover)', wordBreak: 'break-all' }}>
                    {selected.token}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                  {['RSA-2048 Verified', 'Single-Use', 'Encrypted PII'].map(badge => (
                    <span key={badge} style={{
                      display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                      padding: '0.25rem 0.65rem', borderRadius: 999,
                      background: 'var(--teal-glow)', border: '1px solid var(--teal-border)',
                      color: 'var(--teal-hover)', fontSize: '0.72rem', fontWeight: 600,
                    }}>
                      <ShieldCheck size={13} /> {badge}
                    </span>
                  ))}
                </div>

                {selected.hospitalName && (
                  <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setShowMap(v => !v)}
                        className="btn btn-secondary"
                        style={{ flex: 1 }}
                      >
                        <Navigation size={15} /> {showMap ? 'Hide Route Map' : `Show Map to ${selected.hospitalName}`}
                      </button>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selected.hospitalName)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary"
                        style={{ textDecoration: 'none' }}
                      >
                        Google Maps <ExternalLink size={14} />
                      </a>
                    </div>
                    {showMap && (
                      <RouteMap toLabel={selected.hospitalName} height={200} />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
