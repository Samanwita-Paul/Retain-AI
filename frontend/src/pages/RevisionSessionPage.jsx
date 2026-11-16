import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, useParams, useOutletContext } from 'react-router-dom';
import { api } from '../services/api';

export default function RevisionSessionPage({ concept, setCurrentTab, setSelectedConcept }) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const outletCtx = useOutletContext?.() || {};

  const effectiveConcept =
    concept ||
    location.state?.concept ||
    outletCtx.selectedConcept ||
    (params.conceptId ? { id: parseInt(params.conceptId, 10) } : null);

  const activeConcept = effectiveConcept || {
    id: 1,
    name: 'Electrochemistry',
    subject_name: 'Chemistry',
  };

  const handleNav = (tab, path) => {
    if (setCurrentTab) setCurrentTab(tab);
    if (outletCtx.setCurrentTab) outletCtx.setCurrentTab(tab);
    navigate(path || `/${tab}`);
  };

  const [sessionId, setSessionId] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState('');

  // Interactive Recall Checklist dynamically tailored
  const [checklist, setChecklist] = useState([
    { id: 1, text: `Read core fundamental principles of ${activeConcept.name}`, done: false },
    { id: 2, text: 'Review key formulas, definitions, and boundary conditions', done: false },
    { id: 3, text: 'Work through a representative application or derivation', done: false },
    { id: 4, text: 'Self-explain the concept without referring to notes', done: false },
  ]);

  const timerRef = useRef(null);

  useEffect(() => {
    // Start revision session in backend on mount
    let isMounted = true;
    if (activeConcept?.id) {
      api.startRevision(activeConcept.id, 'concept_review', 'Active recall session')
        .then((sess) => {
          if (isMounted && sess?.id) {
            setSessionId(sess.id);
          }
        })
        .catch((err) => {
          console.warn('Could not initialize revision session in backend:', err);
        });
    }

    return () => {
      isMounted = false;
      clearInterval(timerRef.current);
    };
  }, [activeConcept?.id]);

  useEffect(() => {
    if (isRunning && !isCompleted) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning, isCompleted]);

  const toggleCheck = (id) => {
    setChecklist(
      checklist.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  };

  const doneCount = checklist.filter((item) => item.done).length;
  const progressPercent = Math.round((doneCount / checklist.length) * 100);

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins < 10 ? '0' + mins : mins}:${secs < 10 ? '0' + secs : secs}`;
  };

  const handleToggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setSeconds(0);
  };

  const handleMarkCompleted = async () => {
    setLoading(true);
    try {
      if (sessionId) {
        await api.completeRevision(
          sessionId,
          Math.max(30, seconds),
          notes || 'Completed structured active recall checklist.'
        );
      } else if (activeConcept?.id) {
        // Fallback: start and complete
        const s = await api.startRevision(activeConcept.id, 'concept_review', 'Active recall session');
        if (s?.id) {
          await api.completeRevision(
            s.id,
            Math.max(30, seconds),
            notes || 'Completed structured active recall checklist.'
          );
        }
      }
      setIsCompleted(true);
      setIsRunning(false);
      window.dispatchEvent(new CustomEvent('retention_update'));
    } catch (err) {
      console.error('Session completion error:', err);
      // Still show completed locally
      setIsCompleted(true);
      setIsRunning(false);
      window.dispatchEvent(new CustomEvent('retention_update'));
    } finally {
      setLoading(false);
    }
  };

  if (isCompleted) {
    return (
      <div className="max-w-xl mx-auto bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6 text-center my-8 animate-fade-in">
        <div className="w-14 h-14 rounded-full bg-[#EEF3F0] text-[#718777] border border-[#718777]/20 flex items-center justify-center mx-auto">
          <span className="material-symbols-outlined text-[32px]">task_alt</span>
        </div>

        <div>
          <h2 className="font-editorial text-3xl sm:text-4xl text-[#263456] font-normal">
            Revision Complete
          </h2>
          <p className="text-xs sm:text-sm text-[#68665E] mt-1.5 leading-relaxed max-w-md mx-auto">
            You completed a <strong>{formatTimer(seconds)}</strong> revision session for{' '}
            <strong>{activeConcept.name}</strong>. Your retention status has been updated.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] text-left">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#68665E]">Duration</span>
            <div className="font-sans text-xl font-bold text-[#263456] mt-0.5">{formatTimer(seconds)}</div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-[#68665E]">Checklist Items</span>
            <div className="font-sans text-xl font-bold text-[#718777] mt-0.5">{doneCount} of {checklist.length} done</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => {
              if (setSelectedConcept) {
                setSelectedConcept(activeConcept);
              }
              if (outletCtx.setSelectedConcept) {
                outletCtx.setSelectedConcept(activeConcept);
              }
              handleNav('quiz', '/quiz');
            }}
            className="w-full py-3 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white text-xs font-semibold transition cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">quiz</span>
            <span>Practice Quiz Now</span>
          </button>
          <button
            onClick={() => handleNav('dashboard', '/dashboard')}
            className="w-full py-3 rounded-xl bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-[#263456] text-xs font-semibold transition cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full pb-16 antialiased">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pt-1">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#68665E]">
            <span className="font-semibold text-[#263456]">{activeConcept.subject_name || 'Subject'}</span>
            <span>/</span>
            <span className="font-bold text-[#263456]">{activeConcept.name}</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] font-normal tracking-tight">
            Revision Session
          </h1>
          <p className="text-xs sm:text-sm text-[#68665E]">
            Deliberate, focused revision to reset memory decay and reinforce conceptual depth.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className="px-3 py-1 rounded-full bg-[#FFFCF6] border border-[#EAE1D3] text-xs font-semibold text-[#263456] shadow-xs">
            Session #{sessionId ? sessionId : 'Active'}
          </span>
        </div>
      </div>

      {/* Concept Overview Card */}
      <div className="bg-[#FFFCF6] border-l-4 border-l-[#263456] border-y border-r border-[#EAE1D3] rounded-r-2xl p-5 sm:p-6 mb-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] flex items-center justify-center shrink-0 mt-0.5">
            <span className="material-symbols-outlined text-[20px]">psychology</span>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-sans font-bold text-base sm:text-lg text-[#263456]">
                {activeConcept.name}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F8EFEA] text-[#C18A63] border border-[#EACFB9]">
                Revision Focus
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#68665E] leading-relaxed max-w-2xl">
              {activeConcept.description ||
                'Strengthen core theoretical axioms, review mathematical formulations, and reinforce mental models through active retrieval.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
          <button
            onClick={() => {
              if (setSelectedConcept) setSelectedConcept(activeConcept);
              if (outletCtx.setSelectedConcept) outletCtx.setSelectedConcept(activeConcept);
              handleNav('ai_coach', `/ai-coach/${activeConcept.id}`);
            }}
            className="px-4 py-2 bg-[#263456] hover:bg-[#18233C] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <span className="material-symbols-outlined text-[16px]">psychology</span>
            <span>Revise with AI Coach</span>
          </button>
          <button
            onClick={() => {
              if (setSelectedConcept) setSelectedConcept(activeConcept);
              if (outletCtx.setSelectedConcept) outletCtx.setSelectedConcept(activeConcept);
              handleNav('quiz', '/quiz');
            }}
            className="px-3.5 py-2 bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-[#263456] rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">quiz</span>
            <span>Practice Quiz</span>
          </button>
        </div>
      </div>

      {/* 2-Column Workspace: Left Study Guidance + Right Timer & Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Revision Framework & Notes (8 cols) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          {/* Study Framework Card */}
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
            <h3 className="font-sans font-bold text-base text-[#263456]">Core Recall Principles</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#FAF6EF]/60 border border-[#EAE1D3] flex flex-col gap-1">
                <span className="font-bold text-xs text-[#263456]">1. Concept Foundations</span>
                <p className="text-[11px] text-[#68665E] leading-relaxed">
                  Define key variables, underlying physical or algorithmic axioms, and boundary behaviors.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF6EF]/60 border border-[#EAE1D3] flex flex-col gap-1">
                <span className="font-bold text-xs text-[#263456]">2. Mathematical Form</span>
                <p className="text-[11px] text-[#68665E] leading-relaxed">
                  Verify unit dimensions, asymptotic limits, and proportional relationships between quantities.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF6EF]/60 border border-[#EAE1D3] flex flex-col gap-1">
                <span className="font-bold text-xs text-[#263456]">3. Self-Explanation</span>
                <p className="text-[11px] text-[#68665E] leading-relaxed">
                  Summarize why this concept works in your own words without checking source material.
                </p>
              </div>
            </div>
          </div>

          {/* Active Recall Notes Card */}
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-sans font-bold text-base text-[#263456]">Session Notes & Key Insights</h3>
              <span className="text-[11px] text-[#68665E]">Saved with this revision</span>
            </div>
            <textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Jot down formulas you struggled to recall, tricky edge cases, or mental mnemonics..."
              className="w-full p-3.5 rounded-xl bg-[#FAF6EF]/60 border border-[#EAE1D3] text-xs text-[#34332F] focus:outline-none focus:border-[#263456] leading-relaxed placeholder:text-[#68665E]/70"
            ></textarea>
          </div>
        </div>

        {/* Right Column: Timer, Checklist & Completion (4 cols) */}
        <aside className="col-span-12 lg:col-span-4 flex flex-col gap-5">
          {/* Active Timer Card */}
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 shadow-xs flex flex-col gap-4 text-center">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#68665E]">Timer</span>
              <span className="font-medium text-[#718777]">
                {isRunning ? 'Running' : 'Paused'}
              </span>
            </div>

            <div className="my-1">
              <div className="font-mono text-4xl sm:text-5xl font-bold text-[#263456] tracking-tight">
                {formatTimer(seconds)}
              </div>
              <span className="text-xs text-[#68665E] mt-1 block">Active Study Time</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EAE1D3]">
              <button
                type="button"
                onClick={handleToggleTimer}
                className="py-2 px-3 rounded-xl bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-xs font-semibold text-[#263456] flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {isRunning ? 'pause' : 'play_arrow'}
                </span>
                <span>{isRunning ? 'Pause' : 'Resume'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetTimer}
                className="py-2 px-3 rounded-xl bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-xs font-semibold text-[#68665E] flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Interactive Checklist Card */}
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 shadow-xs flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-sans font-bold text-sm text-[#263456]">Recall Checklist</h3>
              <span className="text-xs font-bold text-[#263456]">{progressPercent}%</span>
            </div>

            <div className="w-full h-1.5 bg-[#FAF6EF] border border-[#EAE1D3]/50 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#718777] rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>

            <div className="space-y-2 mt-1">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  onClick={() => toggleCheck(item.id)}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl cursor-pointer transition border text-xs ${
                    item.done
                      ? 'bg-[#EEF3F0]/60 border-[#718777]/30 text-[#263456]'
                      : 'bg-[#FAF6EF]/60 hover:bg-[#FAF6EF] border-[#EAE1D3] text-[#34332F]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 mt-0.5 rounded flex items-center justify-center shrink-0 border ${
                      item.done
                        ? 'bg-[#718777] border-[#718777] text-white'
                        : 'border-[#68665E] bg-white'
                    }`}
                  >
                    {item.done && (
                      <span className="material-symbols-outlined text-[12px] font-bold">check</span>
                    )}
                  </div>
                  <span className={`leading-snug ${item.done ? 'line-through text-[#68665E]' : ''}`}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>

            {/* Complete Button */}
            <button
              onClick={handleMarkCompleted}
              disabled={loading}
              className="mt-2 w-full py-2.5 rounded-xl bg-[#263456] text-white font-semibold text-xs hover:bg-[#18233C] transition shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  <span>Complete Revision Session</span>
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
