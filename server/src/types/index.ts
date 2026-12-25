export type ThemeMode = 'light' | 'dark' | 'system';

export interface UserSettings {
  theme: ThemeMode;
  accentColor: string;
  pomodoroDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  longBreakInterval: number;
  notificationsEnabled: boolean;
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
  soundEnabled: boolean;
  selectedSound: string;
  soundVolume: number;
  updatedAt: string;
}

export interface PomodoroSession {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // ISO string
  endTime: string; // ISO string
  durationMinutes: number;
  mode: 'pomodoro' | 'shortBreak' | 'longBreak';
  subjectId?: string;
  subjectName: string;
  topicId?: string;
  topicName: string;
  notes: string;
  createdAt: string;
}

export interface Subtopic {
  id: string;
  title: string;
  completed: boolean;
  order: number;
}

export interface Topic {
  id: string;
  title: string;
  completed: boolean;
  order: number;
  subtopics: Subtopic[];
}

export interface Subject {
  id: string;
  name: string;
  color: string;
  order: number;
  topics: Topic[];
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsSummary {
  totalFocusMinutes: number;
  totalSessions: number;
  currentStreak: number;
  longestStreak: number;
  mostStudiedSubject: {
    name: string;
    minutes: number;
  } | null;
  syllabusCompletionPercent: number;
  dailyFocusHours: Array<{ date: string; label: string; hours: number; minutes: number }>;
  weeklyFocusTime: Array<{ week: string; hours: number; sessions: number }>;
  monthlyTrend: Array<{ month: string; hours: number; sessions: number }>;
  pomodoroDistribution: Array<{ name: string; value: number; color: string }>;
  heatmap: Array<{ date: string; count: number; minutes: number; level: 0 | 1 | 2 | 3 | 4 }>;
}
