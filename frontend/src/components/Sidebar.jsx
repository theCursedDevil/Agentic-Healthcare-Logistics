import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Route,
  QrCode,
  CalendarCheck,
  Activity,
  HeartPulse,
  LogOut,
  Menu,
  X,
  Plus,
  ScanLine,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { path: '/dashboard',      label: 'Overview',        icon: LayoutDashboard },
  { path: '/journey',        label: 'Plan Journey',    icon: Route },
  { path: '/hospital-entry', label: 'Fast Pass QR',    icon: QrCode },
  { path: '/itineraries',    label: 'My Trips',        icon: CalendarCheck },
  { path: '/agents',         label: 'Care Assistants', icon: Activity },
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
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || 'U'
    : 'U';

  const visibleNavItems = (user?.role === 'doctor' || user?.role === 'admin')
    ? [...navItems, { path: '/scanner', label: 'Gate Scanner', icon: ScanLine }]
    : navItems;

  return (
    <>
      <style>{`
        .sidebar {
          width: 256px;
          min-height: 100vh;
          background: var(--bg-secondary);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          padding: 1.25rem 0.875rem;
          position: sticky;
          top: 0;
          height: 100vh;
          flex-shrink: 0;
          transition: transform 0.25s ease;
          z-index: 100;
        }

        .sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.25rem 0.5rem 1.25rem;
          border-bottom: 1px solid var(--border-subtle);
          margin-bottom: 1rem;
        }

        .brand-link {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          text-decoration: none;
          color: var(--text-primary);
        }

        .brand-mark {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: var(--teal);
          color: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 2px 8px rgba(13, 148, 136, 0.25);
        }

        .brand-title {
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 0.95rem;
          line-height: 1.2;
          letter-spacing: -0.01em;
        }

        .brand-sub {
          font-size: 0.72rem;
          color: var(--text-muted);
          font-weight: 500;
        }

        .sidebar-cta {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          padding: 0.65rem 0.9rem;
          margin-bottom: 1rem;
          background: var(--teal);
          color: #FFFFFF;
          border-radius: var(--radius);
          font-size: 0.875rem;
          font-weight: 600;
          text-decoration: none;
          box-shadow: 0 1px 3px rgba(13, 148, 136, 0.25);
          transition: background-color 0.15s ease, box-shadow 0.15s ease;
        }

        .sidebar-cta:hover {
          background: var(--teal-hover);
          box-shadow: 0 4px 12px rgba(13, 148, 136, 0.22);
        }

        .nav-list {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem 0.75rem;
          border-radius: var(--radius);
          color: var(--text-secondary);
          text-decoration: none;
          font-size: 0.875rem;
          font-weight: 500;
          transition: background-color 0.15s ease, color 0.15s ease;
          white-space: nowrap;
        }

        .nav-item:hover {
          color: var(--text-primary);
          background: var(--bg-subtle);
        }

        .nav-item.active {
          color: var(--teal-hover);
          background: var(--teal-glow);
          font-weight: 600;
        }

        .nav-item.active .nav-icon {
          color: var(--teal);
        }

        .nav-icon {
          flex-shrink: 0;
          color: var(--text-muted);
          transition: color 0.15s ease;
        }

        .sidebar-footer {
          margin-top: auto;
          padding-top: 0.75rem;
          border-top: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .user-block {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.5rem;
          border-radius: var(--radius);
        }

        .user-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: var(--teal-glow);
          border: 1px solid var(--teal-border);
          color: var(--teal-hover);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 0.8rem;
          flex-shrink: 0;
        }

        .user-info {
          flex: 1;
          min-width: 0;
        }

        .user-name {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .user-role {
          font-size: 0.72rem;
          color: var(--text-muted);
          text-transform: capitalize;
        }

        .logout-btn {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          width: 100%;
          padding: 0.55rem 0.75rem;
          background: none;
          border: none;
          border-radius: var(--radius);
          color: var(--text-secondary);
          font-size: 0.85rem;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.15s ease, color 0.15s ease;
        }

        .logout-btn:hover {
          background: var(--red-glow);
          color: var(--red);
        }

        .mobile-topbar {
          display: none;
          align-items: center;
          justify-content: space-between;
          padding: 0.875rem 1.125rem;
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border);
          position: sticky;
          top: 0;
          z-index: 90;
        }

        .mobile-close {
          display: none;
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 0.25rem;
        }

        .hamburger {
          background: #FFFFFF;
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--text-primary);
          cursor: pointer;
          padding: 0.45rem;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .sidebar-overlay {
          display: none;
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.35);
          z-index: 99;
          backdrop-filter: blur(2px);
        }

        @media (max-width: 1024px) and (min-width: 641px) {
          .sidebar {
            width: 76px;
            padding: 1.25rem 0.6rem;
          }
          .sidebar .brand-text,
          .sidebar .nav-label,
          .sidebar .cta-label,
          .sidebar .user-info,
          .sidebar .logout-label {
            display: none;
          }
          .sidebar .sidebar-header {
            justify-content: center;
            padding: 0.25rem 0 1.25rem;
          }
          .sidebar .nav-item,
          .sidebar .user-block,
          .sidebar .logout-btn,
          .sidebar .sidebar-cta {
            justify-content: center;
            padding: 0.7rem;
          }
        }

        @media (max-width: 640px) {
          .sidebar {
            position: fixed;
            left: 0;
            top: 0;
            bottom: 0;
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
          .mobile-close {
            display: flex;
          }
        }
      `}</style>

      {/* Mobile Header */}
      <header className="mobile-topbar">
        <Link to="/dashboard" className="brand-link">
          <div className="brand-mark" style={{ width: 32, height: 32 }}>
            <HeartPulse size={18} />
          </div>
          <span className="brand-title">Agentic Healthcare</span>
        </Link>
        <button className="hamburger" onClick={() => setMobileOpen(true)} aria-label="Open menu">
          <Menu size={20} />
        </button>
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar${mobileOpen ? ' open' : ''}`}>
        <div className="sidebar-header">
          <Link to="/dashboard" className="brand-link" onClick={() => setMobileOpen(false)}>
            <div className="brand-mark">
              <HeartPulse size={20} />
            </div>
            <div className="brand-text">
              <div className="brand-title">Agentic Care</div>
              <div className="brand-sub">Patient Portal</div>
            </div>
          </Link>
          <button className="mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <Link to="/journey" className="sidebar-cta" onClick={() => setMobileOpen(false)}>
          <Plus size={17} />
          <span className="cta-label">New Journey</span>
        </Link>

        <nav className="nav-list" aria-label="Primary Navigation">
          {visibleNavItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={18} className="nav-icon" />
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-block">
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{user?.firstName} {user?.lastName}</div>
              <div className="user-role">{user?.role ?? 'patient'}</div>
            </div>
          </div>

          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={17} />
            <span className="logout-label">Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
