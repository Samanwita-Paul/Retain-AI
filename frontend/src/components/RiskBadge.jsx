import React from 'react';

export default function RiskBadge({ band, riskScore, showPercent = true }) {
  let style = 'bg-slate-900 text-slate-400 border-slate-700/80';
  let indicator = 'bg-slate-500';
  let label = band || 'Insufficient Data';

  if (band === 'Higher risk') {
    style = 'bg-rose-950/40 text-rose-300 border-rose-800/80';
    indicator = 'bg-rose-500';
  } else if (band === 'Moderate risk') {
    style = 'bg-amber-950/40 text-amber-300 border-amber-800/80';
    indicator = 'bg-amber-500';
  } else if (band === 'Lower risk') {
    style = 'bg-emerald-950/40 text-emerald-300 border-emerald-800/80';
    indicator = 'bg-emerald-500';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono tracking-wide uppercase border ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${indicator}`}></span>
      <span className="font-semibold">{label}</span>
      {showPercent && riskScore !== null && riskScore !== undefined && (
        <span className="opacity-80 font-normal">
          {(riskScore * 100).toFixed(0)}%
        </span>
      )}
    </span>
  );
}
