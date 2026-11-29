import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  Square,
  Train,
  Bus,
  Car,
  Check,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Star,
  MapPin,
  LocateFixed,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVoice } from '../hooks/useVoice';
import { LANGUAGES as ALL_LANGUAGES, getPlannerCopy } from '../utils/languageMap';
import { formatINR } from '../utils/fareCalculator';
import OfflineBanner from '../components/OfflineBanner';
import RouteMap from '../components/RouteMap';
import toast from 'react-hot-toast';

const LANGUAGES = ALL_LANGUAGES.slice(0, 4).map(l => ({ code: l.code, label: l.nativeName }));

const STEPS = [
  { num: 1, label: 'Trip Details' },
  { num: 2, label: 'Transport' },
  { num: 3, label: 'Stay' },
  { num: 4, label: 'Fast Pass' },
];

const delay = (ms) => new Promise(r => setTimeout(r, ms));

export default function JourneyPlanner() {
  const { api, user } = useAuth();
  const [step, setStep] = useState(1);
  const [lang, setLang] = useState('en-IN');
  const [form, setForm] = useState({
    fromVillage: '',
    toHospital: '',
    appointmentDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    appointmentTime: '10:00',
    patientsCount: 1,
    specialNeeds: '',
    symptoms: '',
  });
  const [loading, setLoading] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [triageResult, setTriageResult] = useState(null);
  const [agentLog, setAgentLog] = useState([]);
  const [transportOptions, setTransportOptions] = useState([]);
  const [selectedTransport, setSelectedTransport] = useState(null);
  const [accommodations, setAccommodations] = useState([]);
  const [selectedAccom, setSelectedAccom] = useState(null);
  const [itinerary, setItinerary] = useState(null);
  const [originCoords, setOriginCoords] = useState(null);
  const [locatingOrigin, setLocatingOrigin] = useState(false);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not supported by your browser.');
      return;
    }
    setLocatingOrigin(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Your current location',
        };
        setOriginCoords(coords);
        let placeLabel = `${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}`;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}`
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data?.address;
            const city = addr?.city || addr?.town || addr?.village || addr?.county;
            if (city) placeLabel = city;
          }
        } catch {
          // Offline fallback keeps coordinate string
        }
        setForm(p => ({ ...p, fromVillage: placeLabel }));
        setLocatingOrigin(false);
        toast.success(`Location set to ${placeLabel}`);
      },
      () => {
        setLocatingOrigin(false);
        toast.error('Unable to access your GPS location.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const copy = getPlannerCopy(lang);

  const addLog = (agent, msg) => {
    setAgentLog(prev => [...prev, { agent, msg, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
  };

  const parseVoiceInput = useCallback((text) => {
    const lowerText = text.toLowerCase();
    const updates = {};

    if (lowerText.includes('aiims delhi') || (lowerText.includes('aiims') && lowerText.includes('delhi'))) {
      updates.toHospital = 'AIIMS Delhi';
    } else if (lowerText.includes('aiims')) {
      updates.toHospital = 'AIIMS Mumbai';
    } else if (lowerText.includes('kem')) {
      updates.toHospital = 'KEM Hospital';
    } else if (lowerText.includes('tata')) {
      updates.toHospital = 'Tata Memorial Hospital';
    } else if (lowerText.includes('nair')) {
      updates.toHospital = 'Nair Hospital';
    } else if (lowerText.includes('sassoon') || lowerText.includes('sasson')) {
      updates.toHospital = 'Sassoon Hospital Pune';
    } else if (lowerText.includes('gmch') || lowerText.includes('nagpur')) {
      updates.toHospital = 'GMCH Nagpur';
    }

    const fromMatch = text.match(/\bfrom\s+([A-Za-z\s]{2,35}?)(?:\s+to\b|\s+for\b|\s+on\b|[,.]|$)/i);
    if (fromMatch?.[1]) {
      updates.fromVillage = fromMatch[1].trim();
    }

    if (lowerText.includes('today')) {
      updates.appointmentDate = new Date().toISOString().slice(0, 10);
    } else if (lowerText.includes('tomorrow')) {
      updates.appointmentDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    }

    if (Object.keys(updates).length > 0) {
      setForm(p => ({ ...p, ...updates }));
    }

    if (updates.toHospital && !updates.fromVillage) {
      toast.success(`Captured ${updates.toHospital}. Set your starting town (or Use GPS) and click Find Routes to get your Fast Pass.`);
    } else if (Object.keys(updates).length > 0) {
      toast.success('Voice captured! Click Find Routes to continue to your Fast Pass.');
    } else {
      toast.success('Voice captured! Review your trip details below and click Find Routes.');
    }
  }, []);

  const { listening, transcript, startListening, stopListening } = useVoice({
    language: lang,
    onResult: parseVoiceInput,
  });

  /* ── Step 1 -> 2: Find Transport ── */
  const handleFindTransport = async () => {
    if (!form.fromVillage || !form.toHospital || !form.appointmentDate) {
      toast.error('Please enter your village, hospital, and appointment date.');
      return;
    }
    setLoading(true);
    setAgentLog([]);
    addLog('Coordinator', `Starting route search from ${form.fromVillage} to ${form.toHospital}.`);

    try {
      await delay(350);
      if (form.symptoms || form.specialNeeds) {
        addLog('Symptom Triage', 'Screening symptoms and recommended hospital department.');
        const triageRes = await api.post('/agents/triage', {
          patient_id: user?._id || 'anon',
          patient_name: user?.firstName || 'Patient',
          symptoms: form.symptoms,
          special_needs: form.specialNeeds,
          language: lang,
        }).catch(() => {
          setIsDemo(true);
          return {
            data: {
              severity: 'moderate',
              recommendedDepartment: 'General Medicine',
              urgency: 'Within 48 hours',
              notes: 'Preview triage recommendation.',
            },
          };
        });
        setTriageResult(triageRes.data?.triage || triageRes.data);
      } else {
        setTriageResult(null);
      }

      addLog('Travel Assistant', 'Checking train and bus schedules.');
      await delay(350);
      addLog('Fare Guard', 'Comparing fares against standard government rates.');

      const res = await api.post('/agents/transport', form).catch(() => {
        setIsDemo(true);
        return {
          data: {
            options: [
              { id: 1, name: `${form.fromVillage} → ${form.toHospital} Express Train`, fare: 180, duration: '5h 30m', departure: '06:15 AM', type: 'train' },
              { id: 2, name: `${form.fromVillage} → Mumbai MSRTC Bus`, fare: 220, duration: '6h 45m', departure: '07:00 AM', type: 'bus' },
              { id: 3, name: 'Shared Auto + Train', fare: 260, duration: '4h 45m', departure: '05:45 AM', type: 'combo', scamWarning: 32 },
            ],
          },
        };
      });

      addLog('Fare Guard', 'Route check finished. Highlighted any overpriced fares.');
      setTransportOptions(res.data.options);
      setStep(2);
    } catch {
      toast.error('Unable to load transport options.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Step 2 -> 3: Find Accommodation ── */
  const handleFindAccommodation = async () => {
    if (!selectedTransport) {
      toast.error('Please select a transport option.');
      return;
    }
    setLoading(true);
    addLog('Stay Finder', `Searching verified stays near ${form.toHospital}.`);

    try {
      await delay(550);
      const res = await api.post('/agents/accommodation', { hospital: form.toHospital }).catch(() => {
        setIsDemo(true);
        return {
          data: {
            options: [
              { id: 1, name: 'Sai Seva Ashram', distance: '0.4 km', price: 0, type: 'Dharamshala', rating: 4.2, verified: true },
              { id: 2, name: 'Hospital Guest House', distance: '0.1 km', price: 350, type: 'Guest House', rating: 4.5, verified: true },
              { id: 3, name: 'Shanti Niwas', distance: '0.8 km', price: 200, type: 'Dharamshala', rating: 3.9, verified: true },
            ],
          },
        };
      });

      addLog('Stay Finder', `Found ${res.data.options?.length || 0} verified stays nearby.`);
      setAccommodations(res.data.options);
      setStep(3);
    } catch {
      toast.error('Unable to load stays.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Step 3 -> 4: Confirm & Issue Fast Pass ── */
  const handleConfirmItinerary = async () => {
    if (!selectedAccom) {
      toast.error('Please select a stay option.');
      return;
    }
    setLoading(true);
    addLog('Security', 'Verifying identity and issuing your signed Fast Pass QR.');

    try {
      await delay(650);
      const stayPrice = Number(selectedAccom.price ?? selectedAccom.price_per_night ?? 0);
      const totalCost = (Number(selectedTransport.fare) || 0) + stayPrice;
      const res = await api.post('/itineraries', {
        ...form,
        department: triageResult?.recommendedDepartment || triageResult?.recommended_department,
        transportId: selectedTransport.id,
        accommodationId: selectedAccom.id,
        transport: selectedTransport,
        accommodation: selectedAccom,
        totalCost,
      }).catch(() => {
        setIsDemo(true);
        return {
          data: {
            itinerary: {
              id: 'ITN-' + Date.now(),
              status: 'active',
              qrToken: 'QR-' + Math.random().toString(36).slice(2, 14).toUpperCase(),
            },
          },
        };
      });

      addLog('Complete', 'Journey saved and Fast Pass is ready.');
      const created = res.data.itinerary;
      setItinerary({ ...created, id: created._id || created.id });
      setStep(4);
      toast.success('Journey confirmed! Fast Pass issued.');
    } catch {
      toast.error('Could not confirm journey.');
    } finally {
      setLoading(false);
    }
  };

  const getTransportIcon = (type) => {
    if (type === 'bus') return Bus;
    if (type === 'combo' || type === 'auto') return Car;
    return Train;
  };

  return (
    <>
      <style>{`
        .planner-grid {
          display: grid;
          grid-template-columns: 1.6fr 1fr;
          gap: 1.5rem;
          align-items: start;
        }
        .form-2col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }
        .options-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 0.9rem;
        }
        .stepper {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 1.75rem;
          overflow-x: auto;
          padding-bottom: 0.25rem;
        }
        .step-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.45rem 0.85rem;
          border-radius: 999px;
          font-size: 0.82rem;
          font-weight: 600;
          white-space: nowrap;
          border: 1px solid var(--border);
          background: #FFFFFF;
          color: var(--text-muted);
        }
        .step-pill.active {
          border-color: var(--teal);
          background: var(--teal-glow);
          color: var(--teal-hover);
        }
        .step-pill.done {
          border-color: var(--teal-border);
          background: #FFFFFF;
          color: var(--teal);
        }
        .step-connector {
          flex: 1;
          min-width: 16px;
          height: 1px;
          background: var(--border);
        }
        @media (max-width: 960px) {
          .planner-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 580px) {
          .form-2col { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="page-shell fade-in-up">
        {/* Header */}
        <div className="page-header">
          <div>
            <div className="page-eyebrow">{copy.eyebrow}</div>
            <h1 className="page-title">{copy.title}</h1>
            <p className="page-subtitle">
              {copy.subtitle}
            </p>
          </div>
        </div>

        {isDemo && <OfflineBanner />}

        {/* Clean Stepper */}
        <div className="stepper" aria-label="Journey steps">
          {STEPS.map((s, idx) => {
            const done = step > s.num;
            const active = step === s.num;
            return (
              <React.Fragment key={s.num}>
                <div className={`step-pill${active ? ' active' : ''}${done ? ' done' : ''}`}>
                  <span style={{
                    width: 20, height: 20, borderRadius: '50%',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.72rem', fontWeight: 700,
                    background: done || active ? 'var(--teal)' : 'var(--bg-subtle)',
                    color: done || active ? '#FFFFFF' : 'var(--text-secondary)',
                  }}>
                    {done ? <Check size={12} /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </div>
                {idx < STEPS.length - 1 && <div className="step-connector" />}
              </React.Fragment>
            );
          })}
        </div>

        <div className="planner-grid">
          {/* Main Wizard Card */}
          <div className="card" style={{ padding: 'clamp(1.25rem, 3vw, 1.75rem)' }}>
            {/* STEP 1 */}
            {step === 1 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700 }}>
                    {copy.whereHeading}
                  </h2>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {LANGUAGES.map(l => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => setLang(l.code)}
                        style={{
                          padding: '0.3rem 0.65rem',
                          borderRadius: 999,
                          border: `1px solid ${lang === l.code ? 'var(--teal)' : 'var(--border)'}`,
                          background: lang === l.code ? 'var(--teal-glow)' : '#FFFFFF',
                          color: lang === l.code ? 'var(--teal-hover)' : 'var(--text-secondary)',
                          fontSize: '0.78rem',
                          fontWeight: 500,
                          cursor: 'pointer',
                        }}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Voice Box */}
                <div style={{
                  padding: '1rem 1.15rem',
                  background: listening ? 'var(--teal-glow)' : 'var(--bg-primary)',
                  border: `1px ${listening ? 'solid var(--teal)' : 'dashed var(--border-bright)'}`,
                  borderRadius: 'var(--radius-lg)',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                }}>
                  <button
                    type="button"
                    onClick={listening ? stopListening : startListening}
                    aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                    style={{
                      width: 46, height: 46, borderRadius: '50%', border: 'none',
                      background: listening ? 'var(--red)' : 'var(--teal)',
                      color: '#FFFFFF', cursor: 'pointer', flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      animation: listening ? 'pulseRing 1.4s infinite' : 'none',
                    }}
                  >
                    {listening ? <Square size={18} /> : <Mic size={20} />}
                  </button>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {listening ? copy.voiceListening : copy.voiceTitle}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                      {transcript || copy.voiceExample}
                    </div>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="form-2col">
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <label className="field-label" htmlFor="from-village" style={{ marginBottom: 0 }}>{copy.fromLabel}</label>
                      <button
                        type="button"
                        onClick={handleDetectLocation}
                        disabled={locatingOrigin}
                        style={{
                          background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                          fontSize: '0.74rem', fontWeight: 600, color: 'var(--teal-hover)',
                        }}
                      >
                        <LocateFixed size={12} /> {locatingOrigin ? 'Locating…' : 'Use GPS'}
                      </button>
                    </div>
                    <input
                      id="from-village"
                      className="field-input"
                      type="text"
                      placeholder="e.g., Malegaon"
                      value={form.fromVillage}
                      onChange={e => {
                        setOriginCoords(null);
                        setForm(p => ({ ...p, fromVillage: e.target.value }));
                      }}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="to-hospital">{copy.toLabel}</label>
                    <input
                      id="to-hospital"
                      className="field-input"
                      type="text"
                      placeholder="e.g., AIIMS Mumbai"
                      value={form.toHospital}
                      onChange={e => setForm(p => ({ ...p, toHospital: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="appt-date">{copy.dateLabel}</label>
                    <input
                      id="appt-date"
                      className="field-input"
                      type="date"
                      value={form.appointmentDate}
                      onChange={e => setForm(p => ({ ...p, appointmentDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="appt-time">Appointment Time</label>
                    <input
                      id="appt-time"
                      className="field-input"
                      type="time"
                      value={form.appointmentTime}
                      onChange={e => setForm(p => ({ ...p, appointmentTime: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="patients-count">Passengers</label>
                    <input
                      id="patients-count"
                      className="field-input"
                      type="number"
                      min={1}
                      max={10}
                      value={form.patientsCount}
                      onChange={e => setForm(p => ({ ...p, patientsCount: +e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="special-needs">Accessibility / Notes</label>
                    <input
                      id="special-needs"
                      className="field-input"
                      type="text"
                      placeholder="e.g., Wheelchair assistance"
                      value={form.specialNeeds}
                      onChange={e => setForm(p => ({ ...p, specialNeeds: e.target.value }))}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="field-label" htmlFor="symptoms">Symptoms / Reason for visit (optional)</label>
                    <input
                      id="symptoms"
                      className="field-input"
                      type="text"
                      placeholder="e.g., Persistent chest pain or routine follow-up"
                      value={form.symptoms}
                      onChange={e => setForm(p => ({ ...p, symptoms: e.target.value }))}
                    />
                  </div>
                </div>

                <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-primary" onClick={handleFindTransport} disabled={loading}>
                    {loading ? 'Finding best routes…' : <>{copy.findRoutes} <ArrowRight size={16} /></>}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <div>
                {triageResult && (
                  <div style={{
                    padding: '0.85rem 1rem',
                    marginBottom: '1.25rem',
                    background: 'var(--blue-glow)',
                    border: '1px solid var(--blue-border)',
                    borderRadius: 'var(--radius)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <Stethoscope size={17} color="var(--blue)" />
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                        <strong>Triage:</strong> {triageResult.recommendedDepartment || triageResult.recommended_department} · {triageResult.urgency}
                      </div>
                    </div>
                    <span style={{
                      padding: '0.18rem 0.55rem', borderRadius: 999,
                      background: '#FFFFFF', color: 'var(--blue)',
                      fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase',
                    }}>
                      {triageResult.severity}
                    </span>
                  </div>
                )}
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  Choose your transport
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', marginBottom: '1rem' }}>
                  {form.fromVillage} → {form.toHospital} · {new Date(form.appointmentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>

                <div style={{ marginBottom: '1.25rem' }}>
                  <RouteMap
                    fromLabel={form.fromVillage}
                    toLabel={form.toHospital}
                    initialOriginCoords={originCoords}
                    height={210}
                  />
                </div>

                <div className="options-grid">
                  {transportOptions.map(opt => {
                    const selected = selectedTransport?.id === opt.id;
                    const Icon = getTransportIcon(opt.type);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedTransport(opt)}
                        style={{
                          textAlign: 'left',
                          padding: '1rem',
                          borderRadius: 'var(--radius-lg)',
                          border: `1.5px solid ${selected ? 'var(--teal)' : 'var(--border)'}`,
                          background: selected ? 'var(--teal-glow)' : '#FFFFFF',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.7rem' }}>
                          <div style={{
                            width: 34, height: 34, borderRadius: 9,
                            background: selected ? '#FFFFFF' : 'var(--bg-subtle)',
                            color: selected ? 'var(--teal)' : 'var(--text-secondary)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <Icon size={18} />
                          </div>
                          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                            ₹{opt.fare}
                          </span>
                        </div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                          {opt.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {opt.duration} · Departs {opt.departure}
                        </div>
                        {opt.scamWarning ? (
                          <div style={{
                            marginTop: '0.65rem', padding: '0.35rem 0.55rem',
                            background: 'var(--red-glow)', border: '1px solid var(--red-border)',
                            borderRadius: 8, fontSize: '0.74rem', fontWeight: 600, color: 'var(--red)',
                            display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                          }}>
                            <AlertTriangle size={13} /> {opt.scamWarning}% above standard fare
                          </div>
                        ) : (
                          <div style={{
                            marginTop: '0.65rem', fontSize: '0.74rem', fontWeight: 600, color: 'var(--teal-hover)',
                            display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                          }}>
                            <ShieldCheck size={13} /> Fair standard fare
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handleFindAccommodation} disabled={loading || !selectedTransport}>
                    {loading ? 'Searching stays…' : <>Choose Stay <ArrowRight size={16} /></>}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  Choose a verified stay
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', marginBottom: '1.25rem' }}>
                  Trusted shelters and guest houses near {form.toHospital}
                </p>

                <div className="options-grid">
                  {accommodations.map(acc => {
                    const selected = selectedAccom?.id === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedAccom(acc)}
                        style={{
                          textAlign: 'left',
                          padding: '1rem',
                          borderRadius: 'var(--radius-lg)',
                          border: `1.5px solid ${selected ? 'var(--teal)' : 'var(--border)'}`,
                          background: selected ? 'var(--teal-glow)' : '#FFFFFF',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <span style={{
                            fontSize: '0.72rem', fontWeight: 600, padding: '0.2rem 0.55rem',
                            borderRadius: 999,
                            background: acc.price === 0 ? 'var(--teal-glow)' : 'var(--bg-subtle)',
                            color: acc.price === 0 ? 'var(--teal-hover)' : 'var(--text-secondary)',
                          }}>
                            {acc.type}
                          </span>
                          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: acc.price === 0 ? 'var(--teal-hover)' : 'var(--text-primary)' }}>
                            {acc.price === 0 ? 'FREE' : `₹${acc.price}/night`}
                          </span>
                        </div>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                          {acc.name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <MapPin size={13} /> {acc.distance}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--amber)' }}>
                            <Star size={13} fill="var(--amber)" /> {acc.rating}
                          </span>
                        </div>
                        {acc.verified && (
                          <div style={{ marginTop: '0.55rem', fontSize: '0.74rem', fontWeight: 600, color: 'var(--teal-hover)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <ShieldCheck size={13} /> Verified Stay
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedAccom && selectedTransport && (
                  <div style={{
                    marginTop: '1.25rem',
                    padding: '0.9rem 1.05rem',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    fontSize: '0.86rem',
                  }}>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Estimated Trip Total ({selectedTransport.name} + {selectedAccom.name})
                    </span>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', color: 'var(--teal-hover)' }}>
                      {formatINR((Number(selectedTransport.fare) || 0) + Number(selectedAccom.price ?? selectedAccom.price_per_night ?? 0))}
                    </strong>
                  </div>
                )}

                <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handleConfirmItinerary} disabled={loading || !selectedAccom}>
                    {loading ? 'Issuing Fast Pass…' : <>Confirm & Issue Pass <ArrowRight size={16} /></>}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4 */}
            {step === 4 && itinerary && (
              <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
                <div style={{
                  width: 56, height: 56, borderRadius: '50%',
                  background: 'var(--teal-glow)', border: '1px solid var(--teal-border)',
                  color: 'var(--teal)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: '1rem',
                }}>
                  <CheckCircle2 size={28} />
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                  Your Fast Pass is Ready
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                  Present your digital QR pass at the {form.toHospital} entry gate.
                </p>

                <div style={{
                  display: 'inline-block',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: '0.85rem 1.5rem',
                  marginBottom: '1.5rem',
                }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Itinerary Reference
                  </div>
                  <div className="mono" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--teal-hover)', marginTop: '0.2rem' }}>
                    {itinerary.id}
                  </div>
                </div>

                <div>
                  <Link to="/hospital-entry" className="btn btn-primary">
                    Open Fast Pass QR <ArrowRight size={16} />
                  </Link>
                </div>

                <div style={{ marginTop: '1.5rem', textAlign: 'left' }}>
                  <RouteMap
                    fromLabel={form.fromVillage}
                    toLabel={form.toHospital}
                    initialOriginCoords={originCoords}
                    height={200}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Side Progress Panel */}
          <aside className="card" style={{ padding: '1.25rem', position: 'sticky', top: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
              <Sparkles size={17} color="var(--teal)" />
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', fontWeight: 700 }}>
                Assistant Activity
              </h3>
            </div>

            {agentLog.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Your care assistants will check routes, verify fair prices, and find safe hospital stays once you submit.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: 360, overflowY: 'auto' }}>
                {agentLog.map((l, i) => (
                  <div key={i} style={{
                    padding: '0.65rem 0.8rem',
                    background: 'var(--bg-primary)',
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--border-subtle)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                      <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--teal-hover)' }}>{l.agent}</span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{l.time}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{l.msg}</div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
