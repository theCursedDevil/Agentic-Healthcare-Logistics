import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Route,
  QrCode,
  CheckCircle2,
  ArrowRight,
  Train,
  Bus,
  Plus,
  Sparkles,
  ShieldCheck,
  ScanLine,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAgentStatus } from '../context/AgentStatusContext';
import OfflineBanner from '../components/OfflineBanner';

const STATUS_STYLE = {
  active:    { label: 'Active',    color: 'var(--teal-hover)', bg: 'var(--teal-glow)',   border: 'var(--teal-border)' },
  pending:   { label: 'Pending',   color: 'var(--amber)',      bg: 'var(--amber-glow)',  border: 'var(--amber-border)' },
  completed: { label: 'Completed', color: 'var(--text-secondary)', bg: 'var(--bg-subtle)', border: 'var(--border)' },
  cancelled: { label: 'Cancelled', color: 'var(--red)',        bg: 'var(--red-glow)',    border: 'var(--red-border)' },
};

const AGENT_STATUS_META = {
  idle:    { label: 'Ready',   dot: '#94A3B8', text: 'var(--text-muted)' },
  running: { label: 'Working', dot: 'var(--teal)', text: 'var(--teal-hover)' },
  done:    { label: 'Done',    dot: 'var(--teal)', text: 'var(--teal-hover)' },
  error:   { label: 'Alert',   dot: 'var(--red)', text: 'var(--red)' },
};

const StatCard = ({ label, value, color, bg, icon: Icon, sub }) => (
  <div className="card" style={{ padding: '1.25rem 1.35rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
    <div>
      <div style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
        {label}
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.85rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.1 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>{sub}</div>}
    </div>
    <div style={{
      width: 44, height: 44, borderRadius: 12,
      background: bg, color,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
    }}>
      <Icon size={21} />
    </div>
  </div>
);

export default function Dashboard() {
  const { user, api } = useAuth();
  const { agentStatus } = useAgentStatus();
  const [stats, setStats] = useState({ itineraries: 0, fastPasses: 0, journeysCompleted: 0 });
  const [recentItineraries, setRecentItineraries] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, itinRes] = await Promise.all([
          api.get('/patients/stats'),
          api.get('/itineraries?limit=3'),
        ]);
        setStats(statsRes.data);
        setRecentItineraries(itinRes.data.itineraries ?? []);
      } catch {
        setIsDemo(true);
        setStats({ itineraries: 3, fastPasses: 2, journeysCompleted: 1 });
        setRecentItineraries([
          { _id: '1', hospitalName: 'AIIMS Mumbai', date: '2026-05-14', status: 'active', transport: 'Train' },
          { _id: '2', hospitalName: 'KEM Hospital', date: '2026-04-28', status: 'completed', transport: 'Bus' },
        ]);
      } finally {
        setLoadingData(false);
      }
    };
    load();
  }, [api]);

  const assistants = [
    { key: 'triage',        label: 'Symptom Triage' },
    { key: 'travel',        label: 'Route Finder' },
    { key: 'scam_detector', label: 'Fare Protection' },
    { key: 'accommodation', label: 'Stay Finder' },
    { key: 'security',      label: 'Fast Pass Security' },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <style>{`
        .dash-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: 1.75rem;
        }
        .dash-main {
          display: grid;
          grid-template-columns: 1.55fr 1fr;
          gap: 1.5rem;
          align-items: start;
        }
        .dash-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.9rem;
          margin-top: 1rem;
        }
        @media (max-width: 1024px) {
          .dash-main { grid-template-columns: 1fr; }
        }
        @media (max-width: 720px) {
          .dash-stats { grid-template-columns: 1fr; }
          .dash-actions { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="page-shell fade-in-up">
        {/* Header */}
        <div className="page-header">
          <div>
            <div className="page-eyebrow">Patient Overview</div>
            <h1 className="page-title">
              {greeting}, {user?.firstName || 'Patient'}
            </h1>
            <p className="page-subtitle">
              Track your upcoming hospital trips, stays, and digital entry passes.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {(user?.role === 'doctor' || user?.role === 'admin') && (
              <Link to="/scanner" className="btn btn-secondary">
                <ScanLine size={17} /> Gate Scanner
              </Link>
            )}
            <Link to="/journey" className="btn btn-primary">
              <Plus size={17} /> Plan New Journey
            </Link>
          </div>
        </div>

        {isDemo && <OfflineBanner />}

        {/* Stat Cards */}
        <div className="dash-stats">
          <StatCard
            label="Planned Trips"
            value={stats.itineraries}
            color="var(--teal)"
            bg="var(--teal-glow)"
            icon={Route}
            sub="Total itineraries"
          />
          <StatCard
            label="Fast Passes"
            value={stats.fastPasses}
            color="var(--purple)"
            bg="var(--purple-glow)"
            icon={QrCode}
            sub="Active hospital QR passes"
          />
          <StatCard
            label="Completed Visits"
            value={stats.journeysCompleted}
            color="var(--blue)"
            bg="var(--blue-glow)"
            icon={CheckCircle2}
            sub="Successful check-ins"
          />
        </div>

        {/* Main Grid */}
        <div className="dash-main">
          {/* Left: Trips + Quick Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="card" style={{ padding: '1.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700 }}>
                  Recent Journeys
                </h2>
                <Link to="/itineraries" style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                  color: 'var(--teal)', fontSize: '0.84rem', fontWeight: 600, textDecoration: 'none',
                }}>
                  View all <ArrowRight size={15} />
                </Link>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {loadingData ? (
                  [1, 2].map(i => (
                    <div key={i} style={{
                      height: 68, background: 'var(--bg-subtle)',
                      borderRadius: 'var(--radius)', animation: 'glowPulse 1.5s infinite',
                    }} />
                  ))
                ) : recentItineraries.length === 0 ? (
                  <div style={{
                    padding: '2rem 1rem', textAlign: 'center',
                    background: 'var(--bg-primary)', borderRadius: 'var(--radius)',
                    border: '1px dashed var(--border-bright)', color: 'var(--text-secondary)', fontSize: '0.9rem',
                  }}>
                    No journeys planned yet.{' '}
                    <Link to="/journey" style={{ color: 'var(--teal)', fontWeight: 600, textDecoration: 'none' }}>
                      Start your first plan
                    </Link>
                  </div>
                ) : recentItineraries.map(it => {
                  const st = STATUS_STYLE[it.status] || STATUS_STYLE.pending;
                  const transportType = typeof it.transport === 'object'
                    ? (it.transport?.type || it.transport?.name || '')
                    : (it.transport || '');
                  const TransportIcon = transportType.toLowerCase().includes('bus') ? Bus : Train;
                  return (
                    <div key={it._id} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
                      padding: '0.95rem 1.05rem',
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                        <div style={{
                          width: 38, height: 38, borderRadius: 10,
                          background: '#FFFFFF', border: '1px solid var(--border)',
                          color: 'var(--text-secondary)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}>
                          <TransportIcon size={18} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                            {it.hospitalName}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>
                            {typeof it.transport === 'object' ? it.transport?.name : it.transport} · {new Date(it.date || it.appointmentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </div>
                        </div>
                      </div>
                      <span style={{
                        padding: '0.25rem 0.7rem',
                        borderRadius: 999,
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        background: st.bg,
                        color: st.color,
                        border: `1px solid ${st.border}`,
                        flexShrink: 0,
                      }}>
                        {st.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="dash-actions">
                <Link to="/journey" className="card-interactive" style={{
                  padding: '1rem 1.1rem', textDecoration: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 10,
                      background: 'var(--teal-glow)', color: 'var(--teal)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Sparkles size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Plan a Trip</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Voice or form wizard</div>
                    </div>
                  </div>
                  <ArrowRight size={16} color="var(--text-muted)" />
                </Link>

                <Link to="/hospital-entry" className="card-interactive" style={{
                  padding: '1rem 1.1rem', textDecoration: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 10,
                      background: 'var(--purple-glow)', color: 'var(--purple)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <QrCode size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Open Fast Pass</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Show QR at hospital gate</div>
                    </div>
                  </div>
                  <ArrowRight size={16} color="var(--text-muted)" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Care Assistants Summary */}
          <div className="card" style={{ padding: '1.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700 }}>
                Care Assistants
              </h2>
              <Link to="/agents" style={{ color: 'var(--teal)', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'none' }}>
                Details
              </Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {assistants.map(a => {
                const status = agentStatus[a.key] ?? 'idle';
                const meta = AGENT_STATUS_META[status] || AGENT_STATUS_META.idle;
                return (
                  <div key={a.key} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    background: 'var(--bg-primary)',
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--border-subtle)',
                  }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)' }}>{a.label}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem', fontWeight: 600, color: meta.text }}>
                      <span style={{
                        width: 7, height: 7, borderRadius: '50%', background: meta.dot,
                        animation: status === 'running' ? 'glowPulse 1.2s infinite' : 'none',
                      }} />
                      {meta.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div style={{
              marginTop: '1rem', padding: '0.8rem 0.9rem',
              background: 'var(--teal-glow)', border: '1px solid var(--teal-border)',
              borderRadius: 'var(--radius)', display: 'flex', alignItems: 'center', gap: '0.6rem',
              fontSize: '0.78rem', color: 'var(--teal-hover)', fontWeight: 500,
            }}>
              <ShieldCheck size={16} style={{ flexShrink: 0 }} />
              <span>All routes checked for fair fares & verified stays.</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
