import React from 'react';

export default function StatCard({ title, value, subtitle, metricMeta, icon, color = 'blue', highlightBadge }) {
  const accentBg = {
    blue: 'bg-[#EAE1D3]/50 text-[#263456]',
    emerald: 'bg-[#EEF3F0] text-[#718777]',
    amber: 'bg-[#FAF6EF] text-[#D99B4B]',
    rose: 'bg-[#F8EFEA] text-[#C18A63]',
    slate: 'bg-[#EAE1D3]/50 text-[#7785A8]',
  };

  const iconStyle = accentBg[color] || accentBg.blue;

  return (
    <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-5 rounded-xl shadow-sm flex flex-col justify-between hover:border-[#7785A8]/50 transition-colors">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase font-semibold text-[#6A6863] tracking-wide">
          {title}
        </span>
        {icon && (
          <span className={`p-1.5 rounded-lg ${iconStyle}`}>
            <span className="material-symbols-outlined text-[18px]">{icon}</span>
          </span>
        )}
      </div>

      <div className="my-3">
        <div className="font-sans font-bold text-2xl text-[#263456]">
          {value} {metricMeta && <span className="text-sm font-normal text-[#6A6863]">{metricMeta}</span>}
        </div>
        {subtitle && (
          <div className="text-xs text-[#6A6863] mt-1 font-medium">
            {subtitle}
          </div>
        )}
      </div>

      {highlightBadge ? (
        <div className="text-[11px] font-sans font-semibold rounded px-2.5 py-1 w-fit">
          {highlightBadge}
        </div>
      ) : (
        <div className="h-2"></div>
      )}
    </div>
  );
}
