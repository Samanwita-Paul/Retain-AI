import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

export default function Sidebar({
  currentTab,
  setCurrentTab,
  user,
  onLogout,
  queueCount = 0,
  dailyRetention = 85,
  mobileMenuOpen = false,
  setMobileMenuOpen = () => {},
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    {
      id: "dashboard",
      path: "/dashboard",
      label: "Overview",
      icon: "dashboard",
    },
    {
      id: "curriculum",
      path: "/curriculum",
      label: "My Subjects",
      icon: "menu_book",
    },
    {
      id: "quiz",
      path: "/quiz",
      label: "Take a Quiz",
      icon: "quiz",
    },
    {
      id: "queue",
      path: "/queue",
      label: "Revision Queue",
      icon: "alarm_on",
      badge: queueCount > 0 ? `${queueCount} Due` : null,
      badgeStyle: "bg-[#C18A63]/20 text-[#C18A63]",
    },
    {
      id: "revision_session",
      path: "/revision",
      label: "Revision Session",
      icon: "psychology",
    },
    {
      id: "ai_coach",
      path: "/ai-coach",
      label: "AI Revision Coach",
      icon: "neurology",
      badge: "Coach",
      badgeStyle: "bg-[#263456]/15 text-[#263456]",
    },
    {
      id: "analytics",
      path: "/analytics",
      label: "Retention Analytics",
      icon: "query_stats",
    },
    {
      id: "recall",
      path: "/recall",
      label: "Research Insights",
      icon: "science",
    },
    ...(user?.is_admin
      ? [
          {
            id: "admin",
            path: "/admin",
            label: "Research Console",
            icon: "shield",
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-[#263456]/40 backdrop-blur-xs z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container: Fixed on Desktop, Slide-Over on Mobile */}
      <aside
        className={`fixed left-0 top-0 h-full w-72 bg-[#FFFCF6] border-r border-[#EAE1D3] z-50 flex flex-col justify-between shadow-[1px_0_6px_rgba(0,0,0,0.02)] transition-transform duration-300 ease-in-out ${
          mobileMenuOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col">
          {/* Brand Header */}
          <div className="px-5 py-5 border-b border-[#EAE1D3] flex items-center justify-between">
            <div
              onClick={() => {
                navigate("/dashboard");
                if (setCurrentTab) setCurrentTab("dashboard");
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-3 cursor-pointer select-none group"
            >
              <div className="w-9 h-9 rounded-xl bg-[#263456] flex items-center justify-center text-[#FFFCF6] shadow-sm transition-transform group-hover:scale-105">
                <span className="material-symbols-outlined text-[20px]">
                  neurology
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-sans font-bold text-[15px] tracking-[0.14em] text-[#263456]">
                  RETAIN.AI
                </span>
                <span className="font-sans text-[11px] tracking-wide text-[#68665E]">
                  Learning Platform
                </span>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-[#68665E] hover:text-[#263456] hover:bg-[#EAE1D3]/50 lg:hidden cursor-pointer"
              aria-label="Close sidebar"
            >
              <span className="material-symbols-outlined text-[20px]">
                close
              </span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1 px-3 mt-3">
            {navItems.map((item) => {
              const isActive =
                location.pathname === item.path ||
                (item.path !== "/dashboard" &&
                  location.pathname.startsWith(item.path)) ||
                currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    navigate(item.path);
                    if (setCurrentTab) setCurrentTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                    isActive
                      ? "bg-[#263456] text-white shadow-sm"
                      : "text-[#6A6863] hover:bg-[#EAE1D3]/50 hover:text-[#34332F]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`material-symbols-outlined text-[20px] ${isActive ? "text-white" : "text-[#7785A8]"}`}
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded font-semibold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : item.badgeStyle || "bg-[#EAE1D3] text-[#34332F]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer / Daily Retention Meter & Logout */}
        <div className="p-4 border-t border-[#EAE1D3] flex flex-col gap-3 bg-[#FAF6EF]/60">
          <div className="p-3 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xs">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-[#68665E]">
                Daily Retention
              </span>
              <span className="text-xs font-bold text-[#263456]">
                {dailyRetention != null ? `${dailyRetention}%` : '--'}
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#EAE1D3] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#718777] rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${Math.min(Math.max(dailyRetention || 0, 0), 100)}%`,
                }}
              ></div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#68665E] hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/40 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[17px]">
                logout
              </span>
              <span>Sign Out</span>
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
