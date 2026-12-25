import {
  AuthConfig,
  AuthUser,
  ExportPayload,
  PomodoroSession,
  StudyGoals,
  StudyNote,
  StudyTask,
  Subject,
  UserSettings,
} from '@/types';

const API_BASE = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 15000;

interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  error: { message: string; statusCode: number } | null;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  errorMessage: string | null;
}

async function rawRequest<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
      ...init,
    });
    let json: ApiEnvelope<T> | null = null;
    try {
      json = (await res.json()) as ApiEnvelope<T>;
    } catch {
      json = null;
    }

    if (!res.ok || !json?.success) {
      return {
        ok: false,
        status: res.status,
        data: null,
        errorMessage: json?.error?.message ?? `Request failed (${res.status})`,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: json.data,
      errorMessage: null,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      errorMessage: 'Unable to reach FocusFlow server',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function safeRequest<T>(path: string, init?: RequestInit): Promise<T | null> {
  const res = await rawRequest<T>(path, init);
  return res.ok ? res.data : null;
}

export const apiService = {
  checkHealth: () =>
    safeRequest<{ status: string; storage?: string; uptimeSeconds: number }>('/health'),

  // Auth
  getAuthConfig: () => rawRequest<AuthConfig>('/auth/config'),
  getMe: () => rawRequest<AuthUser>('/auth/me'),
  login: (identifier: string, password: string) =>
    rawRequest<AuthUser>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),
  register: (payload: { name: string; loginId: string; email?: string; password: string }) =>
    rawRequest<AuthUser>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  loginWithGoogle: (credential: string) =>
    rawRequest<AuthUser>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }),
  logout: () =>
    rawRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  fetchAdminUsers: () => rawRequest<AuthUser[]>('/auth/admin/users'),

  // Study Data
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
