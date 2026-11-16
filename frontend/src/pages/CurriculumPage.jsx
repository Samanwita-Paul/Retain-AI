import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { api } from '../services/api';

export default function CurriculumPage({ setCurrentTab, setSelectedConcept }) {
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

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSubjectId, setActiveSubjectId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Add Item Modals
  const [modalType, setModalType] = useState(null); // 'subject', 'concept', 'schedule'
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
      }, 1200);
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
        description: modalItemDesc || 'Custom academic domain.',
        concepts: [
          {
            id: Date.now() + 1,
            name: `${modalItemName} Foundations`,
            description: 'Core models and key principles.',
            difficulty_level: 2,
            question_count: 5,
            risk_band: 'Moderate risk',
            risk_score: 0.35,
            recall_probability: 0.65,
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
                  description: modalItemDesc || 'Curriculum unit.',
                  difficulty_level: 3,
                  question_count: 5,
                  risk_band: 'Moderate risk',
                  risk_score: 0.45,
                  recall_probability: 0.55,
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
        <p className="text-xs text-[#68665E] font-medium">Loading syllabus...</p>
      </div>
    );
  }

  // Map subjects with dynamic metrics calculated from their real concepts
  const displaySubjects = subjects.map((s) => {
    const concepts = s.concepts || [];
    const decayRiskCount = concepts.filter(
      (c) => c.risk_band === 'Higher risk' || (c.risk_score && c.risk_score >= 0.4)
    ).length;

    const avgRecall =
      concepts.length > 0
        ? Math.round(
            concepts.reduce(
              (acc, c) => acc + (c.recall_probability != null ? c.recall_probability * 100 : 70),
              0
            ) / concepts.length
          )
        : 75;

    let icon = 'menu_book';
    const nameLow = (s.name || '').toLowerCase();
    if (nameLow.includes('phys')) icon = 'bolt';
    else if (nameLow.includes('chem')) icon = 'science';
    else if (nameLow.includes('comp') || nameLow.includes('cs') || nameLow.includes('struct'))
      icon = 'code';
    else if (nameLow.includes('math')) icon = 'calculate';

    return {
      id: s.id,
      name: s.name,
      description: s.description || 'Core academic domain.',
      accuracy: avgRecall,
      decayRiskCount: decayRiskCount,
      icon: icon,
      concepts: concepts,
    };
  });

  const currentSubject =
    displaySubjects.find((s) => s.id === activeSubjectId) || displaySubjects[0] || {
      id: 0,
      name: 'No Subject',
      concepts: [],
    };

  const handleLaunchQuiz = (conceptObj) => {
    setConcept({
      id: conceptObj.id,
      name: conceptObj.name,
      subject_name: currentSubject.name,
    });
    handleNav('quiz', '/quiz');
  };

  const handleLaunchRevision = (conceptObj) => {
    setConcept({
      id: conceptObj.id,
      name: conceptObj.name,
      subject_name: currentSubject.name,
    });
    handleNav('revision_session', '/revision');
  };

  const handleLaunchAICoach = (conceptObj) => {
    setConcept({
      id: conceptObj.id,
      name: conceptObj.name,
      subject_name: currentSubject.name,
      difficulty_level: conceptObj.difficulty_level,
      description: conceptObj.description,
    });
    handleNav('ai_coach', `/ai-coach/${conceptObj.id}`);
  };

  // Filter concepts of active subject by search query
  const filteredConcepts = (currentSubject.concepts || []).filter(
    (c) =>
      !searchQuery ||
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex flex-col w-full pb-16">
      {/* Top Academic Utility Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pt-2">
        <div className="flex flex-col">
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] tracking-tight font-normal">
            My Subjects
          </h1>
          <p className="text-xs sm:text-sm text-[#68665E] max-w-xl mt-1">
            Browse your enrolled subjects and track memory retention decay across each concept.
          </p>
        </div>

        {/* Actions Suite */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <span className="material-symbols-outlined absolute left-3 text-[#505E7F] text-[18px]">
              search
            </span>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-52 sm:w-64 pl-9 pr-3 py-2 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F] text-xs placeholder:text-[#68665E] focus:outline-none focus:border-[#263456] shadow-xs transition-all"
              placeholder="Search concepts..."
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

      {/* Subject Cards Metric Matrix: 2x2 on mobile, 4-col on desktop */}
      <section className="mb-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {displaySubjects.map((sub) => {
            const isActive = sub.id === currentSubject.id;
            return (
              <div
                key={sub.id}
                onClick={() => setActiveSubjectId(sub.id)}
                className={`p-3.5 sm:p-5 rounded-2xl bg-[#FFFCF6] border transition-all flex flex-col justify-between relative overflow-hidden cursor-pointer ${
                  isActive
                    ? 'border-[#263456] shadow-md ring-1 ring-[#263456]/20'
                    : 'border-[#EAE1D3] shadow-xs hover:border-[#7785A8]/50'
                }`}
              >
                {isActive && <div className="absolute top-0 left-0 w-full h-1 bg-[#263456]"></div>}

                <div>
                  <div className="flex items-start justify-between mb-3">
                    <span className="w-9 h-9 rounded-xl bg-[#EAE1D3]/50 flex items-center justify-center text-[#263456]">
                      <span className="material-symbols-outlined text-[20px]">{sub.icon}</span>
                    </span>
                    {isActive ? (
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#263456] text-white font-semibold">
                        Selected
                      </span>
                    ) : (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FAF6EF] text-[#68665E] font-medium border border-[#EAE1D3]">
                        {sub.concepts.length} Concepts
                      </span>
                    )}
                  </div>
                  <h3 className="font-sans text-base font-bold text-[#263456] mb-1">{sub.name}</h3>
                  <p className="text-xs text-[#68665E] mb-4 line-clamp-2">{sub.description}</p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[11px] font-semibold text-[#68665E]">Estimated Recall</span>
                    <span className="font-sans font-bold text-[#263456]">{sub.accuracy}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#FAF6EF] border border-[#EAE1D3]/50 rounded-full overflow-hidden mb-3">
                    <div
                      className="h-full bg-[#7785A8] rounded-full"
                      style={{ width: `${sub.accuracy}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#EAE1D3]/60 text-xs">
                    <span className={sub.decayRiskCount > 0 ? 'text-[#C18A63] font-semibold' : 'text-[#718777]'}>
                      {sub.decayRiskCount > 0 ? `${sub.decayRiskCount} at decay risk` : 'All retained'}
                    </span>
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
        <div className="p-5 sm:p-6 bg-[#FAF6EF] border-b border-[#EAE1D3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#263456] text-white flex items-center justify-center shadow-xs shrink-0">
              <span className="material-symbols-outlined text-[24px]">
                {currentSubject.icon || 'menu_book'}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans font-bold text-lg sm:text-xl text-[#263456]">
                  {currentSubject.name}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#EAE1D3] text-[#263456] text-xs font-semibold">
                  {currentSubject.concepts?.length || 0} Concepts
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
              onClick={() => setModalType('concept')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F] text-xs font-semibold hover:bg-[#FAF6EF] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Add Concept</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const firstConcept = currentSubject.concepts?.[0];
                if (firstConcept) {
                  setConcept({
                    id: firstConcept.id,
                    name: firstConcept.name,
                    subject_name: currentSubject.name,
                  });
                }
                handleNav('quiz', '/quiz');
              }}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#263456] text-white text-xs font-semibold shadow-xs hover:bg-[#18233C] transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">quiz</span>
              <span>Practice Subject</span>
            </button>
          </div>
        </div>

        {/* Real Concepts Table */}
        <div className="p-4 sm:p-6 overflow-x-auto">
          {filteredConcepts.length > 0 ? (
            <table className="w-full min-w-[580px] text-left text-xs">
              <thead className="bg-[#FAF6EF] text-[#68665E] uppercase text-[10px] tracking-wider border-b border-[#EAE1D3]">
                <tr>
                  <th className="py-3 px-4 font-bold">Concept Name</th>
                  <th className="py-3 px-3 font-bold text-center">Questions</th>
                  <th className="py-3 px-3 font-bold text-center">Estimated Recall</th>
                  <th className="py-3 px-3 font-bold">Risk Status</th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE1D3] text-[#34332F]">
                {filteredConcepts.map((c) => {
                  const recall =
                    c.recall_probability != null
                      ? Math.round(c.recall_probability * 100)
                      : (c.risk_score ? Math.round((1 - c.risk_score) * 100) : 65);
                  const isHigh = c.risk_band === 'Higher risk' || recall < 50;
                  const isMod = c.risk_band === 'Moderate risk' || (recall >= 50 && recall < 75);

                  const pillStyle = isHigh
                    ? 'bg-[#F8EFEA] text-[#C18A63] border-[#EACFB9]'
                    : isMod
                    ? 'bg-[#EDF1F7] text-[#505E7F] border-[#D5DCEB]'
                    : 'bg-[#EEF3F0] text-[#718777] border-[#CADBCF]';

                  const riskLabel = isHigh ? 'High Risk' : isMod ? 'Moderate' : 'Low Risk';

                  return (
                    <tr key={c.id} className="hover:bg-[#FAF6EF]/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-sans font-bold text-sm text-[#263456]">
                            {c.name}
                          </span>
                          <span className="text-[11px] text-[#68665E] line-clamp-1">
                            {c.description || 'Core syllabus item.'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center font-semibold text-[#263456]">
                        {c.question_count ?? 5} questions
                      </td>

                      <td className="py-3.5 px-3 text-center">
                        <span className={`font-bold ${isHigh ? 'text-[#C18A63]' : 'text-[#263456]'}`}>
                          {recall}%
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${pillStyle}`}
                        >
                          {riskLabel}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                          <button
                            onClick={() => handleLaunchAICoach(c)}
                            title="Personalised Revision with AI Coach"
                            className="px-2.5 py-1 rounded-lg bg-[#263456] hover:bg-[#18233C] text-white text-[11px] font-semibold transition cursor-pointer shadow-xs flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-[13px]">psychology</span>
                            <span>AI Coach</span>
                          </button>
                          <button
                            onClick={() => handleLaunchRevision(c)}
                            className="px-2.5 py-1 rounded-lg bg-[#FFFCF6] hover:bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] text-[11px] font-semibold transition cursor-pointer shadow-xs"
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
                            title="Schedule delayed recall check"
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
          ) : (
            <div className="py-10 text-center text-xs text-[#68665E]">
              {searchQuery
                ? 'No concepts matched your search query.'
                : 'No concepts cataloged in this subject yet.'}
            </div>
          )}
        </div>
      </div>

      {/* Add Item Modal */}
      {modalType && modalType !== 'schedule' && (
        <div className="fixed inset-0 bg-[#263456]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE1D3]">
              <h3 className="font-sans font-bold text-base text-[#263456]">
                {modalType === 'subject' ? 'Add New Subject' : 'Add New Concept'}
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="text-[#68665E] hover:text-[#263456] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-3.5 text-xs">
              <div>
                <label className="font-semibold text-[#263456] block mb-1">
                  {modalType === 'subject' ? 'Subject Name' : 'Concept Name'}
                </label>
                <input
                  required
                  value={modalItemName}
                  onChange={(e) => setModalItemName(e.target.value)}
                  placeholder={
                    modalType === 'subject' ? 'e.g., Quantum Mechanics' : 'e.g., Schrödinger Equation'
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EAE1D3] text-[#34332F] focus:outline-none focus:border-[#263456]"
                />
              </div>

              <div>
                <label className="font-semibold text-[#263456] block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={modalItemDesc}
                  onChange={(e) => setModalItemDesc(e.target.value)}
                  placeholder="Brief synopsis of topics covered..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EAE1D3] text-[#34332F] focus:outline-none focus:border-[#263456]"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE1D3]">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl text-[#68665E] hover:bg-[#FAF6EF] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#263456] text-white font-semibold hover:bg-[#18233C] cursor-pointer shadow-xs"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Recall Modal */}
      {modalType === 'schedule' && scheduleConcept && (
        <div className="fixed inset-0 bg-[#263456]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE1D3]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#263456] text-[20px]">
                  alarm_on
                </span>
                <h3 className="font-sans font-bold text-base text-[#263456]">
                  Schedule Delayed Recall Check
                </h3>
              </div>
              <button
                onClick={() => setModalType(null)}
                className="text-[#68665E] hover:text-[#263456] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {scheduleSuccess ? (
              <div className="py-6 flex flex-col items-center justify-center gap-2 text-center text-[#718777]">
                <span className="material-symbols-outlined text-[36px]">check_circle</span>
                <p className="font-bold text-sm text-[#263456]">Recall assessment scheduled!</p>
                <p className="text-xs text-[#68665E]">
                  Horizon target: +{horizonHours}h from now
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4 text-xs">
                <div className="p-3 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3]">
                  <span className="text-[10px] font-bold uppercase text-[#68665E]">Target Concept</span>
                  <p className="font-bold text-sm text-[#263456] mt-0.5">{scheduleConcept.name}</p>
                  <p className="text-[11px] text-[#68665E] mt-0.5">{currentSubject.name}</p>
                </div>

                <div>
                  <label className="font-semibold text-[#263456] block mb-1">
                    Select Recall Horizon
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { hours: 24, label: '+24 Hours' },
                      { hours: 72, label: '+72 Hours' },
                      { hours: 168, label: '+7 Days' },
                    ].map((opt) => (
                      <button
                        key={opt.hours}
                        type="button"
                        onClick={() => setHorizonHours(opt.hours)}
                        className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                          horizonHours === opt.hours
                            ? 'bg-[#263456] text-white border-[#263456] font-bold shadow-xs'
                            : 'bg-white text-[#34332F] border-[#EAE1D3] hover:bg-[#FAF6EF]'
                        }`}
                      >
                        <span className="block text-xs">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE1D3]">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl text-[#68665E] hover:bg-[#FAF6EF] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={scheduling}
                    onClick={handleConfirmSchedule}
                    className="px-4 py-2 rounded-xl bg-[#263456] text-white font-semibold hover:bg-[#18233C] transition cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    {scheduling ? 'Scheduling...' : 'Confirm Schedule'}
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
