import React, { useState, useEffect } from 'react';
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  Outlet,
} from 'react-router-dom';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import CurriculumPage from './pages/CurriculumPage';
import QuizPage from './pages/QuizPage';
import RevisionQueuePage from './pages/RevisionQueuePage';
import RevisionSessionPage from './pages/RevisionSessionPage';
import AICoachPage from './pages/AICoachPage';
import DelayedRecallPage from './pages/DelayedRecallPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminExportPage from './pages/AdminExportPage';
import { api, authStorage } from './services/api';

/**
 * Route protection wrapper:
 * Redirects unauthenticated visits to /login while preserving originating path.
 */
function ProtectedLayout({ user, token, loading }) {
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F0E7] flex flex-col items-center justify-center gap-3">
        <div className="w-9 h-9 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
        <p className="font-sans text-xs font-semibold text-[#68665E] tracking-wider uppercase">
          Initializing RETAIN.AI System...
        </p>
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(authStorage.getUser());
  const [token, setToken] = useState(authStorage.getToken());
  const [selectedConcept, setSelectedConcept] = useState(null);
  const [selectedRecallTest, setSelectedRecallTest] = useState(null);
  const [queueCount, setQueueCount] = useState(0);
  const [dailyRetention, setDailyRetention] = useState(85);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global search & subject filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');

  // Compute active sidebar tab from current pathname
  const currentTab = (() => {
    const p = location.pathname;
    if (p.startsWith('/curriculum')) return 'curriculum';
    if (p.startsWith('/quiz')) return 'quiz';
    if (p.startsWith('/queue')) return 'queue';
    if (p.startsWith('/revision')) return 'revision_session';
    if (p.startsWith('/ai-coach')) return 'ai_coach';
    if (p.startsWith('/recall')) return 'recall';
    if (p.startsWith('/analytics')) return 'analytics';
    if (p.startsWith('/admin')) return 'admin';
    return 'dashboard';
  })();

  // Router-aware tab navigation helper preserving backward compatibility
  const setCurrentTab = (tab) => {
    const tabRoutes = {
      dashboard: '/dashboard',
      curriculum: '/curriculum',
      quiz: '/quiz',
      queue: '/queue',
      revision_session: '/revision',
      revision: '/revision',
      ai_coach: '/ai-coach',
      recall: '/recall',
      analytics: '/analytics',
      admin: '/admin',
    };
    const target = tabRoutes[tab] || `/${tab}`;
    navigate(target);
  };

  const loadRetentionMetrics = async () => {
    const curToken = authStorage.getToken();
    if (!curToken) return;

    try {
      const [sum, q] = await Promise.all([
        api.getAnalyticsSummary().catch(() => null),
        api.getRevisionQueue().catch(() => []),
      ]);

      if (q && q.length > 0) {
        setQueueCount(q.length);
        const valid = q.filter((item) => item.recall_probability != null);
        if (valid.length > 0) {
          const avg =
            valid.reduce((acc, it) => acc + it.recall_probability, 0) /
            valid.length;
          setDailyRetention(Math.round(avg * 100));
        } else if (sum?.daily_retention_rate != null) {
          setDailyRetention(Math.round(sum.daily_retention_rate * 100));
        } else if (sum?.overall_accuracy) {
          setDailyRetention(Math.round(sum.overall_accuracy * 100));
        }
      } else if (sum?.daily_retention_rate != null) {
        setDailyRetention(Math.round(sum.daily_retention_rate * 100));
      } else if (sum?.overall_accuracy) {
        setDailyRetention(Math.round(sum.overall_accuracy * 100));
      }
    } catch (err) {
      console.error('Failed to load retention metrics:', err);
    }
  };

  const checkAuth = async () => {
    const curToken = authStorage.getToken();
    if (curToken) {
      try {
        const u = await api.getMe();
        setUser(u);
        setToken(curToken);
        loadRetentionMetrics();
      } catch (err) {
        authStorage.clear();
        setUser(null);
        setToken(null);
      }
    } else {
      setUser(null);
      setToken(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    checkAuth();

    const handleAuthChange = () => {
      const u = authStorage.getUser();
      const t = authStorage.getToken();
      setUser(u);
      setToken(t);
      if (t && u) {
        loadRetentionMetrics();
      }
    };

    window.addEventListener('auth_change', handleAuthChange);
    window.addEventListener('retention_update', loadRetentionMetrics);
    return () => {
      window.removeEventListener('auth_change', handleAuthChange);
      window.removeEventListener('retention_update', loadRetentionMetrics);
    };
  }, []);

  const handleLogout = async () => {
    if (user?.id) {
      sessionStorage.removeItem(`retain_notif_viewed_${user.id}`);
    }
    sessionStorage.removeItem('retain_notif_viewed_session');
    sessionStorage.removeItem('retain_notif_viewed_guest');
    setUser(null);
    setToken(null);
    navigate('/');
    await api.logout();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F0E7] flex flex-col items-center justify-center gap-3">
        <div className="w-9 h-9 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
        <p className="font-sans text-xs font-semibold text-[#68665E] tracking-wider uppercase">
          Initializing RETAIN.AI System...
        </p>
      </div>
    );
  }

  const workspaceContext = {
    user,
    selectedConcept,
    setSelectedConcept,
    selectedRecallTest,
    setSelectedRecallTest,
    selectedSubject,
    setSelectedSubject,
    setCurrentTab,
    dailyRetention,
    queueCount,
  };

  return (
    <Routes>
      {/* Public Landing & Authentication Routes */}
      <Route
        path="/"
        element={
          token && user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LandingPage
              onGetStarted={() => navigate('/register')}
              onLogin={() => navigate('/login')}
            />
          )
        }
      />
      <Route
        path="/login"
        element={
          token && user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthPage
              defaultMode="login"
              onAuthSuccess={checkAuth}
              onBackToHome={() => navigate('/')}
            />
          )
        }
      />
      <Route
        path="/register"
        element={
          token && user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthPage
              defaultMode="register"
              onAuthSuccess={checkAuth}
              onBackToHome={() => navigate('/')}
            />
          )
        }
      />

      {/* Authenticated Workspace App Layout */}
      <Route element={<ProtectedLayout user={user} token={token} loading={loading} />}>
        <Route
          element={
            <div className="min-h-screen bg-[#F5F0E7] text-[#34332F] font-body antialiased flex flex-col selection:bg-[#EAE1D3] selection:text-[#263456]">
              {/* Sidebar (Desktop Fixed + Mobile Off-Canvas Drawer) */}
              <Sidebar
                currentTab={currentTab}
                setCurrentTab={setCurrentTab}
                user={user}
                onLogout={handleLogout}
                queueCount={queueCount}
                dailyRetention={dailyRetention}
                mobileMenuOpen={mobileMenuOpen}
                setMobileMenuOpen={setMobileMenuOpen}
              />

              {/* Top Header Bar */}
              <TopHeader
                user={user}
                onLogout={handleLogout}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                selectedSubject={selectedSubject}
                setSelectedSubject={setSelectedSubject}
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
                setSelectedRecallTest={setSelectedRecallTest}
                queueCount={queueCount}
                mobileMenuOpen={mobileMenuOpen}
                setMobileMenuOpen={setMobileMenuOpen}
              />

              {/* Main Content Workspace */}
              <div className="pl-0 lg:pl-72 flex-1 flex flex-col w-full min-w-0 overflow-x-hidden transition-all duration-200">
                <main className="w-full pt-16 min-h-screen bg-[#F5F0E7] flex-1 min-w-0">
                  <div className="p-3.5 sm:p-5 md:p-6 max-w-[1400px] mx-auto w-full min-w-0">
                    <Outlet context={workspaceContext} />
                  </div>
                </main>
              </div>
            </div>
          }
        >
          <Route
            path="/dashboard"
            element={
              <DashboardPage
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
                setSelectedRecallTest={setSelectedRecallTest}
              />
            }
          />

          <Route
            path="/curriculum"
            element={
              <CurriculumPage
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            }
          />

          <Route
            path="/quiz"
            element={
              <QuizPage
                concept={selectedConcept}
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            }
          />
          <Route
            path="/quiz/:conceptId"
            element={
              <QuizPage
                concept={selectedConcept}
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            }
          />

          <Route
            path="/queue"
            element={
              <RevisionQueuePage
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            }
          />

          <Route
            path="/revision"
            element={
              <RevisionSessionPage
                concept={selectedConcept}
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            }
          />
          <Route
            path="/revision/:conceptId"
            element={
              <RevisionSessionPage
                concept={selectedConcept}
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            }
          />

          <Route
            path="/ai-coach"
            element={
              <AICoachPage
                concept={selectedConcept}
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            }
          />
          <Route
            path="/ai-coach/:conceptId"
            element={
              <AICoachPage
                concept={selectedConcept}
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            }
          />

          <Route
            path="/recall"
            element={
              <DelayedRecallPage
                selectedTest={selectedRecallTest}
                setSelectedTest={setSelectedRecallTest}
                setCurrentTab={setCurrentTab}
              />
            }
          />

          <Route path="/analytics" element={<AnalyticsPage />} />

          <Route
            path="/admin"
            element={
              user?.is_admin ? (
                <AdminExportPage />
              ) : (
                <Navigate to="/dashboard" replace />
              )
            }
          />
        </Route>
      </Route>

      {/* Wildcard Fallback Redirect */}
      <Route
        path="*"
        element={<Navigate to={token && user ? '/dashboard' : '/'} replace />}
      />
    </Routes>
  );
}
