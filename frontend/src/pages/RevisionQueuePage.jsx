import React, { useState, useEffect } from 'react';
import { 
  ListOrdered, 
  Flame, 
  Clock, 
  Play, 
  BookOpen, 
  HelpCircle, 
  ArrowRight,
  Info,
  ArrowUpDown,
  Filter
} from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import { api } from '../services/api';

export default function RevisionQueuePage({ setCurrentTab, setSelectedConcept }) {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('RISK_DESC');

  useEffect(() => {
    loadQueue();
  }, []);

  const loadQueue = async () => {
    setLoading(true);
    try {
      const data = await api.getRevisionQueue();
      setQueue(data);
    } catch (err) {
      console.error('Failed to load revision queue:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-6 h-6 border-2 border-sky-400 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Sorting logic
  const sortedQueue = [...queue].sort((a, b) => {
    if (sortBy === 'RISK_DESC') {
      if (a.risk_score === null) return 1;
      if (b.risk_score === null) return -1;
      return b.risk_score - a.risk_score;
    }
    if (sortBy === 'ACC_ASC') {
      if (a.accuracy === null) return 1;
      if (b.accuracy === null) return -1;
      return a.accuracy - b.accuracy;
    }
    if (sortBy === 'DIFFICULTY_DESC') {
      return b.difficulty_level - a.difficulty_level;
    }
    return 0;
  });

  const activeQueue = sortedQueue.filter((item) => item.risk_band !== 'Insufficient data');
  const uninitialized = sortedQueue.filter((item) => item.risk_band === 'Insufficient data');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ListOrdered className="w-5 h-5 text-sky-400" />
              <h1 className="text-xl font-bold font-mono text-white tracking-tight">
                Prioritized Revision Queue
              </h1>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
              Concepts ranked by probability of cognitive forgetting calculated via <span className="font-mono text-slate-300">P = 2^(-Δ / H_eff)</span>.
            </p>
          </div>

          {/* Sort Controller */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-slate-500 uppercase">Sort Order:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="py-1.5 px-2.5 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500"
            >
              <option value="RISK_DESC">Risk (High to Low)</option>
              <option value="ACC_ASC">Accuracy (Lowest First)</option>
              <option value="DIFFICULTY_DESC">Difficulty (Highest First)</option>
            </select>
          </div>
        </div>

        {/* Model Spec Note */}
        <div className="p-3 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-400 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-slate-300">Ranking Policy:</strong> Priority reflects estimated recall decay over time. Concepts with zero historical items are cleanly separated into the uninitialized pool below.
          </p>
        </div>
      </div>

      {/* Active Ranked Queue */}
      <div className="space-y-3">
        <h2 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
          Active Cognitive Decay Queue ({activeQueue.length})
        </h2>

        <div className="space-y-2.5">
          {activeQueue.map((item, idx) => (
            <div
              key={item.concept_id}
              className={`p-4 rounded-xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                item.risk_band === 'Higher risk'
                  ? 'bg-slate-900 border-rose-900/60 shadow-sm'
                  : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-7 h-7 rounded flex items-center justify-center font-mono font-bold text-xs shrink-0 mt-0.5 ${
                  item.risk_band === 'Higher risk'
                    ? 'bg-rose-950/60 text-rose-300 border border-rose-800/80'
                    : 'bg-slate-950 text-slate-400 border border-slate-800'
                }`}>
                  #{idx + 1}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-white font-mono">{item.concept_name}</h3>
                    <RiskBadge band={item.risk_band} riskScore={item.risk_score} />
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                      {item.subject_name}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-500 border border-slate-800">
                      Level {item.difficulty_level}/5
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed font-sans">
                    {item.risk_explanation}
                  </p>

                  <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400 pt-0.5">
                    <span>Attempts: <strong className="text-slate-200">{item.attempt_count}</strong></span>
                    {item.accuracy !== null && (
                      <span>Accuracy: <strong className="text-slate-200">{(item.accuracy * 100).toFixed(0)}%</strong></span>
                    )}
                    {item.recall_probability !== null && (
                      <span>P(recall): <strong className="text-sky-400">{(item.recall_probability * 100).toFixed(0)}%</strong></span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0">
                <button
                  onClick={() => {
                    setSelectedConcept({ id: item.concept_id, name: item.concept_name });
                    setCurrentTab('revision_session');
                  }}
                  className="py-1.5 px-3 rounded bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Log Revision</span>
                </button>

                <button
                  onClick={() => {
                    setSelectedConcept({ id: item.concept_id, name: item.concept_name });
                    setCurrentTab('quiz');
                  }}
                  className="py-1.5 px-3 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-mono text-xs transition flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Practice</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Uninitialized Pool */}
      {uninitialized.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono uppercase tracking-wider text-slate-500 font-semibold">
              Uninitialized Units (Zero Practice Baseline) ({uninitialized.length})
            </h2>
            <span className="text-[10px] font-mono text-slate-500">Requires diagnostic attempt</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {uninitialized.map((item) => (
              <div
                key={item.concept_id}
                className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800/80 flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="text-xs font-bold font-mono text-slate-300">{item.concept_name}</h3>
                  <span className="text-[10px] font-mono text-slate-500">{item.subject_name}</span>
                </div>
                <button
                  onClick={() => {
                    setSelectedConcept({ id: item.concept_id, name: item.concept_name });
                    setCurrentTab('quiz');
                  }}
                  className="py-1 px-2.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-mono text-xs"
                >
                  Start Diagnostic Quiz
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
