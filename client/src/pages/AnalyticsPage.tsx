import { motion } from 'framer-motion';
import React, { useMemo, useState } from 'react';
import { FiAward, FiBookOpen, FiClock, FiTrendingUp, FiZap } from 'react-icons/fi';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LoadingState } from '@/components/StateFeedback';
import { useStudyData } from '@/context/StudyDataContext';
import {
  calculateSubjectProgress,
  computeStreaks,
  formatMinutesHuman,
  toLocalDateKey,
} from '@/utils/constants';

const PIE_PALETTE = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#06B6D4'];

type RangeFilter = 'all' | '7d' | '14d' | '30d' | '90d';

const RANGE_OPTIONS: Array<{ id: RangeFilter; label: string }> = [
  { id: 'all', label: 'All Time' },
  { id: '7d', label: '7D' },
  { id: '14d', label: '14D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
];

const AnalyticsPage: React.FC = () => {
  const { isLoading, sessions, subjects } = useStudyData();
  const [range, setRange] = useState<RangeFilter>('all');

  const analytics = useMemo(() => {
    const allFocus = sessions.filter((s) => s.mode === 'pomodoro');
    const cutoffDays =
      range === '7d'
        ? 7
        : range === '14d'
          ? 14
          : range === '30d'
            ? 30
            : range === '90d'
              ? 90
              : null;
    const cutoffDate = cutoffDays
      ? (() => {
          const d = new Date();
          d.setDate(d.getDate() - (cutoffDays - 1));
          return toLocalDateKey(d);
        })()
      : null;
    const focusSessions = cutoffDate ? allFocus.filter((s) => s.date >= cutoffDate) : allFocus;
    const minutesByDate = new Map<string, number>();
    const sessionsByDate = new Map<string, number>();
    const minutesBySubject = new Map<string, number>();

    for (const ses of focusSessions) {
      minutesByDate.set(ses.date, (minutesByDate.get(ses.date) ?? 0) + ses.durationMinutes);
      sessionsByDate.set(ses.date, (sessionsByDate.get(ses.date) ?? 0) + 1);
      const label = ses.subjectName || 'General Study';
      minutesBySubject.set(label, (minutesBySubject.get(label) ?? 0) + ses.durationMinutes);
    }

    const { currentStreak, longestStreak } = computeStreaks(focusSessions.map((s) => s.date));

    let mostStudied: { name: string; minutes: number } | null = null;
    for (const [name, minutes] of minutesBySubject.entries()) {
      if (!mostStudied || minutes > mostStudied.minutes) {
        mostStudied = { name, minutes };
      }
    }

    let totalItems = 0;
    let completedItems = 0;
    subjects.forEach((s) => {
      const p = calculateSubjectProgress(s);
      totalItems += p.total;
      completedItems += p.completed;
    });
    const completionPercent =
      totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);

    const dailyFocusHours = Array.from({ length: 14 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const key = toLocalDateKey(d);
      const mins = minutesByDate.get(key) ?? 0;
      return {
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        hours: Number((mins / 60).toFixed(2)),
      };
    });

    const weeklyFocusTime = Array.from({ length: 4 }).map((_, idx) => {
      const w = 3 - idx;
      let mins = 0;
      for (let offset = 0; offset < 7; offset += 1) {
        const d = new Date();
        d.setDate(d.getDate() - (w * 7 + offset));
        mins += minutesByDate.get(toLocalDateKey(d)) ?? 0;
      }
      return {
        week: w === 0 ? 'This Week' : `${w}w ago`,
        hours: Number((mins / 60).toFixed(2)),
      };
    });

    const monthlyTrend = Array.from({ length: 6 }).map((_, idx) => {
      const mOffset = 5 - idx;
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - mOffset);
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const mins = focusSessions
        .filter((s) => s.date.startsWith(prefix))
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      return {
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        hours: Number((mins / 60).toFixed(2)),
      };
    });

    const distribution = Array.from(minutesBySubject.entries()).map(([name, minutes], i) => ({
      name,
      value: minutes,
      color: PIE_PALETTE[i % PIE_PALETTE.length],
    }));

    // 91-day (13 weeks x 7 days) heatmap
    const heatmap = Array.from({ length: 91 }).map((_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (90 - idx));
      const key = toLocalDateKey(d);
      const mins = minutesByDate.get(key) ?? 0;
      const count = sessionsByDate.get(key) ?? 0;
      const level = mins === 0 ? 0 : mins < 30 ? 1 : mins < 60 ? 2 : mins < 120 ? 3 : 4;
      return { date: key, mins, count, level };
    });

    return {
      currentStreak,
      longestStreak,
      mostStudied,
      completionPercent,
      dailyFocusHours,
      weeklyFocusTime,
      monthlyTrend,
      distribution,
      heatmap,
    };
  }, [range, sessions, subjects]);

  if (isLoading) return <LoadingState />;

  const heatColor = (level: number) => {
    if (level === 0) return 'bg-slate-100 dark:bg-slate-800/80';
    if (level === 1) return 'bg-accent/25';
    if (level === 2) return 'bg-accent/50';
    if (level === 3) return 'bg-accent/75';
    return 'bg-accent';
  };

  return (
    <div className="space-y-6">
      <div className="bl-hero-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center rounded-full border border-cyan-400/35 bg-cyan-400/15 px-2.5 py-0.5 font-display text-[11px] font-semibold tracking-wider text-cyan-300 uppercase">
            Blue Lock // Metavision Telemetry
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-wide text-white uppercase">
            Metavision Analytics
          </h1>
          <p className="mt-1 text-sm text-blue-100/80">
            Rin Itoshi Protocol — Analyze your spatial focus patterns, Flow streaks, and weapon
            mastery.
          </p>
          <div className="mt-4 inline-flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-white/5 p-1 backdrop-blur-sm">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-lg px-3 py-1 font-display text-[11px] font-semibold tracking-wide transition ${
                  range === opt.id
                    ? 'bg-cyan-400/25 text-cyan-200 shadow-[0_0_12px_-3px_rgba(0,229,255,0.5)]'
                    : 'text-blue-100/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 self-start rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 backdrop-blur-sm sm:self-center">
          <img
            src="/images/bluelock/rin.png"
            alt="Rin Itoshi"
            className="h-14 w-14 shrink-0 rounded-xl border border-teal-400/40 bg-[#050814] object-cover object-top"
          />
          <div>
            <p className="font-display text-sm font-bold text-white uppercase">Rin Itoshi</p>
            <p className="font-mono text-[11px] text-teal-300">#10 · Puppeteer Precision</p>
          </div>
        </div>
      </div>

      {/* Top Insights */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="apple-card p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Most Studied Subject</span>
            <FiBookOpen className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-3 truncate text-xl font-semibold text-slate-900 dark:text-white">
            {analytics.mostStudied ? analytics.mostStudied.name : 'No data yet'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {analytics.mostStudied
              ? formatMinutesHuman(analytics.mostStudied.minutes)
              : 'Complete a session'}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="apple-card p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Syllabus Completion</span>
            <FiTrendingUp className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-3 text-xl font-semibold text-slate-900 dark:text-white">
            {analytics.completionPercent}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Across all tracked subjects</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="apple-card p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Current Streak</span>
            <FiZap className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-3 text-xl font-semibold text-slate-900 dark:text-white">
            {analytics.currentStreak} days
          </p>
          <p className="mt-1 text-xs text-slate-500">Active consecutive study days</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="apple-card p-5"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Longest Streak</span>
            <FiAward className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-3 text-xl font-semibold text-slate-900 dark:text-white">
            {analytics.longestStreak} days
          </p>
          <p className="mt-1 text-xs text-slate-500">Personal consistency record</p>
        </motion.div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="apple-card p-6">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Daily Focus Hours (14 Days)
          </h2>
          <p className="mb-4 text-xs text-slate-500">Hours focused per day</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.dailyFocusHours}>
                <defs>
                  <linearGradient id="blDailyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00E5FF" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="rgb(var(--color-accent))" stopOpacity={0.65} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.14} />
                <XAxis dataKey="label" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} unit="h" />
                <Tooltip
                  cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid rgba(0, 229, 255, 0.3)',
                    backgroundColor: 'rgba(6, 14, 36, 0.92)',
                    color: '#FFFFFF',
                  }}
                />
                <Bar dataKey="hours" fill="url(#blDailyGrad)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="apple-card p-6">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Weekly Focus Time
          </h2>
          <p className="mb-4 text-xs text-slate-500">Last 4 weeks total hours</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.weeklyFocusTime}>
                <defs>
                  <linearGradient id="blWeeklyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#0D9488" stopOpacity={0.7} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.14} />
                <XAxis dataKey="week" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} unit="h" />
                <Tooltip
                  cursor={{ fill: 'rgba(45, 212, 191, 0.08)' }}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid rgba(45, 212, 191, 0.3)',
                    backgroundColor: 'rgba(6, 14, 36, 0.92)',
                    color: '#FFFFFF',
                  }}
                />
                <Bar dataKey="hours" fill="url(#blWeeklyGrad)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="apple-card p-6 lg:col-span-2">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Monthly Trend
          </h2>
          <p className="mb-4 text-xs text-slate-500">6-month focus hours trajectory</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthlyTrend}>
                <defs>
                  <linearGradient id="focusArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.45} />
                    <stop offset="65%" stopColor="rgb(var(--color-accent))" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="rgb(var(--color-accent))" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.14} />
                <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} unit="h" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid rgba(0, 229, 255, 0.3)',
                    backgroundColor: 'rgba(6, 14, 36, 0.92)',
                    color: '#FFFFFF',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#00E5FF"
                  strokeWidth={3}
                  fill="url(#focusArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="apple-card p-6">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Pomodoro Distribution
          </h2>
          <p className="mb-4 text-xs text-slate-500">Minutes by subject</p>
          {analytics.distribution.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-xs text-slate-400">
              <FiClock className="mb-2 h-6 w-6" />
              No focus sessions recorded yet
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.distribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {analytics.distribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => `${val} min`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Heatmap Calendar */}
      <section className="apple-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Study Consistency Heatmap
            </h2>
            <p className="text-xs text-slate-500">Last 91 days of focus intensity</p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span key={lvl} className={`h-3 w-3 rounded-sm ${heatColor(lvl)}`} />
            ))}
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5">
            {analytics.heatmap.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.mins} min (${cell.count} sessions)`}
                className={`h-4 w-4 rounded-sm transition hover:scale-110 ${heatColor(cell.level)}`}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default AnalyticsPage;
