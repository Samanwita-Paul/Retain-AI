import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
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
  const [selectedConcept, setSelectedConcept] = useState(null);
  const [selectedRecallTest, setSelectedRecallTest] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = async () => {
    const curToken = authStorage.getToken();
    if (curToken) {
      try {
        const u = await api.getMe();
        setUser(u);
        setToken(curToken);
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
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // If not logged in, render the Auth page
  if (!token || !user) {
    return <AuthPage onAuthSuccess={checkAuth} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navigation */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            RETAIN.AI — Personalized Learning Retention & Forgetting Risk Evaluation
          </p>
          <p className="font-mono text-[11px] text-slate-600">
            FastAPI + Vite React + Half-Life Decay Model v1.0
          </p>
        </div>
      </footer>
    </div>
  );
}
