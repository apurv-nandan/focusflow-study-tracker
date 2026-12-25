import { PomodoroSession, Subject, UserSettings } from '@/types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

async function safeRequest<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { success: boolean; data: T };
    return json.success ? json.data : null;
  } catch {
    // App is offline-first; backend sync errors never interrupt local UX
    return null;
  }
}

export const apiService = {
  checkHealth: () => safeRequest<{ status: string }>('/health'),
  syncSettings: (settings: UserSettings) =>
    safeRequest<UserSettings>('/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    }),
  syncCreateSession: (session: PomodoroSession) =>
    safeRequest<PomodoroSession>('/sessions', {
      method: 'POST',
      body: JSON.stringify(session),
    }),
  syncUpdateSession: (id: string, updates: Partial<PomodoroSession>) =>
    safeRequest<PomodoroSession>(`/sessions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  syncDeleteSession: (id: string) =>
    safeRequest<{ id: string }>(`/sessions/${id}`, { method: 'DELETE' }),
  syncCreateSubject: (subject: Subject) =>
    safeRequest<Subject>('/subjects', {
      method: 'POST',
      body: JSON.stringify(subject),
    }),
  syncUpdateSubject: (id: string, updates: Partial<Subject>) =>
    safeRequest<Subject>(`/subjects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  syncDeleteSubject: (id: string) =>
    safeRequest<{ id: string }>(`/subjects/${id}`, { method: 'DELETE' }),
};
