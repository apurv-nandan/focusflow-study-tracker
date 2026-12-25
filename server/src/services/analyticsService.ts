import { AnalyticsSummary, PomodoroSession, Subject } from '../types/index.js';
import { toLocalDateKey, toLocalMonthPrefix } from '../utils/date.js';

const SUBJECT_PALETTE = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#06B6D4'];

const computeStreaks = (focusDates: Set<string>): { current: number; longest: number } => {
  if (focusDates.size === 0) return { current: 0, longest: 0 };

  const sorted = Array.from(focusDates).sort();
  let longest = 1;
  let streak = 1;

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00`);
    const curr = new Date(`${sorted[i]}T00:00:00`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      streak += 1;
      longest = Math.max(longest, streak);
    } else if (diffDays > 1) {
      streak = 1;
    }
  }

  let current = 0;
  const cursor = new Date();
  const todayKey = toLocalDateKey(cursor);
  if (!focusDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (focusDates.has(toLocalDateKey(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { current, longest };
};

export const buildAnalyticsSummary = (
  sessions: PomodoroSession[],
  subjects: Subject[]
): AnalyticsSummary => {
  const focusSessions = sessions.filter((s) => s.mode === 'pomodoro');
  const totalFocusMinutes = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const minutesByDate = new Map<string, number>();
  const sessionsByDate = new Map<string, number>();
  const minutesBySubject = new Map<string, number>();

  for (const s of focusSessions) {
    minutesByDate.set(s.date, (minutesByDate.get(s.date) ?? 0) + s.durationMinutes);
    sessionsByDate.set(s.date, (sessionsByDate.get(s.date) ?? 0) + 1);
    const subjectLabel = s.subjectName || 'General Study';
    minutesBySubject.set(
      subjectLabel,
      (minutesBySubject.get(subjectLabel) ?? 0) + s.durationMinutes
    );
  }

  const { current: currentStreak, longest: longestStreak } = computeStreaks(
    new Set(minutesByDate.keys())
  );

  let mostStudiedSubject: AnalyticsSummary['mostStudiedSubject'] = null;
  for (const [name, minutes] of minutesBySubject.entries()) {
    if (!mostStudiedSubject || minutes > mostStudiedSubject.minutes) {
      mostStudiedSubject = { name, minutes };
    }
  }

  const dailyFocusHours: AnalyticsSummary['dailyFocusHours'] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    const mins = minutesByDate.get(key) ?? 0;
    dailyFocusHours.push({
      date: key,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      minutes: mins,
      hours: Number((mins / 60).toFixed(2)),
    });
  }

  const weeklyFocusTime: AnalyticsSummary['weeklyFocusTime'] = [];
  for (let w = 3; w >= 0; w -= 1) {
    let mins = 0;
    let count = 0;
    for (let dOffset = 0; dOffset < 7; dOffset += 1) {
      const d = new Date();
      d.setDate(d.getDate() - (w * 7 + dOffset));
      const key = toLocalDateKey(d);
      mins += minutesByDate.get(key) ?? 0;
      count += sessionsByDate.get(key) ?? 0;
    }
    weeklyFocusTime.push({
      week: w === 0 ? 'This Week' : `${w}w ago`,
      hours: Number((mins / 60).toFixed(2)),
      sessions: count,
    });
  }

  const monthlyTrend: AnalyticsSummary['monthlyTrend'] = [];
  for (let m = 5; m >= 0; m -= 1) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - m);
    const monthPrefix = toLocalMonthPrefix(d);
    let mins = 0;
    let count = 0;
    for (const s of focusSessions) {
      if (s.date.startsWith(monthPrefix)) {
        mins += s.durationMinutes;
        count += 1;
      }
    }
    monthlyTrend.push({
      month: d.toLocaleDateString('en-US', { month: 'short' }),
      hours: Number((mins / 60).toFixed(2)),
      sessions: count,
    });
  }

  const pomodoroDistribution = Array.from(minutesBySubject.entries()).map(
    ([name, value], index) => ({
      name,
      value,
      color: SUBJECT_PALETTE[index % SUBJECT_PALETTE.length],
    })
  );

  const heatmap: AnalyticsSummary['heatmap'] = [];
  for (let i = 89; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    const count = sessionsByDate.get(key) ?? 0;
    const mins = minutesByDate.get(key) ?? 0;
    const level: 0 | 1 | 2 | 3 | 4 =
      mins === 0 ? 0 : mins < 30 ? 1 : mins < 60 ? 2 : mins < 120 ? 3 : 4;
    heatmap.push({ date: key, count, minutes: mins, level });
  }

  let totalItems = 0;
  let completedItems = 0;
  for (const subject of subjects) {
    for (const topic of subject.topics) {
      if (topic.subtopics.length > 0) {
        totalItems += topic.subtopics.length;
        completedItems += topic.subtopics.filter((st) => st.completed).length;
      } else {
        totalItems += 1;
        completedItems += topic.completed ? 1 : 0;
      }
    }
  }

  const syllabusCompletionPercent =
    totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);

  return {
    totalFocusMinutes,
    totalSessions: focusSessions.length,
    currentStreak,
    longestStreak,
    mostStudiedSubject,
    syllabusCompletionPercent,
    dailyFocusHours,
    weeklyFocusTime,
    monthlyTrend,
    pomodoroDistribution,
    heatmap,
  };
};
