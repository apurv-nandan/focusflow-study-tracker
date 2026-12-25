import { PomodoroSession, Subject, UserSettings } from '@/types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';
const REQUEST_TIMEOUT_MS = 2500;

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
    const json = (await res.json()) as { success: boolean; data: T };
    return json.success ? json.data : null;
  } catch {
    // App is offline-first; backend sync errors fall back seamlessly to IndexedDB
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const apiService = {
  checkHealth: () => safeRequest<{ status: string; uptimeSeconds: number }>('/health'),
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
  fetchAnalytics: () => safeRequest<Record<string, unknown>>('/analytics'),
};
