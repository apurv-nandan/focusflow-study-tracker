import {
  ExportPayload,
  PomodoroSession,
  StudyGoals,
  StudyNote,
  StudyTask,
  Subject,
  UserSettings,
} from '@/types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';
const REQUEST_TIMEOUT_MS = 2500;

interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  error: { message: string; statusCode: number } | null;
}

async function safeRequest<T>(path: string, init?: RequestInit): Promise<T | null> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      signal: controller.signal,
      ...init,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiEnvelope<T>;
    return json.success ? json.data : null;
  } catch {
    // Offline-first fallback: network/API failures fall back to IndexedDB seamlessly
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const apiService = {
  checkHealth: () =>
    safeRequest<{ status: string; storage?: string; uptimeSeconds: number }>('/health'),

  fetchSettings: () => safeRequest<UserSettings>('/settings'),
  syncSettings: (settings: UserSettings) =>
    safeRequest<UserSettings>('/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    }),

  fetchSessions: () => safeRequest<PomodoroSession[]>('/sessions'),
  syncCreateSession: (session: PomodoroSession) =>
    safeRequest<PomodoroSession>('/sessions', {
      method: 'POST',
      body: JSON.stringify(session),
    }),
  syncUpdateSession: (id: string, updates: Partial<PomodoroSession>) =>
    safeRequest<PomodoroSession>(`/sessions/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  syncDeleteSession: (id: string) =>
    safeRequest<{ id: string }>(`/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  fetchSubjects: () => safeRequest<Subject[]>('/subjects'),
  syncCreateSubject: (subject: Subject) =>
    safeRequest<Subject>('/subjects', {
      method: 'POST',
      body: JSON.stringify(subject),
    }),
  syncUpdateSubject: (id: string, updates: Partial<Subject>) =>
    safeRequest<Subject>(`/subjects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  syncDeleteSubject: (id: string) =>
    safeRequest<{ id: string }>(`/subjects/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  syncReorderSubjects: (subjects: Subject[]) =>
    safeRequest<Subject[]>('/subjects/reorder', {
      method: 'PUT',
      body: JSON.stringify({ subjects }),
    }),
  syncImportAll: (payload: ExportPayload) =>
    safeRequest<{ imported: boolean }>('/sync/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  syncClearAll: () =>
    safeRequest<{ cleared: boolean }>('/sync/clear', {
      method: 'DELETE',
    }),

  fetchTasks: () => safeRequest<StudyTask[]>('/tasks'),
  syncCreateTask: (task: StudyTask) =>
    safeRequest<StudyTask>('/tasks', {
      method: 'POST',
      body: JSON.stringify(task),
    }),
  syncUpdateTask: (id: string, updates: Partial<StudyTask>) =>
    safeRequest<StudyTask>(`/tasks/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  syncDeleteTask: (id: string) =>
    safeRequest<{ id: string }>(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  fetchNotes: () => safeRequest<StudyNote[]>('/notes'),
  syncCreateNote: (note: StudyNote) =>
    safeRequest<StudyNote>('/notes', {
      method: 'POST',
      body: JSON.stringify(note),
    }),
  syncUpdateNote: (id: string, updates: Partial<StudyNote>) =>
    safeRequest<StudyNote>(`/notes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  syncDeleteNote: (id: string) =>
    safeRequest<{ id: string }>(`/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  fetchGoals: () => safeRequest<StudyGoals>('/goals'),
  syncSaveGoals: (goals: Partial<StudyGoals>) =>
    safeRequest<StudyGoals>('/goals', {
      method: 'POST',
      body: JSON.stringify(goals),
    }),

  fetchAnalytics: () => safeRequest<Record<string, unknown>>('/analytics'),
};
