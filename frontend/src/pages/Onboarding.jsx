import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Train, Home, QrCode, ArrowRight, HeartPulse } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const steps = [
    {
      icon: Mic,
      color: 'var(--teal)',
      bg: 'var(--teal-glow)',
      title: 'Speak or type your destination',
      desc: 'Plan in Hindi, Marathi, Tamil, or English with zero hassle.',
    },
    {
      icon: Train,
      color: 'var(--amber)',
      bg: 'var(--amber-glow)',
      title: 'Safe, verified routes',
      desc: 'Compare trains & buses with automatic overpriced-fare alerts.',
    },
    {
      icon: Home,
      color: 'var(--purple)',
      bg: 'var(--purple-glow)',
      title: 'Trusted nearby stays',
      desc: 'Browse free charitable Dharamshalas & verified guest houses.',
    },
    {
      icon: QrCode,
      color: 'var(--blue)',
      bg: 'var(--blue-glow)',
      title: 'Hospital Fast Pass QR',
      desc: 'Present a single-use digital pass for quick hospital check-in.',
    },
  ];

  return (
    <div className="page-shell" style={{ minHeight: '88vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="card fade-in-up" style={{ maxWidth: 640, width: '100%', padding: 'clamp(1.75rem, 4vw, 2.75rem)', textAlign: 'center' }}>
        <div style={{
          width: 52, height: 52, borderRadius: 14,
          background: 'var(--teal-glow)', border: '1px solid var(--teal-border)',
          color: 'var(--teal)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '1.25rem',
        }}>
          <HeartPulse size={26} />
        </div>

        <h1 className="page-title" style={{ marginBottom: '0.6rem' }}>
          Welcome, {user?.firstName || 'there'}!
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', maxWidth: 460, margin: '0 auto 2rem' }}>
          Everything you need for a smooth hospital visit — transport, stay, and entry — coordinated in four simple steps.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '0.9rem',
          marginBottom: '2rem',
          textAlign: 'left',
        }}>
          {steps.map(({ icon: Icon, color, bg, title, desc }) => (
            <div key={title} style={{
              background: 'var(--bg-primary)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '1rem',
            }}>
              <div style={{
                width: 34, height: 34, borderRadius: 9,
                background: bg, color,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '0.65rem',
              }}>
                <Icon size={18} />
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                {title}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {desc}
              </div>
            </div>
          ))}
        </div>

        <button className="btn btn-primary" style={{ padding: '0.85rem 2rem' }} onClick={() => navigate('/dashboard')}>
          Go to Dashboard <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}
