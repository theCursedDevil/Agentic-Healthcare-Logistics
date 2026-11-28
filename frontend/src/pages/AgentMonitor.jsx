import React from 'react';
import { Stethoscope, Train, Home, ShieldAlert, KeyRound } from 'lucide-react';
import { useAgentStatus } from '../context/AgentStatusContext';

const AGENT_INFO = [
  { key: 'triage',        label: 'Symptom Triage',     icon: Stethoscope, color: 'var(--red)',    bg: 'var(--red-glow)',    desc: 'Reviews symptoms and recommends the right hospital department.' },
  { key: 'travel',        label: 'Route Finder',       icon: Train,       color: 'var(--amber)',  bg: 'var(--amber-glow)',  desc: 'Finds train and bus connections from your village to the hospital.' },
  { key: 'accommodation', label: 'Stay Finder',        icon: Home,        color: 'var(--purple)', bg: 'var(--purple-glow)', desc: 'Locates free charitable Dharamshalas and verified guest houses.' },
  { key: 'scam_detector', label: 'Fare Protection',    icon: ShieldAlert, color: 'var(--teal)',   bg: 'var(--teal-glow)',   desc: 'Flags overpriced transport quotes above standard public rates.' },
  { key: 'security',      label: 'Fast Pass Security', icon: KeyRound,    color: 'var(--blue)',   bg: 'var(--blue-glow)',   desc: 'Verifies identity and generates your single-use RSA QR token.' },
];

const STATUS_STYLE = {
  idle:    { label: 'Ready',   color: 'var(--text-secondary)', bg: 'var(--bg-subtle)' },
  running: { label: 'Working', color: 'var(--teal-hover)',     bg: 'var(--teal-glow)' },
  done:    { label: 'Done',    color: 'var(--teal-hover)',     bg: 'var(--teal-glow)' },
  error:   { label: 'Error',   color: 'var(--red)',            bg: 'var(--red-glow)' },
};

export default function AgentMonitor() {
  const { agentStatus, logs } = useAgentStatus();

  return (
    <>
      <style>{`
        .agents-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: 1rem;
          margin-bottom: 1.5rem;
        }
      `}</style>

      <div className="page-shell fade-in-up">
        <div className="page-header">
          <div>
            <div className="page-eyebrow">Automation Status</div>
            <h1 className="page-title">Care Assistants</h1>
            <p className="page-subtitle">
              Real-time view of the AI assistants coordinating your journey.
            </p>
          </div>
        </div>

        <div className="agents-grid">
          {AGENT_INFO.map(({ key, label, icon: Icon, color, bg, desc }) => {
            const status = agentStatus[key] ?? 'idle';
            const st = STATUS_STYLE[status] || STATUS_STYLE.idle;
            return (
              <div key={key} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 10,
                    background: bg, color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Icon size={19} />
                  </div>
                  <span style={{
                    padding: '0.22rem 0.65rem', borderRadius: 999,
                    fontSize: '0.73rem', fontWeight: 600,
                    background: st.bg, color: st.color,
                  }}>
                    {st.label}
                  </span>
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  {label}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {desc}
                </div>
              </div>
            );
          })}
        </div>

        <div className="card" style={{ padding: '1.35rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem', fontWeight: 700, marginBottom: '0.9rem' }}>
            Recent Activity
          </h2>
          <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {logs.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                No activity recorded yet. Start planning a journey to see live updates here.
              </div>
            ) : logs.map((l, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '1rem',
                padding: '0.6rem 0.85rem',
                background: 'var(--bg-primary)',
                borderRadius: 'var(--radius)',
                fontSize: '0.82rem',
              }}>
                <div>
                  <span style={{ fontWeight: 600, color: 'var(--teal-hover)', marginRight: '0.5rem' }}>
                    {l.agent}
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>{l.message}</span>
                </div>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                  {new Date(l.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
