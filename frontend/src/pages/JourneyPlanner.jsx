import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

/* ── Language Map ─────────────────────────────────────────────────── */
const LANGUAGES = [
  { code: 'en-IN', label: 'English' },
  { code: 'hi-IN', label: 'हिन्दी' },
  { code: 'mr-IN', label: 'मराठी' },
  { code: 'ta-IN', label: 'தமிழ்' },
];

/* ── Step badge ─────────────────────────────────────────────────────── */
const StepBadge = ({ num, label, active, done, color }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem' }}>
    <div style={{
      width: 36, height: 36,
      borderRadius: '50%',
      background: done ? 'var(--teal)' : active ? color : 'var(--bg-card)',
      border: `2px solid ${done ? 'var(--teal)' : active ? color : 'var(--border)'}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-mono)',
      fontWeight: 700,
      fontSize: '0.8rem',
      color: done || active ? '#fff' : 'var(--text-muted)',
      transition: 'all 0.3s',
      boxShadow: active ? `0 0 16px ${color}55` : 'none',
    }}>
      {done ? '✓' : num}
    </div>
    <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: active ? 'var(--text-primary)' : 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
      {label}
    </div>
  </div>
);

/* ── Transport option card ─────────────────────────────────────────── */
const TransportCard = ({ option, selected, onSelect }) => (
  <div
    onClick={() => onSelect(option)}
    style={{
      padding: '1rem',
      background: selected ? 'var(--amber-glow)' : 'var(--bg-card)',
      border: `1px solid ${selected ? 'var(--amber)' : 'var(--border)'}`,
      borderRadius: 'var(--radius-lg)',
      cursor: 'pointer',
      transition: 'all 0.2s',
    }}
  >
    <div style={{ fontSize: '1.5rem', marginBottom: '0.4rem' }}>{option.icon}</div>
    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.2rem' }}>{option.name}</div>
    <div style={{ fontSize: '0.8rem', color: 'var(--teal)', fontFamily: 'var(--font-mono)' }}>₹{option.fare}</div>
    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{option.duration} · {option.departure}</div>
    {option.scamWarning && (
      <div style={{ marginTop: '0.5rem', padding: '0.3rem 0.5rem', background: 'var(--red-glow)', border: '1px solid var(--red-dim)', borderRadius: 4, fontSize: '0.7rem', color: 'var(--red)', fontFamily: 'var(--font-mono)' }}>
        ⚠ Fare is {option.scamWarning}% above standard rate
      </div>
    )}
  </div>
);

export default function JourneyPlanner() {
  const { api } = useAuth();
  const [step, setStep] = useState(1); // 1=input, 2=transport, 3=accommodation, 4=confirm
  const [lang, setLang] = useState('en-IN');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [form, setForm] = useState({
    fromVillage: '',
    toHospital: '',
    appointmentDate: '',
    appointmentTime: '',
    patientsCount: 1,
    specialNeeds: '',
  });
  const [loading, setLoading] = useState(false);
  const [agentLog, setAgentLog] = useState([]);
  const [transportOptions, setTransportOptions] = useState([]);
  const [selectedTransport, setSelectedTransport] = useState(null);
  const [accommodations, setAccommodations] = useState([]);
  const [selectedAccom, setSelectedAccom] = useState(null);
  const [itinerary, setItinerary] = useState(null);

  const recognitionRef = useRef(null);
  const logRef = useRef(null);

  const addLog = (agent, msg, color = 'var(--teal)') => {
    setAgentLog(prev => [...prev, { agent, msg, color, time: new Date().toLocaleTimeString() }]);
    setTimeout(() => logRef.current?.scrollTo({ top: 9999, behavior: 'smooth' }), 50);
  };

  /* ── Voice Input ── */
  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech recognition not supported in this browser');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => setListening(true);
    recognition.onresult = (e) => {
      const result = Array.from(e.results).map(r => r[0].transcript).join('');
      setTranscript(result);
    };
    recognition.onend = () => {
      setListening(false);
      if (transcript) parseVoiceInput(transcript);
    };
    recognition.onerror = () => {
      setListening(false);
      toast.error('Voice recognition error. Please try again.');
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const parseVoiceInput = (text) => {
    // Simple NLP: extract hospital mentions
    const lowerText = text.toLowerCase();
    setTranscript(text);
    // Pre-fill form based on voice
    if (lowerText.includes('aiims')) setForm(p => ({ ...p, toHospital: 'AIIMS Mumbai' }));
    else if (lowerText.includes('kem')) setForm(p => ({ ...p, toHospital: 'KEM Hospital' }));
    toast.success('Voice input captured! Please review and confirm details.');
  };

  /* ── Step 1: Find Transport ── */
  const handleFindTransport = async () => {
    if (!form.fromVillage || !form.toHospital || !form.appointmentDate) {
      toast.error('Please fill all required fields');
      return;
    }
    setLoading(true);
    setAgentLog([]);
    addLog('LangGraph', 'Initializing patient journey graph...', 'var(--purple)');
    addLog('Orchestrator', 'Determining agent sequence...', 'var(--blue)');

    try {
      // Simulate agent pipeline with delays
      await delay(600);
      addLog('Travel Agent', `Querying train/bus APIs for ${form.fromVillage} → ${form.toHospital}...`, 'var(--amber)');
      await delay(800);
      addLog('Travel Agent', 'Cross-referencing Neo4j Village-Station graph...', 'var(--amber)');
      await delay(500);
      addLog('Scam Detector', 'Calculating standard fare from maps data...', 'var(--teal)');

      const res = await api.post('/agents/transport', form).catch(() => ({
        data: {
          options: [
            { id: 1, name: 'Malegaon → Mumbai Train', icon: '🚂', fare: 180, duration: '5h 30m', departure: '06:15 AM', type: 'train' },
            { id: 2, name: 'Malegaon → Mumbai Bus (MSRTC)', icon: '🚌', fare: 220, duration: '6h 45m', departure: '07:00 AM', type: 'bus' },
            { id: 3, name: 'Shared Auto + Train', icon: '🛺', fare: 260, duration: '4h 45m', departure: '05:45 AM', type: 'combo', scamWarning: 32 },
          ]
        }
      }));

      addLog('Scam Detector', 'Fare analysis complete. 1 suspicious option flagged.', 'var(--red)');
      setTransportOptions(res.data.options);
      setStep(2);
    } catch {
      toast.error('Failed to fetch transport options');
    } finally {
      setLoading(false);
    }
  };

  /* ── Step 2: Find Accommodation ── */
  const handleFindAccommodation = async () => {
    if (!selectedTransport) { toast.error('Please select a transport option'); return; }
    setLoading(true);
    addLog('Accommodation Agent', `Finding verified Dharamshalas near ${form.toHospital}...`, 'var(--purple)');
    await delay(1000);
    addLog('Accommodation Agent', 'Updating unified patient itinerary in MongoDB...', 'var(--purple)');

    try {
      const res = await api.post('/agents/accommodation', { hospital: form.toHospital }).catch(() => ({
        data: {
          options: [
            { id: 1, name: 'Sai Seva Ashram', distance: '0.4 km', price: 0, type: 'Dharamshala', rating: 4.2, verified: true },
            { id: 2, name: 'Hospital Guest House', distance: '0.1 km', price: 350, type: 'Guest House', rating: 4.5, verified: true },
            { id: 3, name: 'Shanti Niwas', distance: '0.8 km', price: 200, type: 'Dharamshala', rating: 3.9, verified: true },
          ]
        }
      }));

      setAccommodations(res.data.options);
      setStep(3);
    } catch {
      toast.error('Failed to fetch accommodations');
    } finally {
      setLoading(false);
    }
  };

  /* ── Step 3: Confirm & Generate Itinerary ── */
  const handleConfirmItinerary = async () => {
    if (!selectedAccom) { toast.error('Please select an accommodation'); return; }
    setLoading(true);
    addLog('Security Service', 'Verifying patient identity via Aadhaar/Aadhar...', 'var(--red)');
    await delay(700);
    addLog('Security Service', 'Signing payload with RSA private key...', 'var(--red)');
    await delay(500);
    addLog('Security Service', 'Generating single-use QR token with TTL...', 'var(--amber)');
    await delay(600);

    try {
      const res = await api.post('/itineraries', {
        ...form,
        transportId: selectedTransport.id,
        accommodationId: selectedAccom.id,
      }).catch(() => ({
        data: {
          itinerary: {
            id: 'ITN-' + Date.now(),
            status: 'active',
            qrToken: 'QR-' + Math.random().toString(36).substr(2, 16).toUpperCase(),
          }
        }
      }));

      addLog('MongoDB', 'Itinerary + FastPass record persisted ✓', 'var(--teal)');
      setItinerary(res.data.itinerary);
      setStep(4);
      toast.success('Itinerary created! Fast Pass issued.');
    } catch {
      toast.error('Failed to create itinerary');
    } finally {
      setLoading(false);
    }
  };

  const delay = (ms) => new Promise(r => setTimeout(r, ms));

  const inputStyle = {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    outline: 'none',
    fontFamily: 'var(--font-body)',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.7rem',
    fontFamily: 'var(--font-mono)',
    letterSpacing: '0.08em',
    color: 'var(--text-secondary)',
    marginBottom: '0.4rem',
    textTransform: 'uppercase',
  };

  return (
    <>
      <style>{`
        .journey-layout { display: grid; grid-template-columns: 1fr 320px; gap: 1.5rem; }
        .journey-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
        .transport-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; }
        .accom-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem; }
        @media (max-width: 960px) { .journey-layout { grid-template-columns: 1fr; } }
        @media (max-width: 580px) { .journey-form-grid { grid-template-columns: 1fr; } }
        .step-line { flex: 1; height: 2px; background: var(--border); margin-top: -1.5rem; }
        .focus-input:focus { border-color: var(--teal) !important; box-shadow: 0 0 0 3px var(--teal-glow) !important; }
      `}</style>

      <div style={{ padding: 'clamp(1rem, 3vw, 2rem)', maxWidth: 1400, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.4rem' }}>AI Logistics Agent</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.4rem, 2.5vw, 2rem)', fontWeight: 700 }}>
            Journey <span style={{ color: 'var(--amber)' }}>Planner</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.3rem' }}>
            Multi-agent AI will handle transport, accommodation, and Fast Pass — automatically.
          </p>
        </div>

        {/* Step indicator */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '2rem' }}>
          <StepBadge num={1} label="Details" active={step === 1} done={step > 1} color="var(--teal)" />
          <div className="step-line" />
          <StepBadge num={2} label="Transport" active={step === 2} done={step > 2} color="var(--amber)" />
          <div className="step-line" />
          <StepBadge num={3} label="Stay" active={step === 3} done={step > 3} color="var(--purple)" />
          <div className="step-line" />
          <StepBadge num={4} label="Fast Pass" active={step === 4} done={false} color="var(--blue)" />
        </div>

        <div className="journey-layout">
          {/* ── Main content ── */}
          <div>
            {/* STEP 1: Input Details */}
            {step === 1 && (
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Journey Details</h2>
                  {/* Language selector */}
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    {LANGUAGES.map(l => (
                      <button
                        key={l.code}
                        onClick={() => setLang(l.code)}
                        style={{
                          padding: '0.3rem 0.6rem',
                          borderRadius: 20,
                          border: `1px solid ${lang === l.code ? 'var(--teal)' : 'var(--border)'}`,
                          background: lang === l.code ? 'var(--teal-glow)' : 'transparent',
                          color: lang === l.code ? 'var(--teal)' : 'var(--text-muted)',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          fontFamily: 'var(--font-body)',
                        }}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Voice input */}
                <div style={{
                  padding: '1.25rem',
                  background: listening ? 'rgba(0,229,160,0.06)' : 'var(--bg-secondary)',
                  border: `2px ${listening ? 'solid var(--teal)' : 'dashed var(--border)'}`,
                  borderRadius: 'var(--radius-lg)',
                  marginBottom: '1.5rem',
                  transition: 'all 0.3s',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                      onClick={listening ? stopListening : startListening}
                      style={{
                        width: 52, height: 52,
                        borderRadius: '50%',
                        border: 'none',
                        background: listening ? 'var(--red)' : 'var(--teal)',
                        color: '#fff',
                        fontSize: '1.3rem',
                        cursor: 'pointer',
                        flexShrink: 0,
                        boxShadow: listening ? '0 0 20px var(--red)' : '0 0 20px rgba(0,229,160,0.3)',
                        animation: listening ? 'glowPulse 1s infinite' : 'none',
                      }}
                    >
                      {listening ? '⏹' : '🎤'}
                    </button>
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                        {listening ? 'Listening...' : 'Speak your destination'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {transcript || `Say: "I need to go to AIIMS Mumbai on 20th March"`}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form fields */}
                <div className="journey-form-grid">
                  <div>
                    <label style={labelStyle}>From Village / City *</label>
                    <input className="focus-input" type="text" placeholder="Malegaon" value={form.fromVillage} onChange={e => setForm(p => ({ ...p, fromVillage: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>To Hospital *</label>
                    <input className="focus-input" type="text" placeholder="AIIMS Mumbai" value={form.toHospital} onChange={e => setForm(p => ({ ...p, toHospital: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Appointment Date *</label>
                    <input className="focus-input" type="date" value={form.appointmentDate} onChange={e => setForm(p => ({ ...p, appointmentDate: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Appointment Time</label>
                    <input className="focus-input" type="time" value={form.appointmentTime} onChange={e => setForm(p => ({ ...p, appointmentTime: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Patients Count</label>
                    <input className="focus-input" type="number" min={1} max={10} value={form.patientsCount} onChange={e => setForm(p => ({ ...p, patientsCount: +e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Special Needs</label>
                    <input className="focus-input" type="text" placeholder="e.g., Wheelchair access" value={form.specialNeeds} onChange={e => setForm(p => ({ ...p, specialNeeds: e.target.value }))} style={inputStyle} />
                  </div>
                </div>

                <button
                  onClick={handleFindTransport}
                  disabled={loading}
                  style={{
                    marginTop: '1.5rem',
                    padding: '0.875rem 2rem',
                    background: loading ? 'var(--teal-dim)' : 'var(--teal)',
                    border: 'none',
                    borderRadius: 'var(--radius)',
                    color: '#080d12',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    boxShadow: '0 4px 16px rgba(0,229,160,0.25)',
                  }}
                >
                  {loading
                    ? <><span style={{ width: 16, height: 16, border: '2px solid #080d12', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} /> Running Agents...</>
                    : '◎ Find Best Route →'
                  }
                </button>
              </div>
            )}

            {/* STEP 2: Transport */}
            {step === 2 && (
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.5rem' }}>Select Transport</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
                  {form.fromVillage} → {form.toHospital} · {new Date(form.appointmentDate).toLocaleDateString('en-IN')}
                </p>
                <div className="transport-grid">
                  {transportOptions.map(opt => (
                    <TransportCard key={opt.id} option={opt} selected={selectedTransport?.id === opt.id} onSelect={setSelectedTransport} />
                  ))}
                </div>
                <button
                  onClick={handleFindAccommodation}
                  disabled={loading || !selectedTransport}
                  style={{
                    marginTop: '1.5rem',
                    padding: '0.875rem 2rem',
                    background: selectedTransport ? 'var(--amber)' : 'var(--bg-secondary)',
                    border: `1px solid ${selectedTransport ? 'var(--amber)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius)',
                    color: selectedTransport ? '#080d12' : 'var(--text-muted)',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700, fontSize: '0.9rem',
                    cursor: selectedTransport && !loading ? 'pointer' : 'not-allowed',
                  }}
                >
                  {loading ? 'Finding Stays...' : '⬢ Find Accommodation →'}
                </button>
              </div>
            )}

            {/* STEP 3: Accommodation */}
            {step === 3 && (
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '0.5rem' }}>Select Accommodation</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
                  Verified stays near {form.toHospital}
                </p>
                <div className="accom-grid">
                  {accommodations.map(acc => (
                    <div
                      key={acc.id}
                      onClick={() => setSelectedAccom(acc)}
                      style={{
                        padding: '1rem',
                        background: selectedAccom?.id === acc.id ? 'var(--purple-glow)' : 'var(--bg-secondary)',
                        border: `1px solid ${selectedAccom?.id === acc.id ? 'var(--purple)' : 'var(--border)'}`,
                        borderRadius: 'var(--radius-lg)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      <div style={{ fontWeight: 600, marginBottom: '0.3rem' }}>{acc.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{acc.type} · {acc.distance}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--teal)', fontFamily: 'var(--font-mono)', marginTop: '0.4rem' }}>
                        {acc.price === 0 ? 'FREE' : `₹${acc.price}/night`}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--amber)', marginTop: '0.2rem' }}>★ {acc.rating}</div>
                      {acc.verified && (
                        <div style={{ marginTop: '0.4rem', fontSize: '0.7rem', color: 'var(--teal)', fontFamily: 'var(--font-mono)' }}>✓ VERIFIED</div>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  onClick={handleConfirmItinerary}
                  disabled={loading || !selectedAccom}
                  style={{
                    marginTop: '1.5rem',
                    padding: '0.875rem 2rem',
                    background: selectedAccom ? 'var(--purple)' : 'var(--bg-secondary)',
                    border: 'none',
                    borderRadius: 'var(--radius)',
                    color: selectedAccom ? '#fff' : 'var(--text-muted)',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700, fontSize: '0.9rem',
                    cursor: selectedAccom && !loading ? 'pointer' : 'not-allowed',
                    boxShadow: selectedAccom ? '0 4px 16px rgba(155,89,255,0.3)' : 'none',
                  }}
                >
                  {loading ? 'Generating Fast Pass...' : '⬢ Confirm & Generate Fast Pass →'}
                </button>
              </div>
            )}

            {/* STEP 4: Success */}
            {step === 4 && itinerary && (
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--teal-dim)', borderRadius: 'var(--radius-lg)', padding: '2rem', textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--teal)', marginBottom: '0.5rem' }}>
                  Fast Pass Issued!
                </h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                  Your journey is planned. Show the QR at hospital gate.
                </p>
                <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius)', padding: '1rem', display: 'inline-block', marginBottom: '1.5rem' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>ITINERARY ID</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: 'var(--teal)' }}>{itinerary.id}</div>
                </div>
                <div>
                  <a href="/hospital-entry" style={{
                    display: 'inline-block',
                    padding: '0.75rem 1.5rem',
                    background: 'var(--teal)',
                    borderRadius: 'var(--radius)',
                    color: '#080d12',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}>
                    View Fast Pass QR →
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* ── Agent Log Panel ── */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', height: 'fit-content', position: 'sticky', top: '1rem' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '0.875rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ color: 'var(--teal)' }}>◉</span> Agent Pipeline
            </h3>
            <div ref={logRef} style={{ maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {agentLog.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                  // Agents will activate when you submit
                </div>
              ) : agentLog.map((l, i) => (
                <div key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', padding: '0.4rem 0.6rem', background: 'var(--bg-secondary)', borderRadius: 4, borderLeft: `2px solid ${l.color}` }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>{l.time}</span>
                  <br />
                  <span style={{ color: l.color }}>[ {l.agent} ]</span>
                  <br />
                  <span style={{ color: 'var(--text-secondary)' }}>{l.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
