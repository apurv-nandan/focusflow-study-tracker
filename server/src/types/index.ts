export type ThemeMode = 'light' | 'dark' | 'system';
export type UserRole = 'user' | 'admin';
export type AuthProvider = 'local' | 'google';

export interface UserRecord {
  id: string;
  loginId: string;
  email: string | null;
  name: string;
  role: UserRole;
  authProvider: AuthProvider;
  passwordHash: string | null;
  googleSub: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface PublicUser {
  id: string;
  loginId: string;
  email: string | null;
  name: string;
  role: UserRole;
  authProvider: AuthProvider;
  createdAt: string;
  lastLoginAt: string | null;
}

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
  soundLoop: boolean;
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

export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'completed' | 'missed';

export interface StudyTask {
  id: string;
  date: string;
  title: string;
  subjectName?: string;
  estimatedMinutes: number;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StudyNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StudyGoals {
  id: 'goals';
  dailyMinutes: number;
  weeklyMinutes: number;
  monthlyMinutes: number;
  dailySessionsTarget: number;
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

export interface ApiErrorDetail {
  message: string;
  statusCode: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: ApiErrorDetail | null;
}
