import React from 'react';

export default function LandingPage({ onGetStarted, onLogin }) {
  return (
    <div className="bg-[#F5F0E7] text-[#34332F] min-h-screen flex flex-col antialiased selection:bg-[#EAE1D3] selection:text-[#263456]">
      {/* HEADER & NAVIGATION */}
      <header className="fixed top-0 w-full z-50 bg-[#F5F0E7]/90 backdrop-blur-md border-b border-[#EAE1D3]/80 transition-all">
        <div className="h-20 max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between">
          <div className="flex items-center gap-3.5 group text-left cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="w-8 h-8 rounded-full bg-[#263456] flex items-center justify-center text-[#FFFCF6] shadow-sm transition-transform group-hover:scale-105">
              <span className="material-symbols-outlined text-[17px]">neurology</span>
            </div>
            <div className="flex flex-col">
              <span className="font-sans font-bold text-[15px] tracking-[0.14em] text-[#263456]">RETAIN.AI</span>
              <span className="font-sans text-[11px] tracking-wide text-[#68665E] hidden sm:block">Personalized Learning & Revision</span>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <nav className="hidden md:flex items-center gap-8 text-[13px] tracking-wide text-[#68665E] font-sans">
              <a className="hover:text-[#263456] transition-colors" href="#how-it-works">How It Works</a>
              <a className="hover:text-[#263456] transition-colors" href="#science">The Science</a>
              <button onClick={onLogin} className="hover:text-[#263456] transition-colors font-medium">Log In</button>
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
        </div>
      </header>

      <main className="w-full pt-20 flex-1">
        <div className="flex flex-col w-full">
          {/* SECTION 1: EDITORIAL HERO */}
          <section className="w-full relative pt-10 pb-6 lg:pt-16 lg:pb-12 overflow-hidden">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center w-full">
                {/* Left Column: Editorial Headline & Actions */}
                <div className="col-span-12 lg:col-span-5 flex flex-col items-start z-10 w-full min-w-0">
                  <div className="inline-flex items-center gap-2 mb-6">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C18A63]"></span>
                    <span className="font-sans text-[11px] tracking-[0.24em] text-[#68665E] font-semibold uppercase">
                      Personalised Learning & Retention
                    </span>
                  </div>

                  <h1 className="font-editorial text-[50px] sm:text-[62px] lg:text-[70px] leading-[0.98] text-[#263456] tracking-tight font-normal mb-7">
                    Remember<br />
                    <span className="italic font-light text-[#7785A8]">More.</span> Revise<br />
                    Smarter.
                  </h1>

                  <p className="font-body text-[16px] lg:text-[17px] text-[#68665E] leading-[1.65] max-w-md mb-8">
                    Know what you've learned, discover what needs attention, and make every revision count — anchored directly in your individual learning history and recall rate.
                  </p>

                  <div className="flex flex-wrap items-center gap-6 pt-1">
                    <button
                      onClick={onGetStarted}
                      className="inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-[#263456] text-[#FFFCF6] hover:bg-[#18233C] transition-all font-sans text-[13px] font-semibold tracking-wider uppercase shadow-[0_4px_16px_rgba(38,52,86,0.18)] cursor-pointer"
                    >
                      Get Started
                    </button>
                    <a
                      className="inline-flex items-center gap-2 font-sans text-[14px] text-[#263456] font-medium hover:text-[#C18A63] transition-colors group cursor-pointer"
                      href="#how-it-works"
                    >
                      <span>Discover how it works</span>
                      <span className="material-symbols-outlined text-[17px] transition-transform group-hover:translate-x-1">arrow_forward</span>
                    </a>
                  </div>

                  <div className="mt-10 pt-6 border-t border-[#EAE1D3] flex items-center gap-3 text-[#68665E]">
                    <span className="material-symbols-outlined text-[18px] text-[#718777]">history_edu</span>
                    <span className="font-sans text-[12px] tracking-wide">Calibrated to human forgetting curves & spaced repetition.</span>
                  </div>
                </div>

                {/* Right Column: Visual Architecture Photography & Layered Interactive Revision Card */}
                <div className="col-span-12 lg:col-span-7 relative w-full min-w-0">
                  <div className="relative w-full aspect-[4/3] sm:aspect-[16/11] rounded-2xl overflow-hidden shadow-[0_20px_40px_rgba(52,51,47,0.12)] border border-[#EAE1D3]">
                    <img
                      alt="University library study table with notebook, textbooks, laptop and warm morning sunlight"
                      className="w-full h-full object-cover object-center"
                      src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=1200&q=80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-tr from-[#263456]/30 via-transparent to-[#F5F0E7]/20 pointer-events-none"></div>
                    <div className="absolute top-4 left-4 backdrop-blur-md bg-[#FFFCF6]/85 border border-white/60 px-3 py-1 rounded-full text-[11px] font-sans tracking-wider text-[#263456] uppercase font-medium shadow-sm">
                      Active Study Studio
                    </div>
                  </div>

                  {/* Layered Floating Application Card */}
                  <div className="sm:absolute sm:-bottom-8 sm:-left-8 lg:-left-12 sm:w-[350px] lg:w-[370px] bg-[#FFFCF6] rounded-2xl p-5 sm:p-6 shadow-[0_22px_45px_rgba(38,52,86,0.16)] border border-[#EAE1D3] mt-5 sm:mt-0 transition-transform duration-300 hover:translate-y-[-2px]">
                    <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-[#EAE1D3]">
                      <div>
                        <span className="font-sans text-[10px] tracking-[0.2em] font-semibold text-[#68665E] uppercase block">Daily Review</span>
                        <h3 className="font-sans font-bold text-[14px] text-[#263456] tracking-tight">TODAY'S REVISION</h3>
                      </div>
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EEF3F0] text-[#718777] border border-[#718777]/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#718777] animate-pulse"></span>
                        <span className="font-sans text-[10px] font-semibold uppercase tracking-wider">Live Queue</span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {/* Concept 1 */}
                      <div className="bg-[#F5F0E7]/70 rounded-xl p-3 border border-[#EAE1D3]/80 hover:bg-[#F5F0E7] transition-colors">
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex flex-col">
                            <span className="font-sans text-[13px] font-semibold text-[#263456] leading-tight">Magnetic Field</span>
                            <span className="font-sans text-[11px] text-[#68665E]">Biot-Savart Law</span>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#F8EFEA] text-[#C18A63] border border-[#C18A63]/30 whitespace-nowrap">
                            High Priority
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-sans text-[#68665E] mb-1">
                          <span>Estimated Recall</span>
                          <span className="font-medium text-[#C18A63]">38%</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#EAE1D3] rounded-full overflow-hidden">
                          <div className="h-full bg-[#C18A63] rounded-full" style={{ width: '38%' }}></div>
                        </div>
                      </div>

                      {/* Concept 2 */}
                      <div className="bg-[#F5F0E7]/70 rounded-xl p-3 border border-[#EAE1D3]/80 hover:bg-[#F5F0E7] transition-colors">
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex flex-col">
                            <span className="font-sans text-[13px] font-semibold text-[#263456] leading-tight">Recursion</span>
                            <span className="font-sans text-[11px] text-[#68665E]">Stack Frames & Base Cases</span>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#EAE1D3] text-[#34332F] whitespace-nowrap">
                            Medium Priority
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-sans text-[#68665E] mb-1">
                          <span>Estimated Recall</span>
                          <span className="font-medium text-[#263456]">44%</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#EAE1D3] rounded-full overflow-hidden">
                          <div className="h-full bg-[#7785A8] rounded-full" style={{ width: '44%' }}></div>
                        </div>
                      </div>

                      {/* Concept 3 */}
                      <div className="bg-[#F5F0E7]/70 rounded-xl p-3 border border-[#EAE1D3]/80 hover:bg-[#F5F0E7] transition-colors">
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex flex-col">
                            <span className="font-sans text-[13px] font-semibold text-[#263456] leading-tight">Electrochemistry</span>
                            <span className="font-sans text-[11px] text-[#68665E]">Nernst Equation</span>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#EAE1D3] text-[#34332F] whitespace-nowrap">
                            Moderate
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-sans text-[#68665E] mb-1">
                          <span>Estimated Recall</span>
                          <span className="font-medium text-[#263456]">51%</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#EAE1D3] rounded-full overflow-hidden">
                          <div className="h-full bg-[#718777] rounded-full" style={{ width: '51%' }}></div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#EAE1D3] flex items-center justify-between">
                      <span className="font-sans text-[11px] text-[#68665E]">3 due today</span>
                      <button
                        onClick={onGetStarted}
                        className="font-sans text-[12px] font-semibold text-[#263456] hover:text-[#C18A63] transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        View Revision Queue →
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* BOTTOM HERO INFORMATION STRIP */}
              <div className="mt-14 lg:mt-20 pt-8 pb-8 px-6 sm:px-10 rounded-2xl bg-[#EAE1D3]/70 border border-[#DCD0C0]">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10 divide-y md:divide-y-0 md:divide-x divide-[#DCD0C0]">
                  <div className="pt-4 md:pt-0 md:pr-6 flex flex-col justify-start">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-editorial text-[22px] italic text-[#C18A63] font-semibold">01</span>
                      <span className="font-sans text-[11px] font-bold tracking-[0.2em] uppercase text-[#263456]">Track</span>
                    </div>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      Keep track of your quiz performance and confidence across every subject effortlessly.
                    </p>
                  </div>

                  <div className="pt-6 md:pt-0 md:px-6 flex flex-col justify-start">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-editorial text-[22px] italic text-[#C18A63] font-semibold">02</span>
                      <span className="font-sans text-[11px] font-bold tracking-[0.2em] uppercase text-[#263456]">Prioritise</span>
                    </div>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      Find the concepts that may need revision before memory decays below threshold.
                    </p>
                  </div>

                  <div className="pt-6 md:pt-0 md:pl-6 flex flex-col justify-start">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-editorial text-[22px] italic text-[#C18A63] font-semibold">03</span>
                      <span className="font-sans text-[11px] font-bold tracking-[0.2em] uppercase text-[#263456]">Improve</span>
                    </div>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      Check what you remember through later recall tests to lock knowledge into long-term memory.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION A: "WHAT IS RETAIN.AI?" */}
          <section className="w-full py-20 lg:py-28 bg-[#FFFCF6] border-y border-[#EAE1D3]" id="science">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center w-full">
                <div className="col-span-12 lg:col-span-5 flex flex-col items-start w-full min-w-0">
                  <span className="font-sans text-[11px] tracking-[0.2em] uppercase text-[#C18A63] font-semibold block mb-4">
                    The Science of Retention
                  </span>
                  <h2 className="font-editorial text-[38px] sm:text-[46px] leading-[1.08] text-[#263456] font-normal mb-6">
                    Your learning deserves a smarter approach.
                  </h2>
                  <p className="font-body text-[15px] sm:text-[16px] text-[#68665E] leading-relaxed mb-6">
                    Most students reread chapters they already know while vulnerable concepts slip quietly into oblivion. RETAIN.AI replaces intuition with cognitive modeling.
                  </p>
                  <p className="font-body text-[15px] sm:text-[16px] text-[#68665E] leading-relaxed mb-8">
                    By combining your quiz results, confidence ratings, and review timestamps, the system estimates the exact decay trajectory for each concept and tells you precisely when to revisit it.
                  </p>

                  <div className="p-5 rounded-xl bg-[#F5F0E7] border border-[#EAE1D3] w-full">
                    <div className="flex items-center gap-4">
                      <div className="font-editorial text-[42px] leading-none text-[#263456] font-medium">+54%</div>
                      <div className="text-[12px] font-sans text-[#68665E] leading-tight">
                        Average retention gain over standard passive reread methods over 30 days.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Retention Curve Visualization */}
                <div className="col-span-12 lg:col-span-7 w-full min-w-0">
                  <div className="w-full bg-[#F5F0E7] rounded-2xl p-6 sm:p-8 border border-[#EAE1D3] shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-[#DCD0C0]">
                      <div>
                        <h4 className="font-sans font-semibold text-[14px] text-[#263456] tracking-tight">Active Recall Spacing vs. Passive Decay</h4>
                        <p className="font-sans text-[11px] text-[#68665E]">Memory preservation modeled over a 7-day interval</p>
                      </div>
                      <div className="flex items-center gap-4 text-[11px] font-sans">
                        <span className="inline-flex items-center gap-1.5 text-[#C18A63] font-medium">
                          <span className="w-3 h-0.5 bg-[#C18A63] rounded-full inline-block"></span> Without Spaced Drill
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#263456] font-semibold">
                          <span className="w-3 h-1 bg-[#263456] rounded-full inline-block"></span> Retain.ai Schedule
                        </span>
                      </div>
                    </div>

                    <div className="relative w-full aspect-[2.2/1]">
                      <svg className="w-full h-full overflow-visible" fill="none" viewBox="0 0 520 200" xmlns="http://www.w3.org/2000/svg">
                        <line stroke="#DCD0C0" strokeDasharray="3 3" strokeWidth="1" x1="30" x2="500" y1="25" y2="25" />
                        <line stroke="#DCD0C0" strokeDasharray="3 3" strokeWidth="1" x1="30" x2="500" y1="75" y2="75" />
                        <line stroke="#DCD0C0" strokeDasharray="3 3" strokeWidth="1" x1="30" x2="500" y1="125" y2="125" />
                        <line stroke="#DCD0C0" strokeWidth="1" x1="30" x2="500" y1="175" y2="175" />

                        <text className="text-[10px] fill-[#68665E] font-sans" x="5" y="29">100%</text>
                        <text className="text-[10px] fill-[#68665E] font-sans" x="10" y="79">75%</text>
                        <text className="text-[10px] fill-[#68665E] font-sans" x="10" y="129">50%</text>
                        <text className="text-[10px] fill-[#68665E] font-sans" x="10" y="179">25%</text>

                        <path d="M 40 25 Q 140 120 280 148 T 490 162 L 490 175 L 40 175 Z" fill="#C18A63" fillOpacity="0.07" />
                        <path d="M 40 25 C 130 90, 200 135, 490 160" stroke="#C18A63" strokeDasharray="4 4" strokeLinecap="round" strokeWidth="2.2" />
                        <path d="M 40 25 C 95 65, 160 100, 210 115 L 230 35 C 330 52, 410 65, 490 68" stroke="#263456" strokeLinecap="round" strokeWidth="2.8" />

                        <circle cx="210" cy="115" fill="#C18A63" r="4.5" />
                        <circle cx="230" cy="35" fill="#263456" r="5.5" stroke="#FFFCF6" strokeWidth="2" />
                        <line stroke="#263456" strokeDasharray="2 2" strokeOpacity="0.35" strokeWidth="1" x1="230" x2="230" y1="35" y2="175" />

                        <circle cx="490" cy="68" fill="#718777" r="5" />
                        <circle cx="490" cy="160" fill="#C18A63" r="4.5" />

                        <text className="text-[10px] fill-[#263456] font-semibold font-sans" x="240" y="44">Day 3: Target Review (+56%)</text>
                        <text className="text-[10px] fill-[#718777] font-semibold font-sans" x="420" y="58">92% Retained</text>
                        <text className="text-[10px] fill-[#C18A63] font-sans" x="415" y="174">35% Residual</text>
                      </svg>
                    </div>

                    <div className="flex justify-between items-center px-4 pt-3 font-sans text-[11px] text-[#68665E] border-t border-[#DCD0C0] mt-3">
                      <span>Day 0: Initial Learn</span>
                      <span className="text-[#263456] font-semibold">Day 3: Smart Prompt</span>
                      <span>Day 7: Permanent Anchor</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION B: "HOW IT WORKS" */}
          <section className="w-full py-20 lg:py-28 relative bg-[#F5F0E7]" id="how-it-works">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
              <div className="max-w-2xl mb-16">
                <span className="font-sans text-[11px] tracking-[0.2em] uppercase text-[#68665E] font-semibold block mb-3">
                  The Protocol
                </span>
                <h2 className="font-editorial text-[38px] sm:text-[46px] text-[#263456] font-normal tracking-tight mb-4">
                  How It Works
                </h2>
                <p className="font-body text-[16px] text-[#68665E] leading-relaxed">
                  A frictionless four-stage cycle that converts short-term examination cramming into durable long-term understanding.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
                {/* Step 1 */}
                <div className="bg-[#FFFCF6] rounded-2xl p-6 sm:p-7 border border-[#EAE1D3] flex flex-col justify-between h-full shadow-sm hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className="w-9 h-9 rounded-full bg-[#EAE1D3] text-[#263456] flex items-center justify-center font-editorial text-[18px] font-semibold">
                        01
                      </span>
                      <span className="material-symbols-outlined text-[#7785A8] text-[22px]">auto_stories</span>
                    </div>
                    <h3 className="font-sans font-bold text-[16px] text-[#263456] mb-2 tracking-tight">
                      Study
                    </h3>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      Learn a new concept during your lectures, textbooks, or course syllabus.
                    </p>
                  </div>
                  <div className="mt-8 pt-4 border-t border-[#EAE1D3] text-[11px] font-sans text-[#68665E] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#718777]"></span>
                    <span>Foundational encoding</span>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="bg-[#FFFCF6] rounded-2xl p-6 sm:p-7 border border-[#EAE1D3] flex flex-col justify-between h-full shadow-sm hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className="w-9 h-9 rounded-full bg-[#EAE1D3] text-[#263456] flex items-center justify-center font-editorial text-[18px] font-semibold">
                        02
                      </span>
                      <span className="material-symbols-outlined text-[#7785A8] text-[22px]">stylus</span>
                    </div>
                    <h3 className="font-sans font-bold text-[16px] text-[#263456] mb-2 tracking-tight">
                      Test
                    </h3>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      Answer diagnostic questions and record your confidence alongside every reply.
                    </p>
                  </div>
                  <div className="mt-8 pt-4 border-t border-[#EAE1D3] text-[11px] font-sans text-[#68665E] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C18A63]"></span>
                    <span>Confidence calibration</span>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="bg-[#FFFCF6] rounded-2xl p-6 sm:p-7 border border-[#EAE1D3] flex flex-col justify-between h-full shadow-sm hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className="w-9 h-9 rounded-full bg-[#EAE1D3] text-[#263456] flex items-center justify-center font-editorial text-[18px] font-semibold">
                        03
                      </span>
                      <span className="material-symbols-outlined text-[#7785A8] text-[22px]">sort</span>
                    </div>
                    <h3 className="font-sans font-bold text-[16px] text-[#263456] mb-2 tracking-tight">
                      Prioritise
                    </h3>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      See what may need revision in your daily queue, ranked by forgetting risk.
                    </p>
                  </div>
                  <div className="mt-8 pt-4 border-t border-[#EAE1D3] text-[11px] font-sans text-[#68665E] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C18A63]"></span>
                    <span>Decay slope ranking</span>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="bg-[#FFFCF6] rounded-2xl p-6 sm:p-7 border border-[#EAE1D3] flex flex-col justify-between h-full shadow-sm hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className="w-9 h-9 rounded-full bg-[#EAE1D3] text-[#263456] flex items-center justify-center font-editorial text-[18px] font-semibold">
                        04
                      </span>
                      <span className="material-symbols-outlined text-[#7785A8] text-[22px]">verified</span>
                    </div>
                    <h3 className="font-sans font-bold text-[16px] text-[#263456] mb-2 tracking-tight">
                      Recall
                    </h3>
                    <p className="font-body text-[14px] text-[#68665E] leading-relaxed">
                      Test what you remember later through quick drills to reset the cognitive curve.
                    </p>
                  </div>
                  <div className="mt-8 pt-4 border-t border-[#EAE1D3] text-[11px] font-sans text-[#68665E] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#718777]"></span>
                    <span>Permanent anchoring</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION C: CLOSING CALL TO ACTION */}
          <section className="w-full py-16 lg:py-24 bg-[#FFFCF6] border-t border-[#EAE1D3]">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
              <div className="relative w-full rounded-3xl bg-[#263456] text-[#FFFCF6] p-8 sm:p-14 lg:p-16 overflow-hidden shadow-2xl">
                <div className="absolute -right-20 -top-20 w-96 h-96 rounded-full bg-[#7785A8]/20 blur-3xl pointer-events-none"></div>
                <div className="absolute left-1/3 -bottom-20 w-80 h-80 rounded-full bg-[#C18A63]/15 blur-3xl pointer-events-none"></div>

                <div className="relative z-10 max-w-2xl flex flex-col items-start">
                  <span className="font-sans text-[11px] tracking-[0.24em] uppercase text-[#DCD0C0] font-semibold block mb-4">
                    Structured Academic Retention
                  </span>
                  <h2 className="font-editorial text-[40px] sm:text-[52px] lg:text-[58px] leading-[1.04] text-[#FFFCF6] font-normal mb-5">
                    Make every revision count.
                  </h2>
                  <p className="font-body text-[16px] sm:text-[17px] text-[#DCD0C0] leading-relaxed mb-9">
                    Start understanding your learning patterns and spend your time where it matters. Stop rereading aimlessly and lock every formula, theorem, and concept in memory.
                  </p>

                  <div className="flex flex-wrap items-center gap-5">
                    <button
                      onClick={onGetStarted}
                      className="inline-flex items-center justify-center px-8 py-4 rounded-full bg-[#FFFCF6] text-[#263456] hover:bg-[#F5F0E7] transition-all font-sans text-[13px] font-semibold tracking-wider uppercase shadow-lg group cursor-pointer"
                    >
                      <span>Get Started</span>
                      <span className="material-symbols-outlined text-[17px] ml-2 transition-transform group-hover:translate-x-1">arrow_forward</span>
                    </button>
                    <a
                      className="inline-flex items-center justify-center px-7 py-4 rounded-full bg-transparent text-[#FFFCF6] border border-[#7785A8] hover:bg-[#18233C]/60 transition-colors font-sans text-[13px] font-medium tracking-wide cursor-pointer"
                      href="#how-it-works"
                    >
                      Explore Methodology
                    </a>
                  </div>

                  <div className="mt-8 pt-6 border-t border-white/10 flex items-center gap-6 text-[12px] font-sans text-[#DCD0C0]">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-[#718777]">check_circle</span>
                      <span>Self-paced</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-[#718777]">check_circle</span>
                      <span>Private by design</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-[#718777]">check_circle</span>
                      <span>No credit card required</span>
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
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 pb-8">
            <div className="max-w-md">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-6 h-6 rounded-full bg-[#263456] flex items-center justify-center text-[#FFFCF6]">
                  <span className="material-symbols-outlined text-[14px]">neurology</span>
                </div>
                <span className="font-sans font-bold text-[14px] text-[#263456] tracking-[0.12em]">RETAIN.AI</span>
              </div>
              <p className="font-body text-[13px] text-[#68665E] leading-relaxed">
                A personalized learning retention system guiding academic revision through spaced cognitive intervals.
              </p>
            </div>
            <nav className="flex flex-wrap items-center gap-x-7 gap-y-3 font-sans text-[13px] text-[#68665E]">
              <a className="hover:text-[#263456] transition-colors" href="#science">About</a>
              <a className="hover:text-[#263456] transition-colors" href="#how-it-works">How It Works</a>
              <button onClick={onLogin} className="hover:text-[#263456] transition-colors">Login</button>
              <button onClick={onGetStarted} className="text-[#263456] font-semibold transition-colors">Register</button>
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

