import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import CurriculumPage from './pages/CurriculumPage';
import QuizPage from './pages/QuizPage';
import RevisionQueuePage from './pages/RevisionQueuePage';
import RevisionSessionPage from './pages/RevisionSessionPage';
import DelayedRecallPage from './pages/DelayedRecallPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminExportPage from './pages/AdminExportPage';
import { api, authStorage } from './services/api';

export default function App() {
  const [user, setUser] = useState(authStorage.getUser());
  const [token, setToken] = useState(authStorage.getToken());
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [authView, setAuthView] = useState('landing'); // 'landing' or 'auth'
  const [selectedConcept, setSelectedConcept] = useState(null);
  const [selectedRecallTest, setSelectedRecallTest] = useState(null);
  const [queueCount, setQueueCount] = useState(7);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global search & subject filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');

  const checkAuth = async () => {
    const curToken = authStorage.getToken();
    if (curToken) {
      try {
        const u = await api.getMe();
        setUser(u);
        setToken(curToken);
        // Load initial queue count for sidebar badge
        api.getRevisionQueue().then((q) => {
          if (q && q.length) setQueueCount(q.length);
        }).catch(() => {});
      } catch (err) {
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
      setUser(authStorage.getUser());
      setToken(authStorage.getToken());
    };

    window.addEventListener('auth_change', handleAuthChange);
    return () => window.removeEventListener('auth_change', handleAuthChange);
  }, []);

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setToken(null);
    setCurrentTab('dashboard');
    setAuthView('landing');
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

  // Unauthenticated experience: Editorial Landing Page + Onboarding/Login
  if (!token || !user) {
    if (authView === 'landing') {
      return (
        <LandingPage
          onGetStarted={() => setAuthView('auth')}
          onLogin={() => setAuthView('auth')}
        />
      );
    }
    return (
      <AuthPage
        onAuthSuccess={checkAuth}
        onBackToHome={() => setAuthView('landing')}
      />
    );
  }

  // Authenticated experience: Editorial Ivory Workspace
  return (
    <div className="min-h-screen bg-[#F5F0E7] text-[#34332F] font-body antialiased flex flex-col selection:bg-[#EAE1D3] selection:text-[#263456]">
      {/* Sidebar (Desktop Fixed + Mobile Off-Canvas Drawer) */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          setCurrentTab(tab);
          setMobileMenuOpen(false);
        }}
        user={user}
        onLogout={handleLogout}
        queueCount={queueCount}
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
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      {/* Main Content Workspace */}
      <div className="pl-0 lg:pl-72 flex-1 flex flex-col w-full min-w-0 overflow-x-hidden transition-all duration-200">
        <main className="w-full pt-16 min-h-screen bg-[#F5F0E7] flex-1 min-w-0">
          <div className="p-3.5 sm:p-5 md:p-6 max-w-[1400px] mx-auto w-full min-w-0">
            {currentTab === 'dashboard' && (
              <DashboardPage
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
                setSelectedRecallTest={setSelectedRecallTest}
              />
            )}

            {currentTab === 'curriculum' && (
              <CurriculumPage
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            )}

            {currentTab === 'quiz' && (
              <QuizPage
                concept={selectedConcept}
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            )}

            {currentTab === 'queue' && (
              <RevisionQueuePage
                setCurrentTab={setCurrentTab}
                setSelectedConcept={setSelectedConcept}
              />
            )}

            {currentTab === 'revision_session' && (
              <RevisionSessionPage
                concept={selectedConcept}
                setCurrentTab={setCurrentTab}
              />
            )}

            {currentTab === 'recall' && (
              <DelayedRecallPage
                selectedTest={selectedRecallTest}
                setSelectedTest={setSelectedRecallTest}
                setCurrentTab={setCurrentTab}
              />
            )}

            {currentTab === 'analytics' && <AnalyticsPage />}

            {currentTab === 'admin' && <AdminExportPage />}
          </div>
        </main>
      </div>
    </div>
  );
}
