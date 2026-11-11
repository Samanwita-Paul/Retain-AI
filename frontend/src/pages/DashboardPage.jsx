import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function DashboardPage({ setCurrentTab, setSelectedConcept, setSelectedRecallTest }) {
  const [summary, setSummary] = useState(null);
  const [queue, setQueue] = useState([]);
  const [pendingRecalls, setPendingRecalls] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [sumData, queueData, recallsData] = await Promise.all([
        api.getAnalyticsSummary().catch(() => null),
        api.getRevisionQueue().catch(() => []),
        api.getPendingRecalls().catch(() => []),
      ]);
      setSummary(sumData);
      setQueue(queueData || []);
      setPendingRecalls(recallsData || []);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const urgentConcepts = queue.filter(
    (q) => q.risk_band === 'Higher risk' || q.risk_band === 'Moderate risk'
  ).slice(0, 4);

  // Fallback items if queue is empty or loading
  const displayUrgent = urgentConcepts.length > 0 ? urgentConcepts : [
    {
      concept_id: 1,
      concept_name: 'Magnetic Field — Biot-Savart Law',
      subject_name: 'Engineering Physics',
      risk_band: 'Higher risk',
      risk_score: 0.62,
      recall_estimate: 38,
      last_revised: '6 days ago',
      icon: 'bolt',
    },
    {
      concept_id: 2,
      concept_name: 'Recursion and Stack Frames',
      subject_name: 'Data Structures',
      risk_band: 'Higher risk',
      risk_score: 0.56,
      recall_estimate: 44,
      last_revised: '5 days ago',
      icon: 'code',
    },
    {
      concept_id: 3,
      concept_name: 'Electrochemistry — Nernst Equation',
      subject_name: 'Engineering Chemistry',
      risk_band: 'Moderate risk',
      risk_score: 0.49,
      recall_estimate: 51,
      last_revised: '4 days ago',
      icon: 'science',
    },
  ];

  const handleStartRevision = (item) => {
    if (setSelectedConcept) {
      setSelectedConcept({
        id: item.concept_id || item.id,
        name: item.concept_name || item.name,
        subject_name: item.subject_name,
      });
    }
    setCurrentTab('revision_session');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-8 h-8 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-[#68665E] font-medium">Synchronizing cognitive telemetry...</p>
      </div>
    );
  }

  const conceptsTrackedCount = summary?.concepts_tracked ?? 42;
  const needsRevisionCount = summary?.concepts_high_risk ?? (queue.length > 0 ? queue.length : 7);
  const avgAccuracy = summary?.overall_accuracy ? (summary.overall_accuracy * 100).toFixed(1) : '76.8';
  const totalRevisions = summary?.total_revisions ?? 38;

  return (
    <div className="flex flex-col w-full gap-6">
      {/* Welcome Section */}
      <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-6 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-sans font-bold text-2xl sm:text-3xl text-[#263456]">
            Welcome back!
          </h1>
          <p className="text-sm sm:text-base text-[#6A6863]">
            Here's what you may need to revise today.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setCurrentTab('queue')}
            className="px-4 py-2 bg-[#263456] hover:bg-[#18233C] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
          >
            <span>Revision Queue ({queue.length || 7})</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
          <button
            onClick={loadDashboardData}
            title="Refresh metrics"
            className="p-2 rounded-xl bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-[#6A6863] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
          </button>
        </div>
      </div>

      {/* Due Delayed Recall Assessments Alert (if any) */}
      {pendingRecalls.length > 0 && (
        <div className="bg-[#FAF6EF] border border-[#D99B4B]/40 rounded-2xl p-5 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="p-2 rounded-xl bg-[#D99B4B]/15 text-[#D99B4B] shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[20px]">notification_important</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-[#263456]">
                  {pendingRecalls.length} Ground Truth Delayed Recall Assessment{pendingRecalls.length > 1 ? 's' : ''} Ready
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EAE1D3] text-[#263456] font-semibold">
                  Ebbinghaus Horizon Verified
                </span>
              </div>
              <p className="text-xs text-[#68665E] mt-1 leading-relaxed">
                Scheduled tests measure unprompted retention to calibrate cognitive decay half-life.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                {pendingRecalls.map((rec) => (
                  <button
                    key={rec.id}
                    onClick={() => {
                      if (setSelectedRecallTest) setSelectedRecallTest(rec);
                      setCurrentTab('recall');
                    }}
                    className="py-1.5 px-3 rounded-lg bg-[#FFFCF6] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-xs font-semibold text-[#263456] flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <span>Assess: {rec.concept_name}</span>
                    <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Four Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Concepts Tracked */}
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-[#7785A8]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-semibold text-[#6A6863] tracking-wide">
              Concepts Tracked
            </span>
            <span className="p-1.5 rounded-xl bg-[#EAE1D3]/50 text-[#263456]">
              <span className="material-symbols-outlined text-[18px]">account_tree</span>
            </span>
          </div>
          <div className="my-3">
            <div className="font-sans text-2xl font-bold text-[#263456]">
              {conceptsTrackedCount} <span className="text-sm font-normal text-[#6A6863]">Concepts</span>
            </div>
            <div className="text-xs text-[#6A6863] mt-1.5 font-medium">Across 4 Subjects</div>
          </div>
          <div className="text-[11px] text-[#6A6863] bg-[#EAE1D3]/40 p-2 rounded-xl leading-tight">
            Engineering Physics, Data Structures, Engineering Chemistry, Engineering Mathematics
          </div>
        </div>

        {/* Card 2: Needs Revision */}
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-[#C18A63]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-semibold text-[#C18A63] tracking-wide flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#C18A63]"></span> Needs Revision
            </span>
            <span className="p-1.5 rounded-xl bg-[#C18A63]/15 text-[#C18A63]">
              <span className="material-symbols-outlined text-[18px]">priority_high</span>
            </span>
          </div>
          <div className="my-3">
            <div className="font-sans text-2xl font-bold text-[#263456]">
              {needsRevisionCount} <span className="text-sm font-medium text-[#6A6863]">Concepts</span>
            </div>
            <div className="text-xs text-[#6A6863] mt-1.5">Needing prompt attention</div>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#C18A63] bg-[#C18A63]/15 font-semibold px-2.5 py-1 rounded-lg w-fit">
            <span>3 High Priority</span>
          </div>
        </div>

        {/* Card 3: Average Accuracy */}
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-[#718777]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-semibold text-[#6A6863] tracking-wide">
              Average Accuracy
            </span>
            <span className="p-1.5 rounded-xl bg-[#EAE1D3]/50 text-[#7785A8]">
              <span className="material-symbols-outlined text-[18px]">insights</span>
            </span>
          </div>
          <div className="my-3">
            <div className="font-sans text-2xl font-bold text-[#263456]">{avgAccuracy}%</div>
            <div className="text-xs text-[#6A6863] mt-1.5">Quiz Accuracy</div>
          </div>
          <div className="flex items-center gap-1 text-xs text-[#718777] bg-[#718777]/15 font-semibold px-2.5 py-1 rounded-lg w-fit">
            <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
            <span>+3.2% from last week</span>
          </div>
        </div>

        {/* Card 4: Revision Sessions */}
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-[#7785A8]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-semibold text-[#6A6863] tracking-wide">
              Revision Sessions
            </span>
            <span className="p-1.5 rounded-xl bg-[#EAE1D3]/50 text-[#7785A8]">
              <span className="material-symbols-outlined text-[18px]">task_alt</span>
            </span>
          </div>
          <div className="my-3">
            <div className="font-sans text-2xl font-bold text-[#263456]">
              {totalRevisions} <span className="text-sm font-normal text-[#6A6863]">Completed</span>
            </div>
            <div className="text-xs text-[#6A6863] mt-1.5">Total revision sessions</div>
          </div>
          <div className="text-xs text-[#6A6863] bg-[#EAE1D3]/40 px-2.5 py-1 rounded-lg w-fit font-medium">
            Avg. duration: 14 mins
          </div>
        </div>
      </div>

      {/* Today's Revision Priorities */}
      <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-6 rounded-2xl shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h2 className="font-sans text-xl font-bold text-[#263456]">Today's Revision Priorities</h2>
            <p className="text-xs sm:text-sm text-[#6A6863]">Concepts that need revision most urgently</p>
          </div>
          <button
            onClick={() => setCurrentTab('queue')}
            className="text-xs font-semibold text-[#263456] hover:text-[#C18A63] flex items-center gap-1 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>View All ({queue.length || 12})</span>
            <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {displayUrgent.map((item, idx) => {
            const recall = item.recall_estimate ?? (item.risk_score ? Math.round((1 - item.risk_score) * 100) : (40 + idx * 6));
            const isHigh = item.risk_band === 'Higher risk' || recall < 50;
            const progressColor = isHigh ? 'bg-[#C18A63]' : 'bg-[#D99B4B]';
            const riskText = isHigh ? 'Forgetting Risk: High' : 'Forgetting Risk: Moderate';
            const riskBadgeBg = isHigh ? 'bg-[#C18A63]/20 text-[#C18A63]' : 'bg-[#D99B4B]/20 text-[#D99B4B]';
            const dotColor = isHigh ? 'bg-[#C18A63]' : 'bg-[#D99B4B]';

            return (
              <div
                key={item.concept_id || idx}
                className="bg-[#F5F0E7]/60 hover:bg-[#F5F0E7] border border-[#EAE1D3] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] flex items-center justify-center text-[#263456] shadow-xs shrink-0">
                    <span className="material-symbols-outlined text-[22px]">
                      {item.icon || (idx === 0 ? 'bolt' : idx === 1 ? 'code' : 'science')}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-sans text-sm sm:text-base font-bold text-[#263456]">
                        {item.concept_name || item.name}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#EAE1D3] text-[#34332F] text-[11px] font-medium">
                        {item.subject_name || 'Engineering Physics'}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${riskBadgeBg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></span>
                        {riskText}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#6A6863]">
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">history</span>
                        Last revised: {item.last_revised || '5 days ago'}
                      </span>
                      <span>•</span>
                      <span className={`font-semibold ${isHigh ? 'text-[#C18A63]' : 'text-[#D99B4B]'}`}>
                        Estimated Recall: {recall}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 self-end lg:self-center shrink-0">
                  <div className="w-32 hidden sm:flex flex-col gap-1 text-right">
                    <div className="flex justify-between text-xs text-[#6A6863]">
                      <span>Estimated Recall</span>
                      <span className={`font-semibold ${isHigh ? 'text-[#C18A63]' : 'text-[#D99B4B]'}`}>
                        {recall}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#EAE1D3] rounded-full overflow-hidden">
                      <div className={`h-full ${progressColor} rounded-full`} style={{ width: `${recall}%` }}></div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleStartRevision(item)}
                    className="px-4 py-2 bg-[#263456] hover:bg-[#34446e] text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                  >
                    <span>Revise Now</span>
                    <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Asymmetrical Grid: Left (Retention Chart) + Right (Recent Activity) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-2 w-full">
        {/* Left Column: Retention Over Time Graph (7 cols) */}
        <div className="col-span-12 lg:col-span-7 flex flex-col w-full min-w-0">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-6 rounded-2xl shadow-sm flex flex-col gap-4 h-full justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-sans text-xl font-bold text-[#263456]">How Well You're Remembering</h3>
                  <p className="text-xs sm:text-sm text-[#6A6863] mt-0.5">See how your estimated recall changes over time.</p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-1 bg-[#263456] rounded-full"></span>
                    <span className="text-[#34332F] font-medium">Estimated Recall (%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FFFCF6] border-2 border-[#7785A8]"></span>
                    <span className="text-[#6A6863]">Revision Completed</span>
                  </div>
                </div>
              </div>

              {/* Clean Line Chart */}
              <div className="w-full bg-[#F5F0E7]/60 border border-[#EAE1D3] p-4 rounded-xl mt-4">
                <svg className="w-full h-auto overflow-visible" preserveAspectRatio="xMidYMid meet" viewBox="0 0 620 220">
                  <defs>
                    <linearGradient id="recallGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#7785A8" stopOpacity="0.3"></stop>
                      <stop offset="100%" stopColor="#7785A8" stopOpacity="0.02"></stop>
                    </linearGradient>
                  </defs>

                  <line stroke="#EAE1D3" strokeWidth="1" x1="45" x2="600" y1="20" y2="20"></line>
                  <line stroke="#EAE1D3" strokeWidth="1" x1="45" x2="600" y1="60" y2="60"></line>
                  <line stroke="#EAE1D3" strokeWidth="1" x1="45" x2="600" y1="100" y2="100"></line>
                  <line stroke="#EAE1D3" strokeWidth="1" x1="45" x2="600" y1="140" y2="140"></line>
                  <line stroke="#EAE1D3" strokeWidth="1" x1="45" x2="600" y1="180" y2="180"></line>

                  <text className="text-[11px] fill-[#6A6863]" textAnchor="end" x="38" y="24">100%</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="end" x="38" y="64">75%</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="end" x="38" y="104">50%</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="end" x="38" y="144">25%</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="end" x="38" y="184">0%</text>

                  <text className="text-[11px] fill-[#6A6863]" textAnchor="middle" x="45" y="200">Day 0</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="middle" x="137" y="200">Day 5</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="middle" x="230" y="200">Day 10</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="middle" x="322" y="200">Day 15</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="middle" x="415" y="200">Day 20</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="middle" x="507" y="200">Day 25</text>
                  <text className="text-[11px] fill-[#6A6863]" textAnchor="middle" x="600" y="200">Day 30</text>

                  <path
                    d="M 45 22 Q 65 34, 90 52 L 90 26 Q 130 42, 175 58 L 175 25 Q 260 40, 340 50 L 340 24 Q 470 34, 600 42 L 600 180 L 45 180 Z"
                    fill="url(#recallGrad)"
                  ></path>
                  <path
                    d="M 45 22 Q 65 34, 90 52 L 90 26 Q 130 42, 175 58 L 175 25 Q 260 40, 340 50 L 340 24 Q 470 34, 600 42"
                    fill="none"
                    stroke="#263456"
                    strokeWidth="2.5"
                  ></path>

                  <circle cx="90" cy="26" fill="#FFFCF6" r="4.5" stroke="#7785A8" strokeWidth="2.5"></circle>
                  <circle cx="175" cy="25" fill="#FFFCF6" r="4.5" stroke="#7785A8" strokeWidth="2.5"></circle>
                  <circle cx="340" cy="24" fill="#FFFCF6" r="4.5" stroke="#7785A8" strokeWidth="2.5"></circle>
                  <circle cx="600" cy="42" fill="#263456" r="4"></circle>

                  <rect fill="#263456" height="22" rx="4" width="76" x="524" y="52"></rect>
                  <text className="text-[11px] fill-white font-bold" textAnchor="middle" x="562" y="67">82% Recall</text>
                </svg>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#EAE1D3] text-xs">
              <p className="text-[#6A6863]">Your estimated recall may decrease as time passes. Revising a concept helps restore it.</p>
              <button
                onClick={() => setCurrentTab('analytics')}
                className="text-[#263456] hover:text-[#C18A63] font-semibold shrink-0 transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View detailed analytics →</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Recent Activity (5 cols) */}
        <div className="col-span-12 lg:col-span-5 flex flex-col w-full min-w-0">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-6 rounded-2xl shadow-sm flex flex-col gap-4 h-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#7785A8] text-[20px]">history</span>
                <h3 className="font-sans text-xl font-bold text-[#263456]">Recent Activity</h3>
              </div>
              <span className="text-xs text-[#6A6863]">Past 7 Days</span>
            </div>

            {/* Activity Items List */}
            <div className="relative pl-5 flex flex-col gap-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#EAE1D3]">
              <div className="relative flex flex-col gap-0.5">
                <div className="absolute -left-5 top-1.5 w-2 h-2 rounded-full bg-[#718777] ring-4 ring-[#FFFCF6]"></div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#34332F]">Quiz completed: Definite Integration</span>
                  <span className="text-xs text-[#6A6863] shrink-0">10:15 AM</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#6A6863]">
                  <span className="px-1.5 py-0.5 rounded bg-[#718777]/15 text-[#718777] font-semibold">Score: 85%</span>
                  <span>• Engineering Mathematics</span>
                </div>
              </div>

              <div className="relative flex flex-col gap-0.5">
                <div className="absolute -left-5 top-1.5 w-2 h-2 rounded-full bg-[#7785A8] ring-4 ring-[#FFFCF6]"></div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#34332F]">Revision completed: Recursion & Stack Frames</span>
                  <span className="text-xs text-[#6A6863] shrink-0">Yesterday</span>
                </div>
                <div className="text-xs text-[#6A6863]">
                  15 mins • Data Structures
                </div>
              </div>

              <div className="relative flex flex-col gap-0.5">
                <div className="absolute -left-5 top-1.5 w-2 h-2 rounded-full bg-[#B6A4C9] ring-4 ring-[#FFFCF6]"></div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#34332F]">New concept studied: Biot-Savart Law</span>
                  <span className="text-xs text-[#6A6863] shrink-0">2 days ago</span>
                </div>
                <div className="text-xs text-[#6A6863]">
                  Engineering Physics
                </div>
              </div>

              <div className="relative flex flex-col gap-0.5">
                <div className="absolute -left-5 top-1.5 w-2 h-2 rounded-full bg-[#718777] ring-4 ring-[#FFFCF6]"></div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#34332F]">Delayed recall test: Chemical Kinetics</span>
                  <span className="text-xs text-[#6A6863] shrink-0">4 days ago</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#6A6863]">
                  <span className="px-1.5 py-0.5 rounded bg-[#718777]/15 text-[#718777] font-semibold">Score: 92%</span>
                  <span>• Engineering Chemistry</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Demonstration Prototype Footer Badge */}
      <div className="flex items-center justify-center py-2">
        <span className="text-xs text-[#6A6863] bg-[#FFFCF6] border border-[#EAE1D3] px-3.5 py-1.5 rounded-full shadow-xs">
          Demonstration prototype for academic evaluation.
        </span>
      </div>
    </div>
  );
}
