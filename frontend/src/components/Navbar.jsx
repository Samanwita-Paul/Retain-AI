import React from 'react';
import { 
  Activity, 
  BookOpen, 
  ListOrdered, 
  Clock, 
  BarChart2, 
  ShieldCheck, 
  LogOut,
  SlidersHorizontal,
  GraduationCap
} from 'lucide-react';

export default function Navbar({ currentTab, setCurrentTab, user, onLogout }) {
  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: Activity },
    { id: 'curriculum', label: 'Curriculum', icon: BookOpen },
    { id: 'queue', label: 'Revision Queue', icon: ListOrdered },
    { id: 'recall', label: 'Delayed Recall', icon: Clock },
    { id: 'analytics', label: 'Retention Analytics', icon: BarChart2 },
    ...(user?.is_admin ? [{ id: 'admin', label: 'Research Console', icon: ShieldCheck }] : []),
  ];

  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Brand & Project Identification */}
          <div 
            onClick={() => setCurrentTab('dashboard')}
            className="flex items-center gap-3 cursor-pointer select-none"
          >
            <div className="flex items-center justify-center w-8 h-8 rounded bg-slate-900 border border-slate-700 text-sky-400 font-mono font-bold text-sm">
              R
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-sm tracking-tight text-white font-mono">
                RETAIN-AI
              </span>
              <span className="hidden sm:inline-block text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                Cognitive Decay Workbench
              </span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium transition ${
                    isActive
                      ? 'bg-slate-900 text-sky-400 border border-slate-700 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Participant Profile & Logout */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-xs font-mono">
              <span className={`w-1.5 h-1.5 rounded-full ${user?.is_admin ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
              <span className="text-slate-300 font-medium">{user?.name || 'Participant'}</span>
              <span className="text-[10px] text-slate-500 uppercase">
                [{user?.is_admin ? 'Principal Investigator' : 'Participant'}]
              </span>
            </div>

            <button
              onClick={onLogout}
              title="End Session"
              className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 border border-slate-800 hover:border-rose-900/40 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden flex items-center gap-1 overflow-x-auto py-2 border-t border-slate-800/80 no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium whitespace-nowrap transition ${
                  isActive
                    ? 'bg-slate-900 text-sky-400 border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
