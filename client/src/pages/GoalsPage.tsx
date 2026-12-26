import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FiAward, FiCheckCircle, FiTarget } from 'react-icons/fi';
import { ProgressRing } from '@/components/ProgressRing';
import { LoadingState } from '@/components/StateFeedback';
import { useStudyData } from '@/context/StudyDataContext';
import { formatMinutesHuman, toLocalDateKey } from '@/utils/constants';

const GoalsPage: React.FC = () => {
  const { isLoading, sessions, goals, saveGoals } = useStudyData();
  const [dailyMinutes, setDailyMinutes] = useState(goals.dailyMinutes);
  const [weeklyMinutes, setWeeklyMinutes] = useState(goals.weeklyMinutes);
  const [monthlyMinutes, setMonthlyMinutes] = useState(goals.monthlyMinutes);
  const [dailySessionsTarget, setDailySessionsTarget] = useState(goals.dailySessionsTarget);
  const [savedToast, setSavedToast] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setDailyMinutes(goals.dailyMinutes);
    setWeeklyMinutes(goals.weeklyMinutes);
    setMonthlyMinutes(goals.monthlyMinutes);
    setDailySessionsTarget(goals.dailySessionsTarget);
  }, [goals]);

  const progress = useMemo(() => {
    const focusSessions = sessions.filter((s) => s.mode === 'pomodoro');
    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const todayMins = focusSessions
      .filter((s) => s.date === todayKey)
      .reduce((acc, s) => acc + s.durationMinutes, 0);

    const weeklyMins = focusSessions
      .filter((s) => new Date(`${s.date}T00:00:00`) >= weekStart)
      .reduce((acc, s) => acc + s.durationMinutes, 0);

    const monthlyMins = focusSessions
      .filter((s) => s.date.startsWith(monthPrefix))
      .reduce((acc, s) => acc + s.durationMinutes, 0);

    const pct = (val: number, target: number) =>
      target <= 0 ? 0 : Math.min(100, Math.round((val / target) * 100));

    return {
      todayMins,
      weeklyMins,
      monthlyMins,
      dailyPercent: pct(todayMins, goals.dailyMinutes),
      weeklyPercent: pct(weeklyMins, goals.weeklyMinutes),
      monthlyPercent: pct(monthlyMins, goals.monthlyMinutes),
    };
  }, [goals.dailyMinutes, goals.monthlyMinutes, goals.weeklyMinutes, sessions]);

  if (isLoading) return <LoadingState />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveGoals({
      ...goals,
      dailyMinutes: Math.max(15, Number(dailyMinutes)),
      weeklyMinutes: Math.max(30, Number(weeklyMinutes)),
      monthlyMinutes: Math.max(60, Number(monthlyMinutes)),
      dailySessionsTarget: Math.max(1, Number(dailySessionsTarget)),
    });
    setSavedToast(true);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setSavedToast(false), 2200);
  };

  const rings = [
    {
      title: 'Daily Goal',
      current: progress.todayMins,
      target: goals.dailyMinutes,
      percent: progress.dailyPercent,
      color: 'text-accent',
    },
    {
      title: 'Weekly Goal',
      current: progress.weeklyMins,
      target: goals.weeklyMinutes,
      percent: progress.weeklyPercent,
      color: 'text-emerald-500',
    },
    {
      title: 'Monthly Goal',
      current: progress.monthlyMins,
      target: goals.monthlyMinutes,
      percent: progress.monthlyPercent,
      color: 'text-violet-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="bl-badge mb-1.5">Blue Lock // Egoist Targets</span>
          <h1 className="font-display text-2xl font-bold tracking-wide text-slate-900 uppercase dark:text-white">
            Egoist Study Goals
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Lock in daily, weekly, and monthly targets to climb the Blue Lock rankings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="apple-card flex items-center gap-2.5 px-3.5 py-2">
            <img
              src="/images/bluelock/nagi.png"
              alt="Seishiro Nagi"
              className="h-9 w-9 shrink-0 rounded-xl border border-violet-400/40 bg-[#07112B] object-cover object-top"
            />
            <div>
              <p className="font-display text-xs font-bold text-slate-900 uppercase dark:text-white">
                Seishiro Nagi
              </p>
              <p className="font-mono text-[10px] text-violet-500 dark:text-violet-300">
                #11 · Effortless Trap
              </p>
            </div>
          </div>
          {progress.dailyPercent >= 100 && (
            <button
              type="button"
              onClick={() => void confetti({ particleCount: 90, spread: 70, origin: { y: 0.65 } })}
              className="apple-btn-primary"
            >
              <FiAward className="h-4 w-4" />
              Daily Goal Achieved!
            </button>
          )}
        </div>
      </div>

      {/* Progress Rings */}
      <div className="grid gap-6 md:grid-cols-3">
        {rings.map((ring, idx) => {
          const achieved = ring.percent >= 100;
          return (
            <motion.div
              key={ring.title}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.08 }}
              className="apple-card flex flex-col items-center p-6 text-center"
            >
              <ProgressRing
                size={156}
                strokeWidth={12}
                progress={ring.percent}
                colorClass={ring.color}
              >
                <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {ring.percent}%
                </span>
                <span className="text-xs text-slate-500">{formatMinutesHuman(ring.current)}</span>
              </ProgressRing>

              <h2 className="mt-4 flex items-center gap-1.5 text-base font-semibold text-slate-900 dark:text-white">
                {ring.title}
                {achieved && <FiCheckCircle className="h-4 w-4 text-emerald-500" />}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Target: {formatMinutesHuman(ring.target)}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Update Targets Form */}
      <form onSubmit={handleSave} className="apple-card space-y-5 p-6">
        <div className="flex items-center gap-2">
          <FiTarget className="h-5 w-5 text-accent" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Customize Goal Targets
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Daily Focus (minutes)
            </label>
            <input
              type="number"
              min={15}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value))}
              className="apple-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Weekly Focus (minutes)
            </label>
            <input
              type="number"
              min={30}
              value={weeklyMinutes}
              onChange={(e) => setWeeklyMinutes(Number(e.target.value))}
              className="apple-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Monthly Focus (minutes)
            </label>
            <input
              type="number"
              min={60}
              value={monthlyMinutes}
              onChange={(e) => setMonthlyMinutes(Number(e.target.value))}
              className="apple-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Daily Sessions Target
            </label>
            <input
              type="number"
              min={1}
              value={dailySessionsTarget}
              onChange={(e) => setDailySessionsTarget(Number(e.target.value))}
              className="apple-input"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button type="submit" className="apple-btn-primary">
            Save Goals
          </button>
          {savedToast && (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Goals updated!
            </span>
          )}
        </div>
      </form>
    </div>
  );
};

export default GoalsPage;
