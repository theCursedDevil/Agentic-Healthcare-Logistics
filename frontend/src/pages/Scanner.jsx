import React, { useState } from 'react';
import { ScanLine, CheckCircle2, XCircle, ShieldCheck, Calendar, Stethoscope, Building2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Scanner() {
  const { api, user } = useAuth();
  const [tokenInput, setTokenInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const isStaff = user?.role === 'doctor' || user?.role === 'admin';

  const handleVerify = async (e) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      toast.error('Enter a Fast Pass token or scanned QR payload.');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post('/fastpass/verify', { token: trimmed });
      setResult(res.data);
      if (res.data?.valid) {
        toast.success('Fast Pass verified — patient cleared for entry.');
      } else {
        toast.error(res.data?.message || 'Fast Pass rejected.');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification failed.';
      setResult({ valid: false, message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!isStaff) {
    return (
      <div className="page-shell fade-in-up">
        <div className="card" style={{ padding: '2.5rem', textAlign: 'center', maxWidth: 520, margin: '2rem auto' }}>
          <XCircle size={36} color="var(--red)" style={{ marginBottom: '0.75rem' }} />
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            Staff Access Required
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Only verified doctor and hospital admin accounts can scan and validate patient Fast Passes.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell fade-in-up">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Hospital Reception</div>
          <h1 className="page-title">Fast Pass Scanner</h1>
          <p className="page-subtitle">
            Verify single-use RSA-signed patient Fast Passes at hospital entry.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        <form onSubmit={handleVerify} className="card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'var(--teal-glow)', color: 'var(--teal)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <ScanLine size={19} />
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700 }}>
                Scan or Enter Token
              </h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Supports `HC-...` token strings or raw QR JSON payloads
              </div>
            </div>
          </div>

          <label className="field-label" htmlFor="fastpass-input">Fast Pass Token / QR Data</label>
          <textarea
            id="fastpass-input"
            className="field-input mono"
            rows={4}
            placeholder='HC-A1B2C3... or {"token":"HC-...","signature":"..."}'
            value={tokenInput}
            onChange={e => setTokenInput(e.target.value)}
            style={{ resize: 'vertical', fontSize: '0.82rem', marginBottom: '1.15rem' }}
          />

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Verifying signature…' : 'Verify Fast Pass'}
          </button>
        </form>

        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem' }}>
            Verification Result
          </h2>

          {!result ? (
            <div style={{
              padding: '2rem 1rem', textAlign: 'center',
              background: 'var(--bg-primary)', borderRadius: 'var(--radius)',
              border: '1px dashed var(--border-bright)', color: 'var(--text-muted)', fontSize: '0.88rem',
            }}>
              Submit a token or QR payload to validate patient check-in.
            </div>
          ) : result.valid ? (
            <div style={{
              padding: '1.25rem',
              background: 'var(--teal-glow)',
              border: '1px solid var(--teal-border)',
              borderRadius: 'var(--radius-lg)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--teal-hover)', fontWeight: 700, marginBottom: '1rem' }}>
                <CheckCircle2 size={22} />
                <span>{result.message || 'Valid Fast Pass'}</span>
              </div>

              {result.patient && (
                <div style={{ display: 'grid', gap: '0.6rem', fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <User size={15} color="var(--teal-hover)" />
                    <strong>{result.patient.name}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Building2 size={15} color="var(--teal-hover)" />
                    <span>{result.patient.hospital}</span>
                  </div>
                  {(result.patient.department || result.patient.doctor) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Stethoscope size={15} color="var(--teal-hover)" />
                      <span>{[result.patient.department, result.patient.doctor].filter(Boolean).join(' · ')}</span>
                    </div>
                  )}
                  {result.patient.appointmentDate && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Calendar size={15} color="var(--teal-hover)" />
                      <span>
                        {new Date(result.patient.appointmentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {result.patient.appointmentTime ? ` · ${result.patient.appointmentTime}` : ''}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div style={{ marginTop: '0.9rem', fontSize: '0.75rem', color: 'var(--teal-hover)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <ShieldCheck size={14} /> Marked as used (single-use enforced)
              </div>
            </div>
          ) : (
            <div style={{
              padding: '1.25rem',
              background: 'var(--red-glow)',
              border: '1px solid var(--red-border)',
              borderRadius: 'var(--radius-lg)',
              color: 'var(--red)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                <XCircle size={20} />
                <span>Verification Failed</span>
              </div>
              <div style={{ fontSize: '0.86rem' }}>{result.message || 'Invalid or expired Fast Pass.'}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
