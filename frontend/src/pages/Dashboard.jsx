import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAgentStatus } from '../context/AgentStatusContext';

/* Stat card */
const StatCard = ({ label, value, color, icon, sub }) => (
  <div style={{
    background: 'var(--bg-card)',
    border: `1px solid ${color}33`,
    borderRadius: 'var(--radius-lg)',
    padding: '1.25rem',
    position: 'relative',
    overflow: 'hidden',
  }}>
    <div style={{
      position: 'absolute', top: 0, right: 0,
      width: 80, height: 80,
      background: `radial-gradient(circle at top right, ${color}18, transparent)`,
    }} />
    <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{icon}</div>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
      {label}
    </div>
    <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 700, color, lineHeight: 1 }}>
      {value}
    </div>
    {sub && <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>{sub}</div>}
  </div>
);

/* Agent pill */
const AgentPill = ({ name, status, color }) => {
  const statusColor = {
    idle: 'var(--text-muted)',
    running: color,
    done: 'var(--teal)',
    error: 'var(--red)',
  }[status] ?? 'var(--text-muted)';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0.6rem 0.9rem',
      background: 'var(--bg-secondary)',
      borderRadius: 'var(--radius)',
      border: '1px solid var(--border)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          background: statusColor,
          boxShadow: status === 'running' ? `0 0 8px ${statusColor}` : 'none',
          animation: status === 'running' ? 'glowPulse 1.2s infinite' : 'none',
        }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{name}</span>
      </div>
      <span style={{ fontSize: '0.7rem', color: statusColor, fontFamily: 'var(--font-mono)' }}>{status}</span>
    </div>
  );
};

export default function Dashboard() {
  const { user, api } = useAuth();
  const { agentStatus, logs } = useAgentStatus();
  const [stats, setStats] = useState({ itineraries: 0, fastPasses: 0, journeysCompleted: 0 });
  const [recentItineraries, setRecentItineraries] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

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
        // fallback to demo data
        setStats({ itineraries: 3, fastPasses: 2, journeysCompleted: 1 });
        setRecentItineraries([
          { _id: '1', hospitalName: 'AIIMS Mumbai', date: '2024-03-14', status: 'active', transport: 'Train' },
          { _id: '2', hospitalName: 'KEM Hospital', date: '2024-03-10', status: 'completed', transport: 'Bus' },
        ]);
      } finally {
        setLoadingData(false);
      }
    };
    load();
  }, [api]);

  const agentConfig = [
    { key: 'triage',        label: 'Triage Agent',        color: 'var(--red)' },
    { key: 'travel',        label: 'Travel Agent',         color: 'var(--amber)' },
    { key: 'accommodation', label: 'Accommodation Agent',  color: 'var(--purple)' },
    { key: 'scam_detector', label: 'Scam Detector',        color: 'var(--teal)' },
    { key: 'security',      label: 'Security Service',     color: 'var(--blue)' },
  ];

  return (
    <>
      <style>{`
        .dash-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 2rem; }
        .dash-lower { display: grid; grid-template-columns: 1fr 320px; gap: 1.5rem; }
        @media (max-width: 1100px) { .dash-lower { grid-template-columns: 1fr; } }
        @media (max-width: 768px) { .dash-grid { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 480px) { .dash-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div style={{ padding: 'clamp(1rem, 3vw, 2rem)', maxWidth: 1400, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
            Patient Portal
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.4rem, 2.5vw, 2rem)', fontWeight: 700 }}>
            Good morning, <span style={{ color: 'var(--teal)' }}>{user?.firstName}</span> 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.3rem' }}>
            Here's your healthcare journey overview
          </p>
        </div>

        {/* Stat cards */}
        <div className="dash-grid">
          <StatCard label="Itineraries" value={stats.itineraries} color="var(--teal)" icon="◎" sub="Total planned" />
          <StatCard label="Fast Passes" value={stats.fastPasses} color="var(--amber)" icon="⬢" sub="QR tokens issued" />
          <StatCard label="Completed" value={stats.journeysCompleted} color="var(--purple)" icon="✓" sub="Journeys done" />
        </div>

        {/* Lower section */}
        <div className="dash-lower">
          {/* Recent Itineraries */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700 }}>Recent Itineraries</h2>
              <Link to="/itineraries" style={{ color: 'var(--teal)', fontSize: '0.8rem', textDecoration: 'none', fontFamily: 'var(--font-mono)' }}>View all →</Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {loadingData ? (
                [1,2,3].map(i => (
                  <div key={i} style={{ height: 72, background: 'var(--bg-card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', animation: 'glowPulse 1.5s infinite' }} />
                ))
              ) : recentItineraries.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                  No itineraries yet.{' '}
                  <Link to="/journey" style={{ color: 'var(--teal)', textDecoration: 'none' }}>Plan your first journey →</Link>
                </div>
              ) : recentItineraries.map(it => (
                <div key={it._id} style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{it.hospitalName}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{it.transport}</span>
                      {' · '}
                      {new Date(it.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <span style={{
                    padding: '0.2rem 0.65rem',
                    borderRadius: 20,
                    fontSize: '0.7rem',
                    fontFamily: 'var(--font-mono)',
                    textTransform: 'uppercase',
                    background: it.status === 'active' ? 'var(--teal-glow)' : 'var(--bg-secondary)',
                    color: it.status === 'active' ? 'var(--teal)' : 'var(--text-muted)',
                    border: `1px solid ${it.status === 'active' ? 'var(--teal-dim)' : 'var(--border)'}`,
                  }}>
                    {it.status}
                  </span>
                </div>
              ))}
            </div>

            {/* Quick actions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1.5rem' }}>
              <Link to="/journey" style={{
                padding: '1rem',
                background: 'var(--teal-glow)',
                border: '1px solid var(--teal-dim)',
                borderRadius: 'var(--radius-lg)',
                textDecoration: 'none',
                color: 'var(--teal)',
                textAlign: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.85rem',
                transition: 'background 0.15s',
              }}>
                ◎ Plan New Journey
              </Link>
              <Link to="/hospital-entry" style={{
                padding: '1rem',
                background: 'var(--amber-glow)',
                border: '1px solid var(--amber-dim)',
                borderRadius: 'var(--radius-lg)',
                textDecoration: 'none',
                color: 'var(--amber)',
                textAlign: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.85rem',
              }}>
                ⬢ Get Fast Pass
              </Link>
            </div>
          </div>

          {/* Right panel: Agent status + Logs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Agent Status */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, marginBottom: '1rem' }}>
                Agent Status
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {agentConfig.map(a => (
                  <AgentPill key={a.key} name={a.label} status={agentStatus[a.key]} color={a.color} />
                ))}
              </div>
            </div>

            {/* Live logs */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', flex: 1 }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                Live Feed
              </h3>
              <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {logs.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                    // Waiting for agent activity...
                  </div>
                ) : logs.slice(0, 10).map((log, i) => (
                  <div key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                    {' '}
                    <span style={{ color: 'var(--teal)' }}>[{log.agent}]</span>
                    {' '}{log.message}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
