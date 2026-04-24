import React from 'react';
import { useAgentStatus } from '../context/AgentStatusContext';

const AGENT_INFO = [
  { key: 'triage',        label: 'Triage Agent',        color: 'var(--red)',    desc: 'Handles symptom screening and EMR analysis' },
  { key: 'travel',        label: 'Travel Agent',         color: 'var(--amber)',  desc: 'Queries train/bus APIs, cross-refs Neo4j station graph' },
  { key: 'accommodation', label: 'Accommodation Agent',  color: 'var(--purple)', desc: 'Finds verified Dharamshalas/guest houses near hospitals' },
  { key: 'scam_detector', label: 'Scam Detector',        color: 'var(--teal)',   desc: 'Compares fares against standard rate maps data' },
  { key: 'security',      label: 'Security Service',     color: 'var(--blue)',   desc: 'Aadhaar/Aadhar identity check, RSA token signing' },
];

export default function AgentMonitor() {
  const { agentStatus, logs } = useAgentStatus();

  return (
    <>
      <style>{`
        .agents-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 1rem; }
      `}</style>
      <div style={{ padding: 'clamp(1rem, 3vw, 2rem)', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.4rem' }}>LangGraph Nodes</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.4rem, 2.5vw, 2rem)', fontWeight: 700 }}>
            Agent <span style={{ color: 'var(--red)' }}>Monitor</span>
          </h1>
        </div>

        <div className="agents-grid" style={{ marginBottom: '2rem' }}>
          {AGENT_INFO.map(a => {
            const status = agentStatus[a.key] ?? 'idle';
            return (
              <div key={a.key} style={{ background: 'var(--bg-card)', border: `1px solid ${status === 'idle' ? 'var(--border)' : a.color}55`, borderRadius: 'var(--radius-lg)', padding: '1.25rem', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: -20, right: -20, width: 80, height: 80, borderRadius: '50%', background: `${a.color}12` }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: status === 'idle' ? 'var(--text-muted)' : a.color, boxShadow: status !== 'idle' ? `0 0 10px ${a.color}` : 'none', animation: status === 'running' ? 'glowPulse 1s infinite' : 'none' }} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', textTransform: 'uppercase', color: status === 'idle' ? 'var(--text-muted)' : a.color }}>{status}</span>
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.3rem', color: a.color }}>{a.label}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{a.desc}</div>
              </div>
            );
          })}
        </div>

        {/* Live log */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '1rem' }}>Event Log</h3>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {logs.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>// No agent activity yet...</div>
            ) : logs.map((l, i) => (
              <div key={i} style={{ color: 'var(--text-secondary)' }}>
                <span style={{ color: 'var(--text-muted)' }}>[{new Date(l.timestamp).toLocaleTimeString()}]</span>{' '}
                <span style={{ color: 'var(--teal)' }}>{l.agent}</span>{' '}{l.message}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
