import React, { useState } from 'react';

export default function TopHeader({
  user,
  onLogout,
  searchQuery,
  setSearchQuery,
  selectedSubject,
  setSelectedSubject,
  mobileMenuOpen = false,
  setMobileMenuOpen = () => {},
}) {
  const [showNotifications, setShowNotifications] = useState(false);

  const getInitials = (name) => {
    if (!name) return 'S';
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <header className="fixed top-0 left-0 lg:left-72 right-0 h-16 bg-[#F5F0E7]/90 backdrop-blur-md border-b border-[#EAE1D3] z-40 flex items-center justify-between px-3.5 sm:px-6 transition-all duration-200">
      {/* Left Area: Hamburger + Breadcrumbs & Search */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Mobile Hamburger Toggle Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="p-1.5 -ml-1.5 rounded-lg text-[#263456] hover:bg-[#EAE1D3]/60 lg:hidden flex items-center justify-center cursor-pointer shrink-0"
          aria-label="Open navigation menu"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>

        <div className="hidden md:flex items-center gap-2 text-xs text-[#6A6863]">
          <span className="font-medium">Academic Workspace</span>
          <span className="text-[#DCD0C0]">/</span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#FFFCF6] border border-[#EAE1D3] text-xs font-semibold text-[#263456]">
            Fall Semester 2024
          </span>
        </div>

        <div className="relative flex items-center w-36 sm:w-56 md:w-64 lg:w-80">
          <span className="material-symbols-outlined absolute left-2.5 text-[17px] text-[#6A6863] pointer-events-none">
            search
          </span>
          <input
            value={searchQuery || ''}
            onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
            className="w-full h-8 sm:h-9 pl-8 sm:pl-9 pr-2.5 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F] text-xs placeholder:text-[#6A6863]/70 focus:outline-none focus:border-[#263456] transition-all"
            placeholder="Search concepts, quizzes..."
            type="text"
          />
        </div>
      </div>

      {/* Right Area: Subject Pill Filters, Notifications & User */}
      <div className="flex items-center gap-4">
        {setSelectedSubject && (
          <div className="hidden xl:flex items-center bg-[#FFFCF6] border border-[#EAE1D3] p-0.5 rounded-lg">
            {['All', 'Physics', 'Chemistry', 'CS', 'Math'].map((sub) => {
              const active = (selectedSubject || 'All') === sub;
              return (
                <button
                  key={sub}
                  onClick={() => setSelectedSubject(sub)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#263456] text-white shadow-xs'
                      : 'text-[#6A6863] hover:text-[#34332F]'
                  }`}
                >
                  {sub === 'All' ? 'All Subjects' : sub}
                </button>
              );
            })}
          </div>
        )}

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg text-[#6A6863] hover:bg-[#FFFCF6] hover:text-[#34332F] transition-colors cursor-pointer"
            title="Notifications"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C18A63]"></span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-lg p-3 z-50 text-xs">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#EAE1D3]">
                <span className="font-bold text-[#263456]">Memory Notifications</span>
                <span className="text-[10px] bg-[#EEF3F0] text-[#718777] font-semibold px-2 py-0.5 rounded">Live</span>
              </div>
              <div className="space-y-2">
                <div className="p-2 rounded bg-[#FAF6EF] text-[#34332F]">
                  <p className="font-medium text-[#C18A63]">3 Concepts due for drill</p>
                  <p className="text-[11px] text-[#68665E] mt-0.5">Biot-Savart Law recall probability has dropped to 38%.</p>
                </div>
                <div className="p-2 rounded bg-[#FAF6EF] text-[#34332F]">
                  <p className="font-medium text-[#263456]">Ground-truth test ready</p>
                  <p className="text-[11px] text-[#68665E] mt-0.5">Delayed recall horizon reached for Definite Integration.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill */}
        <div className="flex items-center gap-2 sm:gap-3 pl-2 border-l border-[#EAE1D3]">
          <div className="w-8 h-8 rounded-full bg-[#263456] text-[#FFFCF6] flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
            {getInitials(user?.name)}
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-semibold text-[#34332F] leading-none">
              {user?.name || 'Samanwita R.'}
            </span>
            <span className="text-[10px] text-[#6A6863] leading-tight mt-0.5">
              {user?.is_admin ? 'Principal Investigator' : 'Scholar Track'}
            </span>
          </div>

          <button
            onClick={onLogout}
            title="Log out"
            className="p-1.5 rounded-lg text-[#6A6863] hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/30 transition-colors ml-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

