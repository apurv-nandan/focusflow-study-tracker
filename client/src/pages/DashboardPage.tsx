import { motion } from 'framer-motion';
import React, { useEffect, useMemo } from 'react';
import { FiArrowRight, FiCheckCircle, FiClock, FiPlay, FiZap } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AnimatedCounter, FloatingParticles, TiltCard } from '@/components/BlueLockEffects';
import { BlueLockEmblem } from '@/components/BlueLockEmblem';
import { LoadingState } from '@/components/StateFeedback';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useStudyData } from '@/context/StudyDataContext';
import { useTimerActions } from '@/context/TimerContext';
import {
  BLUE_LOCK_STRIKERS,
  computeStreaks,
  formatMinutesHuman,
  getBlueLockRank,
  getStrikerForAccent,
  toLocalDateKey,
} from '@/utils/constants';

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { settings, updateSettings } = useSettings();
  const { isLoading, sessions, tasks, goals } = useStudyData();
  const { startIfIdle } = useTimerActions();

  useEffect(() => {
    void import('@/pages/TimerPage');
  }, []);

  const activeStriker = useMemo(
    () => getStrikerForAccent(settings.accentColor),
    [settings.accentColor]
  );

  const stats = useMemo(() => {
    const todayKey = toLocalDateKey();
    const focusSessions = sessions.filter((s) => s.mode === 'pomodoro');
    const totalMinutes = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const todaySessions = focusSessions.filter((s) => s.date === todayKey);
    const todayMinutes = todaySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const { currentStreak } = computeStreaks(focusSessions.map((s) => s.date));

    const completedTasksToday = tasks.filter(
      (t) => t.date === todayKey && t.status === 'completed'
    ).length;

    const weeklyData = Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - idx));
      const key = toLocalDateKey(d);
      const mins = focusSessions
        .filter((s) => s.date === key)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      return {
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        minutes: mins,
        hours: Number((mins / 60).toFixed(2)),
      };
    });

    return {
      todaySessionCount: todaySessions.length,
      todayMinutes,
      totalMinutes,
      currentStreak,
      completedTasksToday,
      weeklyData,
      rank: getBlueLockRank(totalMinutes),
    };
  }, [sessions, tasks]);

  if (isLoading) return <LoadingState />;

  const handleQuickStart = () => {
    startIfIdle();
    navigate('/timer');
  };

  const dailyGoalPercent =
    goals.dailyMinutes > 0
      ? Math.min(100, Math.round((stats.todayMinutes / goals.dailyMinutes) * 100))
      : 0;

  const cards = [
    {
      label: "Today's Sessions",
      display: <AnimatedCounter value={stats.todaySessionCount} />,
      sub: `Target: ${goals.dailySessionsTarget} sessions`,
      icon: FiClock,
    },
    {
      label: "Today's Focus Time",
      display: formatMinutesHuman(stats.todayMinutes),
      sub: `${dailyGoalPercent}% of daily goal`,
      icon: FiPlay,
    },
    {
      label: 'Current Streak',
      display: (
        <>
          <AnimatedCounter value={stats.currentStreak} />{' '}
          {stats.currentStreak === 1 ? 'day' : 'days'}
        </>
      ),
      sub: 'Keep showing up daily',
      icon: FiZap,
    },
    {
      label: 'Tasks Completed',
      display: <AnimatedCounter value={stats.completedTasksToday} />,
      sub: 'Completed today',
      icon: FiCheckCircle,
    },
  ];

  return (
    <div className="space-y-7">
      {/* Blue Lock Striker Command Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="bl-hero-card p-6 sm:py-7 sm:pr-56 sm:pl-7"
      >
        <FloatingParticles count={10} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-12 h-64 w-64 rounded-full blur-3xl transition-colors duration-500"
          style={{ backgroundColor: `${activeStriker.accentHex}44` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-2 bottom-0 hidden h-[228px] w-48 overflow-hidden sm:block"
        >
          <motion.img
            key={activeStriker.id}
            src={activeStriker.image}
            alt={activeStriker.name}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 0.96, y: 0 }}
            transition={{ duration: 0.3 }}
            className="h-[255px] w-full object-contain object-top drop-shadow-[0_0_24px_rgba(0,229,255,0.45)]"
          />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <BlueLockEmblem size={50} className="bl-aura-pulse" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
                  BL Rank #{stats.rank.rankNumber}
                </span>
                <span className="font-mono text-[11px] tracking-wider text-blue-200/80 uppercase">
                  {stats.rank.stratum}
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-wide text-white uppercase sm:text-3xl">
                {user ? `${user.name}'s Ego Arena` : 'Striker Command Deck'}
              </h1>
              <p className="mt-1 text-sm text-blue-100/80">
                Partner: <span className="font-semibold text-cyan-300">{activeStriker.name}</span> ·
                &ldquo;{activeStriker.quote}&rdquo;
              </p>

              <div className="mt-3 max-w-sm">
                <div className="mb-1 flex items-center justify-between font-mono text-[11px] text-cyan-200/80">
                  <span>Total Focus: {formatMinutesHuman(stats.totalMinutes)}</span>
                  <span>
                    {stats.rank.nextRankMinutes
                      ? `Next Tier: ${formatMinutesHuman(stats.rank.nextRankMinutes)}`
                      : 'Max Egoist Rank'}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${stats.rank.progressPercent}%` }}
                    transition={{ duration: 0.75, ease: 'easeOut' }}
                    className="h-full rounded-full bg-gradient-to-r from-blue-400 to-cyan-300 shadow-[0_0_12px_rgba(0,229,255,0.6)]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleQuickStart}
              className="apple-btn-primary shrink-0 px-6 py-3 text-sm uppercase"
            >
              <FiPlay className="h-4 w-4" />
              Enter Flow Match
            </button>

            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 p-1 backdrop-blur-sm">
              {BLUE_LOCK_STRIKERS.map((s) => {
                const selected = s.id === activeStriker.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => updateSettings({ accentColor: s.accentHex })}
                    title={`Switch Striker & Aura to ${s.name}`}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      selected
                        ? 'bg-white/20 text-white shadow-[0_0_14px_-4px_rgba(0,229,255,0.45)]'
                        : 'text-blue-100/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <img
                      src={s.image}
                      alt={s.shortName}
                      className="h-5 w-5 rounded-md bg-[#050814] object-cover object-top"
                    />
                    <span className="font-display">{s.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.section>

      {/* KPI Cards with 3D Tilt & Spotlight */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06, duration: 0.28 }}
            >
              <TiltCard className="apple-card p-5">
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-display text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    {card.label}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-accent/25 bg-accent-soft text-accent shadow-[0_0_14px_-4px_rgb(var(--color-accent)/0.45)]">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="relative z-10 mt-3 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {card.display}
                </p>
                <p className="relative z-10 mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {card.sub}
                </p>
              </TiltCard>
            </motion.div>
          );
        })}
      </div>

      {/* Charts + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-5">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="apple-card p-6 lg:col-span-3"
        >
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold tracking-wide text-slate-900 uppercase dark:text-white">
                Weekly Pitch Output
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Focus minutes over the last 7 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/analytics')}
              className="inline-flex items-center gap-1 font-display text-xs font-semibold tracking-wide text-accent uppercase hover:underline"
            >
              Full Analytics <FiArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weeklyData}>
                <defs>
                  <linearGradient id="blBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00E5FF" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="rgb(var(--color-accent))" stopOpacity={0.75} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.14} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} fontSize={12} />
                <YAxis axisLine={false} tickLine={false} fontSize={12} unit="m" />
                <Tooltip
                  cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid rgba(0, 229, 255, 0.3)',
                    backgroundColor: 'rgba(6, 14, 36, 0.92)',
                    color: '#FFFFFF',
                    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
                  }}
                />
                <Bar
                  dataKey="minutes"
                  fill="url(#blBarGrad)"
                  radius={[8, 8, 2, 2]}
                  name="Focus Minutes"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24 }}
          className="apple-card p-6 lg:col-span-2"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold tracking-wide text-slate-900 uppercase dark:text-white">
              Recent Match Log
            </h2>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="inline-flex items-center gap-1 font-display text-xs font-semibold tracking-wide text-accent uppercase hover:underline"
            >
              View All <FiArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {sessions.slice(0, 5).map((ses) => (
              <div
                key={ses.id}
                className="flex items-center justify-between rounded-xl border border-blue-200/60 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-accent/40 dark:border-cyan-500/15 dark:bg-white/[0.03]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    {ses.subjectName} · {ses.topicName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {ses.date} {ses.notes ? `— ${ses.notes}` : ''}
                  </p>
                </div>
                <span className="ml-3 shrink-0 rounded-lg border border-accent/30 bg-accent-soft px-2.5 py-1 font-mono text-xs font-semibold text-accent">
                  {ses.durationMinutes}m
                </span>
              </div>
            ))}
            {sessions.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">
                No sessions yet. Start your first Pomodoro!
              </p>
            )}
          </div>
        </motion.section>
      </div>

      {/* Striker Arena Quick-Jump Squad */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28 }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold tracking-widest text-slate-600 uppercase dark:text-cyan-200/85">
            Striker Facility Modules
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {BLUE_LOCK_STRIKERS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => navigate(s.route)}
              className="text-left"
            >
              <TiltCard className="apple-card flex items-center gap-3 overflow-hidden p-4">
                <img
                  src={s.image}
                  alt={s.name}
                  loading="lazy"
                  className="h-14 w-12 shrink-0 rounded-xl border border-accent/30 bg-[#060E24] object-cover object-top"
                />
                <div className="relative z-10 min-w-0 flex-1">
                  <span
                    className="font-mono text-[10px] font-bold uppercase"
                    style={{ color: s.accentHex }}
                  >
                    {s.jersey} · {s.shortName}
                  </span>
                  <p className="truncate font-display text-sm font-bold text-slate-900 uppercase dark:text-white">
                    {s.arenaLabel}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{s.weapon}</p>
                </div>
                <FiArrowRight className="relative z-10 h-4 w-4 shrink-0 text-slate-400" />
              </TiltCard>
            </button>
          ))}
        </div>
      </motion.section>
    </div>
  );
};

export default DashboardPage;
