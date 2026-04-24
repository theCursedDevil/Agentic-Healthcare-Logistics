import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', fontFamily: 'var(--font-body)' }}>
      <div style={{ maxWidth: 560, width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✚</div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700, marginBottom: '0.75rem' }}>
          Welcome, <span style={{ color: 'var(--teal)' }}>{user?.firstName}!</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '2rem' }}>
          Agentic Healthcare will help you plan your entire journey — transport, accommodation, and hospital entry — with zero hassle.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem', textAlign: 'left' }}>
          {[
            { icon: '🎤', title: 'Speak your destination', desc: 'Use voice in Hindi, Marathi, or English' },
            { icon: '🚂', title: 'Best transport found', desc: 'Train/bus routes with scam protection' },
            { icon: '🏠', title: 'Verified stays', desc: 'Dharamshalas & guest houses near hospital' },
            { icon: '⬢', title: 'Fast Pass QR', desc: 'Cryptographic hospital entry token' },
          ].map((f, i) => (
            <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1rem' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.4rem' }}>{f.icon}</div>
              <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.2rem' }}>{f.title}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{f.desc}</div>
            </div>
          ))}
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          style={{ padding: '0.875rem 2.5rem', background: 'var(--teal)', border: 'none', borderRadius: 'var(--radius)', color: '#080d12', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', cursor: 'pointer', boxShadow: '0 4px 20px rgba(0,229,160,0.3)' }}
        >
          Get Started →
        </button>
      </div>
    </div>
  );
}
