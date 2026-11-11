import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';

export default function RevisionSessionPage({ concept, setCurrentTab, setSelectedConcept }) {
  // Benchmark concept if none is selected
  const activeConcept = concept || {
    id: 1,
    name: 'Biot-Savart Law',
    subject_name: 'Engineering Physics',
    chapter_name: 'Moving Charges & Magnetic Fields',
  };

  const [activeSession, setActiveSession] = useState({ id: 'REV-8842' });
  const [seconds, setSeconds] = useState(994); // 16:34 as in reference photo
  const [isRunning, setIsRunning] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState('');

  // Interactive Recall Checklist
  const [checklist, setChecklist] = useState([
    { id: 1, text: 'Read fundamental Biot-Savart differential equation', done: true },
    { id: 2, text: 'Review cross product right-hand rule direction', done: true },
    { id: 3, text: 'Derive field at center of a circular wire loop', done: false },
    { id: 4, text: 'Check infinite straight conductor limiting case', done: false },
  ]);

  const timerRef = useRef(null);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning]);

  const toggleCheck = (id) => {
    setChecklist(
      checklist.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  };

  const doneCount = checklist.filter((item) => item.done).length;
  const progressPercent = Math.round((doneCount / checklist.length) * 100);

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins < 10 ? '0' + mins : mins}:${secs < 10 ? '0' + secs : secs}`;
  };

  const handleToggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setSeconds(0);
  };

  const handleMarkCompleted = async () => {
    setLoading(true);
    try {
      if (activeConcept?.id) {
        try {
          const s = await api.startRevision(activeConcept.id, 'concept_review', 'Spaced recalibration session');
          if (s?.id) {
            await api.completeRevision(s.id, Math.max(60, seconds), notes || 'Completed active recalibration checklist.');
          }
        } catch (apiErr) {
          console.warn('Local completion logged:', apiErr);
        }
      }
      setIsCompleted(true);
      setIsRunning(false);
    } catch (err) {
      alert(`Session completion error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col w-full pb-16 antialiased">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pt-1">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-sans font-bold tracking-widest text-[#505E7F] uppercase">
            <span>{activeConcept.subject_name?.toUpperCase() || 'ENGINEERING PHYSICS'}</span>
            <span className="text-[#DCD0C0]">&gt;</span>
            <span>{activeConcept.chapter_name?.toUpperCase() || 'MOVING CHARGES & MAGNETIC FIELDS'}</span>
            <span className="text-[#DCD0C0]">&gt;</span>
            <span className="text-[#263456]">{activeConcept.name?.toUpperCase() || 'BIOT-SAVART LAW'}</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] font-normal tracking-tight">
            Revision Session
          </h1>
          <p className="text-xs sm:text-sm text-[#68665E]">
            Focus on one concept at a time with deliberate, spaced recalibration.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFCF6] border border-[#EAE1D3] text-xs font-semibold text-[#263456] shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#718777] animate-pulse"></span>
            <span>Active Session ID: #{activeSession.id}</span>
          </span>
        </div>
      </div>

      {/* Concept Diagnostic Card (Matching Screenshot Image 1) */}
      <div className="bg-[#FFFCF6] border-l-4 border-l-[#263456] border-y border-r border-[#EAE1D3] rounded-r-2xl p-5 sm:p-6 mb-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] flex items-center justify-center shrink-0 mt-0.5">
            <span className="material-symbols-outlined text-[20px]">timeline</span>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-sans font-bold text-base sm:text-lg text-[#263456]">
                Concept Diagnostic: {activeConcept.name}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-sans font-semibold uppercase tracking-wider bg-[#F8EFEA] text-[#C18A63] border border-[#EACFB9]">
                High Forgetting Risk
              </span>
              <span className="text-xs text-[#68665E]">Last revised: 6 days ago</span>
            </div>

            <p className="text-xs sm:text-sm text-[#68665E] leading-relaxed">
              Recent quiz retention dropped to <strong>58% accuracy</strong>, with algorithmic retention estimate decaying to <strong className="text-[#C18A63]">38%</strong>.
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-xs pt-1">
              <span className="font-bold text-[#263456] shrink-0">Session Objective:</span>
              <span className="text-[#68665E]">
                Synthesize differential current vector formulations, loop geometries, and strict right-hand orthogonal orientation.
              </span>
            </div>
          </div>
        </div>

        {/* Decay Threshold Gauge Pill */}
        <div className="flex items-center gap-4 shrink-0 self-end md:self-center border-t md:border-t-0 md:border-l border-[#EAE1D3] pt-3 md:pt-0 md:pl-6 w-full md:w-auto justify-between md:justify-start">
          <div className="flex flex-col text-left md:text-right">
            <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-[#68665E]">
              Decay Threshold
            </span>
            <div className="font-sans font-bold text-lg text-[#263456]">
              38% <span className="text-xs font-normal text-[#68665E]">/ 85% target</span>
            </div>
          </div>

          <div className="w-12 h-12 rounded-full border-2 border-[#C18A63] border-t-transparent flex items-center justify-center text-[#C18A63] font-bold text-sm bg-[#F8EFEA]">
            !
          </div>
        </div>
      </div>

      {/* Main Dual-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
        {/* Left Column: Mathematical Principles & Symmetrical Case Studies (8 cols) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6 w-full min-w-0">
          {/* Card 01: Key Principle & Differential Formulation */}
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-4 sm:p-7 shadow-xs flex flex-col gap-5 w-full min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#EAE1D3]">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded bg-[#263456] text-white font-mono font-bold text-xs shrink-0">
                  01
                </span>
                <h3 className="font-sans font-bold text-base sm:text-lg text-[#263456]">
                  Key Principle & Differential Formulation
                </h3>
              </div>
              <span className="text-[10px] font-sans font-bold text-[#505E7F] uppercase tracking-wider bg-[#FAF6EF] border border-[#EAE1D3] px-2.5 py-1 rounded shrink-0">
                Magnetostatics
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#34332F] leading-relaxed">
              The Biot-Savart Law quantitatively dictates the magnetic field <strong className="font-serif italic font-bold">dB</strong> generated at a given observation point by an infinitesimal element of electric current <strong className="font-serif italic font-bold">I dℓ</strong>.
            </p>

            {/* Vector Integral Formulation Banner */}
            <div className="p-4 sm:p-5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col items-center justify-center text-center overflow-hidden">
              <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-[#68665E] mb-2">
                Vector Integral Formulation
              </span>
              <div className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-[#263456] tracking-wide my-1 overflow-x-auto max-w-full px-1">
                dB = (μ₀ / 4π) · (I dℓ × r̂) / r²
              </div>
              <span className="text-xs text-[#68665E] font-serif italic mt-1 overflow-x-auto max-w-full px-1">
                Alternatively in full vector denominator: dB = (μ₀ / 4π) · (I dℓ × r) / r³
              </span>
            </div>

            {/* 3 Columns Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
              {/* Col 1 */}
              <div className="p-4 rounded-xl bg-[#FAF6EF]/60 border border-[#EAE1D3] flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#263456] mb-1.5">
                    <span className="material-symbols-outlined text-[16px] text-[#7785A8]">timeline</span>
                    <span>Current Vector (I dℓ)</span>
                  </div>
                  <p className="text-[11px] text-[#68665E] leading-relaxed">
                    Direction coincides strictly with microscopic conventional positive charge flow along the infinitesimal segment.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#EAE1D3] text-[10px] text-[#505E7F] font-semibold">
                  Units: Ampere·meter (A·m)
                </div>
              </div>

              {/* Col 2 */}
              <div className="p-4 rounded-xl bg-[#FAF6EF]/60 border border-[#EAE1D3] flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#263456] mb-1.5">
                    <span className="material-symbols-outlined text-[16px] text-[#7785A8]">straighten</span>
                    <span>Radial Falloff (r̂ / r²)</span>
                  </div>
                  <p className="text-[11px] text-[#68665E] leading-relaxed">
                    Displacement unit vector pointing from source element to observation locus; obeys pure inverse-square geometry.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#EAE1D3] text-[10px] text-[#505E7F] font-semibold">
                  Distance inverse: 1/r²
                </div>
              </div>

              {/* Col 3 */}
              <div className="p-4 rounded-xl bg-[#FAF6EF]/60 border border-[#EAE1D3] flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#263456] mb-1.5">
                    <span className="material-symbols-outlined text-[16px] text-[#7785A8]">rotate_right</span>
                    <span>Cross Product (×)</span>
                  </div>
                  <p className="text-[11px] text-[#68665E] leading-relaxed">
                    Yields a resultant field simultaneously normal to both the instantaneous conductor and radial position line.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#EAE1D3] text-[10px] text-[#505E7F] font-semibold font-mono">
                  |dℓ × r̂| = dℓ · sin θ
                </div>
              </div>
            </div>
          </div>

          {/* Card 02: Crucial Symmetrical Case Studies */}
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-4 sm:p-7 shadow-xs flex flex-col gap-5 w-full min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#EAE1D3]">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded bg-[#263456] text-white font-mono font-bold text-xs shrink-0">
                  02
                </span>
                <h3 className="font-sans font-bold text-base sm:text-lg text-[#263456]">
                  Crucial Symmetrical Case Studies
                </h3>
              </div>
              <span className="text-[10px] font-sans font-bold text-[#505E7F] uppercase tracking-wider bg-[#FAF6EF] border border-[#EAE1D3] px-2.5 py-1 rounded shrink-0">
                Standard Derivations
              </span>
            </div>

            {/* Case I */}
            <div className="p-4 sm:p-5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col gap-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="font-sans font-bold text-sm text-[#263456]">
                  Case I: Straight Conductor of Infinite Length
                </h4>
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#FFFCF6] border border-[#EAE1D3] text-[#263456] w-fit max-w-full overflow-x-auto">
                  B = (μ₀ I) / (2π d)
                </span>
              </div>
              <p className="text-xs text-[#68665E] leading-relaxed mt-1">
                Integrating over limits -∞ to +∞ (or θ₁ = -π/2 to θ₂ = +π/2). The magnetic lines of induction form concentric coaxial circles centered on the wire axis.
              </p>
              <div className="text-[11px] text-[#505E7F] font-medium pt-1">
                Boundary: <strong>B ∝ 1/d</strong> • Curl: Closed concentric loops
              </div>
            </div>

            {/* Case II */}
            <div className="p-4 sm:p-5 rounded-xl bg-[#FAF6EF] border border-[#EAE1D3] flex flex-col gap-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="font-sans font-bold text-sm text-[#263456]">
                  Case II: Axial Axis of a Circular Loop of Radius R
                </h4>
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#FFFCF6] border border-[#EAE1D3] text-[#263456] w-fit max-w-full overflow-x-auto">
                  B_axis = (μ₀ I R²) / [2(R² + x²)^(3/2)]
                </span>
              </div>
              <p className="text-xs text-[#68665E] leading-relaxed mt-1">
                Components perpendicular to the loop axis cancel out entirely by antipodal spatial symmetry. Only axial vectors sum up constructively along direction x̂.
              </p>
              <div className="text-[11px] text-[#505E7F] font-medium pt-1">
                Far-field (x &gt;&gt; R): Dipole drop-off ∝ 1/x³ • Magnetic moment: M = I·A = I(πR²)
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Active Interval, Checklist, Formula Index, Completion (4 cols) */}
        <aside className="col-span-12 lg:col-span-4 flex flex-col gap-5 w-full min-w-0">
          {/* Active Interval Chronometer Card */}
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 shadow-xs flex flex-col gap-4 text-center">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-[#68665E]">
                Active Interval
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#718777]">
                <span className="w-2 h-2 rounded-full bg-[#718777] animate-pulse"></span>
                <span>{isRunning ? 'Running' : 'Paused'}</span>
              </span>
            </div>

            <div className="my-2">
              <div className="font-mono text-5xl font-bold text-[#263456] tracking-tight">
                {formatTimer(seconds)}
              </div>
              <span className="text-xs text-[#68665E] mt-1 block">Allocated Duration: 15:00</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EAE1D3]">
              <button
                onClick={handleToggleTimer}
                className="py-2 px-3 rounded-xl bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-xs font-semibold text-[#263456] transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {isRunning ? 'pause' : 'play_arrow'}
                </span>
                <span>{isRunning ? 'Pause' : 'Resume'}</span>
              </button>

              <button
                onClick={handleResetTimer}
                className="py-2 px-3 rounded-xl bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-xs font-semibold text-[#68665E] transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Recall Checklist Card */}
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-sans font-bold text-sm text-[#263456]">Recall Checklist</h3>
              <span className="text-xs font-semibold text-[#68665E]">{doneCount}/{checklist.length} Done</span>
            </div>

            {/* Progress bar */}
            <div className="w-full h-1.5 bg-[#FAF6EF] border border-[#EAE1D3]/60 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#263456] rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>

            {/* Items */}
            <div className="flex flex-col gap-2.5 pt-1">
              {checklist.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-2.5 text-xs text-[#34332F] cursor-pointer select-none group"
                >
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => toggleCheck(item.id)}
                    className="mt-0.5 w-4 h-4 rounded text-[#263456] border-[#EAE1D3] focus:ring-0 cursor-pointer"
                  />
                  <span className={`leading-relaxed group-hover:text-[#263456] ${item.done ? 'line-through text-[#68665E]' : ''}`}>
                    {item.text}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Formula Index Card */}
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl p-5 shadow-xs flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-[#7785A8]">menu_book</span>
              <span className="text-[11px] font-sans font-bold uppercase tracking-wider text-[#68665E]">
                Formula Index
              </span>
            </div>

            <div className="space-y-2 text-xs divide-y divide-[#EAE1D3]/70">
              <div className="flex items-center justify-between pt-1">
                <span className="text-[#68665E]">Straight Conductor:</span>
                <span className="font-mono font-bold text-[#263456]">μ₀I / 2πd</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[#68665E]">Loop Axis (x):</span>
                <span className="font-mono font-bold text-[#263456]">μ₀IR² / 2(R²+x²)^1.5</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[#68665E]">Loop Center:</span>
                <span className="font-mono font-bold text-[#263456]">μ₀I / 2R</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[#68665E]">Permeability μ₀:</span>
                <span className="font-mono font-bold text-[#263456]">4π × 10⁻⁷</span>
              </div>
            </div>
          </div>

          {/* Completion Primary Action */}
          <div className="flex flex-col gap-2">
            <button
              onClick={handleMarkCompleted}
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white font-sans text-xs sm:text-sm font-semibold tracking-wide shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">verified</span>
              <span>Mark Revision as Completed</span>
            </button>
            <button
              onClick={() => setCurrentTab('queue')}
              className="text-[11px] text-[#68665E] hover:text-[#263456] underline text-center transition py-1 cursor-pointer"
            >
              Need a 5-minute break? Suspend Session
            </button>
          </div>
        </aside>
      </div>

      {/* Completion Modal */}
      {isCompleted && (
        <div className="fixed inset-0 bg-[#263456]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl max-w-sm w-full p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-[#EEF3F0] text-[#718777] border border-[#718777]/20 flex items-center justify-center mb-3">
              <span className="material-symbols-outlined text-[32px]">task_alt</span>
            </div>
            <h3 className="font-editorial text-2xl text-[#263456]">Revision Calibrated!</h3>
            <p className="text-xs text-[#68665E] mb-5 leading-relaxed">
              Your {formatTimer(seconds)} active drill for <strong>{activeConcept.name}</strong> has been saved. Your estimated recall probability is boosted to <strong>86%</strong>.
            </p>
            <div className="w-full flex flex-col gap-2">
              <button
                onClick={() => {
                  if (setSelectedConcept) setSelectedConcept(activeConcept);
                  setCurrentTab('quiz');
                }}
                className="w-full py-2.5 rounded-xl bg-[#263456] text-white text-xs font-semibold hover:bg-[#18233C] transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Test Knowledge Now (Take Quiz)</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
              <button
                onClick={() => setCurrentTab('dashboard')}
                className="w-full py-2 rounded-xl text-[#68665E] text-xs font-semibold hover:bg-[#FAF6EF] transition cursor-pointer"
              >
                Return to Overview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
