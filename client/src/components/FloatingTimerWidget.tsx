import { AnimatePresence, motion } from 'framer-motion';
import React from 'react';
import { FiMaximize2, FiPause, FiPlay, FiRotateCcw } from 'react-icons/fi';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTimer } from '@/context/TimerContext';
import { formatClock, TIMER_MODE_LABELS } from '@/utils/constants';

export const FloatingTimerWidget: React.FC = React.memo(() => {
  const location = useLocation();
  const navigate = useNavigate();
  const { mode, status, secondsLeft, totalSeconds, selectedSubjectName, toggleStartPause, reset } =
    useTimer();

  const shouldShow =
    location.pathname !== '/timer' && (status !== 'idle' || secondsLeft !== totalSeconds);
  const progress = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0;

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.aside
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.95 }}
          aria-label="Floating Pomodoro Timer"
          className="fixed right-5 bottom-5 z-40 w-72 rounded-2xl border border-accent/35 bg-white/95 p-4 shadow-soft-lg backdrop-blur-md dark:border-cyan-400/30 dark:bg-[#091128]/95"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="flex items-center gap-1.5 font-display text-[11px] font-bold tracking-wider text-accent uppercase">
                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
                {TIMER_MODE_LABELS[mode]} · Flow
              </span>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {selectedSubjectName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void import('@/pages/TimerPage');
                navigate('/timer');
              }}
              aria-label="Open full timer view"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <FiMaximize2 className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between">
            <span className="font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {formatClock(secondsLeft)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleStartPause}
                aria-label={status === 'running' ? 'Pause timer' : 'Resume timer'}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white transition hover:brightness-110"
              >
                {status === 'running' ? (
                  <FiPause className="h-4 w-4" />
                ) : (
                  <FiPlay className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={reset}
                aria-label="Reset timer"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <FiRotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
});

FloatingTimerWidget.displayName = 'FloatingTimerWidget';
