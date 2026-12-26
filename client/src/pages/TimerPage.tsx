import { AnimatePresence, motion } from 'framer-motion';
import React from 'react';
import {
  FiMaximize2,
  FiMinimize2,
  FiPause,
  FiPlay,
  FiRotateCcw,
  FiSkipForward,
  FiX,
} from 'react-icons/fi';
import { FloatingParticles } from '@/components/BlueLockEffects';
import { NumberInput } from '@/components/NumberInput';
import { ProgressRing } from '@/components/ProgressRing';
import { useSettings } from '@/context/SettingsContext';
import { useStudyData } from '@/context/StudyDataContext';
import { useTimer } from '@/context/TimerContext';
import { TimerMode } from '@/types';
import { formatClock, getStrikerForAccent, TIMER_MODE_LABELS } from '@/utils/constants';

const MODES: TimerMode[] = ['pomodoro', 'shortBreak', 'longBreak'];

const TimerPage: React.FC = () => {
  const { settings, updateSettings } = useSettings();
  const { subjects } = useStudyData();
  const activeStriker = getStrikerForAccent(settings.accentColor);
  const {
    mode,
    status,
    secondsLeft,
    totalSeconds,
    completedPomodorosInCycle,
    selectedSubjectId,
    selectedSubjectName,
    selectedTopicName,
    sessionNotes,
    lastQuote,
    isFullscreen,
    setMode,
    start,
    pause,
    resume,
    reset,
    skip,
    setSelectedSubject,
    setSelectedTopicName,
    setSessionNotes,
    setIsFullscreen,
    dismissQuote,
  } = useTimer();

  const progress = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0;
  const activeSubject = subjects.find((s) => s.id === selectedSubjectId);

  const modeAuraClass =
    mode === 'pomodoro'
      ? 'from-blue-600/20 via-cyan-500/10 to-transparent'
      : mode === 'shortBreak'
        ? 'from-emerald-500/20 via-teal-400/10 to-transparent'
        : 'from-violet-600/22 via-indigo-500/10 to-transparent';

  const modeRingColor =
    mode === 'pomodoro'
      ? 'text-accent'
      : mode === 'shortBreak'
        ? 'text-emerald-400'
        : 'text-violet-400';

  const timerBody = (
    <div className="relative z-10 flex flex-col items-center">
      {/* Animated Mode Switcher */}
      <div className="inline-flex rounded-2xl border border-blue-200/80 bg-slate-100/85 p-1 backdrop-blur-md dark:border-cyan-500/20 dark:bg-[#0D1630]/85">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`relative rounded-xl px-4 py-2 font-display text-xs font-semibold tracking-wide transition sm:text-sm ${
              mode === m
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {mode === m && (
              <motion.span
                layoutId="bl-timer-mode-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-xl bg-white shadow-sm dark:border dark:border-cyan-400/35 dark:bg-accent/30 dark:shadow-[0_0_16px_-4px_rgba(0,229,255,0.45)]"
              />
            )}
            {TIMER_MODE_LABELS[m]}
          </button>
        ))}
      </div>

      {/* Centerpiece Timer Ring with Pulse Glow */}
      <div className="relative my-8 flex items-center justify-center">
        {status === 'running' && (
          <span
            aria-hidden="true"
            className="bl-aura-pulse pointer-events-none absolute inset-0 -m-5 rounded-full bg-gradient-to-tr from-accent/25 via-cyan-400/20 to-transparent blur-2xl"
          />
        )}
        <ProgressRing
          size={isFullscreen ? 330 : 284}
          strokeWidth={12}
          progress={progress}
          colorClass={modeRingColor}
        >
          <span className="font-display text-xs font-bold tracking-[0.2em] text-accent uppercase">
            {status === 'running'
              ? 'Flow Locked In'
              : status === 'paused'
                ? 'Halftime Paused'
                : TIMER_MODE_LABELS[mode]}
          </span>
          <span className="mt-1 font-display text-5xl font-bold tracking-tight text-slate-900 sm:text-6xl dark:text-white">
            {formatClock(secondsLeft)}
          </span>
          <span className="mt-2 font-mono text-xs text-slate-500 dark:text-cyan-200/75">
            Set {completedPomodorosInCycle % settings.longBreakInterval} /{' '}
            {settings.longBreakInterval}
          </span>
        </ProgressRing>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {status === 'idle' && (
          <button type="button" onClick={start} className="apple-btn-primary px-7 py-3 text-base">
            <FiPlay className="h-4 w-4" />
            Start
          </button>
        )}
        {status === 'running' && (
          <button type="button" onClick={pause} className="apple-btn-primary px-7 py-3 text-base">
            <FiPause className="h-4 w-4" />
            Pause
          </button>
        )}
        {status === 'paused' && (
          <button type="button" onClick={resume} className="apple-btn-primary px-7 py-3 text-base">
            <FiPlay className="h-4 w-4" />
            Resume
          </button>
        )}

        <button type="button" onClick={reset} className="apple-btn-secondary py-3">
          <FiRotateCcw className="h-4 w-4" />
          Reset
        </button>
        <button type="button" onClick={skip} className="apple-btn-secondary py-3">
          <FiSkipForward className="h-4 w-4" />
          Skip
        </button>
        <button
          type="button"
          onClick={() => setIsFullscreen(!isFullscreen)}
          aria-label={isFullscreen ? 'Exit fullscreen focus mode' : 'Enter fullscreen focus mode'}
          className="apple-btn-secondary py-3"
        >
          {isFullscreen ? <FiMinimize2 className="h-4 w-4" /> : <FiMaximize2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Motivational Quote Banner */}
      <AnimatePresence>
        {lastQuote && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="mt-8 flex max-w-lg items-center justify-between gap-4 rounded-2xl border border-accent/25 bg-accent-soft px-5 py-4 text-left"
          >
            <img
              src={activeStriker.image}
              alt={activeStriker.name}
              className="h-14 w-14 shrink-0 rounded-xl border border-accent/35 bg-[#07112B] object-cover object-top"
            />
            <div className="min-w-0 flex-1">
              <span className="bl-badge mb-1.5">Goal Scored // Focus Logged</span>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                &ldquo;{lastQuote.text}&rdquo;
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-cyan-200/70">
                — {lastQuote.author}
              </p>
            </div>
            <button
              type="button"
              onClick={dismissQuote}
              aria-label="Dismiss quote"
              className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <FiX className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="bl-grid-bg fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#EEF3FC] p-6 dark:bg-[#040712]">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--tw-gradient-stops))] transition-all duration-700 ${modeAuraClass}`}
        />
        {status === 'running' && <FloatingParticles count={16} />}
        <div className="relative z-10 mb-4 text-center">
          <p className="font-display text-xs font-bold tracking-[0.2em] text-accent uppercase">
            Blue Lock Flow Mode
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-cyan-100/75">
            {selectedSubjectName} · {selectedTopicName}
          </p>
        </div>
        {timerBody}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="bl-badge mb-1.5">Blue Lock // Flow Arena</span>
          <h1 className="font-display text-2xl font-bold tracking-wide text-slate-900 uppercase dark:text-white">
            Flow State Match Clock
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Press{' '}
            <kbd className="rounded bg-slate-200 px-1.5 py-0.5 text-xs dark:bg-slate-800">
              Ctrl+Space
            </kbd>{' '}
            anytime to start or pause your focus block.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="apple-card relative flex items-center justify-center overflow-hidden p-8 lg:col-span-2">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--tw-gradient-stops))] transition-all duration-700 ${modeAuraClass}`}
          />
          {status === 'running' && <FloatingParticles count={12} />}
          {timerBody}
        </div>

        <div className="space-y-6">
          {/* Active Striker Companion */}
          <section className="bl-hero-card flex items-center gap-3.5 p-4">
            <img
              src={activeStriker.image}
              alt={activeStriker.name}
              className="h-16 w-14 shrink-0 rounded-xl border border-cyan-400/35 bg-[#050814] object-cover object-top"
            />
            <div className="min-w-0">
              <span className="font-mono text-[10px] font-semibold tracking-wider text-cyan-300 uppercase">
                {activeStriker.jersey} · {activeStriker.weapon}
              </span>
              <p className="font-display text-sm font-bold text-white uppercase">
                {activeStriker.name}
              </p>
              <p className="mt-0.5 line-clamp-2 text-xs text-blue-100/80">
                &ldquo;{activeStriker.quote}&rdquo;
              </p>
            </div>
          </section>

          {/* Session Context */}
          <section className="apple-card space-y-4 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Session Details
            </h2>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
                Subject
              </label>
              <select
                value={selectedSubjectId}
                onChange={(e) => {
                  const found = subjects.find((s) => s.id === e.target.value);
                  if (found) {
                    setSelectedSubject(found.id, found.name);
                    if (found.topics.length > 0) {
                      setSelectedTopicName(found.topics[0].title);
                    }
                  } else {
                    setSelectedSubject('', 'General Study');
                  }
                }}
                className="apple-input"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
                <option value="">General Study</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
                Topic
              </label>
              {activeSubject && activeSubject.topics.length > 0 ? (
                <select
                  value={selectedTopicName}
                  onChange={(e) => setSelectedTopicName(e.target.value)}
                  className="apple-input"
                >
                  {activeSubject.topics.map((topic) => (
                    <option key={topic.id} value={topic.title}>
                      {topic.title}
                    </option>
                  ))}
                  <option value="General Review">General Review</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={selectedTopicName}
                  onChange={(e) => setSelectedTopicName(e.target.value)}
                  placeholder="What are you studying?"
                  className="apple-input"
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
                Session Notes
              </label>
              <textarea
                rows={3}
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="Goals or takeaways for this focus block..."
                className="apple-input resize-none"
              />
            </div>
          </section>

          {/* Quick Duration Customization */}
          <section className="apple-card space-y-4 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Custom Durations (min)
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-500">Focus</label>
                <NumberInput
                  min={1}
                  max={180}
                  ariaLabel="Focus duration in minutes"
                  value={settings.pomodoroDuration}
                  onChangeValue={(v) => updateSettings({ pomodoroDuration: v })}
                  className="apple-input text-center"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Short</label>
                <NumberInput
                  min={1}
                  max={60}
                  ariaLabel="Short break duration in minutes"
                  value={settings.shortBreakDuration}
                  onChangeValue={(v) => updateSettings({ shortBreakDuration: v })}
                  className="apple-input text-center"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Long</label>
                <NumberInput
                  min={1}
                  max={90}
                  ariaLabel="Long break duration in minutes"
                  value={settings.longBreakDuration}
                  onChangeValue={(v) => updateSettings({ longBreakDuration: v })}
                  className="apple-input text-center"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between pt-1 text-sm text-slate-700 dark:text-slate-300">
              <span>Auto-switch & start breaks</span>
              <input
                type="checkbox"
                checked={settings.autoStartBreaks}
                onChange={(e) => updateSettings({ autoStartBreaks: e.target.checked })}
                className="h-4 w-4 accent-accent"
              />
            </label>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TimerPage;
