import { AmbientSoundId, Subject, TimerMode, UserSettings } from '@/types';

export const ACCENT_COLORS = [
  { name: 'Isagi Ego Blue', hex: '#0066FF', rgb: '0 102 255' },
  { name: 'Metavision Cyan', hex: '#06B6D4', rgb: '6 182 212' },
  { name: 'Bachira Monster Gold', hex: '#F59E0B', rgb: '245 158 11' },
  { name: 'Rin Flow Teal', hex: '#14B8A6', rgb: '20 184 166' },
  { name: 'Nagi Aura Violet', hex: '#8B5CF6', rgb: '139 92 246' },
  { name: 'Barou King Crimson', hex: '#F43F5E', rgb: '244 63 94' },
  { name: 'Kaiser Impact Indigo', hex: '#6366F1', rgb: '99 102 241' },
] as const;

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  accentColor: '#0066FF',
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
    text: 'Become the world’s greatest egoist. Devour every distraction on the pitch.',
    author: 'Jinpachi Ego — Blue Lock',
  },
  {
    text: 'Adapt, destroy your old limits, and reconstruct from zero until you enter Flow.',
    author: 'Yoichi Isagi — Blue Lock',
  },
  {
    text: 'A goal isn’t luck — it’s a winning formula you reproduce every single session.',
    author: 'Yoichi Isagi — Metavision',
  },
  {
    text: 'Flow awakens when the challenge matches your peak focus. Don’t settle for easy.',
    author: 'Jinpachi Ego — Second Selection',
  },
  {
    text: 'Follow the monster inside your curiosity and keep attacking the next problem.',
    author: 'Meguru Bachira — Blue Lock',
  },
  {
    text: 'Discipline turns raw talent into a weapon no one on the field can ignore.',
    author: 'Rin Itoshi — Blue Lock',
  },
  {
    text: 'The king doesn’t wait for passes. Create your own breakthrough.',
    author: 'Shoei Barou — Blue Lock',
  },
];

export interface BlueLockStriker {
  id: 'isagi' | 'rin' | 'bachira' | 'nagi';
  name: string;
  shortName: string;
  jersey: string;
  weapon: string;
  quote: string;
  image: string;
  accentHex: string;
  route: string;
  arenaLabel: string;
}

export const BLUE_LOCK_STRIKERS: BlueLockStriker[] = [
  {
    id: 'isagi',
    name: 'Yoichi Isagi',
    shortName: 'Isagi',
    jersey: '#11',
    weapon: 'Metavision & Flow',
    quote: 'Solve the puzzle. Adapt and reconstruct until you claim Rank #1.',
    image: '/images/bluelock/isagi.png',
    accentHex: '#0066FF',
    route: '/timer',
    arenaLabel: 'Flow Arena',
  },
  {
    id: 'rin',
    name: 'Rin Itoshi',
    shortName: 'Rin',
    jersey: '#10',
    weapon: 'Puppeteer Precision',
    quote: 'Control every variable on the field with cold calculation.',
    image: '/images/bluelock/rin.png',
    accentHex: '#14B8A6',
    route: '/analytics',
    arenaLabel: 'Metavision Telemetry',
  },
  {
    id: 'bachira',
    name: 'Meguru Bachira',
    shortName: 'Bachira',
    jersey: '#8',
    weapon: 'Monster Dribble',
    quote: 'Follow your curiosity and turn tough topics into pure play.',
    image: '/images/bluelock/bachira.png',
    accentHex: '#F59E0B',
    route: '/syllabus',
    arenaLabel: 'Weapon Arsenal',
  },
  {
    id: 'nagi',
    name: 'Seishiro Nagi',
    shortName: 'Nagi',
    jersey: '#11',
    weapon: 'Zero-Friction Trap',
    quote: 'Make complex breakthroughs look effortless with crisp daily goals.',
    image: '/images/bluelock/nagi.png',
    accentHex: '#8B5CF6',
    route: '/goals',
    arenaLabel: 'Prodigy Targets',
  },
];

export const getStrikerForAccent = (accentHex: string): BlueLockStriker => {
  const normalized = accentHex.trim().toLowerCase();
  return (
    BLUE_LOCK_STRIKERS.find((s) => s.accentHex.toLowerCase() === normalized) ??
    BLUE_LOCK_STRIKERS[0]
  );
};

export interface BlueLockRankInfo {
  rankNumber: number;
  title: string;
  stratum: string;
  nextRankMinutes: number | null;
  progressPercent: number;
}

export const getBlueLockRank = (totalMinutes: number): BlueLockRankInfo => {
  const mins = Math.max(0, Math.round(totalMinutes));
  const tiers = [
    { min: 0, rank: 300, title: 'Unpolished Egoist', stratum: 'Stratum 5 · Building Z' },
    { min: 60, rank: 240, title: 'First Selection Striker', stratum: 'Stratum 3 · Building V' },
    { min: 180, rank: 150, title: 'Second Selection Survivor', stratum: '3v3 Rivalry Stage' },
    { min: 360, rank: 75, title: 'Top 100 Contender', stratum: 'Third Selection · Tryouts' },
    { min: 600, rank: 35, title: 'Blue Lock Eleven', stratum: 'U-20 Starting Lineup' },
    { min: 1200, rank: 11, title: 'Metavision Awakened', stratum: 'Neo Egoist League' },
    { min: 2400, rank: 1, title: "World's Best Striker", stratum: 'Rank #1 · Absolute Flow' },
  ];

  let idx = 0;
  for (let i = tiers.length - 1; i >= 0; i -= 1) {
    if (mins >= tiers[i].min) {
      idx = i;
      break;
    }
  }

  const current = tiers[idx];
  const next = tiers[idx + 1];
  const progressPercent = next
    ? Math.min(100, Math.round(((mins - current.min) / (next.min - current.min)) * 100))
    : 100;

  return {
    rankNumber: current.rank,
    title: current.title,
    stratum: current.stratum,
    nextRankMinutes: next ? next.min : null,
    progressPercent,
  };
};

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
  if (clean.length !== 6) return '0 102 255';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '0 102 255';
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
