import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  HelpCircle, 
  ArrowRight, 
  Play, 
  Clock, 
  Calendar, 
  Search, 
  Filter, 
  X,
  CheckCircle2
} from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import { api } from '../services/api';

export default function CurriculumPage({ setCurrentTab, setSelectedConcept }) {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Schedule Modal
  const [scheduleModalConcept, setScheduleModalConcept] = useState(null);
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
      setSubjects(data);
    } catch (err) {
      console.error('Failed to load curriculum:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenScheduleModal = (concept) => {
    setScheduleModalConcept(concept);
    setHorizonHours(72);
    setScheduleSuccess(false);
  };

  const handleConfirmSchedule = async () => {
    if (!scheduleModalConcept) return;
    setScheduling(true);
    try {
      const scheduledDate = new Date(Date.now() + horizonHours * 3600 * 1000).toISOString();
      await api.scheduleRecall(scheduleModalConcept.id, scheduledDate, horizonHours);
      setScheduleSuccess(true);
      setTimeout(() => {
        setScheduleModalConcept(null);
        setScheduleSuccess(false);
      }, 1500);
    } catch (err) {
      alert(`Failed to schedule recall: ${err.message}`);
    } finally {
      setScheduling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-6 h-6 border-2 border-sky-400 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Filter subjects and concepts
  const filteredSubjects = subjects
    .filter((s) => selectedSubjectFilter === 'ALL' || s.name === selectedSubjectFilter)
    .map((s) => ({
      ...s,
      concepts: s.concepts.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()))
      ),
    }))
    .filter((s) => s.concepts.length > 0);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold font-mono text-white tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-sky-400" />
              <span>Curriculum & Knowledge Units</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Organized domain taxonomy. Each concept tracks empirical response times, confidence ratings, and forgetting estimates.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">Total Subjects: {subjects.length}</span>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          {/* Search Box */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search concepts, topics, or definitions..."
              className="w-full pl-9 pr-3 py-1.5 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-sky-500 font-sans"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Subject Filter Pills */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setSelectedSubjectFilter('ALL')}
              className={`py-1.5 px-3 rounded text-xs font-mono font-medium transition whitespace-nowrap ${
                selectedSubjectFilter === 'ALL'
                  ? 'bg-slate-800 text-sky-400 border border-slate-700'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              All Subjects
            </button>
            {subjects.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSubjectFilter(s.name)}
                className={`py-1.5 px-3 rounded text-xs font-mono font-medium transition whitespace-nowrap ${
                  selectedSubjectFilter === s.name
                    ? 'bg-slate-800 text-sky-400 border border-slate-700'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Curriculum Sections */}
      <div className="space-y-6">
        {filteredSubjects.length === 0 ? (
          <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-xl">
            <HelpCircle className="w-8 h-8 text-slate-500 mx-auto mb-2" />
            <p className="text-xs font-mono text-slate-300">No matching concepts found</p>
            <p className="text-[11px] text-slate-500 mt-1">Try clearing search filters.</p>
          </div>
        ) : (
          filteredSubjects.map((subject) => (
            <div key={subject.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between pb-3 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold uppercase text-sky-400 tracking-wider">
                      Subject Domain
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      [{subject.concepts.length} Concept{subject.concepts.length > 1 ? 's' : ''}]
                    </span>
                  </div>
                  <h2 className="text-base font-bold font-mono text-white mt-0.5">{subject.name}</h2>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{subject.description}</p>
                </div>
              </div>

              {/* Concepts Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                {subject.concepts.map((concept) => (
                  <div
                    key={concept.id}
                    className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-lg p-4 flex flex-col justify-between transition"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <RiskBadge band={concept.risk_band} riskScore={concept.risk_score} />
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                          Diff: {concept.difficulty_level}/5
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-white tracking-tight">
                        {concept.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1.5 leading-snug line-clamp-2">
                        {concept.description}
                      </p>

                      <div className="mt-3 pt-2 border-t border-slate-900 flex items-center justify-between text-[11px] font-mono text-slate-500">
                        <span>Items: {concept.question_count} questions</span>
                        {concept.recall_probability !== null && (
                          <span className="text-sky-400">
                            P(rec): {(concept.recall_probability * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="grid grid-cols-3 gap-1.5 mt-4 pt-3 border-t border-slate-800/80">
                      <button
                        onClick={() => {
                          setSelectedConcept({ id: concept.id, name: concept.name });
                          setCurrentTab('quiz');
                        }}
                        className="py-1.5 px-2 rounded bg-sky-600 hover:bg-sky-500 text-white font-mono text-[11px] font-medium flex items-center justify-center gap-1 transition"
                      >
                        <Play className="w-3 h-3" />
                        <span>Quiz</span>
                      </button>

                      <button
                        onClick={() => {
                          setSelectedConcept({ id: concept.id, name: concept.name });
                          setCurrentTab('revision_session');
                        }}
                        className="py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono text-[11px] font-medium flex items-center justify-center gap-1 transition"
                      >
                        <BookOpen className="w-3 h-3 text-slate-400" />
                        <span>Revise</span>
                      </button>

                      <button
                        onClick={() => handleOpenScheduleModal(concept)}
                        title="Schedule Delayed Recall Probe"
                        className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 font-mono text-[11px] flex items-center justify-center gap-1 transition"
                      >
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>Probe</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Schedule Recall Probe Modal */}
      {scheduleModalConcept && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-sky-400">
                  Ground Truth Protocol
                </span>
                <h3 className="text-base font-bold font-mono text-white mt-0.5">
                  Schedule Delayed Recall Probe
                </h3>
              </div>
              <button
                onClick={() => setScheduleModalConcept(null)}
                className="text-slate-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Target concept: <strong className="text-white">{scheduleModalConcept.name}</strong>. Schedules a delayed recall assessment at horizon <span className="font-mono text-sky-400">T + H</span> and links a prediction snapshot to evaluate empirical forgetting.
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-mono text-slate-400">
                Evaluation Horizon (H in hours):
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[24, 48, 72, 168].map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setHorizonHours(hrs)}
                    className={`py-1.5 text-xs font-mono rounded border transition ${
                      horizonHours === hrs
                        ? 'bg-sky-600 text-white border-sky-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {hrs === 168 ? '7 days' : `${hrs}h`}
                  </button>
                ))}
              </div>
            </div>

            {scheduleSuccess && (
              <div className="p-2.5 rounded bg-emerald-950/40 border border-emerald-800/80 text-emerald-300 text-xs font-mono flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Recall assessment successfully scheduled!</span>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScheduleModalConcept(null)}
                className="flex-1 py-2 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-400"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={scheduling || scheduleSuccess}
                onClick={handleConfirmSchedule}
                className="flex-1 py-2 rounded bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-semibold disabled:opacity-50"
              >
                {scheduling ? 'Scheduling...' : 'Confirm Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
