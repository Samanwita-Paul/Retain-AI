import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function RevisionQueuePage({ setCurrentTab, setSelectedConcept }) {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentRisk, setCurrentRisk] = useState('all');
  const [currentSubject, setCurrentSubject] = useState('all');
  const [sessionStarting, setSessionStarting] = useState(false);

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

  // Mock initial queue items matching Stitch design if API returns empty
  const defaultItems = [
    {
      concept_id: 1,
      concept_name: 'Magnetic Field — Biot-Savart Law',
      subject_name: 'Engineering Physics',
      subject_key: 'physics',
      chapter_name: 'Moving Charges & Magnetism',
      description: 'Differential current elements, circular loops, and field calculations.',
      risk_band: 'high',
      risk_label: 'High Priority',
      last_revised: '6 days ago',
      recent_accuracy: '58%',
      estimated_recall: 38,
      risk_color: 'terracotta',
    },
    {
      concept_id: 2,
      concept_name: 'Recursion and Stack Frames',
      subject_name: 'Data Structures',
      subject_key: 'cs',
      chapter_name: 'Recursion',
      description: 'Activation records, base cases, and return address unwinding mechanics.',
      risk_band: 'high',
      risk_label: 'High Priority',
      last_revised: '5 days ago',
      recent_accuracy: '64%',
      estimated_recall: 44,
      risk_color: 'terracotta',
    },
    {
      concept_id: 3,
      concept_name: 'Electrochemistry — Nernst Equation',
      subject_name: 'Engineering Chemistry',
      subject_key: 'chemistry',
      chapter_name: 'Electrochemistry',
      description: 'Cell potential calculations, equilibrium constant relations, and concentration cells.',
      risk_band: 'high',
      risk_label: 'High Priority',
      last_revised: '4 days ago',
      recent_accuracy: '70%',
      estimated_recall: 48,
      risk_color: 'terracotta',
    },
    {
      concept_id: 4,
      concept_name: 'Definite Integration & Area Under Curves',
      subject_name: 'Engineering Mathematics',
      subject_key: 'math',
      chapter_name: 'Definite Integration',
      description: 'Fundamental Theorem of Calculus and standard substitution transformations.',
      risk_band: 'moderate',
      risk_label: 'Medium Priority',
      last_revised: '3 days ago',
      recent_accuracy: '78%',
      estimated_recall: 62,
      risk_color: 'muted-blue',
    },
    {
      concept_id: 5,
      concept_name: 'Boolean Algebra & Logic Minimization',
      subject_name: 'Data Structures',
      subject_key: 'cs',
      chapter_name: 'Digital Logic',
      description: 'Sum-of-products minimization and Karnaugh map groupings.',
      risk_band: 'moderate',
      risk_label: 'Medium Priority',
      last_revised: '2 days ago',
      recent_accuracy: '82%',
      estimated_recall: 69,
      risk_color: 'muted-blue',
    },
    {
      concept_id: 6,
      concept_name: 'Chemical Kinetics & Rate Laws',
      subject_name: 'Engineering Chemistry',
      subject_key: 'chemistry',
      chapter_name: 'Chemical Kinetics',
      description: 'Order of reactions and integrated rate laws review.',
      risk_band: 'low',
      risk_label: 'Low Priority',
      last_revised: '1 day ago',
      recent_accuracy: '94%',
      estimated_recall: 88,
      risk_color: 'sage',
    },
  ];

  // Map API queue items or use benchmark items
  const items = queue.length > 0
    ? queue.map((q, idx) => {
        let riskBand = 'low';
        let riskLabel = 'Low Priority';
        let riskColor = 'sage';

        if (q.risk_band === 'Higher risk' || (q.risk_score && q.risk_score > 0.55)) {
          riskBand = 'high';
          riskLabel = 'High Priority';
          riskColor = 'terracotta';
        } else if (q.risk_band === 'Moderate risk' || (q.risk_score && q.risk_score > 0.35)) {
          riskBand = 'moderate';
          riskLabel = 'Medium Priority';
          riskColor = 'muted-blue';
        }

        const subLow = (q.subject_name || '').toLowerCase();
        let subKey = 'other';
        if (subLow.includes('phys')) subKey = 'physics';
        else if (subLow.includes('chem')) subKey = 'chemistry';
        else if (subLow.includes('data') || subLow.includes('cs') || subLow.includes('struct')) subKey = 'cs';
        else if (subLow.includes('math')) subKey = 'math';

        const recallEst = q.risk_score ? Math.round((1 - q.risk_score) * 100) : 55;

        return {
          concept_id: q.concept_id || idx + 1,
          concept_name: q.concept_name,
          subject_name: q.subject_name || 'General Curriculum',
          subject_key: subKey,
          chapter_name: q.chapter_name || 'Core Module',
          description: q.risk_explanation || 'Longitudinal decay tracking and active recall spacing.',
          risk_band: riskBand,
          risk_label: riskLabel,
          last_revised: q.hours_since_last_review ? `${Math.round(q.hours_since_last_review / 24)} days ago` : '3 days ago',
          recent_accuracy: q.accuracy ? `${Math.round(q.accuracy * 100)}%` : '75%',
          estimated_recall: recallEst,
          risk_color: riskColor,
        };
      })
    : defaultItems;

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
    setSessionStarting(true);
    setTimeout(() => {
      setSessionStarting(false);
      const target = items.find((i) => i.risk_band === 'high') || items[0];
      if (setSelectedConcept && target) {
        setSelectedConcept({
          id: target.concept_id,
          name: target.concept_name,
          subject_name: target.subject_name,
        });
      }
      setCurrentTab('revision_session');
    }, 900);
  };

  const handleReviseConcept = (item) => {
    if (setSelectedConcept) {
      setSelectedConcept({
        id: item.concept_id,
        name: item.concept_name,
        subject_name: item.subject_name,
      });
    }
    setCurrentTab('revision_session');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-8 h-8 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-[#68665E] font-medium">Computing cognitive decay queue...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-6">
      {/* Header & Title Block */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-sans text-3xl font-bold text-[#263456] tracking-tight">
            Your Revision Queue
          </h1>
          <p className="text-sm sm:text-base text-[#68665E]">
            Concepts ranked by how likely you are to forget them.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleStartFocusedRevision}
            disabled={sessionStarting}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#263456] text-white hover:bg-[#18233C] transition-all shadow-sm text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-75"
          >
            {sessionStarting ? (
              <>
                <span className="material-symbols-outlined text-[18px] animate-spin">refresh</span>
                <span>Preparing Session...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">play_circle</span>
                <span>Start 15-Min Focused Revision</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Explanation Box */}
      <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F] flex items-start gap-3.5 shadow-xs">
        <span className="material-symbols-outlined text-[22px] text-[#7785A8] shrink-0 mt-0.5">
          info
        </span>
        <div className="flex flex-col gap-0.5 text-xs sm:text-sm">
          <span className="font-bold text-[#263456]">How items are prioritized</span>
          <p className="text-[#68665E] leading-relaxed">
            Your revision list is based on your quiz results, confidence ratings and revision history. High-priority concepts need attention first.
          </p>
        </div>
      </div>

      {/* Priority Triage Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total in Queue */}
        <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-[#68665E] uppercase tracking-wider">Total in Queue</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-sans text-3xl font-bold text-[#263456]">{totalCount}</span>
            <span className="text-xs text-[#68665E]">Concepts active</span>
          </div>
          <div className="w-full h-1.5 bg-[#EAE1D3] mt-3 rounded-full overflow-hidden">
            <div className="bg-[#263456] h-full rounded-full" style={{ width: '100%' }}></div>
          </div>
        </div>

        {/* High Priority */}
        <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#C18A63] uppercase tracking-wider">High Priority</span>
            <span className="w-2 h-2 rounded-full bg-[#C18A63]"></span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-sans text-3xl font-bold text-[#C18A63]">{highCount}</span>
            <span className="text-xs text-[#68665E]">Need urgent review</span>
          </div>
          <div className="w-full h-1.5 bg-[#EAE1D3] mt-3 rounded-full overflow-hidden">
            <div
              className="bg-[#C18A63] h-full rounded-full"
              style={{ width: `${Math.round((highCount / (totalCount || 1)) * 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Medium Priority */}
        <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#7785A8] uppercase tracking-wider">Medium Priority</span>
            <span className="w-2 h-2 rounded-full bg-[#7785A8]"></span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-sans text-3xl font-bold text-[#34332F]">{modCount}</span>
            <span className="text-xs text-[#68665E]">Scheduled review</span>
          </div>
          <div className="w-full h-1.5 bg-[#EAE1D3] mt-3 rounded-full overflow-hidden">
            <div
              className="bg-[#7785A8] h-full rounded-full"
              style={{ width: `${Math.round((modCount / (totalCount || 1)) * 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Low Priority */}
        <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#718777] uppercase tracking-wider">Low Priority</span>
            <span className="w-2 h-2 rounded-full bg-[#718777]"></span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-sans text-3xl font-bold text-[#34332F]">{lowCount}</span>
            <span className="text-xs text-[#68665E]">Solid recall</span>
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
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 bg-[#FFFCF6] p-3 rounded-2xl border border-[#EAE1D3] shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setCurrentRisk('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              currentRisk === 'all'
                ? 'bg-[#263456] text-white shadow-xs'
                : 'text-[#68665E] hover:bg-[#FAF6EF]'
            }`}
          >
            All ({totalCount})
          </button>
          <button
            onClick={() => setCurrentRisk('high')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              currentRisk === 'high'
                ? 'bg-[#263456] text-white shadow-xs'
                : 'text-[#68665E] hover:bg-[#FAF6EF]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#C18A63]"></span>
            <span>High Priority ({highCount})</span>
          </button>
          <button
            onClick={() => setCurrentRisk('moderate')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              currentRisk === 'moderate'
                ? 'bg-[#263456] text-white shadow-xs'
                : 'text-[#68665E] hover:bg-[#FAF6EF]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#7785A8]"></span>
            <span>Medium Priority ({modCount})</span>
          </button>
          <button
            onClick={() => setCurrentRisk('low')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              currentRisk === 'low'
                ? 'bg-[#263456] text-white shadow-xs'
                : 'text-[#68665E] hover:bg-[#FAF6EF]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#718777]"></span>
            <span>Low Priority ({lowCount})</span>
          </button>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-72">
            <select
              value={currentSubject}
              onChange={(e) => setCurrentSubject(e.target.value)}
              className="w-full h-9 pl-3 pr-8 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] text-[#34332F] text-xs focus:outline-none focus:border-[#263456] cursor-pointer"
            >
              <option value="all">All Subjects (Physics, Chem, CS, Math)</option>
              <option value="physics">Engineering Physics</option>
              <option value="chemistry">Engineering Chemistry</option>
              <option value="cs">Data Structures</option>
              <option value="math">Engineering Mathematics</option>
            </select>
          </div>
          <div className="text-[#68665E] text-xs whitespace-nowrap hidden sm:block">
            Showing <strong className="text-[#263456]">{filteredItems.length}</strong> of {totalCount}
          </div>
        </div>
      </div>

      {/* Main Dual-Pane Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
        {/* Primary Ranked Concept List (8 Cols) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-3.5 w-full min-w-0">
          {filteredItems.length === 0 ? (
            <div className="p-12 text-center bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl">
              <span className="material-symbols-outlined text-[36px] text-[#718777] mb-2">check_circle</span>
              <p className="text-sm font-bold text-[#263456]">No concepts matching current filter</p>
              <p className="text-xs text-[#68665E] mt-1">All concepts in this category are retained above threshold.</p>
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isHigh = item.risk_band === 'high';
              const isMod = item.risk_band === 'moderate';
              const badgeBg = isHigh
                ? 'bg-[#F8EFEA] text-[#C18A63] border-[#EACFB9]'
                : isMod
                ? 'bg-[#EDF1F7] text-[#505E7F] border-[#D5DCEB]'
                : 'bg-[#EEF3F0] text-[#718777] border-[#CADBCF]';
              const barColor = isHigh ? 'bg-[#C18A63]' : isMod ? 'bg-[#7785A8]' : 'bg-[#718777]';
              const numBg = isHigh ? 'bg-[#F8EFEA] text-[#C18A63] border-[#EACFB9]' : 'bg-[#FAF6EF] text-[#263456] border-[#EAE1D3]';

              return (
                <div
                  key={item.concept_id}
                  className="p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs hover:border-[#7785A8]/50 transition-all flex flex-col gap-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 border ${numBg}`}>
                        {idx + 1}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#FAF6EF] text-[#34332F] text-xs font-medium border border-[#EAE1D3]/80">
                        {item.subject_name}
                      </span>
                      <span className="text-xs text-[#68665E]">•</span>
                      <span className="text-xs text-[#68665E]">Chapter: {item.chapter_name}</span>
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${badgeBg}`}>
                        {item.risk_label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#68665E]">
                      <span>Last revised: <strong className="text-[#34332F]">{item.last_revised}</strong></span>
                      <span>•</span>
                      <span>Recent Accuracy: <strong className="text-[#34332F]">{item.recent_accuracy}</strong></span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-0.5">
                    <div className="flex flex-col min-w-0 flex-1">
                      <h3 className="font-sans text-base sm:text-lg text-[#263456] font-bold">
                        {item.concept_name}
                      </h3>
                      <p className="text-xs text-[#68665E] mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                      <button
                        onClick={() => handleReviseConcept(item)}
                        className="px-4 py-2 rounded-xl bg-[#263456] text-white text-xs font-semibold hover:bg-[#18233C] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <span>Revise Now</span>
                        <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                      </button>
                    </div>
                  </div>

                  {/* Estimated Recall & Forgetting Risk Progress */}
                  <div className="pt-2 border-t border-[#EAE1D3] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className={`font-medium flex items-center gap-1 ${isHigh ? 'text-[#C18A63]' : isMod ? 'text-[#7785A8]' : 'text-[#718777]'}`}>
                          <span className="material-symbols-outlined text-[15px]">
                            {isHigh ? 'priority_high' : isMod ? 'info' : 'check_circle'}
                          </span>
                          <span>Forgetting Risk: {item.risk_label.replace(' Priority', '')}</span>
                        </span>
                        <span className="text-[#68665E]">
                          Estimated Recall: <strong className="text-[#34332F]">{item.estimated_recall}%</strong>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#FAF6EF] border border-[#EAE1D3]/50 overflow-hidden">
                        <div className={`h-full ${barColor} rounded-full`} style={{ width: `${item.estimated_recall}%` }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Panel Support / Information (4 Cols) */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4 w-full min-w-0">
          {/* How Prioritization Works Card */}
          <div className="p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-[#7785A8]">format_list_numbered</span>
              <h2 className="font-sans text-sm font-bold text-[#263456]">How Prioritization Works</h2>
            </div>
            <p className="text-xs text-[#68665E] leading-relaxed">
              Our system schedules your revision queue using three transparent factors:
            </p>
            <div className="flex flex-col gap-3 mt-1">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-[#34332F]">Time since last revision</span>
                  <span className="text-xs text-[#68665E]">Concepts fade naturally over time without active retrieval.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-[#34332F]">Quiz accuracy & response speed</span>
                  <span className="text-xs text-[#68665E]">Mistakes and hesitation highlight topics that need reinforce.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-[#34332F]">Your confidence rating</span>
                  <span className="text-xs text-[#68665E]">Self-assessments after quizzes help calibrate review urgency.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Study Context Card */}
          <div className="p-5 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-sans text-sm font-bold text-[#263456]">Study Schedule</span>
              <span className="material-symbols-outlined text-[18px] text-[#7785A8]">calendar_today</span>
            </div>
            <div className="relative w-full h-28 rounded-xl overflow-hidden border border-[#EAE1D3]">
              <img
                className="w-full h-full object-cover"
                alt="Study desk"
                src="https://images.unsplash.com/photo-1532012164546-f432f2e3777f?auto=format&fit=crop&w=800&q=80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#263456]/85 via-[#263456]/30 to-transparent flex items-end p-2.5">
                <span className="text-xs text-white font-medium">Focused Session Prepared</span>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-[#C18A63] shrink-0">alarm</span>
              <span className="text-xs text-[#34332F] font-medium">
                Next scheduled review: 2:00 PM • 14 Concept Flashcards
              </span>
            </div>
          </div>

          {/* Helpful Tip Card */}
          <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[18px] text-[#718777] shrink-0 mt-0.5">lightbulb</span>
            <p className="text-xs text-[#68665E] leading-relaxed">
              Tip: Completing a 15-minute drill daily maintains retention above 85% for all active semester subjects.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
