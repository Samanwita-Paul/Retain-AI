import React, { useState } from 'react';
import { LogIn, UserPlus, ArrowRight, AlertCircle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';

export default function AuthPage({ onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [devLoadingRole, setDevLoadingRole] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegister) {
        await api.register(name, email, password);
      } else {
        await api.login(email, password);
      }
      onAuthSuccess();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDevBypass = async (role) => {
    setError(null);
    setLoading(true);
    setDevLoadingRole(role);

    try {
      await api.devBypass(role);
      onAuthSuccess();
    } catch (err) {
      setError(err.message || 'Dev bypass failed to initialize.');
    } finally {
      setLoading(false);
      setDevLoadingRole(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Lab Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-slate-900 border border-slate-800 text-sky-400 font-mono font-bold text-lg mb-3">
            R
          </div>
          <h1 className="text-xl font-bold font-mono tracking-tight text-white">
            RETAIN-AI WORKBENCH
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
            Personalized Cognitive Retention Modeling & Delayed Recall Verification
          </p>
        </div>

        {/* Main Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-7 shadow-xl">
          {/* Quick Dev Bypass Box */}
          <div className="mb-6 p-4 rounded-lg bg-slate-950 border border-sky-500/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-sky-400 font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
                <span>Study Protocol Fast Entry</span>
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                Dev Bypass
              </span>
            </div>
            <p className="text-xs text-slate-300 mb-3 leading-relaxed">
              Instantly bypass login and enter with benchmark curriculum, practice attempts, and delayed recall verification records:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDevBypass('student')}
                className="py-2.5 px-3 rounded bg-sky-600 hover:bg-sky-500 text-white font-mono font-semibold text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {devLoadingRole === 'student' ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Enter as Student (P_001)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleDevBypass('admin')}
                className="py-2.5 px-3 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-mono text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {devLoadingRole === 'admin' ? (
                  <div className="w-3.5 h-3.5 border-2 border-slate-400/30 border-t-slate-400 rounded-full animate-spin"></div>
                ) : (
                  <span>Enter as Investigator (Admin)</span>
                )}
              </button>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-900 flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span>H_base: 72.0h</span>
              <span>Criterion: 70% recall</span>
              <span>Storage: SQLite / Postgres</span>
            </div>
          </div>

          {/* Form Divider */}
          <div className="relative flex items-center justify-center my-5">
            <div className="border-t border-slate-800 w-full"></div>
            <span className="bg-slate-900 px-3 text-[10px] font-mono uppercase tracking-wider text-slate-500 shrink-0">
              Manual Participant Authentication
            </span>
          </div>

          {/* Tab selector */}
          <div className="flex rounded bg-slate-950 p-1 mb-4 border border-slate-800">
            <button
              onClick={() => { setIsRegister(false); setError(null); }}
              className={`flex-1 py-1.5 text-xs font-mono font-medium rounded transition ${
                !isRegister ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsRegister(true); setError(null); }}
              className={`flex-1 py-1.5 text-xs font-mono font-medium rounded transition ${
                isRegister ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Register Participant
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded bg-rose-950/30 border border-rose-800/60 text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isRegister && (
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Participant Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Samanwita Paul"
                  className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500 font-mono"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Email Identifier</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@retain.ai"
                className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Passphrase</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-mono font-semibold border border-slate-700 transition flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {loading && devLoadingRole === null ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : isRegister ? (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register Participant Record</span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Authenticate Session</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Methodology Footer */}
        <p className="text-center text-[11px] font-mono text-slate-500 mt-5">
          Research Instrument • Ground Truth Delayed Recall Protocol
        </p>
      </div>
    </div>
  );
}
