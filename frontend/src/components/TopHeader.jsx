import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';

// Levenshtein distance for fuzzy typo tolerance
function levenshteinDistance(s1, s2) {
  const a = (s1 || '').toLowerCase();
  const b = (s2 || '').toLowerCase();
  const matrix = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0)
  );

  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

// Multi-tier fuzzy matching score: exact > prefix > contains > words > typo edit distance
function calculateFuzzyScore(query, item) {
  if (!query || !item) return 0;
  const q = query.trim().toLowerCase();
  if (!q) return 0;

  const title = (item.title || '').toLowerCase();
  const subtitle = (item.subtitle || '').toLowerCase();
  const tags = (item.tags || []).map((t) => t.toLowerCase()).join(' ');
  const combined = `${title} ${subtitle} ${tags}`;

  // 1. Exact match
  if (title === q) return 100;

  // 2. Title starts with query
  if (title.startsWith(q)) return 85;

  // 3. Title contains query substring
  if (title.includes(q)) return 75;

  // 4. Combined text contains query
  if (combined.includes(q)) return 60;

  // 5. Individual word prefix match or 1-2 edit distance typo
  const words = combined.split(/[\s\-_\/&,()]+/);
  for (const w of words) {
    if (w.startsWith(q)) return 55;
    if (w.length >= 3 && q.length >= 3) {
      const dist = levenshteinDistance(q, w);
      if (dist === 1) return 45;
      if (dist === 2 && q.length >= 5) return 35;
    }
  }

  // 6. Subsequence match (e.g., 'mgt' matches 'magnetic')
  let qIdx = 0;
  for (let i = 0; i < title.length && qIdx < q.length; i++) {
    if (title[i] === q[qIdx]) {
      qIdx++;
    }
  }
  if (qIdx === q.length && q.length >= 3) {
    return 30;
  }

  return 0;
}

export default function TopHeader({
  user,
  onLogout,
  searchQuery,
  setSearchQuery,
  selectedSubject,
  setSelectedSubject,
  setCurrentTab,
  setSelectedConcept,
  setSelectedRecallTest,
  queueCount = 0,
  mobileMenuOpen = false,
  setMobileMenuOpen = () => {},
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchIndex, setSearchIndex] = useState([]);

  const searchContainerRef = useRef(null);
  const notifContainerRef = useRef(null);

  // Per-login notification viewing tracking via sessionStorage
  const notifStorageKey = `retain_notif_viewed_${user?.id || user?.email || 'session'}`;
  const [hasUnreadNotif, setHasUnreadNotif] = useState(() => {
    return sessionStorage.getItem(notifStorageKey) !== 'true';
  });

  // Sync notification state if user identity changes
  useEffect(() => {
    const isViewed = sessionStorage.getItem(notifStorageKey) === 'true';
    setHasUnreadNotif(!isViewed);
  }, [user?.id, notifStorageKey]);

  // Build searchable index from curriculum subjects & core routes
  useEffect(() => {
    let mounted = true;
    const token = localStorage.getItem('retain_token');
    if (!token) return;

    api
      .getSubjects()
      .then((subjects) => {
        if (!mounted || !subjects) return;
        const index = [];

        subjects.forEach((s) => {
          // Subject entry
          index.push({
            id: `sub-${s.id}`,
            title: s.name,
            subtitle: 'Academic Curriculum Subject',
            category: 'Subject',
            type: 'subject',
            icon: 'menu_book',
            subjectName: s.name,
            tags: [s.name, 'curriculum', 'subject', 'course'],
          });

          // Concept & Quiz entries
          (s.concepts || []).forEach((c) => {
            index.push({
              id: `concept-${c.id}`,
              title: c.name,
              subtitle: `${s.name} • Concept Overview`,
              category: 'Concept',
              type: 'concept',
              icon: 'auto_stories',
              concept: c,
              subjectName: s.name,
              tags: [s.name, c.name, c.description || '', 'concept', 'study'],
            });

            index.push({
              id: `quiz-${c.id}`,
              title: `Practice: ${c.name}`,
              subtitle: `${s.name} • Active Diagnostic Drill`,
              category: 'Practice Quiz',
              type: 'quiz',
              icon: 'quiz',
              concept: c,
              subjectName: s.name,
              tags: [
                s.name,
                c.name,
                'quiz',
                'test',
                'diagnostic',
                'drill',
                'practice',
              ],
            });
          });
        });

        // App Workspace navigation quick jumps
        index.push({
          id: 'tab-queue',
          title: 'Revision Queue',
          subtitle: 'Prioritized forgetting risk triage',
          category: 'Queue',
          type: 'tab',
          tabId: 'queue',
          icon: 'alarm_on',
          tags: ['queue', 'revision', 'memory', 'forgetting', 'review', 'due'],
        });

        index.push({
          id: 'tab-analytics',
          title: 'Retention Analytics',
          subtitle: 'Longitudinal decay & calibration graphs',
          category: 'Analytics',
          type: 'tab',
          tabId: 'analytics',
          icon: 'query_stats',
          tags: ['analytics', 'retention', 'decay', 'curve', 'stats', 'progress'],
        });

        index.push({
          id: 'tab-recall',
          title: 'Delayed Recall Insights',
          subtitle: 'Empirical ground-truth verification drills',
          category: 'Research',
          type: 'tab',
          tabId: 'recall',
          icon: 'science',
          tags: ['recall', 'research', 'delayed', 'ground truth', 'insights'],
        });

        setSearchIndex(index);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  // Compute fuzzy search matches and limit up to 4 results
  useEffect(() => {
    if (!searchQuery || !searchQuery.trim()) {
      setSearchResults([]);
      setIsSearchOpen(false);
      return;
    }

    const scored = searchIndex
      .map((item) => ({
        ...item,
        score: calculateFuzzyScore(searchQuery, item),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4); // Limit up to a few results (4 max)

    setSearchResults(scored);
    setIsSearchOpen(true);
  }, [searchQuery, searchIndex]);

  // Click outside listener for search dropdown and notifications popover
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setIsSearchOpen(false);
      }
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target)
      ) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Toggle notifications & mark as viewed for this login session
  const handleToggleNotifications = () => {
    const nextState = !showNotifications;
    setShowNotifications(nextState);
    if (nextState && hasUnreadNotif) {
      setHasUnreadNotif(false);
      sessionStorage.setItem(notifStorageKey, 'true');
    }
  };

  const navigate = useNavigate();

  const handleSelectResult = (item) => {
    setIsSearchOpen(false);
    if (setSearchQuery) setSearchQuery('');

    if (item.type === 'concept') {
      if (setSelectedConcept) setSelectedConcept(item.concept);
      if (setSelectedSubject) setSelectedSubject(item.subjectName || 'All');
      if (setCurrentTab) setCurrentTab('curriculum');
      navigate('/curriculum');
    } else if (item.type === 'quiz') {
      if (setSelectedConcept) setSelectedConcept(item.concept);
      if (setCurrentTab) setCurrentTab('quiz');
      navigate('/quiz');
    } else if (item.type === 'subject') {
      if (setSelectedSubject) setSelectedSubject(item.subjectName);
      if (setCurrentTab) setCurrentTab('curriculum');
      navigate('/curriculum');
    } else if (item.type === 'tab') {
      const routes = {
        queue: '/queue',
        analytics: '/analytics',
        recall: '/recall',
        curriculum: '/curriculum',
        dashboard: '/dashboard',
      };
      if (setCurrentTab) setCurrentTab(item.tabId);
      navigate(routes[item.tabId] || `/${item.tabId}`);
    }
  };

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
      {/* Left Area: Hamburger + Breadcrumbs & Fuzzy Search Bar */}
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
          <span className="font-semibold text-[#263456]">Academic Workspace</span>
        </div>

        {/* Fuzzy Search Container with Floating Hovering Dropdown */}
        <div
          ref={searchContainerRef}
          className="relative flex items-center w-36 sm:w-56 md:w-64 lg:w-80"
        >
          <span className="material-symbols-outlined absolute left-2.5 text-[17px] text-[#6A6863] pointer-events-none">
            search
          </span>
          <input
            value={searchQuery || ''}
            onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
            onFocus={() => {
              if (searchQuery && searchQuery.trim().length > 0) {
                setIsSearchOpen(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsSearchOpen(false);
              }
            }}
            className="w-full h-8 sm:h-9 pl-8 sm:pl-9 pr-2.5 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F] text-xs placeholder:text-[#6A6863]/70 focus:outline-none focus:border-[#263456] transition-all"
            placeholder="Search concepts, quizzes..."
            type="text"
          />

          {/* Floating Fuzzy Results Dropdown (Limited up to 4 results) */}
          {isSearchOpen && (
            <div className="absolute top-full left-0 mt-1.5 w-72 sm:w-80 md:w-96 bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl shadow-xl z-50 overflow-hidden divide-y divide-[#EAE1D3]/70">
              <div className="px-3 py-1.5 bg-[#FAF6EF]/70 flex items-center justify-between text-[10px] font-sans text-[#68665E]">
                <span className="font-semibold uppercase tracking-wider text-[#263456]">
                  {searchResults.length > 0
                    ? `Results (${searchResults.length})`
                    : 'Search'}
                </span>
                <span>Press Esc to close</span>
              </div>

              {searchResults.length > 0 ? (
                <div className="py-1">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectResult(item)}
                      className="w-full text-left px-3 py-2 flex items-center justify-between gap-2.5 hover:bg-[#FAF6EF] transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-[#FAF6EF] group-hover:bg-[#FFFCF6] border border-[#EAE1D3] flex items-center justify-center text-[#263456] shrink-0">
                          <span className="material-symbols-outlined text-[16px]">
                            {item.icon}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#263456] truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#68665E] truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-[#EAE1D3]/50 text-[#68665E] group-hover:text-[#263456] shrink-0 uppercase tracking-wide">
                        {item.category}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-3.5 py-3 text-center text-xs text-[#68665E]">
                  No concepts or topics matching "{searchQuery}".
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Area: Subject Pill Filters, Notifications & User */}
      <div className="flex items-center gap-3 sm:gap-4">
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

        {/* Notifications (With Yellow Dot that disappears once viewed per login) */}
        <div ref={notifContainerRef} className="relative">
          <button
            onClick={handleToggleNotifications}
            className="relative p-2 rounded-lg text-[#6A6863] hover:bg-[#FFFCF6] hover:text-[#34332F] transition-colors cursor-pointer"
            title="Memory Notifications"
            aria-label="View notifications"
          >
            <span className="material-symbols-outlined text-[20px]">
              notifications
            </span>
            {hasUnreadNotif && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C18A63] ring-2 ring-[#F5F0E7]"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-xl p-3 z-50 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#EAE1D3]">
                <span className="font-bold text-[#263456]">Memory Notifications</span>
                <span className="text-[10px] bg-[#EAE1D3]/50 text-[#6A6863] font-semibold px-2 py-0.5 rounded">
                  Live Queue
                </span>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    if (setCurrentTab) setCurrentTab('queue');
                    navigate('/queue');
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-[#FAF6EF] hover:bg-[#F5EFE6] transition-colors border border-[#EAE1D3]/60 cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-[#C18A63]">
                      {queueCount > 0
                        ? `${queueCount} Concepts due for drill`
                        : '3 Concepts due for drill'}
                    </p>
                    <span className="material-symbols-outlined text-[15px] text-[#C18A63] opacity-0 group-hover:opacity-100 transition-opacity">
                      arrow_forward
                    </span>
                  </div>
                  <p className="text-[11px] text-[#68665E] mt-0.5">
                    Biot-Savart Law recall probability has dropped to 38%.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    if (setCurrentTab) setCurrentTab('recall');
                    navigate('/recall');
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-[#FAF6EF] hover:bg-[#F5EFE6] transition-colors border border-[#EAE1D3]/60 cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-[#263456]">
                      Ground-truth test ready
                    </p>
                    <span className="material-symbols-outlined text-[15px] text-[#263456] opacity-0 group-hover:opacity-100 transition-opacity">
                      arrow_forward
                    </span>
                  </div>
                  <p className="text-[11px] text-[#68665E] mt-0.5">
                    Delayed recall horizon reached for Definite Integration.
                  </p>
                </button>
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
