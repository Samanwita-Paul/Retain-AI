import React, { useState, useEffect, useRef } from 'react';
import { 
  Clock, 
  Play, 
  Pause,
  CheckCircle2, 
  BookOpen, 
  Award, 
  ArrowRight,
  ListChecks,
  FileText
} from 'lucide-react';
import { api } from '../services/api';

export default function RevisionSessionPage({ concept, setCurrentTab }) {
  const [activeSession, setActiveSession] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [notes, setNotes] = useState('');
  const [completedSession, setCompletedSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  const handleStartSession = async () => {
    if (!concept?.id) return;
    setLoading(true);
    try {
      const session = await api.startRevision(concept.id, 'concept_review', 'Structured cognitive revision');
      setActiveSession(session);
      setSeconds(0);
      setIsPaused(false);
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      alert(`Could not start revision session: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePause = () => {
    if (isPaused) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
      setIsPaused(false);
    } else {
      clearInterval(timerRef.current);
      setIsPaused(true);
    }
  };

  const handleCompleteSession = async () => {
    if (!activeSession) return;
    clearInterval(timerRef.current);
    setLoading(true);

    try {
      const completed = await api.completeRevision(
        activeSession.id,
        Math.max(1.0, seconds),
        notes
      );
      setCompletedSession(completed);
      setActiveSession(null);
    } catch (err) {
      alert(`Could not complete session: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!concept) {
    return (
      <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl p-8 max-w-lg mx-auto">
        <BookOpen className="w-10 h-10 text-slate-500 mx-auto mb-2 opacity-60" />
        <h3 className="text-sm font-bold font-mono text-white">No Target Concept Active</h3>
        <p className="text-xs text-slate-400 mt-1 mb-4 leading-relaxed">
          Select a concept unit from your revision queue to begin a timed study session.
        </p>
        <button
          onClick={() => setCurrentTab('queue')}
          className="px-4 py-2 rounded bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-semibold transition"
        >
          Open Revision Queue
        </button>
      </div>
    );
  }

  // Session Completed Confirmation View
  if (completedSession) {
    return (
      <div className="max-w-xl mx-auto bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between pb-4 border-b border-slate-800">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
              Session Persisted
            </span>
            <h2 className="text-lg font-bold font-mono text-white mt-0.5">
              Revision Session Verified
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Concept: <strong className="text-slate-200">{concept.name}</strong>
            </p>
          </div>
          <div className="p-2 rounded bg-slate-950 border border-slate-800 text-emerald-400 font-mono text-xs">
            Δ Reset: 0.0h
          </div>
        </div>

        <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-2">
          <span className="text-[10px] font-mono uppercase text-slate-400">Verified Study Duration</span>
          <div className="text-3xl font-bold font-mono text-white">
            {formatTimer(Math.floor(completedSession.duration_seconds))}
          </div>
          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            Logged with start and completion timestamps. Concept cognitive half-life timer has been reset to baseline.
          </p>
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            onClick={() => setCurrentTab('quiz')}
            className="flex-1 py-2 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-mono font-semibold transition"
          >
            Take Assessment Quiz
          </button>
          <button
            onClick={() => setCurrentTab('queue')}
            className="flex-1 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-medium border border-slate-700 transition"
          >
            Return to Queue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Session Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl px-5 py-4 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-sky-400 font-semibold">
            Structured Cognitive Review
          </span>
          <h1 className="text-base font-bold font-mono text-white mt-0.5">{concept.name}</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Explicit start & completion eliminates passive idle window artifacts.
          </p>
        </div>

        <div className="p-2 rounded bg-slate-950 border border-slate-800 text-sky-400">
          <BookOpen className="w-5 h-5" />
        </div>
      </div>

      {/* Main Study Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-7 space-y-5">
        {!activeSession ? (
          <div className="text-center py-8 space-y-3">
            <div className="w-12 h-12 rounded bg-slate-950 border border-slate-800 flex items-center justify-center mx-auto text-sky-400 font-mono">
              <Play className="w-5 h-5 ml-0.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold font-mono text-white">Initiate Active Study Protocol</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                Click below to begin timing. Focus strictly on definitions, core governing equations, and edge cases.
              </p>
            </div>
            <button
              onClick={handleStartSession}
              disabled={loading}
              className="py-2.5 px-6 rounded bg-sky-600 hover:bg-sky-500 text-white font-mono font-semibold text-xs transition disabled:opacity-50"
            >
              Start Session Timer
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Chronometer */}
            <div className="text-center py-6 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                Elapsed Active Revision Interval
              </span>
              <div className="text-4xl font-mono font-bold text-sky-400 tracking-tight mt-1">
                {formatTimer(seconds)}
              </div>
              <div className="flex items-center justify-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="py-1 px-3 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-slate-300 flex items-center gap-1.5"
                >
                  {isPaused ? <Play className="w-3 h-3 text-emerald-400" /> : <Pause className="w-3 h-3 text-amber-400" />}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
              </div>
            </div>

            {/* Protocol Checklist */}
            <div className="p-4 rounded bg-slate-950 border border-slate-800 space-y-2">
              <span className="text-xs font-mono font-semibold text-slate-300 flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-sky-400" />
                <span>Structured Active Recall Protocol</span>
              </span>
              <ul className="text-xs text-slate-400 space-y-1 pl-5 list-disc leading-relaxed font-sans">
                <li>Formulate core definitions without referencing external materials</li>
                <li>Re-derive foundational formulas and state variable relationships</li>
                <li>Verify boundary conditions and common conceptual failure modes</li>
              </ul>
            </div>

            {/* Session Notes */}
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" />
                <span>Session Observations & Re-derived Equations (Optional)</span>
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Log formulas, definitions reviewed, or concepts flagged for follow-up..."
                className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-sky-500 font-sans"
              />
            </div>

            {/* Complete Button */}
            <button
              onClick={handleCompleteSession}
              disabled={loading}
              className="w-full py-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-semibold text-xs transition flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete Revision Session (Log & Reset Decay)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
