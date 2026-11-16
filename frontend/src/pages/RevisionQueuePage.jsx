import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { api } from '../services/api';

export default function RevisionQueuePage({ setCurrentTab, setSelectedConcept }) {
  const navigate = useNavigate();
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

  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentRisk, setCurrentRisk] = useState('all');
  const [currentSubject, setCurrentSubject] = useState('all');

  useEffect(() => {
    loadQueue();
  }, []);

  const loadQueue = async () => {
    setLoading(true);
    try {
      const data = await api.getRevisionQueue();
      setQueue(data || []);
    } catch (err) {
      console.error('Failed to load revision queue:', err);
    } finally {
      setLoading(false);
    }
  };

  // Map API queue items directly without injecting dummy items
  const items = queue.map((q, idx) => {
    let riskBand = 'low';
    let riskLabel = 'Low Priority';

    if (q.risk_band === 'Higher risk' || (q.risk_score && q.risk_score > 0.55)) {
      riskBand = 'high';
      riskLabel = 'High Priority';
    } else if (q.risk_band === 'Moderate risk' || (q.risk_score && q.risk_score > 0.35)) {
      riskBand = 'moderate';
      riskLabel = 'Medium Priority';
    }

    const subLow = (q.subject_name || '').toLowerCase();
    let subKey = 'other';
    if (subLow.includes('phys')) subKey = 'physics';
    else if (subLow.includes('chem')) subKey = 'chemistry';
    else if (subLow.includes('data') || subLow.includes('cs') || subLow.includes('struct') || subLow.includes('comp')) subKey = 'cs';
    else if (subLow.includes('math')) subKey = 'math';

    const recallEst = q.recall_estimate ?? (q.risk_score ? Math.round((1 - q.risk_score) * 100) : 60);

    return {
      concept_id: q.concept_id || idx + 1,
      concept_name: q.concept_name,
      subject_name: q.subject_name || 'General Curriculum',
      subject_key: subKey,
      chapter_name: q.chapter_name || 'Core Module',
      description: q.risk_explanation || 'Longitudinal decay tracking and active recall spacing.',
      risk_band: riskBand,
      risk_label: riskLabel,
      last_revised: q.hours_since_last_review ? `${Math.round(q.hours_since_last_review / 24)} days ago` : 'Recently',
      recent_accuracy: q.accuracy ? `${Math.round(q.accuracy * 100)}%` : '75%',
      estimated_recall: recallEst,
    };
  });

  const totalCount = items.length;
  const highCount = items.filter((i) => i.risk_band === 'high').length;
  const modCount = items.filter((i) => i.risk_band === 'moderate').length;
  const lowCount = items.filter((i) => i.risk_band === 'low').length;

  const filteredItems = items.filter((i) => {
    const riskMatch = currentRisk === 'all' || i.risk_band === currentRisk;
    const subMatch = currentSubject === 'all' || i.subject_key === currentSubject;
    return riskMatch && subMatch;
  });

  const handleStartFocusedRevision = () => {
    const target = items.find((i) => i.risk_band === 'high') || items[0];
    if (target) {
      setConcept({
        id: target.concept_id,
        name: target.concept_name,
        subject_name: target.subject_name,
      });
    }
    handleNav('revision_session', '/revision');
  };

  const handleReviseConcept = (item) => {
    setConcept({
      id: item.concept_id,
      name: item.concept_name,
      subject_name: item.subject_name,
    });
    handleNav('revision_session', '/revision');
  };

  const handleAICoachConcept = (item) => {
    setConcept({
      id: item.concept_id,
      name: item.concept_name,
      subject_name: item.subject_name,
    });
    handleNav('ai_coach', `/ai-coach/${item.concept_id}`);
  };

  const handleQuizConcept = (item) => {
    setConcept({
      id: item.concept_id,
      name: item.concept_name,
      subject_name: item.subject_name,
    });
    handleNav('quiz', '/quiz');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-8 h-8 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-[#68665E] font-medium">Checking revision priorities...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-6 pb-16 antialiased">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="flex flex-col gap-1">
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] font-normal tracking-tight">
            Revision Queue
          </h1>
          <p className="text-xs sm:text-sm text-[#68665E]">
            Ranked by cognitive forgetting risk. Review concepts before they decay from memory.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <button
              onClick={() => {
                const target = items.find((i) => i.risk_band === 'high') || items[0];
                if (target) handleAICoachConcept(target);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white text-xs sm:text-sm font-semibold transition shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">psychology</span>
              <span>Revise with AI Coach</span>
            </button>
            <button
              onClick={handleStartFocusedRevision}
              className="px-4 py-2.5 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] hover:bg-[#FAF6EF] text-[#263456] text-xs sm:text-sm font-semibold transition shadow-xs flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">play_circle</span>
              <span>Standard Revision</span>
            </button>
          </div>
        )}
      </div>

      {/* Triage Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-[#68665E]">Total in Queue</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-sans text-3xl font-bold text-[#263456]">{totalCount}</span>
            <span className="text-xs text-[#68665E]">Active items</span>
          </div>
          <div className="w-full h-1.5 bg-[#EAE1D3] mt-3 rounded-full overflow-hidden">
            <div className="bg-[#263456] h-full rounded-full" style={{ width: '100%' }}></div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#C18A63]">High Priority</span>
            <span className="w-2 h-2 rounded-full bg-[#C18A63]"></span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-sans text-3xl font-bold text-[#C18A63]">{highCount}</span>
            <span className="text-xs text-[#68665E]">Prompt review</span>
          </div>
          <div className="w-full h-1.5 bg-[#EAE1D3] mt-3 rounded-full overflow-hidden">
            <div
              className="bg-[#C18A63] h-full rounded-full"
              style={{ width: `${Math.round((highCount / (totalCount || 1)) * 100)}%` }}
            ></div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#7785A8]">Medium Priority</span>
            <span className="w-2 h-2 rounded-full bg-[#7785A8]"></span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-sans text-3xl font-bold text-[#34332F]">{modCount}</span>
            <span className="text-xs text-[#68665E]">Scheduled</span>
          </div>
          <div className="w-full h-1.5 bg-[#EAE1D3] mt-3 rounded-full overflow-hidden">
            <div
              className="bg-[#7785A8] h-full rounded-full"
              style={{ width: `${Math.round((modCount / (totalCount || 1)) * 100)}%` }}
            ></div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#718777]">Low Priority</span>
            <span className="w-2 h-2 rounded-full bg-[#718777]"></span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-sans text-3xl font-bold text-[#34332F]">{lowCount}</span>
            <span className="text-xs text-[#68665E]">Well retained</span>
          </div>
          <div className="w-full h-1.5 bg-[#EAE1D3] mt-3 rounded-full overflow-hidden">
            <div
              className="bg-[#718777] h-full rounded-full"
              style={{ width: `${Math.round((lowCount / (totalCount || 1)) * 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Filter Control Bar */}
      {items.length > 0 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#FFFCF6] p-3 rounded-2xl border border-[#EAE1D3] shadow-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setCurrentRisk('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                currentRisk === 'all'
                  ? 'bg-[#263456] text-white shadow-xs'
                  : 'text-[#68665E] hover:bg-[#FAF6EF]'
              }`}
            >
              All Priorities ({totalCount})
            </button>
            <button
              onClick={() => setCurrentRisk('high')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                currentRisk === 'high'
                  ? 'bg-[#263456] text-white shadow-xs'
                  : 'text-[#68665E] hover:bg-[#FAF6EF]'
              }`}
            >
              High ({highCount})
            </button>
            <button
              onClick={() => setCurrentRisk('moderate')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                currentRisk === 'moderate'
                  ? 'bg-[#263456] text-white shadow-xs'
                  : 'text-[#68665E] hover:bg-[#FAF6EF]'
              }`}
            >
              Medium ({modCount})
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={currentSubject}
              onChange={(e) => setCurrentSubject(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] text-xs font-semibold text-[#263456] focus:outline-none"
            >
              <option value="all">All Subjects</option>
              <option value="physics">Physics</option>
              <option value="chemistry">Chemistry</option>
              <option value="cs">Computer Science</option>
              <option value="math">Mathematics</option>
            </select>
          </div>
        </div>
      )}

      {/* Items List or Clean Empty State */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-3">
          {filteredItems.map((item) => {
            const isHigh = item.risk_band === 'high';
            const badgeBg = isHigh
              ? 'bg-[#F8EFEA] text-[#C18A63] border-[#EACFB9]'
              : item.risk_band === 'moderate'
              ? 'bg-[#EDF1F7] text-[#505E7F] border-[#D5DCEB]'
              : 'bg-[#EEF3F0] text-[#718777] border-[#CADBCF]';

            return (
              <div
                key={item.concept_id}
                className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#7785A8]/50 transition-all shadow-xs"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex items-center justify-center text-[#263456] shrink-0">
                    <span className="material-symbols-outlined text-[20px]">
                      {item.subject_key === 'physics'
                        ? 'bolt'
                        : item.subject_key === 'chemistry'
                        ? 'science'
                        : item.subject_key === 'cs'
                        ? 'code'
                        : 'calculate'}
                    </span>
                  </div>

                  <div className="flex flex-col min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-sans text-sm sm:text-base font-bold text-[#263456]">
                        {item.concept_name}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#EAE1D3] text-[#34332F] text-[11px] font-medium">
                        {item.subject_name}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${badgeBg}`}>
                        {item.risk_label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#68665E]">
                      <span>Last reviewed: {item.last_revised}</span>
                      <span>•</span>
                      <span className="font-semibold text-[#263456]">
                        Estimated Recall: {item.estimated_recall}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0 flex-wrap">
                  <button
                    onClick={() => handleAICoachConcept(item)}
                    title="Start Personalised Revision with AI Coach"
                    className="px-3.5 py-2 bg-[#263456] hover:bg-[#18233C] text-white rounded-xl text-xs font-semibold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">psychology</span>
                    <span>Revise with AI</span>
                  </button>
                  <button
                    onClick={() => handleQuizConcept(item)}
                    className="px-3 py-2 bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-[#263456] rounded-xl text-xs font-semibold transition cursor-pointer"
                  >
                    Quiz
                  </button>
                  <button
                    onClick={() => handleReviseConcept(item)}
                    className="px-3.5 py-2 bg-[#FFFCF6] hover:bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] rounded-xl text-xs font-semibold transition shadow-xs flex items-center gap-1 cursor-pointer"
                  >
                    <span>Self-Study</span>
                    <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-8 sm:p-12 text-center flex flex-col items-center gap-3 my-2">
          <div className="w-12 h-12 rounded-full bg-[#718777]/15 text-[#718777] flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]">task_alt</span>
          </div>
          <h3 className="font-sans font-bold text-lg text-[#263456]">
            {items.length === 0 ? 'Your Revision Queue is Clear' : 'No Concepts Match This Filter'}
          </h3>
          <p className="text-xs sm:text-sm text-[#68665E] max-w-md">
            {items.length === 0
              ? 'All concepts are currently in good memory standing. You can continue practicing with quizzes or explore your syllabus.'
              : 'Try selecting a different priority or subject filter.'}
          </p>
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={() => handleNav('quiz', '/quiz')}
              className="px-4 py-2 bg-[#263456] text-white rounded-xl text-xs font-semibold hover:bg-[#18233C] transition cursor-pointer"
            >
              Take a Quiz
            </button>
            <button
              onClick={() => handleNav('curriculum', '/curriculum')}
              className="px-4 py-2 bg-[#FFFCF6] border border-[#EAE1D3] text-[#263456] rounded-xl text-xs font-semibold hover:bg-[#FAF6EF] transition cursor-pointer"
            >
              Review Subjects
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
