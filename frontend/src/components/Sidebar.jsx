import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { path: '/dashboard',       label: 'Dashboard',       icon: '⬡', color: 'var(--teal)' },
  { path: '/journey',         label: 'Journey Planner', icon: '◎', color: 'var(--amber)' },
  { path: '/hospital-entry',  label: 'Hospital Entry',  icon: '⬢', color: 'var(--purple)' },
  { path: '/itineraries',     label: 'Itineraries',     icon: '◈', color: 'var(--blue)' },
  { path: '/agents',          label: 'Agent Monitor',   icon: '◉', color: 'var(--red)' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase()
    : 'U';

  return (
    <>
      <style>{`
        /* ── Sidebar base ── */
        .sidebar {
          width: 240px;
          min-height: 100vh;
          background: var(--bg-secondary);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          padding: 1.5rem 0;
          position: sticky;
          top: 0;
          flex-shrink: 0;
          transition: transform 0.3s ease;
          z-index: 100;
        }

        /* ── Tablet: collapse to icon-only ── */
        @media (max-width: 1024px) and (min-width: 641px) {
          .sidebar { width: 64px; }
          .sidebar .nav-label,
          .sidebar .sidebar-logo-text,
          .sidebar .user-info,
          .sidebar .logout-label { display: none; }
          .sidebar .nav-item { justify-content: center; padding: 0.75rem; }
          .sidebar .logo-row { justify-content: center; padding: 0 0.5rem; }
          .sidebar .user-block { justify-content: center; padding: 1rem 0.5rem; }
          .sidebar .logout-btn { justify-content: center; padding: 0.75rem; }
        }

        /* ── Mobile: off-canvas drawer ── */
        @media (max-width: 640px) {
          .sidebar {
            position: fixed;
            left: 0; top: 0; bottom: 0;
            transform: translateX(-100%);
            box-shadow: var(--shadow-lg);
          }
          .sidebar.open {
            transform: translateX(0);
          }
          .sidebar-overlay {
            display: block;
          }
          .mobile-topbar {
            display: flex;
          }
        }

        /* ── Mobile top bar ── */
        .mobile-topbar {
          display: none;
          align-items: center;
          justify-content: space-between;
          padding: 1rem 1.25rem;
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border);
          position: sticky;
          top: 0;
          z-index: 90;
        }
        .mobile-topbar-logo {
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 0.85rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-primary);
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .hamburger {
          background: none;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          color: var(--text-primary);
          cursor: pointer;
          padding: 0.4rem 0.6rem;
          font-size: 1.1rem;
          display: flex;
          align-items: center;
        }

        /* ── Overlay ── */
        .sidebar-overlay {
          display: none;
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.6);
          z-index: 99;
          backdrop-filter: blur(2px);
        }

        /* ── Nav items ── */
        .nav-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.7rem 1.25rem;
          color: var(--text-secondary);
          text-decoration: none;
          font-size: 0.875rem;
          font-weight: 500;
          border-left: 2px solid transparent;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .nav-item:hover {
          color: var(--text-primary);
          background: var(--bg-card);
        }
        .nav-item.active {
          color: var(--text-primary);
          background: var(--bg-card);
          border-left-color: var(--teal);
        }
        .nav-icon {
          font-size: 1.1rem;
          line-height: 1;
          flex-shrink: 0;
        }
        .nav-label {
          font-family: var(--font-body);
        }

        /* ── Logo row ── */
        .logo-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0 1.25rem 1.5rem;
          border-bottom: 1px solid var(--border);
          margin-bottom: 1.25rem;
        }
        .logo-dot {
          width: 32px; height: 32px;
          border-radius: 50%;
          background: var(--teal);
          box-shadow: 0 0 16px rgba(0,229,160,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1rem;
          flex-shrink: 0;
        }
        .sidebar-logo-text {
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 0.75rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-primary);
          line-height: 1.3;
        }

        /* ── User block ── */
        .user-block {
          margin-top: auto;
          padding: 1rem 1.25rem;
          border-top: 1px solid var(--border);
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .user-avatar {
          width: 34px; height: 34px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--teal-dim), var(--blue-dim));
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 0.75rem;
          color: #fff;
          flex-shrink: 0;
        }
        .user-info {
          flex: 1;
          min-width: 0;
        }
        .user-name {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .user-role {
          font-size: 0.7rem;
          color: var(--text-muted);
          font-family: var(--font-mono);
          text-transform: uppercase;
        }
        .logout-btn {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          width: 100%;
          padding: 0.6rem 1.25rem;
          background: none;
          border: none;
          color: var(--text-secondary);
          font-size: 0.875rem;
          cursor: pointer;
          text-align: left;
          transition: color 0.15s;
          font-family: var(--font-body);
          white-space: nowrap;
        }
        .logout-btn:hover {
          color: var(--red);
        }
        .logout-label {}
      `}</style>

      {/* Mobile top bar */}
      <div className="mobile-topbar">
        <div className="mobile-topbar-logo">
          <span style={{ color: 'var(--teal)' }}>✚</span>
          Agentic Healthcare
        </div>
        <button className="hamburger" onClick={() => setMobileOpen(true)} aria-label="Open menu">
          ☰
        </button>
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <nav className={`sidebar${mobileOpen ? ' open' : ''}`}>
        {/* Logo */}
        <div className="logo-row">
          <div className="logo-dot">✚</div>
          <div className="sidebar-logo-text">
            Agentic<br />Healthcare
          </div>
        </div>

        {/* Nav links */}
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <span className="nav-icon" style={{ color: item.color }}>{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Logout */}
        <button className="logout-btn" onClick={handleLogout}>
          <span style={{ color: 'var(--red)' }}>⏻</span>
          <span className="logout-label">Sign Out</span>
        </button>

        {/* User block */}
        <div className="user-block">
          <div className="user-avatar">{initials}</div>
          <div className="user-info">
            <div className="user-name">{user?.firstName} {user?.lastName}</div>
            <div className="user-role">{user?.role ?? 'patient'}</div>
          </div>
        </div>
      </nav>
    </>
  );
}
