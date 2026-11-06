import React, { useState, useEffect, useRef } from 'react';
import { 
  HelpCircle, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  RotateCcw, 
  Award,
  Activity,
  Layers
} from 'lucide-react';
import { api } from '../services/api';

export default function QuizPage({ concept, setCurrentTab }) {
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [confidence, setConfidence] = useState(3);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [quizComplete, setQuizComplete] = useState(false);
  const [scoreHistory, setScoreHistory] = useState([]);

  // High-precision chronometer
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (concept?.id) {
      loadQuiz(concept.id);
    }
    return () => clearInterval(timerRef.current);
  }, [concept]);

  const startTimer = () => {
    clearInterval(timerRef.current);
    setElapsedSeconds(0);
    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
  };

  const loadQuiz = async (conceptId) => {
    setLoading(true);
    setResult(null);
    setCurrentIndex(0);
    setQuizComplete(false);
    setScoreHistory([]);

    try {
      const data = await api.getQuiz(conceptId);
      setQuestions(data);
      if (data.length > 0) {
        startTimer();
      }
    } catch (err) {
      console.error('Failed to load quiz:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!selectedOption) return;
    clearInterval(timerRef.current);
    setSubmitting(true);

    const currentQ = questions[currentIndex];
    const duration = Math.max(1.0, elapsedSeconds);

    try {
      const resp = await api.submitAttempt(
        currentQ.id,
        selectedOption,
        duration,
        confidence,
        'practice'
      );
      setResult(resp);
      setScoreHistory((prev) => [...prev, resp]);
    } catch (err) {
      alert(`Submission error: ${err.message}`);
      startTimer();
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    setResult(null);
    setSelectedOption('');
    setConfidence(3);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      startTimer();
    } else {
      setQuizComplete(true);
    }
  };

  if (!concept) {
    return (
      <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl p-8 max-w-lg mx-auto">
        <HelpCircle className="w-10 h-10 text-slate-500 mx-auto mb-2 opacity-60" />
        <h3 className="text-sm font-bold font-mono text-white">No Target Concept Active</h3>
        <p className="text-xs text-slate-400 mt-1 mb-4 leading-relaxed">
          Select a concept unit from the curriculum or your revision queue to initiate practice testing.
        </p>
        <button
          onClick={() => setCurrentTab('curriculum')}
          className="px-4 py-2 rounded bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-semibold transition"
        >
          Open Curriculum
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-6 h-6 border-2 border-sky-400 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl p-8 max-w-lg mx-auto">
        <HelpCircle className="w-8 h-8 text-slate-500 mx-auto mb-2" />
        <h3 className="text-sm font-bold font-mono text-white">Item Bank Empty</h3>
        <p className="text-xs text-slate-400 mt-1 mb-4">
          No active verified items available for {concept.name}.
        </p>
        <button
          onClick={() => setCurrentTab('curriculum')}
          className="px-3 py-1.5 rounded bg-slate-800 text-slate-200 font-mono text-xs"
        >
          Return to Curriculum
        </button>
      </div>
    );
  }

  // Session Completed Report
  if (quizComplete) {
    const total = scoreHistory.length;
    const correctCount = scoreHistory.filter((s) => s.is_correct).length;
    const percentage = total > 0 ? ((correctCount / total) * 100).toFixed(0) : 0;
    const avgDuration = total > 0 ? (scoreHistory.reduce((a, b) => a + b.response_time_seconds, 0) / total).toFixed(1) : 0;
    const avgConf = total > 0 ? (scoreHistory.reduce((a, b) => a + b.confidence, 0) / total).toFixed(1) : 0;
    const latestRisk = scoreHistory[scoreHistory.length - 1]?.updated_risk_score;

    return (
      <div className="max-w-xl mx-auto bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between pb-4 border-b border-slate-800">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Interaction Log Complete
            </span>
            <h2 className="text-lg font-bold font-mono text-white mt-0.5">
              Practice Assessment Summary
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Concept: <strong className="text-slate-200">{concept.name}</strong>
            </p>
          </div>
          <div className="p-2 rounded bg-slate-950 border border-slate-800 text-sky-400 font-mono text-xs">
            {correctCount}/{total} Verified
          </div>
        </div>

        {/* Quantitative Metrics Grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3.5 rounded bg-slate-950 border border-slate-800 text-center">
            <span className="text-[10px] font-mono uppercase text-slate-400">Score</span>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">{percentage}%</div>
            <span className="text-[10px] font-mono text-slate-500">{correctCount} of {total}</span>
          </div>

          <div className="p-3.5 rounded bg-slate-950 border border-slate-800 text-center">
            <span className="text-[10px] font-mono uppercase text-slate-400">Mean Latency</span>
            <div className="text-xl font-bold font-mono text-slate-200 mt-0.5">{avgDuration}s</div>
            <span className="text-[10px] font-mono text-slate-500">Per item</span>
          </div>

          <div className="p-3.5 rounded bg-slate-950 border border-slate-800 text-center">
            <span className="text-[10px] font-mono uppercase text-slate-400">Decay Risk</span>
            <div className="text-xl font-bold font-mono text-sky-400 mt-0.5">
              {latestRisk !== null && latestRisk !== undefined ? `${(latestRisk * 100).toFixed(0)}%` : '--'}
            </div>
            <span className="text-[10px] font-mono text-slate-500">Updated baseline</span>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed font-sans bg-slate-950 p-3 rounded border border-slate-800">
          Immutable practice attempts recorded with response timestamps. Forgetting risk recalculated using <span className="font-mono text-slate-200">P = 2^(-Δ/H)</span> without data leakage.
        </p>

        <div className="flex gap-2.5 pt-2">
          <button
            onClick={() => loadQuiz(concept.id)}
            className="flex-1 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-medium flex items-center justify-center gap-1.5 transition border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake Assessment</span>
          </button>
          <button
            onClick={() => setCurrentTab('queue')}
            className="flex-1 py-2 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <span>Examine Revision Queue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const options = [
    { key: 'A', text: currentQ.option_a },
    { key: 'B', text: currentQ.option_b },
    { key: 'C', text: currentQ.option_c },
    { key: 'D', text: currentQ.option_d },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Session Progress Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl px-5 py-3.5 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-sky-400 font-semibold">
            Concept Testing: {concept.name}
          </span>
          <p className="text-xs text-slate-400 font-mono">
            Item {currentIndex + 1} of {questions.length}
          </p>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300">
          <Clock className="w-3.5 h-3.5 text-sky-400" />
          <span>{elapsedSeconds}s</span>
        </div>
      </div>

      {/* Item Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-7 space-y-5">
        <h3 className="text-sm sm:text-base font-semibold text-white leading-relaxed">
          {currentQ.prompt}
        </h3>

        {/* Answer Options */}
        <div className="space-y-2.5">
          {options.map((opt) => {
            const isSelected = selectedOption === opt.key;
            let optStyle = 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700';

            if (result) {
              if (opt.key === result.correct_option) {
                optStyle = 'bg-emerald-950/40 border-emerald-600 text-emerald-200';
              } else if (isSelected && !result.is_correct) {
                optStyle = 'bg-rose-950/40 border-rose-600 text-rose-200';
              }
            } else if (isSelected) {
              optStyle = 'bg-sky-950/40 border-sky-500 text-white';
            }

            return (
              <button
                key={opt.key}
                type="button"
                disabled={result !== null || submitting}
                onClick={() => setSelectedOption(opt.key)}
                className={`w-full p-3.5 rounded-lg border text-left text-xs flex items-start gap-3 transition ${optStyle}`}
              >
                <span className={`w-5 h-5 rounded flex items-center justify-center font-mono font-bold text-[11px] shrink-0 mt-0.5 ${
                  isSelected ? 'bg-sky-600 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800'
                }`}>
                  {opt.key}
                </span>
                <span className="flex-1 leading-snug font-sans">{opt.text}</span>
              </button>
            );
          })}
        </div>

        {/* Metacognitive Confidence Selector */}
        {!result && (
          <div className="pt-4 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-mono text-slate-400">
                Self-Reported Confidence (1 = Low Uncertainty, 5 = High Certainty):
              </label>
              <span className="text-[11px] font-mono text-sky-400 font-semibold">
                Rating: {confidence}/5
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {[
                { lvl: 1, label: 'Unsure' },
                { lvl: 2, label: 'Low' },
                { lvl: 3, label: 'Moderate' },
                { lvl: 4, label: 'High' },
                { lvl: 5, label: 'Certain' },
              ].map((item) => (
                <button
                  key={item.lvl}
                  type="button"
                  onClick={() => setConfidence(item.lvl)}
                  className={`py-1.5 rounded text-xs font-mono font-medium border transition ${
                    confidence === item.lvl
                      ? 'bg-sky-600 border-sky-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.lvl}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Verification Result Feedback */}
        {result && (
          <div className={`p-4 rounded-lg border ${
            result.is_correct
              ? 'bg-emerald-950/30 border-emerald-800/80 text-emerald-200'
              : 'bg-rose-950/30 border-rose-800/80 text-rose-200'
          }`}>
            <div className="flex items-start gap-2.5">
              {result.is_correct ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-xs">
                <p className="font-bold font-mono">
                  {result.is_correct ? 'Correct' : `Incorrect — Ground Truth Option: ${result.correct_option}`}
                </p>
                {result.explanation && (
                  <p className="opacity-90 leading-relaxed font-sans text-slate-300">
                    {result.explanation}
                  </p>
                )}
                {result.updated_risk_score !== null && (
                  <p className="text-[11px] font-mono text-slate-400 pt-1">
                    Updated concept forgetting risk: {(result.updated_risk_score * 100).toFixed(0)}%
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Control Button */}
        <div>
          {!result ? (
            <button
              onClick={handleSubmitAnswer}
              disabled={!selectedOption || submitting}
              className="w-full py-2.5 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-mono font-semibold transition flex items-center justify-center gap-2"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <span>Submit Response</span>
              )}
            </button>
          ) : (
            <button
              onClick={handleNextQuestion}
              className="w-full py-2.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-mono font-semibold transition flex items-center justify-center gap-2"
            >
              <span>{currentIndex + 1 < questions.length ? 'Next Item' : 'Complete Assessment'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
