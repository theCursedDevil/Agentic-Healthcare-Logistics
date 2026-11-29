import React from 'react';
import { WifiOff } from 'lucide-react';

export default function OfflineBanner({ message = 'Showing sample preview data — backend service is currently unreachable.' }) {
  return (
    <div
      role="status"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.6rem',
        padding: '0.65rem 1rem',
        marginBottom: '1.25rem',
        background: 'var(--amber-glow)',
        border: '1px solid var(--amber-border)',
        borderRadius: 'var(--radius)',
        color: 'var(--amber)',
        fontSize: '0.82rem',
        fontWeight: 500,
      }}
    >
      <WifiOff size={16} style={{ flexShrink: 0 }} />
      <span>{message}</span>
    </div>
  );
}
