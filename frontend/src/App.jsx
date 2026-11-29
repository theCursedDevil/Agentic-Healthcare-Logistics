import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AgentStatusProvider } from './context/AgentStatusContext';
import Sidebar from './components/Sidebar';
import LoginPage from './pages/Login';
import Dashboard from './pages/Dashboard';
import JourneyPlanner from './pages/JourneyPlanner';
import HospitalEntry from './pages/HospitalEntry';
import './styles/globals.css';

/* ── Lazy load secondary pages ─────────────────────────────────────── */
const Itineraries = React.lazy(() => import('./pages/Itineraries'));
const AgentMonitor = React.lazy(() => import('./pages/AgentMonitor'));
const Onboarding = React.lazy(() => import('./pages/Onboarding'));
const Scanner = React.lazy(() => import('./pages/Scanner'));

/* ── Protected route wrapper ───────────────────────────────────────── */
function ProtectedLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--bg-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '0.9rem',
      }}>
        <div style={{
          width: 38,
          height: 38,
          border: '3px solid var(--border)',
          borderTopColor: 'var(--teal)',
          borderRadius: '50%',
          animation: 'spin 0.85s linear infinite',
        }} />
        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Loading your care portal...
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <AgentStatusProvider>
      <style>{`
        .app-shell {
          display: flex;
          min-height: 100vh;
          background: var(--bg-primary);
        }
        .app-main {
          flex: 1;
          min-width: 0;
          overflow-x: hidden;
        }
        @media (max-width: 640px) {
          .app-shell {
            flex-direction: column;
          }
        }
      `}</style>
      <div className="app-shell">
        <Sidebar />
        <main className="app-main">
          <React.Suspense fallback={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Loading...
            </div>
          }>
            <Outlet />
          </React.Suspense>
        </main>
      </div>
    </AgentStatusProvider>
  );
}

/* ── Public route (redirect if already logged in) ─────────────────── */
function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

/* ── Root ──────────────────────────────────────────────────────────── */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#FFFFFF',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-md)',
              borderRadius: '12px',
              fontFamily: 'var(--font-body)',
              fontSize: '0.875rem',
            },
            success: { iconTheme: { primary: '#0D9488', secondary: '#FFFFFF' } },
            error: { iconTheme: { primary: '#DC2626', secondary: '#FFFFFF' } },
          }}
        />

        <Routes>
          {/* Public */}
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Protected */}
          <Route element={<ProtectedLayout />}>
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/journey" element={<JourneyPlanner />} />
            <Route path="/hospital-entry" element={<HospitalEntry />} />
            <Route path="/itineraries" element={<Itineraries />} />
            <Route path="/agents" element={<AgentMonitor />} />
            <Route path="/scanner" element={<Scanner />} />
          </Route>

          {/* 404 */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
