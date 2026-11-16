import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useOutletContext } from 'react-router-dom';
import { api } from '../services/api';

export default function DelayedRecallPage({ selectedTest, setSelectedTest, setCurrentTab }) {
  const navigate = useNavigate();
  const location = useLocation();
  const outletCtx = useOutletContext?.() || {};

  const effectiveSelectedTest =
    selectedTest || location.state?.selectedTest || outletCtx.selectedRecallTest;

  const [pendingTests, setPendingTests] = useState([]);
  const [activeTestDetails, setActiveTestDetails] = useState(null);
  const [answers, setAnswers] = useState({});
  const [confidences, setConfidences] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [testSeconds, setTestSeconds] = useState(0);

  // Quick schedule modal state
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [subjects, setSubjects] = useState([]);
  const [selectedConceptId, setSelectedConceptId] = useState('');
  const [selectedHorizon, setSelectedHorizon] = useState(72.0);
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => {
    loadPendingTests();
    loadSubjects();
  }, []);

  useEffect(() => {
    if (effectiveSelectedTest?.id) {
      loadTestQuestions(effectiveSelectedTest.id);
    }
  }, [effectiveSelectedTest]);

  useEffect(() => {
    let interval = null;
    if (activeTestDetails && !submissionResult) {
      interval = setInterval(() => {
        setTestSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setTestSeconds(0);
    }
    return () => clearInterval(interval);
  }, [activeTestDetails, submissionResult]);

  const loadPendingTests = async () => {
    setLoading(true);
    try {
      const data = await api.getPendingRecalls();
      setPendingTests(data || []);
      if (data && data.length > 0 && !selectedTest) {
        setSelectedTest(data[0]);
      }
    } catch (err) {
      console.error('Failed to load pending recall tests:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadSubjects = async () => {
    try {
      const data = await api.getSubjects();
      setSubjects(data || []);
      if (data && data.length > 0 && data[0].concepts?.length > 0) {
        setSelectedConceptId(data[0].concepts[0].id);
      }
    } catch (err) {
      console.error('Failed to load subjects:', err);
    }
  };

  const loadTestQuestions = async (testId) => {
    try {
      const details = await api.getRecallDetails(testId);
      setActiveTestDetails(details);
      setSubmissionResult(null);
      setAnswers({});
      setConfidences({});
    } catch (err) {
      console.error('Failed to load recall test questions:', err);
    }
  };

  const handleSelectOption = (questionId, option) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleSelectConfidence = (questionId, conf) => {
    setConfidences((prev) => ({ ...prev, [questionId]: conf }));
  };

  const handleSubmitTest = async () => {
    if (!activeTestDetails) return;
    const questionsList = activeTestDetails.questions || [];

    const unanswered = questionsList.filter((q) => !answers[q.id]);
    if (unanswered.length > 0) {
      alert(`Please answer all ${questionsList.length} questions before submitting.`);
      return;
    }

    setSubmitting(true);
    const perQDuration = Math.max(5.0, Math.round(testSeconds / (questionsList.length || 1)));
    const formattedAnswers = questionsList.map((q) => ({
      question_id: q.id,
      selected_option: answers[q.id],
      confidence: confidences[q.id] || 3,
      response_time_seconds: perQDuration,
    }));

    try {
      const res = await api.submitRecall(activeTestDetails.id, formattedAnswers);
      setSubmissionResult(res);
      loadPendingTests();
      window.dispatchEvent(new CustomEvent('retention_update'));
    } catch (err) {
      alert(`Submission error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedConceptId) return;
    setScheduling(true);

    try {
      const scheduledTime = new Date(Date.now() + selectedHorizon * 3600 * 1000).toISOString();
      await api.scheduleRecall(selectedConceptId, scheduledTime, selectedHorizon);
      setScheduleModalOpen(false);
      loadPendingTests();
    } catch (err) {
      alert(`Scheduling error: ${err.message}`);
    } finally {
      setScheduling(false);
    }
  };

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins < 10 ? '0' + mins : mins}:${secs < 10 ? '0' + secs : secs}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-8 h-8 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-[#68665E] font-medium">Loading recall assessments...</p>
      </div>
    );
  }

  const questionsList = activeTestDetails?.questions || [];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = questionsList.length > 0 && answeredCount === questionsList.length;

  return (
    <div className="flex flex-col w-full gap-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] tracking-tight font-normal">
            Research Insights & Delayed Recall
          </h1>
          <p className="text-xs sm:text-sm text-[#68665E] max-w-2xl leading-relaxed">
            Measures unprompted retention after an elapsed delay to empirically test long-term memory durability.
          </p>
        </div>

        <button
          onClick={() => setScheduleModalOpen(true)}
          className="px-4 py-2 bg-[#263456] text-white rounded-xl text-xs font-semibold hover:bg-[#18233C] transition-all flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shadow-xs"
        >
          <span className="material-symbols-outlined text-[17px]">add_alarm</span>
          <span>Schedule Recall Check</span>
        </button>
      </div>

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Assessment Area (8 cols) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-5">
          {activeTestDetails ? (
            <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EAE1D3] gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-[#68665E]">Assessment Target</span>
                  <h2 className="font-sans font-bold text-lg text-[#263456]">
                    {activeTestDetails.concept_name}
                  </h2>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono text-[#263456]">
                  <div className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-[#7785A8]">timer</span>
                    <span>{formatTimer(testSeconds)}</span>
                  </div>
                  <span className="text-[#68665E]">
                    Answered: {answeredCount}/{questionsList.length}
                  </span>
                </div>
              </div>

              {submissionResult ? (
                <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
                  <div className="w-14 h-14 rounded-full bg-[#EEF3F0] text-[#718777] border border-[#718777]/30 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[32px]">task_alt</span>
                  </div>
                  <h3 className="font-sans font-bold text-lg text-[#263456]">
                    Recall Assessment Completed
                  </h3>
                  <div className="p-4 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] max-w-sm w-full my-2">
                    <p className="text-xs text-[#68665E]">
                      Score:{' '}
                      <strong className="text-lg text-[#263456]">
                        {submissionResult.score != null
                          ? `${Math.round(submissionResult.score * 100)}%`
                          : '100%'}
                      </strong>
                    </p>
                    <p className="text-xs text-[#68665E] mt-1">
                      Status:{' '}
                      <strong
                        className={
                          submissionResult.recalled ? 'text-[#718777]' : 'text-[#C18A63]'
                        }
                      >
                        {submissionResult.recalled ? 'Concept Retained' : 'Memory Decayed'}
                      </strong>
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTestDetails(null);
                      setSubmissionResult(null);
                    }}
                    className="mt-2 px-5 py-2.5 rounded-xl bg-[#263456] text-white text-xs font-semibold hover:bg-[#18233C] cursor-pointer shadow-xs"
                  >
                    Select Another Assessment
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  {questionsList.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col gap-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#263456] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                          {qIdx + 1}
                        </span>
                        <h4 className="font-sans font-bold text-xs sm:text-sm text-[#263456]">
                          {q.question_text || q.prompt}
                        </h4>
                      </div>

                      {/* Options */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                        {[
                          { k: 'A', t: q.option_a },
                          { k: 'B', t: q.option_b },
                          { k: 'C', t: q.option_c },
                          { k: 'D', t: q.option_d },
                        ].map((opt) => {
                          const isSel = answers[q.id] === opt.k;
                          return (
                            <button
                              key={opt.k}
                              type="button"
                              onClick={() => handleSelectOption(q.id, opt.k)}
                              className={`p-2.5 rounded-xl text-left text-xs transition border cursor-pointer ${
                                isSel
                                  ? 'bg-[#ECE5D8] border-[#263456] text-[#263456] font-semibold'
                                  : 'bg-[#FFFCF6] border-[#EAE1D3] text-[#34332F] hover:bg-[#ECE5D8]/50'
                              }`}
                            >
                              <span className="font-bold mr-1.5">{opt.k}.</span> {opt.t}
                            </button>
                          );
                        })}
                      </div>

                      {/* Confidence */}
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#EAE1D3]/70">
                        <span className="text-[#68665E]">Confidence:</span>
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => handleSelectConfidence(q.id, c)}
                              className={`w-6 h-6 rounded-md text-xs font-semibold cursor-pointer ${
                                (confidences[q.id] || 3) === c
                                  ? 'bg-[#263456] text-white'
                                  : 'bg-[#FFFCF6] border border-[#EAE1D3] text-[#68665E]'
                              }`}
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={handleSubmitTest}
                    disabled={!allAnswered || submitting}
                    className="w-full py-3.5 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white text-xs sm:text-sm font-semibold transition cursor-pointer shadow-sm disabled:opacity-50"
                  >
                    {submitting
                      ? 'Submitting Assessment...'
                      : allAnswered
                      ? 'Submit Recall Assessment'
                      : `Answer all questions (${answeredCount}/${questionsList.length})`}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 sm:p-12 text-center bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl flex flex-col items-center justify-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#EEF3F0] border border-[#CADBCF] text-[#718777] flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]">science</span>
              </div>
              <div className="flex flex-col items-center max-w-md">
                <h3 className="font-sans font-bold text-base sm:text-lg text-[#263456]">
                  Select an Assessment
                </h3>
                <p className="text-xs text-[#68665E] mt-1 leading-relaxed">
                  Select a pending delayed recall assessment from the queue on the right to test your retention and calibrate the forgetting model.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-[#263456] text-white text-xs font-semibold hover:bg-[#18233C] transition-all flex items-center gap-2 shadow-xs cursor-pointer mt-1"
              >
                <span className="material-symbols-outlined text-[17px]">add_alarm</span>
                <span>Schedule New Recall Horizon</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Pending Horizon Queue (4 cols) */}
        <aside className="col-span-12 lg:col-span-4 flex flex-col gap-4 w-full min-w-0">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-sans font-bold text-sm text-[#263456]">Pending Assessments</h3>
              <span className="text-[11px] font-semibold text-[#718777] bg-[#EEF3F0] px-2 py-0.5 rounded">
                {pendingTests.length} Due
              </span>
            </div>

            <div className="space-y-2.5 mt-1">
              {pendingTests.length === 0 ? (
                <p className="text-xs text-[#68665E] py-4 text-center">
                  No pending recall checks at this time.
                </p>
              ) : (
                pendingTests.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedTest(t);
                      loadTestQuestions(t.id);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1 ${
                      selectedTest?.id === t.id
                        ? 'bg-[#FAF6EF] border-[#263456] shadow-xs'
                        : 'bg-[#FFFCF6] border-[#EAE1D3] hover:bg-[#FAF6EF]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-sans font-bold text-xs text-[#263456]">
                        {t.concept_name}
                      </span>
                      <span className="text-[10px] text-[#C18A63] font-semibold">
                        {t.target_horizon_hours || 72}h Horizon
                      </span>
                    </div>
                    <span className="text-[11px] text-[#68665E]">
                      {t.subject_name || 'Subject'}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Schedule Modal */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 bg-[#263456]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE1D3]">
              <h3 className="font-sans font-bold text-base text-[#263456]">
                Schedule Delayed Recall Check
              </h3>
              <button onClick={() => setScheduleModalOpen(false)} className="text-[#68665E] hover:text-[#263456] cursor-pointer">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#34332F] mb-1">
                  Target Concept
                </label>
                <select
                  value={selectedConceptId}
                  onChange={(e) => setSelectedConceptId(e.target.value)}
                  className="w-full bg-white border border-[#EAE1D3] rounded-xl px-3 py-2 text-[#34332F] text-xs focus:outline-none focus:border-[#263456]"
                >
                  {subjects.flatMap((s) =>
                    (s.concepts || []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {s.name} — {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#34332F] mb-1">
                  Retention Horizon
                </label>
                <select
                  value={selectedHorizon}
                  onChange={(e) => setSelectedHorizon(parseFloat(e.target.value))}
                  className="w-full bg-white border border-[#EAE1D3] rounded-xl px-3 py-2 text-[#34332F] text-xs focus:outline-none focus:border-[#263456]"
                >
                  <option value="24.0">24 Hours (Immediate Decay Horizon)</option>
                  <option value="72.0">72 Hours (Standard Calibration Interval)</option>
                  <option value="168.0">168 Hours (7-Day Long-Term Interval)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE1D3]">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#68665E] hover:bg-[#FAF6EF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduling}
                  className="px-5 py-2 rounded-xl bg-[#263456] text-white text-xs font-semibold hover:bg-[#18233C] cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {scheduling ? 'Scheduling...' : 'Confirm Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
