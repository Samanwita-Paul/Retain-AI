import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function CurriculumPage({ setCurrentTab, setSelectedConcept }) {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSubjectId, setActiveSubjectId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedChapters, setExpandedChapters] = useState({ 1: true });

  // Add Item Modals
  const [modalType, setModalType] = useState(null); // 'subject', 'chapter', 'concept', 'schedule'
  const [modalItemName, setModalItemName] = useState('');
  const [modalItemDesc, setModalItemDesc] = useState('');

  // Schedule Delayed Recall modal state
  const [scheduleConcept, setScheduleConcept] = useState(null);
  const [horizonHours, setHorizonHours] = useState(72);
  const [scheduling, setScheduling] = useState(false);
  const [scheduleSuccess, setScheduleSuccess] = useState(false);

  useEffect(() => {
    loadSubjects();
  }, []);

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const data = await api.getSubjects();
      setSubjects(data || []);
      if (data && data.length > 0) {
        setActiveSubjectId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load curriculum:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleChapter = (chapterId) => {
    setExpandedChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  const handleOpenSchedule = (concept) => {
    setScheduleConcept(concept);
    setHorizonHours(72);
    setScheduleSuccess(false);
    setModalType('schedule');
  };

  const handleConfirmSchedule = async () => {
    if (!scheduleConcept) return;
    setScheduling(true);
    try {
      const scheduledDate = new Date(Date.now() + horizonHours * 3600 * 1000).toISOString();
      await api.scheduleRecall(scheduleConcept.id, scheduledDate, horizonHours);
      setScheduleSuccess(true);
      setTimeout(() => {
        setModalType(null);
        setScheduleSuccess(false);
      }, 1400);
    } catch (err) {
      alert(`Failed to schedule recall: ${err.message}`);
    } finally {
      setScheduling(false);
    }
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!modalItemName) return;

    if (modalType === 'subject') {
      const newSub = {
        id: Date.now(),
        name: modalItemName,
        code: `SUB-${subjects.length + 101}`,
        description: modalItemDesc || 'Custom academic domain.',
        accuracy: 75,
        decayRiskCount: 2,
        concepts: [
          {
            id: Date.now() + 1,
            name: `${modalItemName} Core Foundations`,
            description: 'Introductory axioms, theorems and core models.',
            accuracy: 0.72,
            attempts: 3,
            last_recall: '2 days ago',
            risk_band: 'Moderate risk',
            risk_score: 0.42,
          },
        ],
      };
      setSubjects([...subjects, newSub]);
      setActiveSubjectId(newSub.id);
    } else if (modalType === 'concept') {
      setSubjects(
        subjects.map((s) => {
          if (s.id === activeSubjectId) {
            return {
              ...s,
              concepts: [
                ...(s.concepts || []),
                {
                  id: Date.now(),
                  name: modalItemName,
                  description: modalItemDesc || 'New curriculum module.',
                  accuracy: 0.65,
                  attempts: 1,
                  last_recall: 'Today',
                  risk_band: 'Higher risk',
                  risk_score: 0.6,
                },
              ],
            };
          }
          return s;
        })
      );
    }

    setModalItemName('');
    setModalItemDesc('');
    setModalType(null);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-8 h-8 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-[#68665E] font-medium">Loading syllabus inventory...</p>
      </div>
    );
  }

  // Fallback benchmark subjects matching Stitch design if DB is empty
  const defaultSubjects = [
    {
      id: 1,
      name: 'Engineering Physics',
      code: 'PHY-201',
      description: 'Core electrodynamics, Maxwell formulation, wave phenomena, and spatial quantum mechanics.',
      accuracy: 74,
      decayRiskCount: 4,
      icon: 'bolt',
      chapters: [
        {
          id: 1,
          name: 'Chapter 1: Moving Charges and Magnetic Fields',
          mastery: 72,
          concepts: [
            {
              id: 1,
              name: 'Biot-Savart Law',
              description: 'Magnetic flux density calculation near infinite conductor',
              attempts: 6,
              accuracy: 0.58,
              last_recall: '6 days ago',
              risk_band: 'Higher risk',
              risk_score: 0.62,
              status: 'Needs Revision',
            },
            {
              id: 2,
              name: "Ampere's Circuital Law",
              description: 'Line integral of magnetic fields over closed paths',
              attempts: 4,
              accuracy: 0.72,
              last_recall: '3 days ago',
              risk_band: 'Moderate risk',
              risk_score: 0.44,
              status: 'Scheduled',
            },
            {
              id: 3,
              name: 'Force on Current-Carrying Conductor',
              description: 'Lorentz force component & vector cross products',
              attempts: 5,
              accuracy: 0.86,
              last_recall: 'Yesterday',
              risk_band: 'Lower risk',
              risk_score: 0.18,
              status: 'Mastered',
            },
          ],
        },
        {
          id: 2,
          name: 'Chapter 2: Electromagnetic Induction',
          mastery: 84,
          concepts: [
            {
              id: 4,
              name: "Faraday's Law of Induction",
              description: 'Induced electromotive force in dynamic flux linkages',
              attempts: 4,
              accuracy: 0.88,
              last_recall: '2 days ago',
              risk_band: 'Lower risk',
              risk_score: 0.16,
              status: 'Mastered',
            },
            {
              id: 5,
              name: "Lenz's Law & Eddy Currents",
              description: 'Conservation of energy in induced opposing magnetic fields',
              attempts: 3,
              accuracy: 0.68,
              last_recall: '4 days ago',
              risk_band: 'Moderate risk',
              risk_score: 0.42,
              status: 'Scheduled',
            },
          ],
        },
        {
          id: 3,
          name: 'Chapter 3: Alternating Current Circuits',
          mastery: 78,
          concepts: [
            {
              id: 6,
              name: 'LCR Resonance & Quality Factor',
              description: 'Frequency response, impedance, and bandwidth in tuned circuits',
              attempts: 4,
              accuracy: 0.76,
              last_recall: '3 days ago',
              risk_band: 'Moderate risk',
              risk_score: 0.35,
              status: 'Scheduled',
            },
          ],
        },
      ],
    },
    {
      id: 2,
      name: 'Engineering Mathematics',
      code: 'MATH-102',
      description: 'Differential calculus, multivariable optimization, line integrals, and vector analysis.',
      accuracy: 82,
      decayRiskCount: 2,
      icon: 'functions',
      chapters: [
        {
          id: 4,
          name: 'Chapter 1: Definite Integration & Area Under Curves',
          mastery: 82,
          concepts: [
            {
              id: 7,
              name: 'Definite Integration & Area Under Curves',
              description: 'Fundamental Theorem of Calculus and standard substitution transformations.',
              attempts: 5,
              accuracy: 0.78,
              last_recall: '3 days ago',
              risk_band: 'Moderate risk',
              risk_score: 0.38,
              status: 'Scheduled',
            },
          ],
        },
      ],
    },
    {
      id: 3,
      name: 'Engineering Chemistry',
      code: 'CHEM-101',
      description: 'Physical chemistry kinetics, electrode thermodynamics, and phase equilibrium.',
      accuracy: 69,
      decayRiskCount: 5,
      icon: 'science',
      chapters: [
        {
          id: 5,
          name: 'Chapter 1: Electrochemistry & Battery Systems',
          mastery: 69,
          concepts: [
            {
              id: 8,
              name: 'Electrochemistry — Nernst Equation',
              description: 'Cell potential calculations, equilibrium constant relations, and concentration cells.',
              attempts: 4,
              accuracy: 0.70,
              last_recall: '4 days ago',
              risk_band: 'Higher risk',
              risk_score: 0.52,
              status: 'Needs Revision',
            },
            {
              id: 9,
              name: 'Chemical Kinetics & Rate Laws',
              description: 'Order of reactions and integrated rate laws review.',
              attempts: 5,
              accuracy: 0.94,
              last_recall: '1 day ago',
              risk_band: 'Lower risk',
              risk_score: 0.12,
              status: 'Mastered',
            },
          ],
        },
      ],
    },
    {
      id: 4,
      name: 'Data Structures',
      code: 'CS-201',
      description: 'Algorithmic complexity, linear lists, recursive trees, graphs, and memory allocation.',
      accuracy: 78,
      decayRiskCount: 3,
      icon: 'account_tree',
      chapters: [
        {
          id: 6,
          name: 'Chapter 1: Recursion & Stack Frames',
          mastery: 78,
          concepts: [
            {
              id: 10,
              name: 'Recursion and Stack Frames',
              description: 'Activation records, base cases, and return address unwinding mechanics.',
              attempts: 4,
              accuracy: 0.64,
              last_recall: '5 days ago',
              risk_band: 'Higher risk',
              risk_score: 0.56,
              status: 'Needs Revision',
            },
            {
              id: 11,
              name: 'Boolean Algebra & Logic Minimization',
              description: 'Sum-of-products minimization and Karnaugh map groupings.',
              attempts: 5,
              accuracy: 0.82,
              last_recall: '2 days ago',
              risk_band: 'Moderate risk',
              risk_score: 0.31,
              status: 'Scheduled',
            },
          ],
        },
      ],
    },
  ];

  const displaySubjects = subjects.length > 0
    ? subjects.map((s, idx) => {
        const fallback = defaultSubjects[idx % defaultSubjects.length];
        return {
          id: s.id,
          name: s.name,
          code: fallback.code,
          description: s.description || fallback.description,
          accuracy: fallback.accuracy,
          decayRiskCount: fallback.decayRiskCount,
          icon: fallback.icon,
          chapters: fallback.chapters,
        };
      })
    : defaultSubjects;

  const currentSubject = displaySubjects.find((s) => s.id === activeSubjectId) || displaySubjects[0];

  const handleLaunchQuiz = (conceptObj) => {
    if (setSelectedConcept) {
      setSelectedConcept({
        id: conceptObj.id,
        name: conceptObj.name,
        subject_name: currentSubject.name,
      });
    }
    setCurrentTab('quiz');
  };

  const handleLaunchRevision = (conceptObj) => {
    if (setSelectedConcept) {
      setSelectedConcept({
        id: conceptObj.id,
        name: conceptObj.name,
        subject_name: currentSubject.name,
      });
    }
    setCurrentTab('revision_session');
  };

  return (
    <div className="flex flex-col w-full pb-16">
      {/* Top Academic Utility Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 pt-2">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-sans font-bold uppercase tracking-widest text-[#505E7F]">
              Cognitive Syllabus Inventory
            </span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#505E7F] opacity-60"></span>
            <span className="text-[11px] font-sans text-[#68665E]">Term 1 · 2024-25</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] tracking-tight font-normal">
            My Subjects
          </h1>
          <p className="text-xs sm:text-sm text-[#68665E] max-w-xl">
            Organise your subjects, chapters, and concepts with memory retention decay tracking.
          </p>
        </div>

        {/* Actions Suite */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <span className="material-symbols-outlined absolute left-3 text-[#505E7F] text-[18px]">search</span>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-56 sm:w-64 pl-9 pr-3 py-2 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F] text-xs placeholder:text-[#68665E] focus:outline-none focus:border-[#263456] shadow-xs transition-all"
              placeholder="Filter concepts or laws..."
              type="text"
            />
          </div>

          <button
            type="button"
            onClick={() => setModalType('subject')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#263456] text-white text-xs font-semibold shadow-xs hover:bg-[#18233C] transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]">add</span>
            <span>Add Subject</span>
          </button>
        </div>
      </div>

      {/* Subject Cards Metric Matrix */}
      <section className="mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {displaySubjects.map((sub) => {
            const isActive = sub.id === currentSubject.id;
            return (
              <div
                key={sub.id}
                onClick={() => setActiveSubjectId(sub.id)}
                className={`p-5 rounded-2xl bg-[#FFFCF6] border transition-all flex flex-col justify-between relative overflow-hidden cursor-pointer ${
                  isActive
                    ? 'border-[#263456] shadow-md ring-1 ring-[#263456]/20'
                    : 'border-[#EAE1D3] shadow-xs hover:border-[#7785A8]/50'
                }`}
              >
                {isActive && <div className="absolute top-0 left-0 w-full h-1 bg-[#263456]"></div>}

                <div>
                  <div className="flex items-start justify-between mb-3">
                    <span className="w-8 h-8 rounded-xl bg-[#EAE1D3]/50 flex items-center justify-center text-[#263456]">
                      <span className="material-symbols-outlined text-[20px]">{sub.icon || 'menu_book'}</span>
                    </span>
                    {isActive ? (
                      <span className="text-[10px] font-sans uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#263456] text-white font-semibold">
                        Active Focus
                      </span>
                    ) : (
                      <span className="text-[10px] font-sans uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FAF6EF] text-[#68665E] font-medium border border-[#EAE1D3]">
                        {sub.code}
                      </span>
                    )}
                  </div>
                  <h3 className="font-sans text-base font-bold text-[#263456] mb-1">{sub.name}</h3>
                  <p className="text-xs text-[#68665E] mb-4">
                    {sub.chapters?.length || 3} Chapters · {sub.chapters?.reduce((acc, c) => acc + (c.concepts?.length || 0), 0) || 12} Concepts
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[10px] font-bold text-[#68665E] uppercase tracking-wider">Mean Accuracy</span>
                    <span className="font-sans font-bold text-[#263456]">{sub.accuracy}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#FAF6EF] border border-[#EAE1D3]/50 rounded-full overflow-hidden mb-3">
                    <div className="h-full bg-[#7785A8] rounded-full" style={{ width: `${sub.accuracy}%` }}></div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#EAE1D3]/60">
                    <div className="flex items-center gap-1.5 text-[#C18A63]">
                      <span className="material-symbols-outlined text-[15px]">history_toggle_off</span>
                      <span className="text-[11px] font-semibold">{sub.decayRiskCount} At Decay Risk</span>
                    </div>
                    <span className="material-symbols-outlined text-[#7785A8] text-[18px]">
                      {isActive ? 'arrow_forward' : 'chevron_right'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed Curriculum Breakdown Canvas */}
      <div className="w-full bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl shadow-xs overflow-hidden flex flex-col">
        {/* Header of Opened Subject Detail */}
        <div className="p-6 bg-[#FAF6EF] border-b border-[#EAE1D3] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#263456] text-white flex items-center justify-center shadow-xs shrink-0">
              <span className="material-symbols-outlined text-[26px]">{currentSubject.icon || 'menu_book'}</span>
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="font-sans font-bold text-xl text-[#263456]">{currentSubject.name}</h2>
                <span className="px-2 py-0.5 rounded-full bg-[#EAE1D3] text-[#263456] text-xs font-semibold">
                  {currentSubject.code}
                </span>
              </div>
              <p className="text-xs text-[#68665E] mt-0.5 leading-relaxed max-w-2xl">
                {currentSubject.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModalType('chapter')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F] text-xs font-semibold hover:bg-[#FAF6EF] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">library_add</span>
              <span>Add Chapter</span>
            </button>
            <button
              type="button"
              onClick={() => setModalType('concept')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F] text-xs font-semibold hover:bg-[#FAF6EF] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">note_add</span>
              <span>Add Concept</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const firstConcept = currentSubject.chapters?.[0]?.concepts?.[0];
                if (firstConcept && setSelectedConcept) {
                  setSelectedConcept({
                    id: firstConcept.id,
                    name: firstConcept.name,
                    subject_name: currentSubject.name,
                  });
                }
                setCurrentTab('quiz');
              }}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#263456] text-white text-xs font-semibold shadow-xs hover:bg-[#18233C] transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">quiz</span>
              <span>Take Subject Quiz</span>
            </button>
          </div>
        </div>

        {/* Chapter Accordions */}
        <div className="p-6 flex flex-col gap-5">
          {(currentSubject.chapters || []).map((ch, cIdx) => {
            const isExpanded = expandedChapters[ch.id] ?? (cIdx === 0);

            // Filter concepts by search query if present
            const concepts = (ch.concepts || []).filter((c) =>
              !searchQuery ||
              c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()))
            );

            if (searchQuery && concepts.length === 0) return null;

            return (
              <div key={ch.id} className="rounded-2xl border border-[#EAE1D3] overflow-hidden bg-[#FAF6EF]/50">
                {/* Accordion Header */}
                <div
                  onClick={() => toggleChapter(ch.id)}
                  className="p-4 flex items-center justify-between bg-[#FAF6EF] hover:bg-[#ECE5D8]/70 transition-colors cursor-pointer select-none border-b border-[#EAE1D3]"
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#263456] text-[20px] transition-transform">
                      {isExpanded ? 'expand_more' : 'chevron_right'}
                    </span>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                      <span className="font-sans text-sm font-bold text-[#263456]">{ch.name}</span>
                      <span className="text-[10px] font-semibold text-[#68665E] bg-[#FFFCF6] border border-[#EAE1D3] px-2 py-0.5 rounded">
                        {concepts.length} Concepts
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-[#68665E]">
                    <span className="hidden sm:inline">
                      Chapter Mastery: <strong className="text-[#263456] font-bold">{ch.mastery}%</strong>
                    </span>
                  </div>
                </div>

                {/* Concept Table (when expanded) */}
                {isExpanded && (
                  <div className="overflow-x-auto bg-[#FFFCF6]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF6EF] text-[#68665E] uppercase text-[10px] tracking-wider border-b border-[#EAE1D3]">
                        <tr>
                          <th className="py-3 px-4 font-bold">Concept Name</th>
                          <th className="py-3 px-3 font-bold text-center">Quiz Attempts</th>
                          <th className="py-3 px-3 font-bold text-center">Accuracy</th>
                          <th className="py-3 px-3 font-bold">Last Recall</th>
                          <th className="py-3 px-3 font-bold">Decay State</th>
                          <th className="py-3 px-3 font-bold">Status</th>
                          <th className="py-3 px-4 font-bold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE1D3] text-[#34332F]">
                        {concepts.map((c) => {
                          const isHigh = c.risk_band === 'Higher risk' || (c.accuracy < 0.65);
                          const isMod = c.risk_band === 'Moderate risk' || (c.accuracy >= 0.65 && c.accuracy < 0.85);

                          const pillStyle = isHigh
                            ? 'bg-[#F8EFEA] text-[#C18A63] border-[#EACFB9]'
                            : isMod
                            ? 'bg-[#EDF1F7] text-[#505E7F] border-[#D5DCEB]'
                            : 'bg-[#EEF3F0] text-[#718777] border-[#CADBCF]';

                          const dotColor = isHigh ? 'bg-[#C18A63]' : isMod ? 'bg-[#505E7F]' : 'bg-[#718777]';
                          const riskLabel = isHigh ? 'High Risk' : isMod ? 'Medium Risk' : 'Low Risk';

                          return (
                            <tr key={c.id} className="hover:bg-[#FAF6EF]/60 transition-colors">
                              <td className="py-3.5 px-4">
                                <div className="flex flex-col">
                                  <span className="font-sans font-bold text-sm text-[#263456]">{c.name}</span>
                                  <span className="text-[11px] text-[#68665E] line-clamp-1">{c.description}</span>
                                </div>
                              </td>

                              <td className="py-3.5 px-3 text-center font-semibold text-[#263456]">
                                {c.attempts || 4}
                              </td>

                              <td className="py-3.5 px-3 text-center">
                                <span className={`font-bold ${isHigh ? 'text-[#C18A63]' : 'text-[#263456]'}`}>
                                  {Math.round((c.accuracy || 0.75) * 100)}%
                                </span>
                              </td>

                              <td className="py-3.5 px-3 text-[#68665E]">
                                {c.last_recall || '3 days ago'}
                              </td>

                              <td className="py-3.5 px-3">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${pillStyle}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></span>
                                  <span>{riskLabel}</span>
                                </span>
                              </td>

                              <td className="py-3.5 px-3">
                                <span className="text-xs text-[#68665E] font-medium">{c.status || 'Active'}</span>
                              </td>

                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => handleLaunchRevision(c)}
                                    className="px-2.5 py-1 rounded-lg bg-[#263456] hover:bg-[#18233C] text-white text-[11px] font-semibold transition cursor-pointer shadow-xs"
                                  >
                                    Revise
                                  </button>
                                  <button
                                    onClick={() => handleLaunchQuiz(c)}
                                    className="px-2.5 py-1 rounded-lg bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-[#263456] text-[11px] font-semibold transition cursor-pointer"
                                  >
                                    Quiz
                                  </button>
                                  <button
                                    onClick={() => handleOpenSchedule(c)}
                                    title="Schedule delayed recall test"
                                    className="p-1 rounded-lg hover:bg-[#ECE5D8] text-[#7785A8] hover:text-[#263456] transition cursor-pointer"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">alarm_add</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Item Modal */}
      {modalType && modalType !== 'schedule' && (
        <div className="fixed inset-0 bg-[#263456]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE1D3]">
              <h3 className="font-sans font-bold text-base text-[#263456]">
                {modalType === 'subject' ? 'Add Academic Subject' : modalType === 'chapter' ? 'Add Chapter' : 'Add Concept'}
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="text-[#68665E] hover:text-[#263456]"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#34332F] mb-1">
                  {modalType === 'subject' ? 'Subject Name' : modalType === 'chapter' ? 'Chapter Name' : 'Concept Name'}
                </label>
                <input
                  required
                  value={modalItemName}
                  onChange={(e) => setModalItemName(e.target.value)}
                  placeholder={`e.g. ${modalType === 'subject' ? 'Digital Signal Processing' : 'Quantum Superposition'}`}
                  className="w-full bg-[#FAF6EF] border border-[#EAE1D3] rounded-xl px-3.5 py-2 text-[#34332F] text-xs focus:outline-none focus:bg-white focus:border-[#263456]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#34332F] mb-1">
                  Description / Syllabus Focus
                </label>
                <textarea
                  rows="3"
                  value={modalItemDesc}
                  onChange={(e) => setModalItemDesc(e.target.value)}
                  placeholder="Key concepts, formula relations, or textbook reference..."
                  className="w-full bg-[#FAF6EF] border border-[#EAE1D3] rounded-xl px-3.5 py-2 text-[#34332F] text-xs focus:outline-none focus:bg-white focus:border-[#263456]"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE1D3]">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#68665E] hover:bg-[#FAF6EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#263456] text-white text-xs font-semibold hover:bg-[#18233C] shadow-xs"
                >
                  Create Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Delayed Recall Modal */}
      {modalType === 'schedule' && scheduleConcept && (
        <div className="fixed inset-0 bg-[#263456]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE1D3]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#263456] text-[20px]">alarm</span>
                <h3 className="font-sans font-bold text-base text-[#263456]">Schedule Delayed Recall</h3>
              </div>
              <button onClick={() => setModalType(null)} className="text-[#68665E] hover:text-[#263456]">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {scheduleSuccess ? (
              <div className="py-6 text-center text-[#718777] flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-[36px]">check_circle</span>
                <p className="font-bold text-sm text-[#263456]">Delayed Recall Scheduled!</p>
                <p className="text-xs text-[#68665E]">Assessment queued for evaluation horizon T+{horizonHours}h.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="p-3 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3]">
                  <span className="text-[10px] font-bold text-[#68665E] uppercase">Target Concept</span>
                  <div className="font-sans font-bold text-sm text-[#263456] mt-0.5">{scheduleConcept.name}</div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#34332F] mb-2">
                    Evaluation Horizon (Target Retention Window)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { hours: 24, label: '1 Day (24h)' },
                      { hours: 72, label: '3 Days (72h)' },
                      { hours: 168, label: '7 Days (168h)' },
                    ].map((h) => (
                      <button
                        key={h.hours}
                        type="button"
                        onClick={() => setHorizonHours(h.hours)}
                        className={`py-2 px-2 text-center rounded-xl text-xs font-semibold transition cursor-pointer border ${
                          horizonHours === h.hours
                            ? 'bg-[#263456] text-white border-[#263456] shadow-xs'
                            : 'bg-[#FFFCF6] border-[#EAE1D3] text-[#34332F] hover:bg-[#FAF6EF]'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE1D3]">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-[#68665E] hover:bg-[#FAF6EF]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={scheduling}
                    onClick={handleConfirmSchedule}
                    className="px-5 py-2 rounded-xl bg-[#263456] text-white text-xs font-semibold hover:bg-[#18233C] shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {scheduling ? 'Scheduling...' : 'Confirm Horizon'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
