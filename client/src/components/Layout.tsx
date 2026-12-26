import { AnimatePresence, motion } from 'framer-motion';
import React, { useMemo, useState } from 'react';
import {
  FiBarChart2,
  FiBookOpen,
  FiCalendar,
  FiClock,
  FiFileText,
  FiHeadphones,
  FiHome,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiSearch,
  FiSettings,
  FiShield,
  FiSun,
  FiTarget,
  FiVolume2,
  FiX,
  FiZap,
} from 'react-icons/fi';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FloatingParticles, PageTransition } from '@/components/BlueLockEffects';
import { BlueLockEmblem } from '@/components/BlueLockEmblem';
import { FloatingTimerWidget } from '@/components/FloatingTimerWidget';
import { SearchModal } from '@/components/SearchModal';
import { useAmbientSound } from '@/context/AmbientSoundContext';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useStudyData } from '@/context/StudyDataContext';
import { useTimerActions } from '@/context/TimerContext';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { formatMinutesHuman, getBlueLockRank, getStrikerForAccent } from '@/utils/constants';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: FiHome },
  { to: '/timer', label: 'Pomodoro', icon: FiClock },
  { to: '/syllabus', label: 'Syllabus', icon: FiBookOpen },
  { to: '/planner', label: 'Study Planner', icon: FiCalendar },
  { to: '/history', label: 'History', icon: FiClock },
  { to: '/analytics', label: 'Analytics', icon: FiBarChart2 },
  { to: '/sounds', label: 'Ambient Sounds', icon: FiHeadphones },
  { to: '/notes', label: 'Notes', icon: FiFileText },
  { to: '/goals', label: 'Goals', icon: FiTarget },
  { to: '/settings', label: 'Settings', icon: FiSettings },
];

const MOBILE_BOTTOM_NAV = [
  { to: '/', label: 'Home', icon: FiHome },
  { to: '/timer', label: 'Flow', icon: FiClock },
  { to: '/syllabus', label: 'Syllabus', icon: FiBookOpen },
  { to: '/planner', label: 'Plan', icon: FiCalendar },
  { to: '/analytics', label: 'Stats', icon: FiBarChart2 },
];

export const Layout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { settings, resolvedTheme, updateSettings } = useSettings();
  const { sessions, backendOnline } = useStudyData();
  const { toggleStartPause, isFullscreen, setIsFullscreen } = useTimerActions();
  const { isPlaying, togglePlay } = useAmbientSound();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const activeStriker = useMemo(
    () => getStrikerForAccent(settings.accentColor),
    [settings.accentColor]
  );

  const totalFocusMinutes = useMemo(
    () =>
      sessions.filter((s) => s.mode === 'pomodoro').reduce((acc, s) => acc + s.durationMinutes, 0),
    [sessions]
  );
  const rankInfo = useMemo(() => getBlueLockRank(totalFocusMinutes), [totalFocusMinutes]);

  useKeyboardShortcuts({
    onToggleTimer: toggleStartPause,
    onNewTask: () => navigate('/planner?new=1'),
    onOpenSearch: () => setSearchOpen(true),
    onEscape: () => {
      setSearchOpen(false);
      setMobileMenuOpen(false);
      if (isFullscreen) setIsFullscreen(false);
    },
  });

  const toggleThemeQuick = () => {
    updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between gap-4 p-4">
      <div>
        <div className="mb-5 flex items-center gap-3 px-2 pt-1">
          <BlueLockEmblem size={38} />
          <div>
            <p className="font-display text-base font-bold tracking-wider text-slate-900 uppercase dark:text-white">
              BLUE LOCK
            </p>
            <p className="font-mono text-[10px] tracking-widest text-accent uppercase">
              FocusFlow Arena
            </p>
          </div>
        </div>

        <nav aria-label="Main navigation" className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const isActive = to === '/' ? location.pathname === '/' : location.pathname === to;
            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-accent'
                    : 'text-slate-600 hover:bg-blue-50/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="bl-active-sidebar-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-xl border border-accent/30 bg-accent-soft shadow-[0_0_16px_-6px_rgb(var(--color-accent)/0.45)]"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            );
          })}
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border border-accent/30 bg-accent-soft text-accent'
                    : 'text-slate-600 hover:bg-blue-50/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100'
                }`
              }
            >
              <FiShield className="h-4 w-4 shrink-0" />
              <span>Admin Console</span>
            </NavLink>
          )}
        </nav>
      </div>

      <div className="space-y-3">
        {user && (
          <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/90 to-white/95 p-3.5 backdrop-blur-md dark:border-cyan-500/25 dark:from-[#0C193A]/90 dark:to-[#070E22]/90">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-accent/40 bg-[#07112B] shadow-[0_0_12px_-4px_rgb(var(--color-accent)/0.6)]">
                  <img
                    src={activeStriker.image}
                    alt={activeStriker.name}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {user.name}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    @{user.loginId}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg border border-accent/35 bg-accent-soft px-2 py-0.5 font-display text-[11px] font-bold tracking-wider text-accent">
                BL #{rankInfo.rankNumber}
              </span>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-500 dark:text-cyan-200/75">
              <span className="flex items-center gap-1 truncate font-medium">
                <FiZap className="h-3 w-3 text-accent" />
                {rankInfo.title}
              </span>
              <span className="font-mono">{formatMinutesHuman(totalFocusMinutes)}</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${rankInfo.progressPercent}%` }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-accent to-cyan-400 shadow-[0_0_10px_rgba(0,229,255,0.5)]"
              />
            </div>

            {user.role === 'admin' && (
              <div className="mt-2">
                <span className="inline-block rounded-md bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent uppercase">
                  Facility Admin
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-accent/40 hover:bg-blue-50/70 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <FiLogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs text-slate-500 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/45 dark:text-slate-400">
          <p className="font-display text-[11px] font-semibold tracking-wider text-slate-700 uppercase dark:text-cyan-200/90">
            Shortcuts
          </p>
          <div className="mt-2 space-y-1">
            <div className="flex justify-between">
              <span>Start / Pause</span>
              <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] shadow-sm dark:bg-slate-900">
                Ctrl+Space
              </kbd>
            </div>
            <div className="flex justify-between">
              <span>New Task</span>
              <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] shadow-sm dark:bg-slate-900">
                Ctrl+N
              </kbd>
            </div>
            <div className="flex justify-between">
              <span>Quick Search</span>
              <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] shadow-sm dark:bg-slate-900">
                Ctrl+K
              </kbd>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bl-grid-bg relative flex min-h-screen bg-[#EEF3FC] text-slate-900 dark:bg-[#040712] dark:text-slate-100">
      {/* Subtle Ambient Floating Particles */}
      <FloatingParticles count={10} className="fixed opacity-65" />

      {/* Desktop Floating Glass Sidebar */}
      <aside className="relative z-20 hidden w-[272px] shrink-0 p-3 lg:block">
        <div className="bl-glass-nav sticky top-3 h-[calc(100vh-1.5rem)] overflow-y-auto rounded-3xl">
          {SidebarContent}
        </div>
      </aside>

      {/* Mobile Slide Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="h-full w-72 overflow-y-auto border-r border-cyan-500/20 bg-white/95 shadow-2xl backdrop-blur-xl dark:bg-[#060C1E]/95"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end px-4 pt-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <FiX className="h-5 w-5" />
                </button>
              </div>
              {SidebarContent}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Floating Glass Top Navbar */}
        <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
          <div className="bl-glass-nav flex h-14 items-center justify-between gap-2 rounded-2xl px-3 sm:px-5">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="shrink-0 rounded-xl p-2 text-slate-600 transition hover:bg-blue-100/60 lg:hidden dark:text-slate-300 dark:hover:bg-white/10"
              >
                <FiMenu className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-blue-200/80 bg-white/80 px-3 py-1.5 text-sm text-slate-400 shadow-sm transition hover:border-accent/50 sm:w-72 sm:flex-none sm:gap-2.5 dark:border-cyan-500/20 dark:bg-[#0A132C]/80 dark:hover:border-cyan-400/50"
              >
                <FiSearch className="h-4 w-4 shrink-0 text-accent" />
                <span className="min-w-0 flex-1 truncate text-left text-xs sm:text-sm">
                  Search drills, notes, syllabus...
                </span>
                <kbd className="hidden rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline dark:bg-slate-800 dark:text-slate-400">
                  Ctrl K
                </kbd>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <span className="hidden items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-accent uppercase md:inline-flex">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    backendOnline ? 'animate-pulse bg-cyan-400' : 'bg-amber-400'
                  }`}
                />
                {backendOnline ? 'Blue Lock Sync Live' : 'Offline Solo Mode'}
              </span>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Mute ambient sound' : 'Play ambient sound'}
                title={isPlaying ? 'Ambient sound playing' : 'Play ambient sound'}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  isPlaying
                    ? 'border-accent/40 bg-accent-soft text-accent shadow-[0_0_16px_-6px_rgb(var(--color-accent)/0.55)]'
                    : 'border-blue-200/80 bg-white/80 text-slate-600 hover:border-accent/40 dark:border-cyan-500/20 dark:bg-[#0A132C]/80 dark:text-slate-300'
                }`}
              >
                <FiVolume2 className="h-4 w-4" />
                <span className="hidden sm:inline">{isPlaying ? 'Sound On' : 'Ambient'}</span>
              </button>

              <button
                type="button"
                onClick={toggleThemeQuick}
                aria-label="Toggle color theme"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200/80 bg-white/80 text-slate-600 transition hover:border-accent/40 dark:border-cyan-500/20 dark:bg-[#0A132C]/80 dark:text-slate-300"
              >
                {resolvedTheme === 'dark' ? (
                  <FiSun className="h-4 w-4" />
                ) : (
                  <FiMoon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 sm:pt-7 lg:pb-10">
          <PageTransition routeKey={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>

      {/* Animated Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="bl-glass-nav fixed right-3 bottom-3 left-3 z-40 flex items-center justify-around rounded-2xl px-2 py-1.5 lg:hidden"
      >
        {MOBILE_BOTTOM_NAV.map(({ to, label, icon: Icon }) => {
          const isActive = to === '/' ? location.pathname === '/' : location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition ${
                isActive ? 'text-accent' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="bl-mobile-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-xl border border-accent/30 bg-accent-soft"
                />
              )}
              <Icon className="h-4 w-4" />
              <span className="font-display tracking-wide">{label}</span>
            </NavLink>
          );
        })}
      </nav>

      <FloatingTimerWidget />
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};
