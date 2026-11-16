import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, useParams, useOutletContext } from 'react-router-dom';
import { api } from '../services/api';

export default function QuizPage({ concept, setCurrentTab, setSelectedConcept }) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const outletCtx = useOutletContext?.() || {};

  const effectiveConcept =
    concept ||
    location.state?.concept ||
    outletCtx.selectedConcept ||
    (params.conceptId ? { id: parseInt(params.conceptId, 10) } : null);

  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [activeConcept, setActiveConcept] = useState(
    effectiveConcept || { id: 1, name: 'Electrochemistry', subject_name: 'Chemistry' }
  );

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [confidence, setConfidence] = useState(3);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [quizComplete, setQuizComplete] = useState(false);
  const [scoreHistory, setScoreHistory] = useState([]);

  // Chronometer timer starting from 0
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  const [showFormulaModal, setShowFormulaModal] = useState(false);

  const timerRef = useRef(null);

  useEffect(() => {
    // If no concept was selected initially, fetch subjects and select the first concept
    if (!concept) {
      api.getSubjects().then((subs) => {
        if (subs && subs.length > 0) {
          setAvailableSubjects(subs);
          const firstSub = subs[0];
          if (firstSub.concepts && firstSub.concepts.length > 0) {
            const c = firstSub.concepts[0];
            setActiveConcept({
              id: c.id,
              name: c.name,
              subject_name: firstSub.name,
            });
          }
        }
      }).catch(() => {});
    } else {
      setActiveConcept(concept);
    }
  }, [concept]);

  useEffect(() => {
    if (activeConcept?.id) {
      loadQuestions(activeConcept.id);
    }
  }, [activeConcept?.id]);

  useEffect(() => {
    if (!isTimerPaused && !result && !quizComplete) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isTimerPaused, result, quizComplete]);

  const loadQuestions = async (conceptId) => {
    setLoading(true);
    setResult(null);
    setCurrentIndex(0);
    setSelectedOption(null);
    setScoreHistory([]);
    setQuizComplete(false);
    setElapsedSeconds(0);

    try {
      const apiQuestions = await api.getQuiz(conceptId);
      if (apiQuestions && apiQuestions.length > 0) {
        const normalized = apiQuestions.map((q, idx) => ({
          ...q,
          prompt: q.prompt || q.question_text || `Question ${idx + 1}`,
          category: q.category || activeConcept.name,
        }));
        setQuestions(normalized);
      } else {
        setQuestions([]);
      }
    } catch (err) {
      console.warn('Could not load quiz questions from API:', err);
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins < 10 ? '0' + mins : mins}:${secs < 10 ? '0' + secs : secs}`;
  };

  const handleSubmitAnswer = async () => {
    if (!selectedOption || submitting) return;
    setSubmitting(true);

    const currentQ = questions[currentIndex];
    const duration = Math.max(1.0, elapsedSeconds);

    try {
      if (currentQ?.id) {
        const resp = await api.submitAttempt(
          currentQ.id,
          selectedOption,
          duration,
          confidence,
          'practice'
        );
        setResult(resp);
        setScoreHistory((prev) => [...prev, resp]);
        window.dispatchEvent(new CustomEvent('retention_update'));
      }
    } catch (err) {
      console.error('Failed to submit attempt:', err);
      // Fallback evaluation if offline
      const isCorrect = (selectedOption.toUpperCase() === (currentQ?.correct_option || 'A').toUpperCase());
      const fallbackResp = {
        is_correct: isCorrect,
        correct_option: currentQ?.correct_option || 'A',
        explanation: currentQ?.explanation || 'Attempt recorded locally.',
        response_time_seconds: duration,
        confidence,
      };
      setResult(fallbackResp);
      setScoreHistory((prev) => [...prev, fallbackResp]);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    setResult(null);
    setSelectedOption(null);
    setElapsedSeconds(0);
    setConfidence(3);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setQuizComplete(true);
    }
  };

  const currentQ = questions[currentIndex];
  const progressPercent = questions.length > 0
    ? Math.round(((currentIndex + 1) / questions.length) * 100)
    : 0;
  const correctCount = scoreHistory.filter((s) => s.is_correct).length;
  const accuracyScore = scoreHistory.length > 0
    ? Math.round((correctCount / scoreHistory.length) * 100)
    : 0;

  // Render Loading State
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-8 h-8 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-[#68665E] font-medium">Loading quiz questions for {activeConcept.name}...</p>
      </div>
    );
  }

  const handleNav = (tab, path) => {
    if (setCurrentTab) setCurrentTab(tab);
    if (outletCtx.setCurrentTab) outletCtx.setCurrentTab(tab);
    navigate(path || `/${tab}`);
  };

  // Render Empty State if no questions for this concept
  if (!questions || questions.length === 0) {
    return (
      <div className="max-w-xl mx-auto bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-4 text-center my-8">
        <div className="w-12 h-12 rounded-full bg-[#FAF6EF] text-[#7785A8] border border-[#EAE1D3] flex items-center justify-center mx-auto">
          <span className="material-symbols-outlined text-[28px]">quiz</span>
        </div>
        <h2 className="font-sans font-bold text-lg text-[#263456]">No practice questions found</h2>
        <p className="text-xs text-[#68665E] max-w-sm mx-auto">
          Questions for <strong>{activeConcept.name}</strong> have not been populated yet. Select another concept from your curriculum.
        </p>
        <div className="flex items-center justify-center gap-3 mt-2">
          <button
            onClick={() => handleNav('curriculum', '/curriculum')}
            className="px-4 py-2 rounded-xl bg-[#263456] text-white text-xs font-semibold hover:bg-[#18233C] transition cursor-pointer"
          >
            Browse Subjects
          </button>
          <button
            onClick={() => handleNav('dashboard', '/dashboard')}
            className="px-4 py-2 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] text-[#263456] text-xs font-semibold hover:bg-[#FAF6EF] transition cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Session Completed View
  if (quizComplete) {
    const totalDuration = scoreHistory.reduce((acc, item) => acc + (item.response_time_seconds || 15), 0);
    const avgLatency = scoreHistory.length > 0 ? (totalDuration / scoreHistory.length).toFixed(1) : '0.0';

    return (
      <div className="max-w-xl mx-auto bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6 text-center my-6 animate-fade-in">
        <div className="w-14 h-14 rounded-full bg-[#EEF3F0] text-[#718777] border border-[#718777]/20 flex items-center justify-center mx-auto">
          <span className="material-symbols-outlined text-[32px]">check_circle</span>
        </div>

        <div>
          <h2 className="font-editorial text-3xl sm:text-4xl text-[#263456] font-normal mt-1">
            Quiz Completed
          </h2>
          <p className="text-xs sm:text-sm text-[#68665E] mt-1 max-w-sm mx-auto leading-relaxed">
            Your answers for <strong>{activeConcept.name}</strong> have been recorded to calibrate your memory retention curve.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3]">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#68665E]">Accuracy</span>
            <div className="font-sans text-2xl font-bold text-[#263456] mt-0.5">{accuracyScore}%</div>
            <span className="text-[10px] text-[#718777]">{correctCount} of {scoreHistory.length} correct</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-[#68665E]">Avg Latency</span>
            <div className="font-sans text-2xl font-bold text-[#263456] mt-0.5">{avgLatency}s</div>
            <span className="text-[10px] text-[#68665E]">Per prompt</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-[#68665E]">Total Time</span>
            <div className="font-sans text-2xl font-bold text-[#263456] mt-0.5">{formatTimer(Math.round(totalDuration))}</div>
            <span className="text-[10px] text-[#68665E]">{scoreHistory.length} questions</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => {
              setCurrentIndex(0);
              setResult(null);
              setQuizComplete(false);
              setScoreHistory([]);
              setSelectedOption(null);
              setElapsedSeconds(0);
            }}
            className="w-full py-3 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white text-xs font-semibold transition cursor-pointer shadow-sm"
          >
            Retake Quiz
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

  const isBiotSavartOrPhysics =
    activeConcept?.name?.toLowerCase().includes('magnet') ||
    activeConcept?.name?.toLowerCase().includes('biot') ||
    activeConcept?.subject_name?.toLowerCase().includes('phys');

  return (
    <div className="flex flex-col w-full pb-16 antialiased">
      {/* Header Block */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between py-2 mb-4 gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] tracking-tight font-normal">
            Practice Quiz
          </h1>
          <p className="text-xs sm:text-sm text-[#68665E]">
            Active retrieval practice on <strong>{activeConcept.name}</strong> ({activeConcept.subject_name || 'Subject'})
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsTimerPaused(!isTimerPaused)}
            className="px-3.5 py-2 rounded-xl bg-[#FFFCF6] hover:bg-[#FAF6EF] border border-[#EAE1D3] text-[#34332F] text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-[#7785A8]">
              {isTimerPaused ? 'play_arrow' : 'pause'}
            </span>
            <span>{isTimerPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFormulaModal(true)}
            className="px-3.5 py-2 rounded-xl bg-[#FFFCF6] hover:bg-[#FAF6EF] border border-[#EAE1D3] text-[#34332F] text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-[#7785A8]">help_outline</span>
            <span>Reference</span>
          </button>
        </div>
      </div>

      {/* Quiz Progress & Curriculum Strip */}
      <section className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl shadow-xs p-4 sm:p-5 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] text-xs font-bold">
              {activeConcept.subject_name || 'Curriculum'}
            </span>
            <span className="text-[#DCD0C0] text-xs">/</span>
            <span className="text-xs font-bold text-[#263456]">{activeConcept.name}</span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5 font-mono text-[#263456]">
              <span className="material-symbols-outlined text-[16px] text-[#7785A8]">timer</span>
              <span>{formatTimer(elapsedSeconds)}</span>
            </div>
            <div className="flex items-center gap-1 text-[#68665E]">
              <span>Question {currentIndex + 1} of {questions.length}</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 w-full h-1.5 bg-[#FAF6EF] border border-[#EAE1D3]/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#263456] rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
      </section>

      {/* 12-Column Grid: Question Canvas + Side Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Question Box (8 cols) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 sm:p-8 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold text-[#505E7F] bg-[#FAF6EF] border border-[#EAE1D3]">
                Question {currentIndex + 1}
              </span>
              <span className="text-xs text-[#68665E]">{activeConcept.name}</span>
            </div>

            {/* Prompt */}
            <h2 className="font-sans text-base sm:text-lg text-[#263456] font-bold tracking-tight mb-5 leading-relaxed">
              {currentQ.prompt}
            </h2>

            {/* Optional diagram only if Physics/Magnetism context */}
            {isBiotSavartOrPhysics && currentIndex === 0 && (
              <div className="p-3 mb-5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col sm:flex-row items-center gap-4">
                <div className="w-24 h-20 shrink-0 flex items-center justify-center bg-[#FFFCF6] border border-[#EAE1D3] rounded-lg p-1.5">
                  <svg className="w-full h-full text-[#505E7F]" fill="none" stroke="currentColor" viewBox="0 0 100 100">
                    <ellipse cx="50" cy="50" rx="36" ry="36" stroke="#263456" strokeWidth="2.5" />
                    <path d="M 50 14 L 56 11 L 53 18 Z" fill="#263456" />
                    <line stroke="#7785A8" strokeDasharray="2 2" strokeWidth="1.5" x1="50" x2="86" y1="50" y2="50" />
                    <circle cx="50" cy="50" fill="#263456" r="3" />
                    <text className="font-editorial text-[10px] fill-current italic text-[#7785A8]" x="64" y="44">R</text>
                    <text className="font-editorial text-[11px] fill-current font-bold text-[#263456]" x="46" y="65">B</text>
                  </svg>
                </div>
                <p className="text-xs text-[#68665E] leading-relaxed">
                  Infinitesimal segment <span className="italic font-serif">dℓ</span> along the loop perimeter normal to radial vector <span className="italic font-serif">r</span>.
                </p>
              </div>
            )}

            {/* Options Deck */}
            <div className="space-y-2.5 mb-6">
              {[
                { key: 'A', text: currentQ.option_a },
                { key: 'B', text: currentQ.option_b },
                { key: 'C', text: currentQ.option_c },
                { key: 'D', text: currentQ.option_d },
              ].map(({ key, text }) => {
                const isSelected = selectedOption === key;
                return (
                  <div
                    key={key}
                    onClick={() => {
                      if (!result) setSelectedOption(key);
                    }}
                    className={`flex items-start p-3.5 sm:p-4 rounded-xl cursor-pointer transition-all border ${
                      isSelected
                        ? 'bg-[#ECE5D8] border-[#263456] shadow-xs'
                        : 'bg-[#FAF6EF]/60 hover:bg-[#FAF6EF] border-[#EAE1D3]'
                    } ${result ? 'pointer-events-none' : ''}`}
                  >
                    <div
                      className={`w-6 h-6 mt-0.5 rounded-full flex items-center justify-center shrink-0 transition-transform ${
                        isSelected
                          ? 'bg-[#263456] text-white scale-105'
                          : 'bg-[#EAE1D3] text-[#68665E]'
                      }`}
                    >
                      <span className="text-xs font-semibold">{key}</span>
                    </div>
                    <div className="ml-3.5 flex flex-col flex-1">
                      <span className="text-xs sm:text-sm text-[#34332F] leading-snug">
                        {text}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Confidence Selector */}
            {!result && (
              <div className="p-4 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] mb-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
                  <label className="text-xs font-bold text-[#263456] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-[#7785A8]">psychology</span>
                    <span>Confidence Rating</span>
                  </label>
                  <span className="text-xs text-[#68665E]">How confident are you in your answer?</span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {[
                    { val: 1, label: 'Guessing' },
                    { val: 2, label: 'Slight' },
                    { val: 3, label: 'Moderate' },
                    { val: 4, label: 'Confident' },
                    { val: 5, label: 'Certain' },
                  ].map(({ val, label }) => {
                    const isPicked = confidence === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setConfidence(val)}
                        className={`flex flex-col items-center justify-center p-2 rounded-xl text-center transition cursor-pointer border ${
                          isPicked
                            ? 'bg-[#263456] text-white border-[#263456] shadow-xs'
                            : 'bg-[#FFFCF6] border-[#EAE1D3] hover:bg-[#ECE5D8] text-[#505E7F]'
                        }`}
                      >
                        <span className="text-sm font-bold">{val}</span>
                        <span className="text-[10px] mt-0.5 hidden sm:inline">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {!result ? (
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EAE1D3]">
                <button
                  type="button"
                  onClick={handleSubmitAnswer}
                  disabled={!selectedOption || submitting}
                  className="px-6 py-2.5 rounded-xl bg-[#263456] text-white hover:bg-[#18233C] text-xs sm:text-sm font-semibold transition shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <span>Check Answer</span>
                  )}
                </button>
              </div>
            ) : (
              /* Answer Feedback Card */
              <div className={`p-4 rounded-xl border mt-4 ${
                result.is_correct
                  ? 'bg-[#EEF3F0] border-[#718777]/40 text-[#263456]'
                  : 'bg-[#F8EFEA] border-[#C18A63]/40 text-[#263456]'
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`material-symbols-outlined text-[20px] ${
                    result.is_correct ? 'text-[#718777]' : 'text-[#C18A63]'
                  }`}>
                    {result.is_correct ? 'check_circle' : 'cancel'}
                  </span>
                  <span className="font-bold text-sm">
                    {result.is_correct ? 'Correct Answer' : `Incorrect (Correct: Option ${result.correct_option})`}
                  </span>
                </div>
                {result.explanation && (
                  <p className="text-xs text-[#34332F] leading-relaxed mb-3">
                    {result.explanation}
                  </p>
                )}
                <div className="flex justify-end pt-2 border-t border-black/10">
                  <button
                    onClick={handleNextQuestion}
                    className="px-5 py-2 bg-[#263456] text-white rounded-xl text-xs font-semibold hover:bg-[#18233C] transition cursor-pointer flex items-center gap-1.5"
                  >
                    <span>{currentIndex + 1 < questions.length ? 'Next Question' : 'Finish Quiz'}</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Side Progress & Matrix (4 cols) */}
        <aside className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 shadow-xs">
            <h3 className="font-sans font-bold text-sm text-[#263456] mb-3">Session Progress</h3>

            <div className="p-3.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] mb-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[#68665E]">Accuracy</span>
                <div className="text-2xl font-bold text-[#263456] mt-0.5">{accuracyScore}%</div>
                <span className="text-[11px] text-[#68665E]">{correctCount} of {scoreHistory.length} answered</span>
              </div>
              <div className="w-12 h-12 rounded-full bg-[#FFFCF6] border border-[#EAE1D3] flex items-center justify-center font-bold text-xs text-[#263456]">
                {currentIndex + 1}/{questions.length}
              </div>
            </div>

            {/* Questions Grid Matrix */}
            <div>
              <span className="text-[11px] font-semibold text-[#68665E] block mb-2">Question Matrix</span>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const historyItem = scoreHistory[idx];
                  const isCurrent = idx === currentIndex;
                  let bg = 'bg-[#FAF6EF] text-[#68665E] border-[#EAE1D3]';
                  if (historyItem) {
                    bg = historyItem.is_correct
                      ? 'bg-[#EEF3F0] text-[#718777] border-[#718777]/30 font-bold'
                      : 'bg-[#F8EFEA] text-[#C18A63] border-[#C18A63]/30 font-bold';
                  } else if (isCurrent) {
                    bg = 'bg-[#263456] text-white border-[#263456] font-bold shadow-xs';
                  }

                  return (
                    <div
                      key={q.id || idx}
                      className={`h-8 rounded-lg border flex items-center justify-center text-xs transition ${bg}`}
                    >
                      {idx + 1}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Formula Reference Modal */}
      {showFormulaModal && (
        <div className="fixed inset-0 bg-[#263456]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE1D3]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#263456]">functions</span>
                <h3 className="font-sans font-bold text-base text-[#263456]">Reference Sheet</h3>
              </div>
              <button onClick={() => setShowFormulaModal(false)} className="text-[#68665E] hover:text-[#263456] cursor-pointer">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3]">
                <div className="font-bold text-[#263456]">Memory Decay Model</div>
                <div className="font-mono text-xs text-[#263456] mt-0.5">R(t) = 2^(-Δt / H)</div>
                <p className="text-[11px] text-[#68665E] mt-1">R(t) = retention probability; Δt = elapsed time; H = concept half-life.</p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3]">
                <div className="font-bold text-[#263456]">{activeConcept.name}</div>
                <div className="text-[11px] text-[#68665E] mt-0.5">
                  Focus on underlying principles, definition boundaries, and core algebraic relations.
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowFormulaModal(false)}
              className="mt-2 w-full py-2 rounded-xl bg-[#263456] text-white text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
