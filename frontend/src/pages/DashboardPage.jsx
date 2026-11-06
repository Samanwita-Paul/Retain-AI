import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Flame, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  BookOpen,
  Calendar,
  Layers,
  TrendingUp,
  RefreshCw,
  HelpCircle
} from 'lucide-react';
import StatCard from '../components/StatCard';
import RiskBadge from '../components/RiskBadge';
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
        api.getAnalyticsSummary(),
        api.getRevisionQueue(),
        api.getPendingRecalls(),
      ]);
      setSummary(sumData);
      setQueue(queueData);
      setPendingRecalls(recallsData);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const urgentConcepts = queue.filter(q => q.risk_band === 'Higher risk' || q.risk_band === 'Moderate risk').slice(0, 4);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-sky-400 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-mono text-slate-400">Loading cognitive tracking data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner / System State */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Protocol State: Active Longitudinal Tracking
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-mono text-white tracking-tight">
            Retention & Decay Overview
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Estimates future concept recall probability using empirical half-life modeling (<span className="font-mono text-slate-300">P = 2^(-Δ/H)</span>) and prioritizes revision to optimize long-term cognitive retention.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setCurrentTab('queue')}
            className="py-2 px-3.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            <span>Revision Queue ({queue.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={loadDashboardData}
            title="Refresh metrics"
            className="p-2 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Primary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          title="Observed Practice Accuracy"
          value={summary ? `${(summary.overall_accuracy * 100).toFixed(0)}%` : '0%'}
          metricMeta={`(${summary?.total_attempts || 0} attempts)`}
          subtitle="Correct answers across all practice items"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Concepts at Critical Risk"
          value={summary?.concepts_high_risk || 0}
          metricMeta={`/ ${summary?.concepts_tracked || 0} total`}
          subtitle={`${summary?.concepts_moderate_risk || 0} in moderate decay phase`}
          icon={Flame}
          color="rose"
        />
        <StatCard
          title="Active Revision Duration"
          value={summary ? `${summary.total_revision_minutes}` : '0'}
          metricMeta="minutes"
          subtitle={`${summary?.total_revisions || 0} verified revision sessions logged`}
          icon={Clock}
          color="blue"
        />
        <StatCard
          title="Confidence / Calibration"
          value={summary ? `${summary.average_confidence}` : '0'}
          metricMeta="/ 5.0"
          subtitle="Self-reported metacognitive rating"
          icon={TrendingUp}
          color="amber"
        />
      </div>

      {/* Due Delayed Recall Assessments Alert */}
      {pendingRecalls.length > 0 && (
        <div className="bg-amber-950/20 border border-amber-800/60 rounded-xl p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="p-1.5 rounded bg-amber-500/10 text-amber-400 mt-0.5 border border-amber-500/20">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold font-mono text-amber-200">
                  {pendingRecalls.length} Delayed Recall Assessment{pendingRecalls.length > 1 ? 's' : ''} Due
                </h3>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-800">
                  Ground Truth Verification
                </span>
              </div>
              <p className="text-xs text-amber-300/80 mt-1 max-w-3xl leading-relaxed">
                Scheduled at assessment horizon <span className="font-mono">T + H</span> to test whether the student recalls the concept without prompt leaks, establishing ground truth to calibrate forgetting risk.
              </p>

              <div className="flex flex-wrap gap-2 mt-3">
                {pendingRecalls.map((rec) => (
                  <button
                    key={rec.id}
                    onClick={() => {
                      setSelectedRecallTest(rec);
                      setCurrentTab('recall');
                    }}
                    className="py-1.5 px-3 rounded bg-amber-900/40 hover:bg-amber-800/50 border border-amber-700/60 text-xs font-mono font-medium text-amber-200 flex items-center gap-1.5 transition"
                  >
                    <span>Assess: {rec.concept_name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Urgent Queue & Mathematical Protocol */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Urgent Concepts Queue */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h2 className="text-sm font-bold font-mono text-white uppercase tracking-wider flex items-center gap-2">
                <Flame className="w-4 h-4 text-rose-400" />
                <span>Urgent Revision Queue</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Concepts ranked by highest predicted probability of cognitive forgetting
              </p>
            </div>
            <button
              onClick={() => setCurrentTab('queue')}
              className="text-xs font-mono text-sky-400 hover:text-sky-300 flex items-center gap-1"
            >
              <span>Full Queue ({queue.length})</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5">
            {urgentConcepts.length === 0 ? (
              <div className="py-8 text-center bg-slate-950 rounded-lg border border-slate-800">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-1.5 opacity-80" />
                <p className="text-xs font-medium text-slate-300 font-mono">No concepts currently in critical decay</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Retention levels are stable or recent revisions recorded.</p>
              </div>
            ) : (
              urgentConcepts.map((item, idx) => (
                <div
                  key={item.concept_id}
                  className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-400">#{idx + 1}</span>
                      <h3 className="text-sm font-bold text-white">{item.concept_name}</h3>
                      <RiskBadge band={item.risk_band} riskScore={item.risk_score} />
                    </div>
                    <p className="text-xs text-slate-400 leading-snug line-clamp-1">
                      <span className="text-slate-300 font-mono">{item.subject_name}</span> • {item.risk_explanation}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        setSelectedConcept({ id: item.concept_id, name: item.concept_name });
                        setCurrentTab('revision_session');
                      }}
                      className="py-1.5 px-3 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-mono font-medium transition"
                    >
                      Revise
                    </button>
                    <button
                      onClick={() => {
                        setSelectedConcept({ id: item.concept_id, name: item.concept_name });
                        setCurrentTab('quiz');
                      }}
                      className="py-1.5 px-3 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-mono transition"
                    >
                      Quiz
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Research Methodology Reference */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <Layers className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-bold font-mono text-white uppercase tracking-wider">
                Scientific Model Specification
              </h3>
            </div>

            <div className="mt-3.5 space-y-3 text-xs leading-relaxed">
              <div className="p-3 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 space-y-1">
                <p className="text-sky-400 font-semibold">// Half-Life Baseline Decay Formula</p>
                <p>P(recall) = 2^(-Δ / H_eff)</p>
                <p>Forgetting_Risk = 1.0 - P(recall)</p>
              </div>

              <p className="text-slate-400">
                <strong className="text-slate-200">Zero Feature Leakage:</strong> Prediction features at time <span className="font-mono text-slate-300">T</span> are computed strictly from events at or before <span className="font-mono text-slate-300">T</span>.
              </p>

              <p className="text-slate-400">
                <strong className="text-slate-200">Ground Truth Delayed Testing:</strong> Models are validated against delayed assessments at horizon <span className="font-mono text-slate-300">T + H</span>, avoiding the common flaw of testing only immediate recall.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800">
            <button
              onClick={() => setCurrentTab('analytics')}
              className="w-full py-2 px-3 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-mono font-medium text-slate-300 hover:text-white transition flex items-center justify-center gap-1.5"
            >
              <span>Examine Retention Curves</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
