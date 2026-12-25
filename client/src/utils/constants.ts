import { AmbientSoundId, Subject, TimerMode, UserSettings } from '@/types';

export const ACCENT_COLORS = [
  { name: 'Ocean Blue', hex: '#3B82F6', rgb: '59 130 246' },
  { name: 'Indigo', hex: '#6366F1', rgb: '99 102 241' },
  { name: 'Emerald', hex: '#10B981', rgb: '16 185 129' },
  { name: 'Violet', hex: '#8B5CF6', rgb: '139 92 246' },
  { name: 'Rose', hex: '#F43F5E', rgb: '244 63 94' },
  { name: 'Amber', hex: '#F59E0B', rgb: '245 158 11' },
  { name: 'Teal', hex: '#14B8A6', rgb: '20 184 166' },
] as const;

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  accentColor: '#3B82F6',
  pomodoroDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  longBreakInterval: 4,
  notificationsEnabled: true,
  autoStartBreaks: false,
  autoStartPomodoros: false,
  soundEnabled: true,
  selectedSound: 'rain',
  soundVolume: 0.45,
  soundLoop: true,
};

export interface AmbientSoundMeta {
  id: AmbientSoundId;
  name: string;
  description: string;
  emoji: string;
}

export const AMBIENT_SOUNDS: AmbientSoundMeta[] = [
  { id: 'rain', name: 'Rain', description: 'Soft steady rainfall', emoji: '🌧️' },
  { id: 'forest', name: 'Forest', description: 'Breeze through leaves & birds', emoji: '🌲' },
  { id: 'cafe', name: 'Cafe', description: 'Warm coffee shop murmur', emoji: '☕' },
  { id: 'whiteNoise', name: 'White Noise', description: 'Balanced focus static', emoji: '〰️' },
  { id: 'ocean', name: 'Ocean', description: 'Gentle rolling waves', emoji: '🌊' },
  { id: 'fireplace', name: 'Fireplace', description: 'Cozy hearth crackle', emoji: '🔥' },
  {
    id: 'keyboard',
    name: 'Keyboard Sounds',
    description: 'Soft mechanical typing rhythm',
    emoji: '⌨️',
  },
];

export const TIMER_MODE_LABELS: Record<TimerMode, string> = {
  pomodoro: 'Pomodoro',
  shortBreak: 'Short Break',
  longBreak: 'Long Break',
};

export const MOTIVATIONAL_QUOTES: Array<{ text: string; author: string }> = [
  {
    text: 'Deep focus is a superpower. Every uninterrupted block compounds your mastery.',
    author: 'FocusFlow',
  },
  {
    text: 'Success is the sum of small efforts, repeated day in and day out.',
    author: 'Robert Collier',
  },
  {
    text: 'It is not that I am so smart, it is just that I stay with problems longer.',
    author: 'Albert Einstein',
  },
  {
    text: 'Discipline is choosing between what you want now and what you want most.',
    author: 'Abraham Lincoln',
  },
  {
    text: 'The secret of getting ahead is getting started.',
    author: 'Mark Twain',
  },
  {
    text: 'Simplicity is about subtracting the obvious and adding the meaningful.',
    author: 'John Maeda',
  },
  {
    text: 'Focus on being productive instead of busy.',
    author: 'Tim Ferriss',
  },
];

export const getRandomQuote = (): { text: string; author: string } => {
  return MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
};

export const toLocalDateKey = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatClock = (totalSeconds: number): string => {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const formatMinutesHuman = (minutes: number): string => {
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
};

export const hexToRgbTuple = (hex: string): string => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '59 130 246';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '59 130 246';
  return `${r} ${g} ${b}`;
};

export const calculateSubjectProgress = (
  subject: Subject
): { completed: number; total: number; percent: number } => {
  let total = 0;
  let completed = 0;

  for (const topic of subject.topics) {
    if (topic.subtopics.length > 0) {
      total += topic.subtopics.length;
      completed += topic.subtopics.filter((st) => st.completed).length;
    } else {
      total += 1;
      completed += topic.completed ? 1 : 0;
    }
  }

  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
};

export const computeStreaks = (
  dates: string[]
): { currentStreak: number; longestStreak: number } => {
  const uniqueDates = Array.from(new Set(dates)).sort();
  if (uniqueDates.length === 0) return { currentStreak: 0, longestStreak: 0 };

  let longestStreak = 1;
  let streak = 1;

  for (let i = 1; i < uniqueDates.length; i += 1) {
    const prev = new Date(`${uniqueDates[i - 1]}T00:00:00`);
    const curr = new Date(`${uniqueDates[i]}T00:00:00`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      streak += 1;
      longestStreak = Math.max(longestStreak, streak);
    } else if (diffDays > 1) {
      streak = 1;
    }
  }

  const dateSet = new Set(uniqueDates);
  const cursor = new Date();
  if (!dateSet.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let currentStreak = 0;
  while (dateSet.has(toLocalDateKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { currentStreak, longestStreak };
};
