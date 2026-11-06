import React from 'react';

export default function StatCard({ title, value, subtitle, metricMeta, icon: Icon, color = 'blue' }) {
  const accentColors = {
    blue: 'text-sky-400 border-sky-500/20 bg-sky-500/5',
    emerald: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5',
    amber: 'text-amber-400 border-amber-500/20 bg-amber-500/5',
    rose: 'text-rose-400 border-rose-500/20 bg-rose-500/5',
    slate: 'text-slate-400 border-slate-700 bg-slate-800/40',
  };

  const badgeStyle = accentColors[color] || accentColors.blue;

  return (
    <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-4 sm:p-5 hover:border-slate-700 transition">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
          {title}
        </span>
        {Icon && (
          <div className={`p-1.5 rounded border ${badgeStyle}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-2xl sm:text-3xl font-bold font-mono text-white tracking-tight">
          {value}
        </span>
        {metricMeta && (
          <span className="text-xs font-mono text-slate-400">{metricMeta}</span>
        )}
      </div>

      {subtitle && (
        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed font-sans">
          {subtitle}
        </p>
      )}
    </div>
  );
}
