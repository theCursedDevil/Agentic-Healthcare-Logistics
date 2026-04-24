import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const STATUS_COLOR = {
  active: 'var(--teal)',
  completed: 'var(--text-muted)',
  cancelled: 'var(--red)',
  pending: 'var(--amber)',
};

export default function Itineraries() {
  const { api } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.get('/itineraries')
      .then(r => setItems(r.data.itineraries ?? []))
      .catch(() => setItems([
        { _id: '1', hospitalName: 'AIIMS Mumbai', fromVillage: 'Malegaon', appointmentDate: '2024-03-20', status: 'active', transport: 'Train', accommodation: 'Sai Seva Ashram', doctor: 'Dr. Priya Sharma', department: 'Cardiology', totalCost: 180 },
        { _id: '2', hospitalName: 'KEM Hospital', fromVillage: 'Dhule', appointmentDate: '2024-02-15', status: 'completed', transport: 'Bus', accommodation: 'Hospital Guest House', doctor: 'Dr. Rahul Mehta', department: 'Orthopedics', totalCost: 570 },
        { _id: '3', hospitalName: 'Nair Hospital', fromVillage: 'Nandurbar', appointmentDate: '2024-04-05', status: 'pending', transport: 'Train', accommodation: 'Shanti Niwas', doctor: 'Dr. Sunita Patil', department: 'Oncology', totalCost: 380 },
      ]))
      .finally(() => setLoading(false));
  }, [api]);

  const filtered = filter === 'all' ? items : items.filter(i => i.status === filter);

  return (
    <>
      <style>{`
        .itin-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1rem; }
        @media (max-width: 480px) { .itin-grid { grid-template-columns: 1fr; } }
      `}</style>
      <div style={{ padding: 'clamp(1rem, 3vw, 2rem)', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.4rem' }}>Patient Records</div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.4rem, 2.5vw, 2rem)', fontWeight: 700 }}>
              My <span style={{ color: 'var(--blue)' }}>Itineraries</span>
            </h1>
          </div>
          <Link to="/journey" style={{ padding: '0.6rem 1.25rem', background: 'var(--teal)', borderRadius: 'var(--radius)', color: '#080d12', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            + New Journey
          </Link>
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          {['all', 'active', 'pending', 'completed', 'cancelled'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: '0.4rem 0.9rem', borderRadius: 20, border: `1px solid ${filter === f ? 'var(--teal)' : 'var(--border)'}`, background: filter === f ? 'var(--teal-glow)' : 'transparent', color: filter === f ? 'var(--teal)' : 'var(--text-secondary)', fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'var(--font-body)', textTransform: 'capitalize' }}>
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="itin-grid">
            {[1,2,3].map(i => <div key={i} style={{ height: 180, background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', animation: 'glowPulse 1.5s infinite' }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
            No itineraries found.
          </div>
        ) : (
          <div className="itin-grid">
            {filtered.map(it => (
              <div key={it._id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, right: 0, width: 60, height: 60, background: `radial-gradient(circle, ${STATUS_COLOR[it.status]}18, transparent)` }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    {new Date(it.appointmentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <span style={{ padding: '0.15rem 0.5rem', borderRadius: 20, fontSize: '0.65rem', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', color: STATUS_COLOR[it.status], border: `1px solid ${STATUS_COLOR[it.status]}55`, background: `${STATUS_COLOR[it.status]}18` }}>
                    {it.status}
                  </span>
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.25rem' }}>{it.hospitalName}</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>{it.department} · {it.doctor}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem' }}>
                  <div><span style={{ color: 'var(--text-muted)' }}>From: </span>{it.fromVillage}</div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Via: </span>{it.transport}</div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Stay: </span>{it.accommodation?.slice(0, 14)}...</div>
                  <div><span style={{ color: 'var(--teal)', fontFamily: 'var(--font-mono)' }}>₹{it.totalCost}</span></div>
                </div>
                {it.status === 'active' && (
                  <Link to="/hospital-entry" style={{ display: 'block', marginTop: '1rem', padding: '0.5rem', textAlign: 'center', background: 'var(--teal-glow)', border: '1px solid var(--teal-dim)', borderRadius: 'var(--radius)', color: 'var(--teal)', fontSize: '0.8rem', textDecoration: 'none', fontWeight: 600 }}>
                    View Fast Pass →
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
