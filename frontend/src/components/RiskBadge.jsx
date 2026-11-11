import React from 'react';

export default function RiskBadge({ band, riskScore, showPercent = true }) {
  let style = 'bg-[#FAF6EF] text-[#68665E] border-[#EAE1D3]';
  let dotColor = 'bg-[#68665E]';
  let label = band || 'Insufficient Data';

  if (band === 'Higher risk' || band === 'High Priority' || band === 'high') {
    style = 'bg-[#F8EFEA] text-[#C18A63] border-[#EACFB9]';
    dotColor = 'bg-[#C18A63]';
    label = 'High Priority';
  } else if (band === 'Moderate risk' || band === 'Medium Priority' || band === 'moderate') {
    style = 'bg-[#EDF1F7] text-[#505E7F] border-[#D5DCEB]';
    dotColor = 'bg-[#505E7F]';
    label = 'Medium Priority';
  } else if (band === 'Lower risk' || band === 'Low Priority' || band === 'low') {
    style = 'bg-[#EEF3F0] text-[#718777] border-[#CADBCF]';
    dotColor = 'bg-[#718777]';
    label = 'Low Priority';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase tracking-wider border ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></span>
      <span>{label}</span>
      {showPercent && riskScore !== null && riskScore !== undefined && (
        <span className="opacity-80 font-normal">
          {(riskScore * 100).toFixed(0)}%
        </span>
      )}
    </span>
  );
}
