import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, useParams, useOutletContext } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { api } from '../services/api';

function AIResponse({ content }) {
  return (
    <div className="ai-response">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false }]]}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

const CONCEPT_REFERENCE_GUIDES = {
  recursion: {
    governingPrinciple: "A recursive function delegates subproblems to itself, requiring a strict base case to terminate execution and prevent stack overflow.",
    recallStrategy: "Check base case termination first, confirm recursive step converges (e.g. n - 1), and use recurrence relations T(n) = aT(n/b) + f(n) to determine complexity.",
    keyFormulas: "T(n) = aT(n/b) + O(n^d) | Stack Depth = O(Tree Depth)"
  },
  magnetic: {
    governingPrinciple: "Magnetic fields exert force perpendicular to both particle velocity and field lines (F = q(v × B)), meaning magnetic forces alter direction but perform zero work.",
    recallStrategy: "Apply the Right-Hand Rule (Thumb = v, Fingers = B, Palm = F for q > 0; reverse for electrons) and check if v is parallel to B (F = 0).",
    keyFormulas: "F = qvB sin θ | r = mv / (qB) | W = 0 J"
  },
  electrochem: {
    governingPrinciple: "Electrochemical reactions couple electron flow to Gibbs energy: Oxidation occurs at the Anode (AN OX) and Reduction at the Cathode (RED CAT).",
    recallStrategy: "Standard potential E° is intensive (never multiply by reaction coefficients). Use the Nernst equation for non-standard concentration shifts.",
    keyFormulas: "E°cell = E°cathode - E°anode | E = E° - (0.0592/n) log Q | ΔG° = -nFE°"
  },
  integration: {
    governingPrinciple: "Definite integration evaluates net signed accumulation under a curve via the Fundamental Theorem of Calculus (∫ f(x)dx = F(b) - F(a)).",
    recallStrategy: "Check for odd symmetry over [-a, a] (equals 0), convert integration bounds immediately during u-substitution, and check for discontinuities in the interval.",
    keyFormulas: "∫ f(x)dx = F(b) - F(a) | ∫ u dv = uv - ∫ v du | King's Property"
  }
};

const getConceptSummary = (conceptName, subjectName) => {
  const c = (conceptName || '').toLowerCase();
  if (c.includes('recursion')) return CONCEPT_REFERENCE_GUIDES.recursion;
  if (c.includes('magnetic')) return CONCEPT_REFERENCE_GUIDES.magnetic;
  if (c.includes('electrochem')) return CONCEPT_REFERENCE_GUIDES.electrochem;
  if (c.includes('integrat') || c.includes('integral')) return CONCEPT_REFERENCE_GUIDES.integration;
  return {
    governingPrinciple: `${conceptName || 'This topic'} is governed by fundamental conservation principles and core relationships in ${subjectName || 'this subject'}.`,
    recallStrategy: "Identify initial variables, isolate the target parameter, and verify boundary limits before calculation.",
    keyFormulas: "Check governing definitions and unit dimensions."
  };
};

export default function AICoachPage({ concept: propConcept, setCurrentTab, setSelectedConcept }) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const outletCtx = useOutletContext?.() || {};

  const handleNav = (tab, path) => {
    if (setCurrentTab) setCurrentTab(tab);
    if (outletCtx.setCurrentTab) outletCtx.setCurrentTab(tab);
    navigate(path || `/${tab}`);
  };

  const setConcept = (c) => {
    if (setSelectedConcept) setSelectedConcept(c);
    if (outletCtx.setSelectedConcept) outletCtx.setSelectedConcept(c);
  };

  // Determine active concept: only auto-select if route param or navigation state specifies it
  const [activeConcept, setActiveConcept] = useState(() => {
    if (params.conceptId) return null; // Will resolve via resolveConceptFromId
    if (location.state?.concept) return location.state.concept;
    return null;
  });

  // Curriculum & Queue for concept picker when none selected
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [queueItems, setQueueItems] = useState([]);
  const [loadingCurriculum, setLoadingCurriculum] = useState(false);
  const [conceptSearch, setConceptSearch] = useState('');
  const [showTopicSwitcher, setShowTopicSwitcher] = useState(false);

  // Session state
  const [session, setSession] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [startingSession, setStartingSession] = useState(false);
  const [completingSession, setCompletingSession] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);

  // Configuration options for new session
  const [sessionMode, setSessionMode] = useState('interactive_coaching');
  const [difficultyPreference, setDifficultyPreference] = useState('intermediate');
  const [explanationStyle, setExplanationStyle] = useState('simple');
  const [learningNotes, setLearningNotes] = useState('');

  // Active interaction state
  const [inputMessage, setInputMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [pendingUserMessage, setPendingUserMessage] = useState(null);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [confidenceRating, setConfidenceRating] = useState(3);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [activeHint, setActiveHint] = useState(null);
  const [loadingHint, setLoadingHint] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [activeFeedback, setActiveFeedback] = useState(null);
  const [generatingQuestion, setGeneratingQuestion] = useState(false);

  // Active Session Timer
  const [seconds, setSeconds] = useState(0);
  const timerRef = useRef(null);
  const chatBottomRef = useRef(null);

  // Always load curriculum options on mount
  useEffect(() => {
    loadConceptOptions();
  }, []);

  // Resolve concept if ID is provided in route
  useEffect(() => {
    if (params.conceptId) {
      resolveConceptFromId(parseInt(params.conceptId, 10));
    }
  }, [params.conceptId]);

  const loadConceptOptions = async () => {
    setLoadingCurriculum(true);
    try {
      const [subs, q] = await Promise.all([
        api.getSubjects().catch(() => []),
        api.getRevisionQueue().catch(() => []),
      ]);
      setAvailableSubjects(subs || []);
      setQueueItems(q || []);
    } catch (err) {
      console.error('Failed to load concept options:', err);
    } finally {
      setLoadingCurriculum(false);
    }
  };

  const resolveConceptFromId = async (cId) => {
    try {
      const subs = await api.getSubjects();
      setAvailableSubjects(subs || []);
      for (const s of subs) {
        const found = s.concepts?.find((c) => c.id === cId);
        if (found) {
          setActiveConcept({
            id: found.id,
            name: found.name,
            subject_name: s.name,
            difficulty_level: found.difficulty_level,
            description: found.description,
          });
          return;
        }
      }
    } catch (err) {
      console.warn('Could not resolve concept from id:', err);
    }
  };

  const handleSelectConcept = (newConcept) => {
    setActiveConcept({
      id: newConcept.id,
      name: newConcept.name,
      subject_name: newConcept.subject_name || newConcept.subject?.name || 'Academic',
      difficulty_level: newConcept.difficulty_level || 2,
      description: newConcept.description,
    });
    setConcept(newConcept);
    setSession(null);
    setSessionId(null);
    setIsCompleted(false);
    setActiveQuestion(null);
    setActiveFeedback(null);
    setSelectedOption('');
    setActiveHint(null);
    setShowHint(false);
    setShowTopicSwitcher(false);
    setPendingUserMessage(null);
    navigate(`/ai-coach/${newConcept.id}`, { replace: true });
  };

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.messages, pendingUserMessage, sendingMessage, activeFeedback, generatingQuestion]);

  // Session Duration Timer
  useEffect(() => {
    if (session && session.status === 'active' && !isCompleted) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [session?.status, isCompleted]);

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins < 10 ? '0' + mins : mins}:${secs < 10 ? '0' + secs : secs}`;
  };

  // Start new AI Revision Session
  const handleStartSession = async () => {
    if (!activeConcept?.id) return;
    setStartingSession(true);
    try {
      const newSession = await api.startAICoachSession(
        activeConcept.id,
        sessionMode,
        difficultyPreference,
        explanationStyle,
        learningNotes
      );
      setSession(newSession);
      setSessionId(newSession.id);
      setIsCompleted(false);
      setSeconds(0);

      // Check for first practice question if in practice mode
      if (newSession.practice_questions && newSession.practice_questions.length > 0) {
        const firstUnanswered = newSession.practice_questions.find((q) => q.student_answer == null);
        if (firstUnanswered) {
          setActiveQuestion(firstUnanswered);
          setSelectedOption('');
          setConfidenceRating(3);
          setActiveHint(null);
          setActiveFeedback(null);
        }
      }
    } catch (err) {
      alert(`Could not start AI Revision Session: ${err.message}`);
    } finally {
      setStartingSession(false);
    }
  };

  // Send student message / question to AI
  const handleSendMessage = async (customMessage = null, interactionType = 'user_message', extraParams = {}) => {
    const textToSend = (customMessage != null ? customMessage : inputMessage).trim();
    if (!textToSend || !sessionId || sendingMessage) return;

    if (customMessage == null) {
      setInputMessage('');
    }
    // Optimistic instantaneous display on right side
    setPendingUserMessage(textToSend);
    setSendingMessage(true);

    try {
      await api.sendAICoachMessage(
        sessionId,
        textToSend,
        interactionType,
        extraParams.explanationStyle || null,
        extraParams.targetDifficulty || null
      );
      // Reload updated session
      const refreshed = await api.getAICoachSession(sessionId);
      setSession(refreshed);
    } catch (err) {
      alert(`Failed to send message: ${err.message}`);
    } finally {
      setPendingUserMessage(null);
      setSendingMessage(false);
    }
  };

  // Generate next practice question
  const handleGenerateNextQuestion = async (difficulty = null) => {
    if (!sessionId || generatingQuestion) return;
    setGeneratingQuestion(true);
    setActiveFeedback(null);
    setSelectedOption('');
    setActiveHint(null);
    setShowHint(false);
    setConfidenceRating(3);

    try {
      const newQ = await api.generateAIPracticeQuestion(sessionId, difficulty || difficultyPreference);
      setActiveQuestion(newQ);
      // Reload session messages
      const refreshed = await api.getAICoachSession(sessionId);
      setSession(refreshed);
    } catch (err) {
      alert(`Failed to generate question: ${err.message}`);
    } finally {
      setGeneratingQuestion(false);
    }
  };

  // Submit practice answer with confidence
  const handleSubmitAnswer = async () => {
    if (!activeQuestion || !selectedOption || !sessionId || submittingAnswer) return;
    setSubmittingAnswer(true);

    try {
      const evalResult = await api.submitAIPracticeAnswer(
        sessionId,
        activeQuestion.id,
        selectedOption,
        confidenceRating
      );
      setActiveFeedback(evalResult);

      // Refresh session
      const refreshed = await api.getAICoachSession(sessionId);
      setSession(refreshed);

      // Update active question with answered state
      const updatedQ = refreshed.practice_questions.find((q) => q.id === activeQuestion.id);
      if (updatedQ) {
        setActiveQuestion(updatedQ);
      }
    } catch (err) {
      alert(`Failed to evaluate answer: ${err.message}`);
    } finally {
      setSubmittingAnswer(false);
    }
  };

  // Request a hint for active practice question
  const handleRequestHint = async () => {
    if (!activeQuestion || !sessionId || loadingHint) return;
    if (activeHint) {
      setShowHint(!showHint);
      return;
    }

    setLoadingHint(true);
    try {
      const data = await api.getAIPracticeHint(sessionId, activeQuestion.id);
      setActiveHint(data.hint || 'Focus on the fundamental definitions of this concept.');
      setShowHint(true);
    } catch (err) {
      setActiveHint('Recall how the governing equations behave under boundary conditions.');
      setShowHint(true);
    } finally {
      setLoadingHint(false);
    }
  };

  // Finish session
  const handleCompleteSession = async () => {
    if (!sessionId || completingSession) return;
    setCompletingSession(true);

    try {
      const completed = await api.completeAICoachSession(sessionId, learningNotes, seconds);
      setSession(completed);
      setIsCompleted(true);
      setShowCompleteModal(true);
      // Dispatch retention update event so header and sidebar meters update
      window.dispatchEvent(new Event('retention_update'));
    } catch (err) {
      alert(`Failed to complete session: ${err.message}`);
    } finally {
      setCompletingSession(false);
    }
  };

  // -------------------------------------------------------------------------
  // RENDER: CONCEPT SELECTION SCREEN (If no concept selected)
  // -------------------------------------------------------------------------
  if (!activeConcept) {
    const filteredQueue = queueItems.filter((q) =>
      q.concept_name?.toLowerCase().includes(conceptSearch.toLowerCase()) ||
      q.subject_name?.toLowerCase().includes(conceptSearch.toLowerCase())
    );

    return (
      <div className="flex flex-col w-full gap-6 pb-16 antialiased">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#263456] text-[#FFFCF6] text-[11px] font-bold tracking-wide uppercase">
                Adaptive Cognitive System
              </span>
              <span className="text-xs font-semibold text-[#718777] flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#718777] animate-pulse"></span>
                AI Active Recall
              </span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] font-normal tracking-tight">
              Personalised AI Revision Coach
            </h1>
            <p className="text-xs sm:text-sm text-[#68665E]">
              Select a concept from your revision queue or syllabus to begin an individualised, adaptive study session.
            </p>
          </div>

          <button
            onClick={() => handleNav('queue', '/queue')}
            className="px-4 py-2 bg-[#FFFCF6] border border-[#EAE1D3] text-[#263456] rounded-xl text-xs font-semibold hover:bg-[#FAF6EF] transition flex items-center gap-2 self-start sm:self-auto cursor-pointer shadow-xs"
          >
            <span className="material-symbols-outlined text-[17px]">alarm_on</span>
            <span>View Full Queue</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative w-full max-w-md">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-[#7785A8]">
            search
          </span>
          <input
            type="text"
            value={conceptSearch}
            onChange={(e) => setConceptSearch(e.target.value)}
            placeholder="Search concepts or subjects..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] text-xs sm:text-sm text-[#34332F] placeholder-[#7785A8] focus:outline-none focus:ring-2 focus:ring-[#263456]/20 shadow-xs"
          />
        </div>

        {/* High Priority Candidates from Revision Queue */}
        <div className="flex flex-col gap-3">
          <h2 className="font-sans font-bold text-sm sm:text-base text-[#263456] flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#C18A63]">priority_high</span>
            <span>Recommended for AI Revision (High Forgetting Risk)</span>
          </h2>

          {loadingCurriculum ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredQueue.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredQueue.map((item) => {
                const isHigh = item.risk_band === 'Higher risk' || (item.risk_score && item.risk_score > 0.5);
                const recall = item.recall_probability != null ? Math.round(item.recall_probability * 100) : 60;
                return (
                  <div
                    key={item.concept_id}
                    className="p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] hover:border-[#263456]/40 transition shadow-xs flex flex-col justify-between gap-4 group"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#FAF6EF] text-[#68665E] text-[10px] font-semibold uppercase tracking-wider">
                          {item.subject_name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isHigh
                              ? 'bg-[#F8EFEA] text-[#C18A63] border-[#EACFB9]'
                              : 'bg-[#EDF1F7] text-[#505E7F] border-[#D5DCEB]'
                          }`}
                        >
                          {item.risk_band}
                        </span>
                      </div>
                      <h3 className="font-sans font-bold text-base text-[#263456] group-hover:text-[#18233C] transition">
                        {item.concept_name}
                      </h3>
                      <p className="text-xs text-[#68665E] line-clamp-2">
                        {item.risk_explanation || 'Longitudinal decay tracking and personalized memory consolidation.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#EAE1D3]">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold">Estimated Recall</span>
                        <span className="text-xs font-bold text-[#263456]">{recall}%</span>
                      </div>
                      <button
                        onClick={() => handleSelectConcept({
                          id: item.concept_id,
                          name: item.concept_name,
                          subject_name: item.subject_name,
                          difficulty_level: item.difficulty_level || 2,
                          description: item.risk_explanation,
                        })}
                        className="px-3.5 py-1.5 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <span>Select Concept</span>
                        <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] text-center text-xs text-[#68665E]">
              No high-risk queue items matching search. Check your subjects below to practice any topic.
            </div>
          )}
        </div>

        {/* Full Curriculum Listing */}
        <div className="flex flex-col gap-4 mt-4">
          <h2 className="font-sans font-bold text-sm sm:text-base text-[#263456] flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#7785A8]">menu_book</span>
            <span>All Curriculum Subjects</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {availableSubjects.map((sub) => (
              <div key={sub.id} className="p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-sans font-bold text-base text-[#263456]">{sub.name}</h3>
                  <span className="text-xs font-medium text-[#7785A8]">{sub.concepts?.length || 0} Concepts</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sub.concepts?.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => handleSelectConcept({ ...c, subject_name: sub.name })}
                      className="px-3 py-1.5 rounded-xl bg-[#FAF6EF] hover:bg-[#263456] hover:text-white border border-[#EAE1D3] text-[#263456] text-xs font-medium transition cursor-pointer"
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // RENDER: SESSION CONFIGURATION SCREEN (If concept chosen but session not started)
  // -------------------------------------------------------------------------
  if (!session) {
    return (
      <div className="flex flex-col w-full max-w-4xl mx-auto gap-6 pb-16 antialiased">
        {/* Back Link */}
        <button
          onClick={() => {
            setActiveConcept(null);
            navigate('/ai-coach');
          }}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#68665E] hover:text-[#263456] transition cursor-pointer self-start"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Choose a different concept</span>
        </button>

        {/* Concept Card Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] text-[11px] font-bold uppercase tracking-wider">
                {activeConcept.subject_name || 'Subject'}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-[#EEF3F0] border border-[#CADBCF] text-[#718777] text-[11px] font-bold">
                Difficulty Level {activeConcept.difficulty_level || 2}/5
              </span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] font-normal tracking-tight">
              {activeConcept.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#68665E] max-w-xl">
              {activeConcept.description || 'Targeted cognitive revision session using empirical retention analytics.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col items-center justify-center text-center min-w-[140px] shrink-0">
            <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold">Pedagogical Mode</span>
            <span className="font-sans text-sm font-bold text-[#263456] mt-0.5">Adaptive Tutor</span>
            <span className="text-[10px] text-[#718777] font-semibold mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#718777]"></span>
              Cognitive Calibration
            </span>
          </div>
        </div>

        {/* Configuration Setup Form */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-6">
          <h2 className="font-sans font-bold text-lg text-[#263456]">
            Configure Your AI Revision Session
          </h2>

          {/* Module Selection */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[#68665E] uppercase tracking-wider">
              Revision Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'interactive_coaching',
                  title: 'Interactive Coaching',
                  desc: 'Holistic explanation followed by targeted practice questions and follow-up guidance.',
                  icon: 'psychology',
                },
                {
                  id: 'practice_questions',
                  title: 'Practice & Feedback',
                  desc: 'Jump straight into AI-generated questions with confidence tracking and misconception analysis.',
                  icon: 'quiz',
                },
                {
                  id: 'concept_explanation',
                  title: 'Deep Concept Revision',
                  desc: 'Comprehensive step-by-step conceptual walkthrough, formulas, and common traps.',
                  icon: 'menu_book',
                },
              ].map((m) => (
                <div
                  key={m.id}
                  onClick={() => setSessionMode(m.id)}
                  className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col gap-2 ${
                    sessionMode === m.id
                      ? 'bg-[#263456] text-white border-[#263456] shadow-sm'
                      : 'bg-[#FFFCF6] text-[#34332F] border-[#EAE1D3] hover:border-[#263456]/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`material-symbols-outlined text-[20px] ${sessionMode === m.id ? 'text-white' : 'text-[#7785A8]'}`}>
                      {m.icon}
                    </span>
                    <span className="font-sans font-bold text-xs sm:text-sm">{m.title}</span>
                  </div>
                  <p className={`text-[11px] leading-relaxed ${sessionMode === m.id ? 'text-white/80' : 'text-[#68665E]'}`}>
                    {m.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Explanation Style Preference */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[#68665E] uppercase tracking-wider">
              Starting Explanation Style
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'simple', label: 'Simple Language', icon: 'sentiment_satisfied' },
                { id: 'step_by_step', label: 'Step-by-Step', icon: 'format_list_numbered' },
                { id: 'example_based', label: 'Example-Based', icon: 'lightbulb' },
                { id: 'formulas', label: 'Important Formulas', icon: 'functions' },
                { id: 'common_mistakes', label: 'Common Traps', icon: 'report_problem' },
                { id: 'quick_revision', label: 'Quick Recap', icon: 'bolt' },
              ].map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setExplanationStyle(s.id)}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
                    explanationStyle === s.id
                      ? 'bg-[#FAF6EF] border-[#263456] text-[#263456] shadow-xs ring-1 ring-[#263456]'
                      : 'bg-[#FFFCF6] border-[#EAE1D3] text-[#68665E] hover:text-[#263456]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px] text-[#7785A8]">{s.icon}</span>
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty Preference */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[#68665E] uppercase tracking-wider">
              Practice Difficulty Level
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'easy', label: 'Easy', desc: 'Core definitions' },
                { id: 'intermediate', label: 'Intermediate', desc: 'Conceptual application' },
                { id: 'advanced', label: 'Advanced', desc: 'Analytical reasoning' },
              ].map((d) => (
                <button
                  type="button"
                  key={d.id}
                  onClick={() => setDifficultyPreference(d.id)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col ${
                    difficultyPreference === d.id
                      ? 'bg-[#FAF6EF] border-[#263456] text-[#263456] ring-1 ring-[#263456]'
                      : 'bg-[#FFFCF6] border-[#EAE1D3] text-[#68665E] hover:border-[#263456]/30'
                  }`}
                >
                  <span className="font-sans font-bold text-xs sm:text-sm text-[#263456]">{d.label}</span>
                  <span className="text-[10px] text-[#68665E] mt-0.5">{d.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Optional Notes */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-[#68665E] uppercase tracking-wider">
              Specific Questions or Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={learningNotes}
              onChange={(e) => setLearningNotes(e.target.value)}
              placeholder="e.g. I always get confused about how the sign convention works here, or I want to focus on derivations..."
              className="w-full p-3 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] text-xs sm:text-sm text-[#34332F] placeholder-[#7785A8] focus:outline-none focus:ring-2 focus:ring-[#263456]/20"
            />
          </div>

          {/* Start Action */}
          <div className="flex items-center justify-between pt-4 border-t border-[#EAE1D3]">
            <span className="text-xs text-[#68665E]">
              AI will retrieve your actual quiz history & cognitive forgetting risk.
            </span>

            <button
              onClick={handleStartSession}
              disabled={startingSession}
              className="px-6 py-3 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white text-xs sm:text-sm font-semibold transition shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {startingSession ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Starting Revision Session...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">psychology</span>
                  <span>Start AI Revision</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // RENDER: ACTIVE 3-COLUMN LEARNING WORKSPACE
  // -------------------------------------------------------------------------
  const snapshot = session.context_snapshot || {};
  const perf = snapshot.performance || {};
  const risk = snapshot.forgetting_risk || {};
  const questionsList = session.practice_questions || [];
  const answeredCount = questionsList.filter((q) => q.student_answer != null).length;
  const correctCount = questionsList.filter((q) => q.is_correct === true).length;

  return (
    <div className="flex flex-col w-full gap-4 pb-16 antialiased">
      {/* Top Banner & Session Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#263456] flex items-center justify-center text-white shrink-0 shadow-xs">
            <span className="material-symbols-outlined text-[22px]">psychology</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-sans font-bold text-base sm:text-lg text-[#263456]">
                {activeConcept.name}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#FAF6EF] text-[#263456] text-[10px] font-semibold border border-[#EAE1D3]">
                {activeConcept.subject_name}
              </span>

              {/* In-Chat Concept Switcher Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowTopicSwitcher(!showTopicSwitcher)}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF6EF] hover:bg-[#EAE1D3] text-[#263456] text-[11px] font-bold border border-[#EAE1D3] transition flex items-center gap-1 cursor-pointer shadow-2xs"
                  title="Switch to another revision topic"
                >
                  <span className="material-symbols-outlined text-[14px]">swap_horiz</span>
                  <span>Switch Topic</span>
                  <span className="material-symbols-outlined text-[14px]">expand_more</span>
                </button>

                {showTopicSwitcher && (
                  <div className="absolute left-0 top-full mt-2 w-72 sm:w-80 p-3 bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl shadow-xl z-50 flex flex-col gap-2 animate-fadeIn">
                    <div className="flex items-center justify-between pb-1.5 border-b border-[#EAE1D3]">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#68665E]">
                        Switch Concept
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowTopicSwitcher(false)}
                        className="text-xs text-[#7785A8] hover:text-[#263456] cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="max-h-60 overflow-y-auto flex flex-col gap-2 pr-1">
                      {availableSubjects.map((sub) => (
                        <div key={sub.id} className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold uppercase text-[#7785A8]">
                            {sub.name}
                          </span>
                          <div className="flex flex-col gap-1">
                            {sub.concepts?.map((c) => {
                              const isCurrent = c.id === activeConcept.id;
                              return (
                                <button
                                  type="button"
                                  key={c.id}
                                  onClick={() => handleSelectConcept({ ...c, subject_name: sub.name })}
                                  className={`px-2.5 py-1.5 rounded-xl text-xs text-left transition flex items-center justify-between cursor-pointer ${
                                    isCurrent
                                      ? 'bg-[#263456] text-white font-bold'
                                      : 'bg-[#FAF6EF] text-[#263456] hover:bg-[#EAE1D3] border border-[#EAE1D3]'
                                  }`}
                                >
                                  <span>{c.name}</span>
                                  {isCurrent && (
                                    <span className="text-[10px] uppercase font-bold opacity-80">Current</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowTopicSwitcher(false);
                        setActiveConcept(null);
                        setSession(null);
                        navigate('/ai-coach');
                      }}
                      className="mt-1 pt-2 border-t border-[#EAE1D3] text-center text-xs font-bold text-[#68665E] hover:text-[#263456] cursor-pointer"
                    >
                      Browse All Topics & Queue →
                    </button>
                  </div>
                )}
              </div>
            </div>
            <span className="text-[11px] text-[#68665E]">
              Interactive Cognitive Drill • Dedicated Personalised Revision
            </span>
          </div>
        </div>

        {/* Timer, Practice Score & Finish Action */}
        <div className="flex items-center gap-3 self-end sm:self-center">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3]">
            <span className="material-symbols-outlined text-[16px] text-[#263456]">timer</span>
            <span className="font-mono text-xs font-bold text-[#263456]">{formatTimer(seconds)}</span>
          </div>

          {answeredCount > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF3F0] border border-[#CADBCF] text-[#718777] text-xs font-bold">
              <span>Score:</span>
              <span>{correctCount}/{answeredCount}</span>
            </div>
          )}

          <button
            onClick={handleCompleteSession}
            disabled={completingSession}
            className="px-4 py-2 bg-[#BA1A1A] hover:bg-[#921414] text-white rounded-xl text-xs font-semibold transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            <span>{completingSession ? 'Finalizing...' : 'Finish Session'}</span>
          </button>
        </div>
      </div>

      {/* Main 3-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Student Diagnostic Snapshot & History (Col 3) */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* Forgetting Risk Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-3">
            <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold">
              Cognitive Forgetting Risk
            </span>
            <div className="flex items-center justify-between">
              <span className="font-sans text-xl font-bold text-[#263456]">
                {risk.risk_band || 'Active Analysis'}
              </span>
              {risk.recall_probability != null && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#FAF6EF] text-[#263456]">
                  {Math.round(risk.recall_probability * 100)}% recall
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#68665E] leading-relaxed">
              {risk.risk_explanation || 'Longitudinal memory decay prediction.'}
            </p>
          </div>

          {/* Student Historical Mastery Summary */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-3">
            <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold">
              Your Learning History
            </span>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col">
                <span className="text-[10px] text-[#7785A8]">Past Attempts</span>
                <span className="font-bold text-sm text-[#263456]">{perf.total_attempts ?? 0}</span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col">
                <span className="text-[10px] text-[#7785A8]">Accuracy</span>
                <span className="font-bold text-sm text-[#263456]">
                  {perf.overall_accuracy != null ? `${Math.round(perf.overall_accuracy * 100)}%` : 'New'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col">
                <span className="text-[10px] text-[#7785A8]">Confidence</span>
                <span className="font-bold text-sm text-[#263456]">
                  {perf.mean_confidence_rating != null ? `${perf.mean_confidence_rating.toFixed(1)}/5` : '3.0'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col">
                <span className="text-[10px] text-[#7785A8]">Streak</span>
                <span className="font-bold text-sm text-[#718777]">{perf.correct_streak ?? 0}</span>
              </div>
            </div>

            {/* Confidence Calibration Diagnostic */}
            {perf.confidence_accuracy_gap != null && (
              <div className="p-3 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col gap-1">
                <span className="text-[10px] font-bold text-[#68665E] uppercase tracking-wider">
                  Confidence Calibration
                </span>
                <span className="text-[11px] text-[#263456] font-medium leading-snug">
                  {perf.confidence_accuracy_gap > 0.2
                    ? '⚠️ Tendency to overestimate certainty on missed questions. AI will challenge misconceptions.'
                    : perf.confidence_accuracy_gap < -0.2
                    ? '💡 You know more than you think! AI will focus on reinforcing certainty.'
                    : '🎯 Confidence is well calibrated with actual performance.'}
                </span>
              </div>
            )}

            {/* Recent Mistakes Target */}
            {perf.recent_mistakes && perf.recent_mistakes.length > 0 && (
              <div className="flex flex-col gap-1.5 mt-1">
                <span className="text-[10px] uppercase tracking-wider text-[#BA1A1A] font-bold">
                  Targeted Past Errors ({perf.recent_mistakes.length})
                </span>
                <div className="flex flex-col gap-1 text-[11px] text-[#68665E]">
                  {perf.recent_mistakes.slice(0, 2).map((m, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-[#F8EFEA] border border-[#EACFB9] leading-snug">
                      "{m.question_prompt}" (selected {m.selected_option})
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions / Explanation Controls */}
          <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-2">
            <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold mb-1">
              Switch Explanation Style
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'simple', label: 'Simple' },
                { id: 'step_by_step', label: 'Step-by-Step' },
                { id: 'example_based', label: 'Examples' },
                { id: 'formulas', label: 'Formulas' },
                { id: 'common_mistakes', label: 'Traps' },
                { id: 'quick_revision', label: 'Recap' },
              ].map((style) => (
                <button
                  key={style.id}
                  onClick={() => handleSendMessage(`Explain ${activeConcept.name} in ${style.label} style.`, 'explain_concept', { explanationStyle: style.id })}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FAF6EF] hover:bg-[#263456] hover:text-white border border-[#EAE1D3] text-[#263456] text-[11px] font-semibold transition text-left cursor-pointer"
                >
                  {style.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER PANEL: Main Conversation & Practice Question Workspace (Col 6) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Quick Action Pills Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
            <button
              onClick={() => handleSendMessage('Can you break this concept down step by step?', 'explain_concept', { explanationStyle: 'step_by_step' })}
              className="px-3 py-1.5 rounded-full bg-[#FFFCF6] border border-[#EAE1D3] hover:border-[#263456] text-[#263456] font-semibold text-[11px] whitespace-nowrap transition cursor-pointer shadow-xs flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">format_list_numbered</span>
              <span>Step-by-Step</span>
            </button>

            <button
              onClick={() => handleSendMessage('Can you provide a simple analogy or everyday example for this?', 'explain_concept', { explanationStyle: 'example_based' })}
              className="px-3 py-1.5 rounded-full bg-[#FFFCF6] border border-[#EAE1D3] hover:border-[#263456] text-[#263456] font-semibold text-[11px] whitespace-nowrap transition cursor-pointer shadow-xs flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">lightbulb</span>
              <span>Give Example</span>
            </button>

            <button
              onClick={() => handleGenerateNextQuestion()}
              disabled={generatingQuestion}
              className="px-3 py-1.5 rounded-full bg-[#263456] hover:bg-[#18233C] text-white font-semibold text-[11px] whitespace-nowrap transition cursor-pointer shadow-xs flex items-center gap-1 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[14px]">quiz</span>
              <span>{generatingQuestion ? 'Generating...' : 'Practise Question'}</span>
            </button>

            <button
              onClick={() => handleSendMessage('What are the most common mistakes students make on this topic?', 'explain_concept', { explanationStyle: 'common_mistakes' })}
              className="px-3 py-1.5 rounded-full bg-[#FFFCF6] border border-[#EAE1D3] hover:border-[#263456] text-[#263456] font-semibold text-[11px] whitespace-nowrap transition cursor-pointer shadow-xs flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">report_problem</span>
              <span>Common Traps</span>
            </button>

            <button
              onClick={() => handleSendMessage('Can you simplify that explanation further?', 'simplify')}
              className="px-3 py-1.5 rounded-full bg-[#FFFCF6] border border-[#EAE1D3] hover:border-[#263456] text-[#263456] font-semibold text-[11px] whitespace-nowrap transition cursor-pointer shadow-xs flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">bolt</span>
              <span>Simplify</span>
            </button>
          </div>

          {/* ACTIVE PRACTICE QUESTION CARD (if active) */}
          {activeQuestion && (
            <div className="p-5 sm:p-6 rounded-3xl bg-[#FFFCF6] border-2 border-[#263456]/20 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#263456] text-white text-[10px] font-bold uppercase tracking-wider">
                    Practice Question #{activeQuestion.question_order}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#FAF6EF] border border-[#EAE1D3] text-[#68665E] text-[10px] font-bold uppercase">
                    {activeQuestion.difficulty}
                  </span>
                </div>

                <button
                  onClick={handleRequestHint}
                  disabled={loadingHint}
                  className="text-xs font-semibold text-[#C18A63] hover:text-[#9c6a46] flex items-center gap-1 transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">help_outline</span>
                  <span>{loadingHint ? 'Loading hint...' : showHint ? 'Hide Hint' : 'Need a hint?'}</span>
                </button>
              </div>

              {/* Hint Callout */}
              {showHint && activeHint && (
                <div className="p-3.5 rounded-xl bg-[#FAF6EF] border border-[#C18A63]/40 text-xs text-[#263456] flex items-start gap-2 animate-fadeIn">
                  <span className="material-symbols-outlined text-[18px] text-[#C18A63] shrink-0 mt-0.5">lightbulb</span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold text-[#C18A63]">Tutor Hint:</span>
                    <span>{activeHint}</span>
                  </div>
                </div>
              )}

              {/* Question Prompt */}
              <p className="font-sans font-bold text-sm sm:text-base text-[#263456] leading-relaxed">
                {activeQuestion.prompt}
              </p>

              {/* Multiple Choice Options */}
              <div className="grid grid-cols-1 gap-2.5">
                {[
                  { key: 'A', text: activeQuestion.option_a },
                  { key: 'B', text: activeQuestion.option_b },
                  { key: 'C', text: activeQuestion.option_c },
                  { key: 'D', text: activeQuestion.option_d },
                ]
                  .filter((opt) => opt.text)
                  .map((opt) => {
                    const isSelected = selectedOption === opt.key;
                    const isAnswered = activeQuestion.student_answer != null;
                    const isCorrectChoice = activeFeedback?.correct_option === opt.key;
                    const isStudentChoice = activeQuestion.student_answer === opt.key;

                    let cardStyle = 'bg-[#FAF6EF] border-[#EAE1D3] text-[#34332F] hover:border-[#263456]/40';
                    if (isAnswered) {
                      if (isCorrectChoice) {
                        cardStyle = 'bg-[#EEF3F0] border-[#718777] text-[#718777] font-bold';
                      } else if (isStudentChoice && !activeFeedback?.is_correct) {
                        cardStyle = 'bg-[#F8EFEA] border-[#BA1A1A] text-[#BA1A1A]';
                      } else {
                        cardStyle = 'bg-[#FAF6EF]/50 border-[#EAE1D3] text-[#68665E] opacity-60';
                      }
                    } else if (isSelected) {
                      cardStyle = 'bg-[#263456] border-[#263456] text-white shadow-xs';
                    }

                    return (
                      <div
                        key={opt.key}
                        onClick={() => {
                          if (!isAnswered) setSelectedOption(opt.key);
                        }}
                        className={`p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-3 text-xs sm:text-sm ${cardStyle}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs ${
                            isSelected && !isAnswered ? 'bg-white text-[#263456]' : 'bg-[#EAE1D3]/60 text-[#263456]'
                          }`}>
                            {opt.key}
                          </span>
                          <span>{opt.text}</span>
                        </div>

                        {isAnswered && isCorrectChoice && (
                          <span className="material-symbols-outlined text-[20px] text-[#718777]">check_circle</span>
                        )}
                        {isAnswered && isStudentChoice && !activeFeedback?.is_correct && (
                          <span className="material-symbols-outlined text-[20px] text-[#BA1A1A]">cancel</span>
                        )}
                      </div>
                    );
                  })}
              </div>

              {/* Confidence Rating Selector (Module D: Confidence-Aware Learning) */}
              {!activeQuestion.student_answer && (
                <div className="flex flex-col gap-2 pt-2 border-t border-[#EAE1D3]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#68665E]">
                      How confident are you about your answer?
                    </span>
                    <span className="text-xs font-bold text-[#263456]">
                      {confidenceRating === 1 && '1 – Not confident at all'}
                      {confidenceRating === 2 && '2 – Slightly confident'}
                      {confidenceRating === 3 && '3 – Moderately confident'}
                      {confidenceRating === 4 && '4 – Quite confident'}
                      {confidenceRating === 5 && '5 – Completely confident'}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        type="button"
                        key={lvl}
                        onClick={() => setConfidenceRating(lvl)}
                        className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                          confidenceRating === lvl
                            ? 'bg-[#263456] text-white border-[#263456]'
                            : 'bg-[#FAF6EF] text-[#68665E] border-[#EAE1D3] hover:border-[#263456]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Submit Answer Button */}
              {!activeQuestion.student_answer && (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={!selectedOption || submittingAnswer}
                  className="w-full py-3 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white text-xs sm:text-sm font-semibold transition shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                >
                  {submittingAnswer ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Evaluating your response...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Answer for Evaluation</span>
                      <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
                    </>
                  )}
                </button>
              )}

              {/* Formative Feedback & Misconception Breakdown (Module C & D) */}
              {activeFeedback && (
                <div className={`p-4 rounded-2xl border flex flex-col gap-2.5 animate-fadeIn ${
                  activeFeedback.is_correct
                    ? 'bg-[#EEF3F0] border-[#CADBCF] text-[#34332F]'
                    : 'bg-[#F8EFEA] border-[#EACFB9] text-[#34332F]'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold flex items-center gap-1.5 ${
                      activeFeedback.is_correct ? 'text-[#718777]' : 'text-[#BA1A1A]'
                    }`}>
                      <span className="material-symbols-outlined text-[18px]">
                        {activeFeedback.is_correct ? 'check_circle' : 'error'}
                      </span>
                      <span>{activeFeedback.is_correct ? 'Correct Application!' : 'Conceptual Pitfall Identified'}</span>
                    </span>
                    <span className="text-[10px] font-semibold text-[#68665E]">
                      Confidence: {activeFeedback.student_confidence}/5
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm leading-relaxed">
                    {activeFeedback.feedback}
                  </p>

                  {/* Misconception Analysis */}
                  {activeFeedback.misconception_analysis && !activeFeedback.is_correct && (
                    <div className="p-3 rounded-xl bg-[#FFFCF6] border border-[#EACFB9] text-xs flex flex-col gap-1 mt-1">
                      <span className="font-bold text-[#BA1A1A] flex items-center gap-1">
                        <span className="material-symbols-outlined text-[15px]">psychology</span>
                        <span>Underlying Misconception</span>
                      </span>
                      <p className="text-[#68665E]">{activeFeedback.misconception_analysis}</p>
                    </div>
                  )}

                  {/* Next Question Progression Button */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/10 mt-1">
                    <button
                      onClick={() => handleGenerateNextQuestion('intermediate')}
                      disabled={generatingQuestion}
                      className="px-4 py-2 bg-[#263456] hover:bg-[#18233C] text-white rounded-xl text-xs font-semibold transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <span>Next Practice Question</span>
                      <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Conversation Chat Log */}
          <div className="p-5 sm:p-6 rounded-3xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-4 max-h-[600px] overflow-y-auto">
            {session.messages.map((msg, index) => {
              const isAI = msg.sender === 'ai';
              return (
                <div
                  key={msg.id || index}
                  className={`flex flex-col gap-1.5 ${isAI ? 'items-start' : 'items-end'}`}
                >
                  <div className="flex items-center gap-2 px-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#7785A8]">
                      {isAI ? 'RETAIN.AI Revision Coach' : 'You'}
                    </span>
                  </div>

                  <div
                    className={`p-4 rounded-2xl max-w-[92%] sm:max-w-[85%] text-xs sm:text-sm leading-relaxed ${
                      isAI
                        ? 'bg-[#FAF6EF] text-[#34332F] border border-[#EAE1D3] rounded-tl-xs'
                        : 'bg-[#263456] text-white rounded-tr-xs shadow-xs whitespace-pre-wrap'
                    }`}
                  >
                    {isAI ? <AIResponse content={msg.content} /> : msg.content}
                  </div>
                </div>
              );
            })}

            {/* Instant Optimistic User Message on the Right Side */}
            {pendingUserMessage && (
              <div className="flex flex-col gap-1.5 items-end animate-fadeIn">
                <div className="flex items-center gap-2 px-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7785A8]">
                    You
                  </span>
                </div>
                <div className="p-4 rounded-2xl max-w-[92%] sm:max-w-[85%] text-xs sm:text-sm leading-relaxed whitespace-pre-wrap bg-[#263456] text-white rounded-tr-xs shadow-xs">
                  {pendingUserMessage}
                </div>
              </div>
            )}

            {/* Processing status directly below user message */}
            {sendingMessage && (
              <div className="flex items-center gap-2.5 text-xs text-[#68665E] p-3.5 rounded-2xl bg-[#FAF6EF] border border-[#EAE1D3] self-start animate-pulse">
                <div className="w-3.5 h-3.5 border-2 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
                <span className="font-medium text-[#263456]">Revision Coach is preparing your response...</span>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2 p-2 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask a question, request an example, or ask for clarification..."
              className="flex-1 px-3 py-2 bg-transparent text-xs sm:text-sm text-[#34332F] placeholder-[#7785A8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || sendingMessage}
              className="px-4 py-2 bg-[#263456] hover:bg-[#18233C] text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <span>Send</span>
              <span className="material-symbols-outlined text-[16px]">send</span>
            </button>
          </form>
        </div>

        {/* RIGHT PANEL: Concept Reference & Notes (Col 3) */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* Key Formulas & Rules Sheet */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-3">
            <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold">
              Core Reference Summary
            </span>

            {(() => {
              const summary = getConceptSummary(activeConcept?.name, activeConcept?.subject_name);
              return (
                <div className="flex flex-col gap-2 text-xs text-[#34332F]">
                  <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col gap-1">
                    <span className="font-bold text-[#263456]">Governing Principle:</span>
                    <p className="text-[11px] text-[#68665E]">
                      {summary.governingPrinciple}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col gap-1">
                    <span className="font-bold text-[#263456]">Recall Strategy:</span>
                    <p className="text-[11px] text-[#68665E]">
                      {summary.recallStrategy}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col gap-1">
                    <span className="font-bold text-[#263456]">Key Formulation:</span>
                    <p className="font-mono text-[10px] text-[#263456]">
                      {summary.keyFormulas}
                    </p>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Student Scratchpad Notes */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-2.5">
            <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold">
              Personal Revision Notes
            </span>
            <textarea
              rows={4}
              value={learningNotes}
              onChange={(e) => setLearningNotes(e.target.value)}
              placeholder="Jot down formulas, mnemonics, or key points discovered during this revision session..."
              className="w-full p-2.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] text-xs text-[#34332F] placeholder-[#7785A8] focus:outline-none focus:ring-1 focus:ring-[#263456]"
            />
            <span className="text-[10px] text-[#7785A8]">
              Saved automatically when completing session.
            </span>
          </div>

          {/* Practice History Tally */}
          {questionsList.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-2">
              <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold">
                Session Practice Progress
              </span>
              <div className="flex flex-col gap-1.5">
                {questionsList.map((q, i) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between text-xs p-2 rounded-lg bg-[#FAF6EF] border border-[#EAE1D3]"
                  >
                    <span className="font-semibold text-[#263456]">Exercise #{i + 1}</span>
                    {q.student_answer ? (
                      q.is_correct ? (
                        <span className="text-[#718777] font-bold flex items-center gap-1">
                          <span className="material-symbols-outlined text-[15px]">check_circle</span>
                          <span>Correct</span>
                        </span>
                      ) : (
                        <span className="text-[#BA1A1A] font-bold flex items-center gap-1">
                          <span className="material-symbols-outlined text-[15px]">cancel</span>
                          <span>Missed</span>
                        </span>
                      )
                    ) : (
                      <span className="text-[#7785A8] font-medium">Pending</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SESSION COMPLETE MODAL */}
      {showCompleteModal && (
        <div className="fixed inset-0 bg-[#263456]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-xl flex flex-col gap-5 animate-scaleUp">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#718777]/20 text-[#718777] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px]">verified</span>
              </div>
              <div className="flex flex-col">
                <h3 className="font-sans font-bold text-xl text-[#263456]">
                  Revision Session Complete!
                </h3>
                <span className="text-xs text-[#68665E]">
                  {activeConcept.name} • Cognitive Forgetting Risk Updated
                </span>
              </div>
            </div>

            {/* Score & Duration Summary */}
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-[#FAF6EF] border border-[#EAE1D3]">
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold">Duration</span>
                <span className="font-sans font-bold text-lg text-[#263456]">{formatTimer(seconds)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-[#7785A8] font-bold">Practice Accuracy</span>
                <span className="font-sans font-bold text-lg text-[#718777]">
                  {answeredCount > 0 ? `${Math.round((correctCount / answeredCount) * 100)}% (${correctCount}/${answeredCount})` : 'Exploration Only'}
                </span>
              </div>
            </div>

            {/* Academic Session Summary */}
            {session.summary && (
              <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] text-xs text-[#34332F] leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                {session.summary}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setShowCompleteModal(false);
                  handleNav('queue', '/queue');
                }}
                className="px-4 py-2.5 rounded-xl bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-[#263456] text-xs font-semibold transition cursor-pointer"
              >
                Back to Queue
              </button>
              <button
                onClick={() => {
                  setShowCompleteModal(false);
                  handleNav('quiz', `/quiz/${activeConcept.id}`);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white text-xs font-semibold transition cursor-pointer shadow-xs"
              >
                Take Official Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
