import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export default function LandingPage({
  onGetStarted: propGetStarted,
  onLogin: propLogin,
}) {
  const navigate = useNavigate();
  const onGetStarted = propGetStarted || (() => navigate("/register"));
  const onLogin = propLogin || (() => navigate("/login"));
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Interactive Science Chart Data comparing passive decay vs. Retain-AI spaced retrieval
  const scienceChartData = [
    { day: "Day 0", passive: 100, retainAI: 100, phase: "Initial Learn" },
    {
      day: "Day 1",
      passive: 72,
      retainAI: 97,
      phase: "Rapid Initial Forgetting",
    },
    { day: "Day 2", passive: 54, retainAI: 90, phase: "Standard Decay" },
    { day: "Day 3", passive: 43, retainAI: 96, phase: "Smart Prompt (+53%)" },
    { day: "Day 4", passive: 36, retainAI: 92, phase: "Memory Consolidation" },
    { day: "Day 5", passive: 30, retainAI: 89, phase: "Stabilized Decay Rate" },
    { day: "Day 7", passive: 24, retainAI: 88, phase: "Permanent Anchor" },
  ];

  const ScienceChartTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-3 rounded-xl shadow-lg text-xs font-sans">
          <p className="font-bold text-[#263456] mb-1">
            {label} — {data.phase}
          </p>
          <div className="space-y-1">
            <p className="text-[#263456] font-semibold flex items-center justify-between gap-4">
              <span>Retain-AI:</span>
              <span>{data.retainAI}% retained</span>
            </p>
            <p className="text-[#C18A63] font-medium flex items-center justify-between gap-4">
              <span>Without Spaced Drill:</span>
              <span>{data.passive}% residual</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  const handleNavClick = (anchorId) => {
    setMobileNavOpen(false);
    const element = document.getElementById(anchorId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="bg-[#F5F0E7] text-[#34332F] min-h-screen flex flex-col antialiased selection:bg-[#EAE1D3] selection:text-[#263456] w-full max-w-full overflow-x-hidden">
      {/* HEADER & NAVIGATION */}
      <header className="fixed top-0 w-full z-50 bg-[#F5F0E7]/95 backdrop-blur-md border-b border-[#EAE1D3] transition-all max-w-full overflow-x-hidden">
        <div className="h-20 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 flex items-center justify-between">
          {/* Logo & Brand */}
          <div
            className="flex items-center gap-3.5 group text-left cursor-pointer select-none"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <div className="w-8 h-8 rounded-xl bg-[#263456] flex items-center justify-center text-[#FFFCF6] shadow-sm transition-transform group-hover:scale-105">
              <span className="material-symbols-outlined text-[17px]">
                neurology
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-sans font-bold text-[15px] tracking-[0.14em] text-[#263456]">
                RETAIN.AI
              </span>
              <span className="font-sans text-[11px] tracking-wide text-[#68665E] hidden sm:block">
                Personalized Learning & Revision
              </span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-8">
            <nav className="flex items-center gap-8 text-[13px] tracking-wide text-[#68665E] font-sans">
              <button
                onClick={() => handleNavClick("how-it-works")}
                className="hover:text-[#263456] transition-colors cursor-pointer"
              >
                How It Works
              </button>
              <button
                onClick={() => handleNavClick("science")}
                className="hover:text-[#263456] transition-colors cursor-pointer"
              >
                The Science
              </button>
              <button
                onClick={() => handleNavClick("daily-queue")}
                className="hover:text-[#263456] transition-colors cursor-pointer"
              >
                Daily Queue
              </button>
              <button
                onClick={onLogin}
                className="hover:text-[#263456] transition-colors font-medium cursor-pointer"
              >
                Log In
              </button>
            </nav>
            <div className="flex items-center gap-3">
              <button
                onClick={onGetStarted}
                className="inline-flex items-center justify-center px-5 py-2.5 bg-[#263456] text-[#FFFCF6] hover:bg-[#18233C] transition-all rounded-full font-sans text-[12px] font-semibold tracking-wider uppercase shadow-sm cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </div>

          {/* Mobile Actions: Login + Hamburger Toggle */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              onClick={onLogin}
              className="px-3 py-1.5 rounded-full border border-[#263456]/20 bg-[#FFFCF6] text-[#263456] hover:bg-[#EAE1D3] text-xs font-semibold tracking-wide transition-colors cursor-pointer shadow-2xs"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="p-1.5 rounded-xl text-[#263456] hover:bg-[#EAE1D3]/70 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              <span className="material-symbols-outlined text-[24px]">
                {mobileNavOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden bg-[#FFFCF6] border-b border-[#EAE1D3] px-6 py-5 shadow-lg animate-fade-in flex flex-col gap-3 font-sans">
            <button
              onClick={() => handleNavClick("how-it-works")}
              className="text-left py-2 text-sm font-medium text-[#263456] hover:text-[#C18A63] transition-colors border-b border-[#EAE1D3]/50 cursor-pointer"
            >
              How It Works
            </button>
            <button
              onClick={() => handleNavClick("science")}
              className="text-left py-2 text-sm font-medium text-[#263456] hover:text-[#C18A63] transition-colors border-b border-[#EAE1D3]/50 cursor-pointer"
            >
              The Science
            </button>
            <button
              onClick={() => handleNavClick("daily-queue")}
              className="text-left py-2 text-sm font-medium text-[#263456] hover:text-[#C18A63] transition-colors border-b border-[#EAE1D3]/50 cursor-pointer"
            >
              Daily Queue Preview
            </button>
            <div className="pt-2 flex items-center justify-between">
              <button
                onClick={() => {
                  setMobileNavOpen(false);
                  onLogin();
                }}
                className="text-sm font-semibold text-[#263456] hover:text-[#C18A63] py-2 cursor-pointer"
              >
                Log In
              </button>
              <button
                onClick={() => {
                  setMobileNavOpen(false);
                  onGetStarted();
                }}
                className="px-5 py-2 bg-[#263456] text-[#FFFCF6] rounded-full text-xs font-semibold uppercase tracking-wider shadow-sm cursor-pointer"
              >
                Register
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="w-full pt-16 sm:pt-20 flex-1 max-w-full overflow-x-hidden">
        <div className="flex flex-col w-full max-w-full overflow-x-hidden">
          {/* SECTION 1: EDITORIAL HERO */}
          <section className="w-full relative pt-8 pb-8 lg:pt-16 lg:pb-14 overflow-hidden max-w-full">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 w-full max-w-full">
              {/* Centered Hero Wrapper with Compact PC Spacing */}
              <div className="max-w-5xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-8 items-center w-full">
                  {/* Left Column: Editorial Headline & Actions */}
                  <div className="flex flex-col items-start z-10 w-full min-w-0">
                    <div className="inline-flex items-center gap-2 mb-6">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C18A63]"></span>
                      <span className="font-sans text-[11px] tracking-[0.24em] text-[#68665E] font-semibold uppercase">
                        Personalised Learning & Retention
                      </span>
                    </div>

                    <h1 className="font-editorial text-[44px] sm:text-[58px] lg:text-[68px] leading-[0.98] text-[#263456] tracking-tight font-normal mb-6">
                      Remember
                      <br />
                      <span className="italic font-light text-[#7785A8]">
                        More.
                      </span>{" "}
                      Revise
                      <br />
                      Smarter.
                    </h1>

                    <p className="font-body text-[15px] sm:text-[16px] lg:text-[17px] text-[#68665E] leading-[1.65] max-w-md mb-8">
                      Know what you've learned, discover what needs attention, and
                      make every revision count — anchored directly in your
                      individual learning history and recall rate.
                    </p>

                    <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-1">
                      <button
                        onClick={onGetStarted}
                        className="inline-flex items-center justify-center px-7 sm:px-8 py-3.5 rounded-full bg-[#263456] text-[#FFFCF6] hover:bg-[#18233C] transition-all font-sans text-[12px] sm:text-[13px] font-semibold tracking-wider uppercase shadow-[0_4px_16px_rgba(38,52,86,0.18)] cursor-pointer"
                      >
                        Get Started
                      </button>
                      <button
                        onClick={() => handleNavClick("how-it-works")}
                        className="inline-flex items-center gap-2 font-sans text-[13px] sm:text-[14px] text-[#263456] font-medium hover:text-[#C18A63] transition-colors group cursor-pointer"
                      >
                        <span>Discover how it works</span>
                        <span className="material-symbols-outlined text-[17px] transition-transform group-hover:translate-x-1">
                          arrow_forward
                        </span>
                      </button>
                    </div>

                    <div className="mt-8 pt-6 border-t border-[#EAE1D3] flex items-center gap-3 text-[#68665E]">
                      <span className="material-symbols-outlined text-[18px] text-[#718777]">
                        history_edu
                      </span>
                      <span className="font-sans text-[12px] tracking-wide">
                        Calibrated to human forgetting curves & spaced repetition.
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Daily Review Today's Revision Card */}
                  <div className="w-full min-w-0 flex justify-center lg:justify-start">
                    <div className="w-full max-w-md bg-[#FFFCF6] rounded-2xl p-5 sm:p-6 shadow-[0_16px_36px_rgba(38,52,86,0.1)] border border-[#EAE1D3] transition-all">
                      {/* Header */}
                      <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-[#EAE1D3]">
                        <div>
                          <span className="font-sans text-[10px] tracking-[0.2em] font-semibold text-[#68665E] uppercase block">
                            DAILY REVIEW
                          </span>
                          <h3 className="font-sans font-bold text-[15px] text-[#263456] tracking-tight">
                            TODAY'S REVISION
                          </h3>
                        </div>
                        <div className="px-2.5 py-1 rounded-full bg-[#EAE1D3]/50 text-[#263456] text-[10px] font-semibold tracking-wide">
                          Priority Queue
                        </div>
                      </div>

                      {/* Three Priority Items */}
                      <div className="space-y-3">
                        {/* Concept 1: High Priority */}
                        <div className="bg-[#F5F0E7]/70 rounded-xl p-3.5 border border-[#EAE1D3]/80 hover:bg-[#F5F0E7] transition-colors">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <div className="flex flex-col">
                              <span className="font-sans text-[13px] font-semibold text-[#263456] leading-tight">
                                Magnetic Field
                              </span>
                              <span className="font-sans text-[11px] text-[#68665E]">
                                Biot–Savart Law
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#F8EFEA] text-[#C18A63] border border-[#C18A63]/30 whitespace-nowrap">
                              HIGH PRIORITY
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-sans text-[#68665E] mb-1">
                            <span>Estimated Recall</span>
                            <span className="font-medium text-[#C18A63]">
                              38%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-[#EAE1D3] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#C18A63] rounded-full"
                              style={{ width: "38%" }}
                            ></div>
                          </div>
                        </div>

                        {/* Concept 2: Medium Priority */}
                        <div className="bg-[#F5F0E7]/70 rounded-xl p-3.5 border border-[#EAE1D3]/80 hover:bg-[#F5F0E7] transition-colors">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <div className="flex flex-col">
                              <span className="font-sans text-[13px] font-semibold text-[#263456] leading-tight">
                                Recursion
                              </span>
                              <span className="font-sans text-[11px] text-[#68665E]">
                                Stack Frames & Base Cases
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#EAE1D3] text-[#34332F] whitespace-nowrap">
                              MEDIUM PRIORITY
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-sans text-[#68665E] mb-1">
                            <span>Estimated Recall</span>
                            <span className="font-medium text-[#263456]">
                              44%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-[#EAE1D3] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#7785A8] rounded-full"
                              style={{ width: "44%" }}
                            ></div>
                          </div>
                        </div>

                        {/* Concept 3: Moderate */}
                        <div className="bg-[#F5F0E7]/70 rounded-xl p-3.5 border border-[#EAE1D3]/80 hover:bg-[#F5F0E7] transition-colors">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <div className="flex flex-col">
                              <span className="font-sans text-[13px] font-semibold text-[#263456] leading-tight">
                                Electrochemistry
                              </span>
                              <span className="font-sans text-[11px] text-[#68665E]">
                                Nernst Equation
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#EAE1D3] text-[#34332F] whitespace-nowrap">
                              MODERATE
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-sans text-[#68665E] mb-1">
                            <span>Estimated Recall</span>
                            <span className="font-medium text-[#263456]">
                              51%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-[#EAE1D3] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#718777] rounded-full"
                              style={{ width: "51%" }}
                            ></div>
                          </div>
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="mt-4 pt-3.5 border-t border-[#EAE1D3] flex items-center justify-between">
                        <span className="font-sans text-[11px] text-[#68665E]">
                          3 due today
                        </span>
                        <button
                          onClick={onGetStarted}
                          className="font-sans text-[12px] font-semibold text-[#263456] hover:text-[#C18A63] transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>View Revision Queue</span>
                          <span className="material-symbols-outlined text-[15px]">
                            arrow_forward
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* THREE CORE PILLARS STRIP (BALANCED HORIZONTAL WIDTH ON PC) */}
              <div className="mt-10 lg:mt-14 max-w-6xl mx-auto pt-7 pb-7 px-6 sm:px-10 rounded-2xl bg-[#EAE1D3]/70 border border-[#DCD0C0]">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-10 divide-y md:divide-y-0 md:divide-x divide-[#DCD0C0]">
                  <div className="pt-4 md:pt-0 md:pr-6 flex flex-col justify-start">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-editorial text-[22px] italic text-[#C18A63] font-semibold">
                        01
                      </span>
                      <span className="font-sans text-[11px] font-bold tracking-[0.2em] uppercase text-[#263456]">
                        Track
                      </span>
                    </div>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      Record quiz performance and confidence ratings across
                      every academic subject effortlessly.
                    </p>
                  </div>

                  <div className="pt-6 md:pt-0 md:px-6 flex flex-col justify-start">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-editorial text-[22px] italic text-[#C18A63] font-semibold">
                        02
                      </span>
                      <span className="font-sans text-[11px] font-bold tracking-[0.2em] uppercase text-[#263456]">
                        Prioritise
                      </span>
                    </div>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      Automated forgetting-risk sorting surfaces vulnerable
                      concepts before they drop below retention thresholds.
                    </p>
                  </div>

                  <div className="pt-6 md:pt-0 md:pl-6 flex flex-col justify-start">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-editorial text-[22px] italic text-[#C18A63] font-semibold">
                        03
                      </span>
                      <span className="font-sans text-[11px] font-bold tracking-[0.2em] uppercase text-[#263456]">
                        Improve
                      </span>
                    </div>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      Targeted revision sessions and delayed recall tests
                      consolidate knowledge into permanent memory.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION A: "THE SCIENCE OF RETENTION" (Interactive Recharts Curve) */}
          <section
            className="w-full py-12 lg:py-24 bg-[#FFFCF6] border-y border-[#EAE1D3] overflow-hidden max-w-full"
            id="science"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 w-full max-w-full">
              {/* Centered Compact Container for PC (Clumped like Hero section) */}
              <div className="max-w-5xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-8 items-center w-full">
                  <div className="flex flex-col items-start w-full min-w-0 max-w-md">
                    <span className="font-sans text-[11px] tracking-[0.2em] uppercase text-[#C18A63] font-semibold block mb-2 sm:mb-3">
                      The Science of Retention
                    </span>
                    <h2 className="font-editorial text-[28px] sm:text-[38px] lg:text-[44px] leading-[1.12] text-[#263456] font-normal mb-4 sm:mb-5 max-w-full break-words">
                      Your learning deserves a smarter approach.
                    </h2>
                    <p className="font-body text-[14px] sm:text-[16px] text-[#68665E] leading-relaxed mb-4 sm:mb-5 break-words">
                      Most students reread chapters they already know while
                      vulnerable concepts slip quietly into oblivion. RETAIN.AI
                      replaces intuition with cognitive modeling.
                    </p>
                    <p className="font-body text-[14px] sm:text-[16px] text-[#68665E] leading-relaxed mb-6 sm:mb-7 break-words">
                      By combining your quiz results, confidence ratings, and
                      review timestamps, the system estimates the exact decay
                      trajectory for each concept and tells you precisely when to
                      revisit it.
                    </p>

                    <div className="p-4 sm:p-5 rounded-2xl bg-[#F5F0E7] border border-[#EAE1D3] w-full max-w-full">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="font-editorial text-[32px] sm:text-[40px] leading-none text-[#263456] font-medium shrink-0">
                          +54%
                        </div>
                        <div className="text-[11px] sm:text-[12px] font-sans text-[#68665E] leading-tight min-w-0">
                          Average retention gain over standard passive reread
                          methods over 30 days.
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Interactive Recharts Spaced Retrieval Curve */}
                  <div className="w-full min-w-0 flex justify-center lg:justify-start">
                    <div className="w-full max-w-md bg-[#F5F0E7] rounded-2xl p-4 sm:p-7 border border-[#EAE1D3] shadow-sm flex flex-col gap-3 sm:gap-4 overflow-hidden">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 pb-3 sm:pb-4 border-b border-[#DCD0C0]">
                        <div className="min-w-0">
                          <h4 className="font-sans font-bold text-[14px] sm:text-[15px] text-[#263456] tracking-tight truncate">
                            Active Recall Spacing vs. Passive Decay
                          </h4>
                          <p className="font-sans text-[11px] text-[#68665E] truncate">
                            Memory preservation modeled across a 7-day post-study
                            interval
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-[10px] sm:text-[11px] font-sans shrink-0">
                          <span className="inline-flex items-center gap-1.5 text-[#C18A63] font-medium">
                            <span className="w-2.5 h-1 bg-[#C18A63] rounded-full inline-block"></span>
                            Without Spaced Drill
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[#263456] font-semibold">
                            <span className="w-2.5 h-1.5 bg-[#263456] rounded-full inline-block"></span>
                            Retain.ai Schedule
                          </span>
                        </div>
                      </div>

                      {/* Interactive AreaChart */}
                      <div className="w-full h-52 sm:h-72 max-w-full overflow-hidden">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={scienceChartData}
                            margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient
                                id="retainGrad"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="5%"
                                  stopColor="#263456"
                                  stopOpacity={0.25}
                                />
                                <stop
                                  offset="95%"
                                  stopColor="#263456"
                                  stopOpacity={0.0}
                                />
                              </linearGradient>
                              <linearGradient
                                id="passiveGrad"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="5%"
                                  stopColor="#C18A63"
                                  stopOpacity={0.2}
                                />
                                <stop
                                  offset="95%"
                                  stopColor="#C18A63"
                                  stopOpacity={0.0}
                                />
                              </linearGradient>
                            </defs>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#DCD0C0"
                              vertical={false}
                            />
                            <XAxis
                              dataKey="day"
                              stroke="#68665E"
                              tick={{ fontSize: 11 }}
                            />
                            <YAxis
                              domain={[0, 100]}
                              stroke="#68665E"
                              tick={{ fontSize: 11 }}
                              unit="%"
                            />
                            <Tooltip content={<ScienceChartTooltip />} />
                            <Area
                              type="monotone"
                              dataKey="passive"
                              stroke="#C18A63"
                              strokeWidth={2}
                              strokeDasharray="4 4"
                              fillOpacity={1}
                              fill="url(#passiveGrad)"
                            />
                            <Area
                              type="monotone"
                              dataKey="retainAI"
                              stroke="#263456"
                              strokeWidth={2.8}
                              fillOpacity={1}
                              fill="url(#retainGrad)"
                              activeDot={{
                                r: 6,
                                fill: "#263456",
                                stroke: "#FFFCF6",
                                strokeWidth: 2,
                              }}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="flex justify-between items-center px-1 sm:px-2 pt-2.5 sm:pt-3 font-sans text-[10px] sm:text-[11px] text-[#68665E] border-t border-[#DCD0C0]">
                        <span>Day 0: Learn</span>
                        <span className="text-[#263456] font-semibold text-center">
                          Day 3: Review
                        </span>
                        <span className="text-[#718777] font-semibold text-right">
                          Day 7: Retained
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION B: "HOW IT WORKS" */}
          <section
            className="w-full py-12 lg:py-24 relative bg-[#F5F0E7] overflow-hidden max-w-full"
            id="how-it-works"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 w-full max-w-full">
              {/* Centered Compact Container for PC (Clumped like Hero section) */}
              <div className="max-w-5xl mx-auto">
                <div className="max-w-2xl mb-8 sm:mb-12">
                  <span className="font-sans text-[11px] tracking-[0.2em] uppercase text-[#68665E] font-semibold block mb-2">
                    The Protocol
                  </span>
                  <h2 className="font-editorial text-[28px] sm:text-[38px] lg:text-[44px] text-[#263456] font-normal tracking-tight mb-3 break-words">
                    How It Works
                  </h2>
                  <p className="font-body text-[15px] sm:text-[16px] text-[#68665E] leading-relaxed">
                    A frictionless four-stage cycle that converts short-term
                    examination cramming into durable long-term understanding.
                  </p>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 relative">
                {/* Step 1 */}
                <div className="bg-[#FFFCF6] rounded-2xl p-4 sm:p-7 border border-[#EAE1D3] flex flex-col justify-between h-full shadow-xs hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-3 sm:mb-5">
                      <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EAE1D3] text-[#263456] flex items-center justify-center font-editorial text-[16px] sm:text-[18px] font-semibold">
                        01
                      </span>
                      <span className="material-symbols-outlined text-[#7785A8] text-[20px] sm:text-[22px]">
                        auto_stories
                      </span>
                    </div>
                    <h3 className="font-sans font-bold text-[15px] sm:text-[16px] text-[#263456] mb-1.5 sm:mb-2 tracking-tight">
                      Study
                    </h3>
                    <p className="font-body text-[13px] sm:text-[14px] text-[#68665E] leading-relaxed">
                      Learn a new concept during your lectures, textbooks, or
                      course syllabus.
                    </p>
                  </div>
                  <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-[#EAE1D3] text-[10px] sm:text-[11px] font-sans text-[#68665E] flex items-center gap-1.5 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#718777] shrink-0"></span>
                    <span className="truncate">Initial concept lecture & reading</span>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="bg-[#FFFCF6] rounded-2xl p-4 sm:p-7 border border-[#EAE1D3] flex flex-col justify-between h-full shadow-xs hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-3 sm:mb-5">
                      <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EAE1D3] text-[#263456] flex items-center justify-center font-editorial text-[16px] sm:text-[18px] font-semibold">
                        02
                      </span>
                      <span className="material-symbols-outlined text-[#7785A8] text-[20px] sm:text-[22px]">
                        stylus
                      </span>
                    </div>
                    <h3 className="font-sans font-bold text-[15px] sm:text-[16px] text-[#263456] mb-1.5 sm:mb-2 tracking-tight">
                      Test
                    </h3>
                    <p className="font-body text-[13px] sm:text-[14px] text-[#68665E] leading-relaxed">
                      Answer diagnostic questions and record your confidence
                      alongside every reply.
                    </p>
                  </div>
                  <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-[#EAE1D3] text-[10px] sm:text-[11px] font-sans text-[#68665E] flex items-center gap-1.5 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C18A63] shrink-0"></span>
                    <span className="truncate">Active diagnostic retrieval</span>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="bg-[#FFFCF6] rounded-2xl p-4 sm:p-7 border border-[#EAE1D3] flex flex-col justify-between h-full shadow-xs hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-3 sm:mb-5">
                      <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EAE1D3] text-[#263456] flex items-center justify-center font-editorial text-[16px] sm:text-[18px] font-semibold">
                        03
                      </span>
                      <span className="material-symbols-outlined text-[#7785A8] text-[20px] sm:text-[22px]">
                        sort
                      </span>
                    </div>
                    <h3 className="font-sans font-bold text-[15px] sm:text-[16px] text-[#263456] mb-1.5 sm:mb-2 tracking-tight">
                      Prioritise
                    </h3>
                    <p className="font-body text-[13px] sm:text-[14px] text-[#68665E] leading-relaxed">
                      See what needs attention in your daily queue, ranked by
                      forgetting risk.
                    </p>
                  </div>
                  <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-[#EAE1D3] text-[10px] sm:text-[11px] font-sans text-[#68665E] flex items-center gap-1.5 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C18A63] shrink-0"></span>
                    <span className="truncate">Memory half-life queue</span>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="bg-[#FFFCF6] rounded-2xl p-4 sm:p-7 border border-[#EAE1D3] flex flex-col justify-between h-full shadow-xs hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-3 sm:mb-5">
                      <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EAE1D3] text-[#263456] flex items-center justify-center font-editorial text-[16px] sm:text-[18px] font-semibold">
                        04
                      </span>
                      <span className="material-symbols-outlined text-[#7785A8] text-[20px] sm:text-[22px]">
                        verified
                      </span>
                    </div>
                    <h3 className="font-sans font-bold text-[15px] sm:text-[16px] text-[#263456] mb-1.5 sm:mb-2 tracking-tight">
                      Recall
                    </h3>
                    <p className="font-body text-[13px] sm:text-[14px] text-[#68665E] leading-relaxed">
                      Test what you remember later through quick drills to reset
                      the cognitive curve.
                    </p>
                  </div>
                  <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-[#EAE1D3] text-[10px] sm:text-[11px] font-sans text-[#68665E] flex items-center gap-1.5 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#718777] shrink-0"></span>
                    <span className="truncate">Long-term mastery checks</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

          {/* SECTION: DEDICATED DAILY REVIEW QUEUE SPOTLIGHT (WHERE DAILY REVIEW PROPERLY BELONGS) */}
          <section
            className="w-full py-12 lg:py-24 bg-[#FFFCF6] border-t border-[#EAE1D3] overflow-hidden max-w-full"
            id="daily-queue"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 w-full max-w-full">
              {/* Centered Compact Container for PC (Clumped like Hero section) */}
              <div className="max-w-5xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-8 items-center w-full">
                  {/* Left Column: Contextual Feature Explanation */}
                  <div className="flex flex-col items-start w-full min-w-0 max-w-md">
                  <div className="inline-flex items-center gap-2 mb-3">
                    <span className="w-2 h-2 rounded-full bg-[#C18A63]"></span>
                    <span className="font-sans text-[11px] tracking-[0.2em] uppercase text-[#68665E] font-semibold">
                      Automated Spacing Engine
                    </span>
                  </div>

                  <h2 className="font-editorial text-[28px] sm:text-[38px] lg:text-[44px] leading-[1.12] text-[#263456] font-normal mb-3 sm:mb-4 max-w-full break-words">
                    Your morning queue, prioritized by memory risk.
                  </h2>

                  <p className="font-body text-[14px] sm:text-[16px] text-[#68665E] leading-relaxed mb-6 break-words">
                    Instead of guessing what to study or rereading chapters at
                    random, your daily queue continuously evaluates forgetting
                    trajectories across all enrolled subjects. Every morning, it
                    surfaces only the specific concepts nearing the decay
                    threshold.
                  </p>

                  <div className="space-y-4 mb-8 w-full max-w-full">
                    <div className="flex items-start gap-3 sm:gap-3.5">
                      <div className="w-7 h-7 rounded-lg bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] flex items-center justify-center shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[17px]">
                          timeline
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-sans font-bold text-sm text-[#263456] break-words">
                          Continuous Risk Calibration
                        </h4>
                        <p className="text-xs text-[#68665E] mt-0.5 leading-relaxed break-words">
                          Every practice quiz and revision session updates your
                          concept half-life in real time.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 sm:gap-3.5">
                      <div className="w-7 h-7 rounded-lg bg-[#FAF6EF] border border-[#EAE1D3] text-[#C18A63] flex items-center justify-center shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[17px]">
                          priority_high
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-sans font-bold text-sm text-[#263456] break-words">
                          Three-Tier Urgency Triage
                        </h4>
                        <p className="text-xs text-[#68665E] mt-0.5 leading-relaxed break-words">
                          Concepts are ranked High, Medium, or Moderate priority
                          so you tackle vulnerable knowledge first.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 sm:gap-3.5">
                      <div className="w-7 h-7 rounded-lg bg-[#FAF6EF] border border-[#EAE1D3] text-[#718777] flex items-center justify-center shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[17px]">
                          play_circle
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-sans font-bold text-sm text-[#263456] break-words">
                          Direct One-Click Execution
                        </h4>
                        <p className="text-xs text-[#68665E] mt-0.5 leading-relaxed break-words">
                          Launch a 15-minute focused revision session or an
                          active recall drill straight from each card.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      onClick={onGetStarted}
                      className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#263456] text-[#FFFCF6] hover:bg-[#18233C] transition-all font-sans text-[12px] font-semibold tracking-wider uppercase shadow-sm cursor-pointer"
                    >
                      <span>Explore Your Queue</span>
                      <span className="material-symbols-outlined text-[16px] ml-1.5">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </div>

                {/* Right Column: Spacing Engine / Decay Calibration Figure */}
                <div className="w-full min-w-0 flex justify-center lg:justify-start">
                  <div className="w-full max-w-md bg-[#FFFCF6] rounded-2xl p-4 sm:p-6 shadow-[0_16px_36px_rgba(38,52,86,0.1)] border border-[#EAE1D3] transition-all hover:border-[#7785A8]/50 overflow-hidden">
                    {/* Figure Header */}
                    <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-[#EAE1D3] gap-2">
                      <div className="min-w-0">
                        <span className="font-sans text-[10px] tracking-[0.2em] font-semibold text-[#68665E] uppercase block">
                          SPACING CALIBRATION
                        </span>
                        <h3 className="font-sans font-bold text-[14px] sm:text-[15px] text-[#263456] tracking-tight truncate">
                          Adaptive Interval Engine
                        </h3>
                      </div>
                      <div className="px-2 py-1 rounded-full bg-[#EAE1D3]/50 text-[#263456] text-[10px] font-semibold tracking-wide flex items-center gap-1.5 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#718777]"></span>
                        <span>Active Calibration</span>
                      </div>
                    </div>

                    {/* Step-by-Step Spacing Interval Timeline (Responsive 2x2 grid on mobile, 4-col on tablet/desktop) */}
                    <div className="bg-[#F5F0E7]/60 rounded-xl p-3 sm:p-3.5 border border-[#EAE1D3] mb-3.5 w-full">
                      <div className="flex items-center justify-between text-[11px] font-sans text-[#68665E] mb-2 gap-2">
                        <span className="font-semibold text-[#263456] truncate">Memory Half-Life Timeline</span>
                        <span className="shrink-0 font-medium">t½ = 72 hrs</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-1.5 text-center font-sans text-[10px] w-full">
                        <div className="bg-[#FFFCF6] p-2 rounded-lg border border-[#EAE1D3] min-w-0">
                          <span className="text-[#68665E] block text-[9px] uppercase">Step 1</span>
                          <span className="font-bold text-[#263456] block">Day 0</span>
                          <span className="text-[9px] text-[#718777] font-medium block truncate">100% Learn</span>
                        </div>
                        <div className="bg-[#F8EFEA] p-2 rounded-lg border border-[#C18A63]/40 min-w-0">
                          <span className="text-[#C18A63] block text-[9px] uppercase font-bold">Step 2</span>
                          <span className="font-bold text-[#C18A63] block">Day 3</span>
                          <span className="text-[9px] text-[#C18A63] font-semibold block truncate">Decay 48%</span>
                        </div>
                        <div className="bg-[#FFFCF6] p-2 rounded-lg border border-[#EAE1D3] min-w-0">
                          <span className="text-[#68665E] block text-[9px] uppercase">Step 3</span>
                          <span className="font-bold text-[#263456] block">Day 7</span>
                          <span className="text-[9px] text-[#263456] font-medium block truncate">Recall 86%</span>
                        </div>
                        <div className="bg-[#FFFCF6] p-2 rounded-lg border border-[#EAE1D3] min-w-0">
                          <span className="text-[#68665E] block text-[9px] uppercase">Step 4</span>
                          <span className="font-bold text-[#263456] block">Day 21</span>
                          <span className="text-[9px] text-[#718777] font-semibold block truncate">Mastered</span>
                        </div>
                      </div>
                    </div>

                    {/* Three-Tier Urgency Triage Concept Feed */}
                    <div className="space-y-2.5 mb-3.5 w-full">
                      <div className="text-[10px] font-sans font-semibold text-[#68665E] uppercase tracking-wider px-0.5">
                        Live Queue Triage
                      </div>

                      {/* Tier 1: High Urgency */}
                      <div className="bg-[#FFFCF6] rounded-xl p-3 border border-[#EAE1D3] hover:border-[#C18A63]/50 transition-colors w-full">
                        <div className="flex items-center justify-between mb-1 gap-2">
                          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-[#C18A63] shrink-0"></span>
                            <span className="font-sans text-[11px] sm:text-[12px] font-semibold text-[#263456] truncate">
                              Electrodynamics & Induction
                            </span>
                          </div>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-[#F8EFEA] text-[#C18A63] border border-[#C18A63]/30 shrink-0">
                            Due Now
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-sans text-[#68665E] gap-2">
                          <span className="truncate">Prompt triggered at 48% decay threshold</span>
                          <span className="font-semibold text-[#C18A63] shrink-0">+52% gain</span>
                        </div>
                      </div>

                      {/* Tier 2: Medium Urgency */}
                      <div className="bg-[#FFFCF6] rounded-xl p-3 border border-[#EAE1D3] hover:border-[#7785A8]/50 transition-colors w-full">
                        <div className="flex items-center justify-between mb-1 gap-2">
                          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-[#7785A8] shrink-0"></span>
                            <span className="font-sans text-[11px] sm:text-[12px] font-semibold text-[#263456] truncate">
                              Recursion & Call Stacks
                            </span>
                          </div>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-[#EAE1D3] text-[#34332F] shrink-0">
                            In 18h
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-sans text-[#68665E] gap-2">
                          <span className="truncate">Scheduled for tomorrow morning review</span>
                          <span className="font-medium text-[#263456] shrink-0">62% recall</span>
                        </div>
                      </div>

                      {/* Tier 3: Consolidated */}
                      <div className="bg-[#FFFCF6] rounded-xl p-3 border border-[#EAE1D3] hover:border-[#718777]/50 transition-colors w-full">
                        <div className="flex items-center justify-between mb-1 gap-2">
                          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-[#718777] shrink-0"></span>
                            <span className="font-sans text-[11px] sm:text-[12px] font-semibold text-[#263456] truncate">
                              Thermodynamic Cycles
                            </span>
                          </div>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-[#FAF6EF] text-[#718777] border border-[#718777]/30 shrink-0">
                            In 4d
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-sans text-[#68665E] gap-2">
                          <span className="truncate">Consolidated retention interval</span>
                          <span className="font-semibold text-[#718777] shrink-0">88% stable</span>
                        </div>
                      </div>
                    </div>

                    {/* Figure Footer */}
                    <div className="pt-3 border-t border-[#EAE1D3] flex items-center justify-between text-[10px] sm:text-[11px] font-sans text-[#68665E] gap-2">
                      <span className="flex items-center gap-1.5 min-w-0 truncate">
                        <span className="material-symbols-outlined text-[15px] text-[#718777] shrink-0">
                          insights
                        </span>
                        <span className="truncate">Dynamic half-life sorting</span>
                      </span>
                      <button
                        onClick={onGetStarted}
                        className="font-semibold text-[#263456] hover:text-[#C18A63] transition-colors inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <span>Precision Spaced Recall</span>
                        <span className="material-symbols-outlined text-[14px]">
                          arrow_forward
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

          {/* SECTION C: CLOSING CALL TO ACTION (Clean Editorial - No AI Blur Blobs) */}
          <section className="w-full py-16 lg:py-24 bg-[#FFFCF6] border-t border-[#EAE1D3]">
            <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12">
              <div className="relative w-full rounded-3xl bg-[#263456] text-[#FFFCF6] p-6 sm:p-14 lg:p-16 overflow-hidden shadow-xl border border-[#34446e]">
                <div className="relative z-10 max-w-2xl flex flex-col items-start">
                  <span className="font-sans text-[11px] tracking-[0.24em] uppercase text-[#DCD0C0] font-semibold block mb-4">
                    Structured Academic Retention
                  </span>
                  <h2 className="font-editorial text-[32px] sm:text-[48px] lg:text-[54px] leading-[1.04] text-[#FFFCF6] font-normal mb-5">
                    Make every revision count.
                  </h2>
                  <p className="font-body text-[15px] sm:text-[16px] text-[#DCD0C0] leading-relaxed mb-8">
                    Start understanding your learning patterns and spend your
                    time where it matters. Stop rereading aimlessly and lock
                    every formula, theorem, and concept in memory.
                  </p>

                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      onClick={onGetStarted}
                      className="inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-[#FFFCF6] text-[#263456] hover:bg-[#F5F0E7] transition-all font-sans text-[13px] font-semibold tracking-wider uppercase shadow-md group cursor-pointer"
                    >
                      <span>Get Started</span>
                      <span className="material-symbols-outlined text-[17px] ml-2 transition-transform group-hover:translate-x-1">
                        arrow_forward
                      </span>
                    </button>
                    <button
                      onClick={() => handleNavClick("how-it-works")}
                      className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-transparent text-[#FFFCF6] border border-[#7785A8] hover:bg-[#18233C]/60 transition-colors font-sans text-[13px] font-medium tracking-wide cursor-pointer"
                    >
                      Explore Methodology
                    </button>
                  </div>

                  <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center gap-6 text-[12px] font-sans text-[#DCD0C0]">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-[#718777]">
                        check_circle
                      </span>
                      <span>Self-paced</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-[#718777]">
                        check_circle
                      </span>
                      <span>Private by design</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-[#718777]">
                        check_circle
                      </span>
                      <span>Evidence-based cognitive modeling</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* MINIMAL EDITORIAL FOOTER */}
      <footer className="w-full bg-[#F5F0E7] border-t border-[#EAE1D3] py-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 pb-8">
            <div className="max-w-md">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-6 h-6 rounded-full bg-[#263456] flex items-center justify-center text-[#FFFCF6]">
                  <span className="material-symbols-outlined text-[14px]">
                    neurology
                  </span>
                </div>
                <span className="font-sans font-bold text-[14px] text-[#263456] tracking-[0.12em]">
                  RETAIN.AI
                </span>
              </div>
              <p className="font-body text-[13px] text-[#68665E] leading-relaxed">
                A personalized learning retention system guiding academic
                revision through spaced cognitive intervals.
              </p>
            </div>
            <nav className="flex flex-wrap items-center gap-x-7 gap-y-3 font-sans text-[13px] text-[#68665E]">
              <button
                onClick={() => handleNavClick("science")}
                className="hover:text-[#263456] transition-colors cursor-pointer"
              >
                The Science
              </button>
              <button
                onClick={() => handleNavClick("how-it-works")}
                className="hover:text-[#263456] transition-colors cursor-pointer"
              >
                How It Works
              </button>
              <button
                onClick={() => handleNavClick("daily-queue")}
                className="hover:text-[#263456] transition-colors cursor-pointer"
              >
                Daily Queue
              </button>
              <button
                onClick={onLogin}
                className="hover:text-[#263456] transition-colors cursor-pointer"
              >
                Login
              </button>
              <button
                onClick={onGetStarted}
                className="text-[#263456] font-semibold transition-colors cursor-pointer"
              >
                Register
              </button>
            </nav>
          </div>
          <div className="pt-6 border-t border-[#EAE1D3] flex flex-col sm:flex-row justify-between items-center gap-4 text-[12px] font-sans text-[#68665E]">
            <p>© 2025 RETAIN.AI. All rights reserved.</p>
            <p>Crafted for sustained cognitive consolidation.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
