import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  ArrowRight,
  HelpCircle,
  Award,
  Plus,
  Play,
  RotateCcw,
  Check,
  ChevronRight,
  ShieldAlert,
  Database,
  BarChart2
} from 'lucide-react';
import { api } from '../services/api';

export default function DelayedRecallPage({ selectedTest, setSelectedTest, setCurrentTab }) {
  const [pendingTests, setPendingTests] = useState([]);
  const [activeTestDetails, setActiveTestDetails] = useState(null);
  const [answers, setAnswers] = useState({});
  const [confidences, setConfidences] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);

  // Chronometer for active test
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
    if (selectedTest?.id) {
      loadTestQuestions(selectedTest.id);
    }
  }, [selectedTest]);

  // Timer loop when active test details is loaded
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

  const loadSubjects = async () => {
    try {
      const data = await api.getSubjects();
      setSubjects(data);
      if (data.length > 0 && data[0].concepts?.length > 0) {
        setSelectedConceptId(data[0].concepts[0].id);
      }
    } catch (err) {
      console.error('Failed to load subjects:', err);
    }
  };

  const loadPendingTests = async () => {
    setLoading(true);
    try {
      const data = await api.getPendingRecalls();
      setPendingTests(data);
      if (!selectedTest && data.length > 0) {
        setSelectedTest(data[0]);
      }
    } catch (err) {
      console.error('Failed to load pending tests:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadTestQuestions = async (testId) => {
    try {
      const data = await api.getRecallDetails(testId);
      setActiveTestDetails(data);
      setAnswers({});
      // Default initial confidence to 3 (Neutral)
      const initialConf = {};
      data.questions.forEach((q) => {
        initialConf[q.id] = 3;
      });
      setConfidences(initialConf);
      setSubmissionResult(null);
      setTestSeconds(0);
    } catch (err) {
      console.error('Failed to load test details:', err);
    }
  };

  const handleSelectOption = (qId, optKey) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: optKey,
    }));
  };

  const handleSelectConfidence = (qId, level) => {
    setConfidences((prev) => ({
      ...prev,
      [qId]: level,
    }));
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedConceptId) return;
    setScheduling(true);
    try {
      const scheduledDate = new Date(Date.now() + selectedHorizon * 3600 * 1000);
      await api.scheduleRecall(
        parseInt(selectedConceptId),
        scheduledDate.toISOString(),
        parseFloat(selectedHorizon)
      );
      setScheduleModalOpen(false);
      await loadPendingTests();
    } catch (err) {
      alert(`Failed to schedule recall probe: ${err.message}`);
    } finally {
      setScheduling(false);
    }
  };

  const handleSubmitTest = async () => {
    if (!activeTestDetails) return;
    const questions = activeTestDetails.questions;
    if (Object.keys(answers).length < questions.length) {
      alert('Incomplete test: please answer all multiple-choice questions before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const avgSecondsPerQ = Math.max(5.0, testSeconds / questions.length);
      const payloadAnswers = questions.map((q) => ({
        question_id: q.id,
        selected_option: answers[q.id],
        confidence: confidences[q.id] || 3,
        response_time_seconds: parseFloat(avgSecondsPerQ.toFixed(1)),
      }));

      const res = await api.submitRecall(activeTestDetails.id, payloadAnswers);
      setSubmissionResult(res);
      await loadPendingTests();
    } catch (err) {
      alert(`Submission error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-3">
        <div className="w-7 h-7 border-2 border-slate-400 border-t-white rounded-full animate-spin"></div>
        <span className="text-xs font-mono text-slate-400">Loading empirical recall protocol...</span>
      </div>
    );
  }

  // Result Feedback View
  if (submissionResult) {
    const passed = submissionResult.recalled;
    const predictedRisk = submissionResult.predicted_risk_score !== null 
      ? submissionResult.predicted_risk_score 
      : null;
    const predictedProb = predictedRisk !== null ? 1.0 - predictedRisk : null;
    const actualLabel = passed ? 1.0 : 0.0;
    const brierResidual = predictedProb !== null 
      ? Math.pow(predictedProb - actualLabel, 2).toFixed(4)
      : null;

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 space-y-6">
          <div className="flex items-start justify-between border-b border-slate-800 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-semibold border ${
                  passed
                    ? 'bg-emerald-950/70 border-emerald-800 text-emerald-300'
                    : 'bg-rose-950/70 border-rose-800 text-rose-300'
                }`}>
                  {passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  {passed ? 'CRITERION MET: RETAINED (Y = 1)' : 'BELOW THRESHOLD: FORGOTTEN (Y = 0)'}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  Probe #{submissionResult.recall_test_id}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-100 tracking-tight mt-2">
                {submissionResult.concept_name}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Evaluated at {submissionResult.delay_hours}h horizon post-learning event.
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-mono text-slate-500 uppercase">Test Duration</span>
              <p className="text-sm font-mono text-slate-300 font-semibold">{formatTimer(testSeconds)}</p>
            </div>
          </div>

          {/* Quantitative Comparison Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-lg bg-slate-950 border border-slate-800/80">
              <span className="text-[11px] uppercase font-mono tracking-wider text-slate-500">
                Empirical Score
              </span>
              <div className={`text-2xl font-bold font-mono mt-1 ${passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                {(submissionResult.score * 100).toFixed(0)}%
              </div>
              <span className="text-[11px] font-mono text-slate-400 block mt-0.5">
                Cutoff: ≥ 70% threshold
              </span>
            </div>

            <div className="p-4 rounded-lg bg-slate-950 border border-slate-800/80">
              <span className="text-[11px] uppercase font-mono tracking-wider text-slate-500">
                Prior Predicted P(recall)
              </span>
              <div className="text-2xl font-bold font-mono text-blue-400 mt-1">
                {predictedProb !== null ? `${(predictedProb * 100).toFixed(1)}%` : 'N/A'}
              </div>
              <span className="text-[11px] font-mono text-slate-400 block mt-0.5">
                Risk: {predictedRisk !== null ? `${(predictedRisk * 100).toFixed(1)}%` : 'N/A'}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-slate-950 border border-slate-800/80">
              <span className="text-[11px] uppercase font-mono tracking-wider text-slate-500">
                Brier Residual (P - Y)²
              </span>
              <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
                {brierResidual !== null ? brierResidual : 'N/A'}
              </div>
              <span className="text-[11px] font-mono text-slate-400 block mt-0.5">
                Prediction error squared
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs text-slate-400 leading-relaxed font-mono">
            <span className="text-slate-300 font-semibold">Scientific Traceability:</span> This assessment provides an empirical ground-truth label (Y = {passed ? '1' : '0'}) linked to historical Prediction #{submissionResult.linked_prediction_id}. It is logged into the de-identified research dataset for Brier score tracking and calibration curve evaluation without feature leakage.
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => {
                setSubmissionResult(null);
                setSelectedTest(null);
                setActiveTestDetails(null);
              }}
              className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
            >
              Return to Probe Queue
            </button>
            <button
              onClick={() => setCurrentTab('analytics')}
              className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition flex items-center justify-center gap-1.5"
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Inspect Retention Curves</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-950/60 text-blue-400 border border-blue-800/60 uppercase font-semibold">
              Ground-Truth Evaluation Protocol
            </span>
            <span className="text-xs text-slate-500 font-mono">Criterion: Score ≥ 70%</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight mt-1.5">
            Delayed Recall Assessment Portal
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Empirically verifies long-term memory retention at scheduled time horizons (24h, 48h, 72h, 168h) to calibrate the cognitive half-life decay model against actual student recall.
          </p>
        </div>

        <button
          onClick={() => setScheduleModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-blue-400" />
          <span>Schedule New Probe</span>
        </button>
      </div>

      {/* Main Grid: Queue on Left, Active Assessment on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Scheduled Recall Probes */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">
              Pending Probes ({pendingTests.length})
            </h2>
            <span className="text-[11px] font-mono text-slate-500">Sorted by due date</span>
          </div>

          {pendingTests.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto opacity-80" />
              <p className="text-xs font-medium text-slate-300">No Pending Recall Probes</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                All scheduled assessments have been completed. Schedule a probe to collect ground-truth retention data.
              </p>
              <button
                onClick={() => setScheduleModalOpen(true)}
                className="mt-2 text-xs text-blue-400 hover:text-blue-300 font-semibold underline"
              >
                Schedule Probe Now
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {pendingTests.map((t) => {
                const isSelected = selectedTest?.id === t.id;
                
                return (
                  <div
                    key={t.id}
                    onClick={() => {
                      setSelectedTest(t);
                      loadTestQuestions(t.id);
                    }}
                    className={`p-3.5 rounded-lg border cursor-pointer transition text-left ${
                      isSelected
                        ? 'bg-blue-950/30 border-blue-600/50 shadow-sm'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-slate-200">
                        {t.concept_name}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-800/60">
                        {t.target_horizon_hours || 72}h Horizon
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-1">
                      <span>{t.subject_name}</span>
                      <span>•</span>
                      <span>{t.total_questions} questions</span>
                    </div>

                    {t.predicted_risk_score !== null && (
                      <div className="flex items-center justify-between text-[11px] font-mono mt-2 pt-2 border-t border-slate-800/60">
                        <span className="text-slate-500">Prior Predicted Risk:</span>
                        <span className="text-rose-400 font-semibold">
                          {(t.predicted_risk_score * 100).toFixed(0)}%
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Active Probe Execution */}
        <div className="lg:col-span-2">
          {!activeTestDetails ? (
            <div className="h-full min-h-[350px] flex items-center justify-center p-8 rounded-xl bg-slate-900 border border-slate-800 text-center">
              <div className="max-w-xs space-y-2">
                <Clock className="w-8 h-8 text-slate-600 mx-auto" />
                <h3 className="text-sm font-semibold text-slate-300">Select a Delayed Recall Probe</h3>
                <p className="text-xs text-slate-500">
                  Select an assessment from the queue on the left to verify your retention against the predicted risk.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-7 space-y-6">
              {/* Active Assessment Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-blue-950/60 text-blue-300 border border-blue-800/60">
                      Active Evaluation Probe
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {activeTestDetails.subject_name || 'Subject'}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-100 tracking-tight mt-1">
                    {activeTestDetails.concept_name}
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-center">
                    <span className="text-[10px] text-slate-500 block uppercase">Elapsed Time</span>
                    <span className="text-sm font-bold text-slate-200">{formatTimer(testSeconds)}</span>
                  </div>
                </div>
              </div>

              {/* Assessment Questions */}
              <div className="space-y-6">
                {activeTestDetails.questions.map((q, idx) => {
                  const chosenOption = answers[q.id];
                  const chosenConfidence = confidences[q.id] || 3;

                  return (
                    <div
                      key={q.id}
                      className="p-5 rounded-lg bg-slate-950 border border-slate-800 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          Q{idx + 1}
                        </span>
                        <p className="text-sm font-semibold text-slate-200 flex-1 leading-snug">
                          {q.prompt}
                        </p>
                      </div>

                      {/* Options Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {[
                          { key: 'A', text: q.option_a },
                          { key: 'B', text: q.option_b },
                          { key: 'C', text: q.option_c },
                          { key: 'D', text: q.option_d },
                        ].map((opt) => {
                          const isSelected = chosenOption === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => handleSelectOption(q.id, opt.key)}
                              className={`p-3 rounded-lg border text-left text-xs transition flex items-start gap-2.5 ${
                                isSelected
                                  ? 'bg-blue-950/40 border-blue-500 text-slate-100'
                                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <span className={`w-5 h-5 rounded font-mono text-[10px] flex items-center justify-center shrink-0 font-bold ${
                                isSelected ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                              }`}>
                                {opt.key}
                              </span>
                              <span className="leading-relaxed flex-1">{opt.text}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Metacognitive Confidence Selector */}
                      <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-slate-400">
                          Self-Reported Confidence:
                        </span>
                        <div className="flex items-center gap-1">
                          {[
                            { val: 1, label: '1 - Guess' },
                            { val: 2, label: '2 - Low' },
                            { val: 3, label: '3 - Neutral' },
                            { val: 4, label: '4 - High' },
                            { val: 5, label: '5 - Certain' },
                          ].map((c) => (
                            <button
                              key={c.val}
                              type="button"
                              onClick={() => handleSelectConfidence(q.id, c.val)}
                              className={`px-2 py-1 rounded text-[10px] font-mono transition border ${
                                chosenConfidence === c.val
                                  ? 'bg-blue-600 border-blue-500 text-white font-bold'
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                              title={c.label}
                            >
                              {c.val}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSubmitTest}
                  disabled={submitting || Object.keys(answers).length < activeTestDetails.questions.length}
                  className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold uppercase tracking-wider font-mono shadow transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Submit Delayed Recall Verification Answers</span>
                    </>
                  )}
                </button>
                {Object.keys(answers).length < activeTestDetails.questions.length && (
                  <p className="text-[11px] text-slate-500 font-mono text-center mt-2">
                    Please answer all {activeTestDetails.questions.length} questions before submitting ({Object.keys(answers).length} answered)
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Schedule Probe Modal */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-100">Schedule Delayed Recall Probe</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pre-commit a retention verification probe at a predefined horizon T + H.
                </p>
              </div>
              <button
                onClick={() => setScheduleModalOpen(false)}
                className="text-slate-500 hover:text-slate-300 text-lg font-mono"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">
                  Select Concept
                </label>
                <select
                  value={selectedConceptId}
                  onChange={(e) => setSelectedConceptId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                >
                  {subjects.map((s) => (
                    <optgroup key={s.id} label={s.name}>
                      {s.concepts?.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} (Risk: {(c.current_risk_score * 100).toFixed(0)}%)
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">
                  Target Verification Horizon (Hours)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { h: 24, label: '24h (1d)' },
                    { h: 48, label: '48h (2d)' },
                    { h: 72, label: '72h (3d)' },
                    { h: 168, label: '168h (7d)' },
                  ].map((preset) => (
                    <button
                      key={preset.h}
                      type="button"
                      onClick={() => setSelectedHorizon(preset.h)}
                      className={`py-2 text-xs font-mono rounded-lg border transition ${
                        selectedHorizon === preset.h
                          ? 'bg-blue-600 border-blue-500 text-white font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-400 leading-relaxed">
                The probe will snapshot current features at prediction time T. When you complete the probe at T + H, the empirical binary outcome (≥ 70%) will be scored against the model without data leakage.
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduling}
                  className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow transition disabled:opacity-50"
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
