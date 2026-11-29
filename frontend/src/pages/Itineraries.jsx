import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, MapPin, Train, Home, ArrowRight, Check, X, Navigation, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import OfflineBanner from '../components/OfflineBanner';
import RouteMap from '../components/RouteMap';
import toast from 'react-hot-toast';

const STATUS_STYLE = {
  active:    { label: 'Active',    color: 'var(--teal-hover)', bg: 'var(--teal-glow)',   border: 'var(--teal-border)' },
  pending:   { label: 'Pending',   color: 'var(--amber)',      bg: 'var(--amber-glow)',  border: 'var(--amber-border)' },
  completed: { label: 'Completed', color: 'var(--text-secondary)', bg: 'var(--bg-subtle)', border: 'var(--border)' },
  cancelled: { label: 'Cancelled', color: 'var(--red)',        bg: 'var(--red-glow)',    border: 'var(--red-border)' },
};

export default function Itineraries() {
  const { api } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [openMapId, setOpenMapId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    api.get('/itineraries')
      .then(r => setItems(r.data.itineraries ?? []))
      .catch(() => {
        setIsDemo(true);
        setItems([
          { _id: '1', hospitalName: 'AIIMS Mumbai', fromVillage: 'Malegaon', appointmentDate: '2026-05-20', status: 'active', transport: 'Train', accommodation: 'Sai Seva Ashram', doctor: 'Dr. Priya Sharma', department: 'Cardiology', totalCost: 180 },
          { _id: '2', hospitalName: 'KEM Hospital', fromVillage: 'Dhule', appointmentDate: '2026-04-15', status: 'completed', transport: 'Bus', accommodation: 'Hospital Guest House', doctor: 'Dr. Rahul Mehta', department: 'Orthopedics', totalCost: 570 },
          { _id: '3', hospitalName: 'Nair Hospital', fromVillage: 'Nandurbar', appointmentDate: '2026-06-05', status: 'pending', transport: 'Train', accommodation: 'Shanti Niwas', doctor: 'Dr. Sunita Patil', department: 'Oncology', totalCost: 380 },
        ]);
      })
      .finally(() => setLoading(false));
  }, [api]);

  const handleStatusChange = async (id, nextStatus) => {
    setUpdatingId(id);
    try {
      if (!isDemo) {
        await api.patch(`/itineraries/${id}/status`, { status: nextStatus });
      }
      setItems(prev => prev.map(item => (item._id === id ? { ...item, status: nextStatus } : item)));
      toast.success(
        nextStatus === 'completed' || nextStatus === 'cancelled'
          ? `Trip marked as ${nextStatus}. Linked Fast Pass revoked.`
          : `Trip marked as ${nextStatus}.`
      );
    } catch {
      toast.error('Failed to update itinerary status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteItinerary = async (id) => {
    setUpdatingId(id);
    try {
      if (!isDemo) {
        await api.delete(`/itineraries/${id}`);
      }
      setItems(prev => prev.filter(item => item._id !== id));
      toast.success('Trip deleted from history.');
    } catch {
      toast.error('Failed to delete itinerary.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleClearHistory = async () => {
    setClearingHistory(true);
    try {
      if (!isDemo) {
        await api.delete('/itineraries?scope=history');
      }
      setItems(prev => prev.filter(item => !['completed', 'cancelled'].includes(item.status)));
      toast.success('Completed and cancelled trip history cleared.');
    } catch {
      toast.error('Failed to clear trip history.');
    } finally {
      setClearingHistory(false);
    }
  };

  const hasFinishedHistory = items.some(item => ['completed', 'cancelled'].includes(item.status));

  const filtered = items.filter(i => {
    const matchesStatus = filter === 'all' || i.status === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || i.hospitalName?.toLowerCase().includes(q) || i.fromVillage?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <>
      <style>{`
        .itin-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
          gap: 1rem;
        }
        @media (max-width: 480px) {
          .itin-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="page-shell fade-in-up">
        <div className="page-header">
          <div>
            <div className="page-eyebrow">Trip History</div>
            <h1 className="page-title">My Itineraries</h1>
            <p className="page-subtitle">Review planned hospital visits, stays, and active Fast Passes.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {hasFinishedHistory && (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={clearingHistory}
                onClick={handleClearHistory}
                style={{ color: 'var(--red)' }}
              >
                <Trash2 size={15} /> {clearingHistory ? 'Clearing…' : 'Clear History'}
              </button>
            )}
            <Link to="/journey" className="btn btn-primary">
              <Plus size={17} /> New Journey
            </Link>
          </div>
        </div>

        {isDemo && <OfflineBanner />}

        {/* Filter + Search bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {['all', 'active', 'pending', 'completed', 'cancelled'].map(f => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                style={{
                  padding: '0.42rem 0.9rem',
                  borderRadius: 999,
                  border: `1px solid ${filter === f ? 'var(--teal)' : 'var(--border)'}`,
                  background: filter === f ? 'var(--teal-glow)' : '#FFFFFF',
                  color: filter === f ? 'var(--teal-hover)' : 'var(--text-secondary)',
                  fontSize: '0.82rem',
                  fontWeight: filter === f ? 600 : 500,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {f}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: 230, flex: '0 1 280px' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              className="field-input"
              type="search"
              placeholder="Search hospital or village…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              style={{ paddingLeft: '2.35rem' }}
            />
          </div>
        </div>

        {loading ? (
          <div className="itin-grid">
            {[1, 2, 3].map(i => (
              <div key={i} className="card" style={{ height: 190, background: 'var(--bg-subtle)', animation: 'glowPulse 1.5s infinite' }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No matching itineraries found.
          </div>
        ) : (
          <div className="itin-grid">
            {filtered.map(it => {
              const st = STATUS_STYLE[it.status] || STATUS_STYLE.pending;
              const transportLabel = typeof it.transport === 'object' ? it.transport?.name : it.transport;
              const stayLabel = typeof it.accommodation === 'object' ? it.accommodation?.name : it.accommodation;
              const canManage = it.status === 'active' || it.status === 'pending';
              return (
                <div key={it._id} className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                      {new Date(it.appointmentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span style={{
                      padding: '0.2rem 0.65rem', borderRadius: 999,
                      fontSize: '0.72rem', fontWeight: 600,
                      color: st.color, background: st.bg, border: `1px solid ${st.border}`,
                    }}>
                      {st.label}
                    </span>
                  </div>

                  <div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {it.hospitalName}
                    </h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                      {[it.department, it.doctor].filter(Boolean).join(' · ') || 'General Appointment'}
                    </div>
                  </div>

                  <div style={{
                    display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem',
                    padding: '0.75rem', background: 'var(--bg-primary)',
                    borderRadius: 'var(--radius)', fontSize: '0.8rem', color: 'var(--text-secondary)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <MapPin size={14} color="var(--text-muted)" /> {it.fromVillage}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <Train size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} /> {transportLabel || '—'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <Home size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} /> {stayLabel || '—'}
                    </div>
                    <div style={{ fontWeight: 700, color: 'var(--teal-hover)', textAlign: 'right' }}>
                      ₹{it.totalCost ?? 0}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setOpenMapId(prev => (prev === it._id ? null : it._id))}
                      style={{ flex: 1, padding: '0.5rem', fontSize: '0.8rem' }}
                    >
                      <Navigation size={14} /> {openMapId === it._id ? 'Hide Map' : 'Map & Directions'}
                    </button>
                    {it.status === 'active' && (
                      <Link to="/hospital-entry" className="btn btn-secondary" style={{ flex: 1, padding: '0.5rem', fontSize: '0.8rem' }}>
                        Fast Pass <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>

                  {openMapId === it._id && (
                    <RouteMap
                      fromLabel={it.fromVillage}
                      toLabel={it.hospitalName || it.toHospital}
                      height={190}
                    />
                  )}

                  {canManage ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={updatingId === it._id}
                        onClick={() => handleStatusChange(it._id, 'completed')}
                        style={{ padding: '0.45rem', fontSize: '0.8rem', color: 'var(--teal-hover)' }}
                      >
                        <Check size={14} /> Complete
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={updatingId === it._id}
                        onClick={() => handleStatusChange(it._id, 'cancelled')}
                        style={{ padding: '0.45rem', fontSize: '0.8rem', color: 'var(--red)' }}
                      >
                        <X size={14} /> Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={updatingId === it._id}
                        onClick={() => handleDeleteItinerary(it._id)}
                        aria-label="Delete itinerary"
                        title="Delete from history"
                        style={{ padding: '0.45rem 0.6rem', color: 'var(--text-secondary)' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={updatingId === it._id}
                      onClick={() => handleDeleteItinerary(it._id)}
                      style={{ width: '100%', padding: '0.45rem', fontSize: '0.8rem', color: 'var(--red)' }}
                    >
                      <Trash2 size={14} /> Delete from History
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
