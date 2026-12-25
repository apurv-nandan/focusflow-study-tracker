export type ThemeMode = 'light' | 'dark' | 'system';
export type UserRole = 'user' | 'admin';
export type AuthProvider = 'local' | 'google';

export interface AuthUser {
  id: string;
  loginId: string;
  email: string | null;
  name: string;
  role: UserRole;
  authProvider: AuthProvider;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuthConfig {
  googleEnabled: boolean;
  googleClientId: string | null;
  adminLoginId: string;
}

export type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak';

export type AmbientSoundId =
  'rain' | 'forest' | 'cafe' | 'whiteNoise' | 'ocean' | 'fireplace' | 'keyboard';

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
  selectedSound: AmbientSoundId;
  soundVolume: number;
  soundLoop: boolean;
}

export interface PomodoroSession {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // ISO string
  endTime: string; // ISO string
  durationMinutes: number;
  mode: TimerMode;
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
  date: string; // YYYY-MM-DD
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

export interface ExportPayload {
  version: number;
  exportedAt: string;
  settings: UserSettings;
  sessions: PomodoroSession[];
  subjects: Subject[];
  tasks: StudyTask[];
  notes: StudyNote[];
  goals: StudyGoals;
}
