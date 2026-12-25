import confetti from 'canvas-confetti';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { apiService } from '@/services/api';
import { DEFAULT_GOALS } from '@/services/db';
import { studyRepository } from '@/services/studyRepository';
import {
  ExportPayload,
  PomodoroSession,
  StudyGoals,
  StudyNote,
  StudyTask,
  Subject,
  UserSettings,
} from '@/types';
import { toLocalDateKey } from '@/utils/constants';

interface StudyDataContextValue {
  isLoading: boolean;
  backendOnline: boolean;
  sessions: PomodoroSession[];
  subjects: Subject[];
  tasks: StudyTask[];
  notes: StudyNote[];
  goals: StudyGoals;
  addSession: (session: PomodoroSession) => Promise<void>;
  updateSession: (id: string, updates: Partial<PomodoroSession>) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  saveSubject: (subject: Subject, isNew?: boolean) => Promise<void>;
  saveAllSubjects: (subjects: Subject[]) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;
  saveTask: (task: StudyTask) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  saveNote: (note: StudyNote) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  saveGoals: (goals: StudyGoals) => Promise<void>;
  exportAllData: (settings: UserSettings) => Promise<ExportPayload>;
  importAllData: (payload: ExportPayload) => Promise<UserSettings>;
  clearAllData: () => Promise<void>;
}

const StudyDataContext = createContext<StudyDataContextValue | undefined>(undefined);

const triggerGoalCelebration = () => {
  try {
    void confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.65 },
    });
  } catch {
    // Ignore in headless environments
  }
};

export const StudyDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthLoading } = useAuth();
  const { replaceSettings, resetSettings } = useSettings();
  const [isLoading, setIsLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);
  const [sessions, setSessions] = useState<PomodoroSession[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [goals, setGoals] = useState<StudyGoals>(DEFAULT_GOALS);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const snapshot = await studyRepository.loadSnapshot(Boolean(user), user?.id);
      setSessions(snapshot.sessions);
      setSubjects(snapshot.subjects);
      setTasks(snapshot.tasks);
      setNotes(snapshot.notes);
      setGoals(snapshot.goals);
      setBackendOnline(snapshot.backendOnline);

      if (!user) {
        resetSettings({ skipSync: true });
      } else if (snapshot.backendOnline) {
        const remoteSettings = await apiService.fetchSettings();
        if (remoteSettings) {
          replaceSettings(remoteSettings, { skipSync: true });
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [replaceSettings, resetSettings, user]);

  useEffect(() => {
    if (isAuthLoading) return;
    void loadAll();
  }, [isAuthLoading, loadAll, user?.id]);

  const addSession = useCallback(
    async (session: PomodoroSession) => {
      const todayKey = toLocalDateKey();
      const previousTodayMinutes = sessions
        .filter((s) => s.mode === 'pomodoro' && s.date === todayKey)
        .reduce((acc, s) => acc + s.durationMinutes, 0);

      await studyRepository.createSession(session);
      setSessions((prev) => [session, ...prev]);

      if (session.mode === 'pomodoro' && session.date === todayKey) {
        const nextTodayMinutes = previousTodayMinutes + session.durationMinutes;
        if (previousTodayMinutes < goals.dailyMinutes && nextTodayMinutes >= goals.dailyMinutes) {
          triggerGoalCelebration();
        }
      }
    },
    [goals.dailyMinutes, sessions]
  );

  const updateSession = useCallback(
    async (id: string, updates: Partial<PomodoroSession>) => {
      const existing = sessions.find((s) => s.id === id);
      if (!existing) return;
      const updated = { ...existing, ...updates };
      await studyRepository.updateSession(updated, updates);
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
    },
    [sessions]
  );

  const deleteSession = useCallback(async (id: string) => {
    await studyRepository.deleteSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const saveSubject = useCallback(async (subject: Subject, isNew = false) => {
    const nextSubject = { ...subject, updatedAt: new Date().toISOString() };
    await studyRepository.saveSubject(nextSubject, isNew);
    setSubjects((prev) => {
      const exists = prev.some((s) => s.id === nextSubject.id);
      const next = exists
        ? prev.map((s) => (s.id === nextSubject.id ? nextSubject : s))
        : [...prev, nextSubject];
      return next.sort((a, b) => a.order - b.order);
    });
  }, []);

  const saveAllSubjects = useCallback(async (nextSubjects: Subject[]) => {
    await studyRepository.saveAllSubjects(nextSubjects);
    setSubjects([...nextSubjects].sort((a, b) => a.order - b.order));
  }, []);

  const deleteSubject = useCallback(async (id: string) => {
    await studyRepository.deleteSubject(id);
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const saveTask = useCallback(
    async (task: StudyTask) => {
      const isNew = !tasks.some((t) => t.id === task.id);
      const nextTask = { ...task, updatedAt: new Date().toISOString() };
      await studyRepository.saveTask(nextTask, isNew);
      setTasks((prev) => {
        const exists = prev.some((t) => t.id === nextTask.id);
        return exists
          ? prev.map((t) => (t.id === nextTask.id ? nextTask : t))
          : [nextTask, ...prev];
      });
    },
    [tasks]
  );

  const deleteTask = useCallback(async (id: string) => {
    await studyRepository.deleteTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const saveNote = useCallback(
    async (note: StudyNote) => {
      const isNew = !notes.some((n) => n.id === note.id);
      const nextNote = { ...note, updatedAt: new Date().toISOString() };
      await studyRepository.saveNote(nextNote, isNew);
      setNotes((prev) => {
        const exists = prev.some((n) => n.id === nextNote.id);
        const updated = exists
          ? prev.map((n) => (n.id === nextNote.id ? nextNote : n))
          : [nextNote, ...prev];
        return updated.sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });
    },
    [notes]
  );

  const deleteNote = useCallback(async (id: string) => {
    await studyRepository.deleteNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const saveGoals = useCallback(async (nextGoals: StudyGoals) => {
    const updated = { ...nextGoals, id: 'goals' as const, updatedAt: new Date().toISOString() };
    await studyRepository.saveGoals(updated);
    setGoals(updated);
  }, []);

  const exportAllData = useCallback((settings: UserSettings) => {
    return studyRepository.exportAll(settings);
  }, []);

  const importAllData = useCallback(
    async (payload: ExportPayload) => {
      const restoredSettings = await studyRepository.importAll(payload);
      await loadAll();
      return restoredSettings;
    },
    [loadAll]
  );

  const clearAllData = useCallback(async () => {
    await studyRepository.clearAll();
    setSessions([]);
    setSubjects([]);
    setTasks([]);
    setNotes([]);
    setGoals(DEFAULT_GOALS);
  }, []);

  const value = useMemo(
    () => ({
      isLoading,
      backendOnline,
      sessions,
      subjects,
      tasks,
      notes,
      goals,
      addSession,
      updateSession,
      deleteSession,
      saveSubject,
      saveAllSubjects,
      deleteSubject,
      saveTask,
      deleteTask,
      saveNote,
      deleteNote,
      saveGoals,
      exportAllData,
      importAllData,
      clearAllData,
    }),
    [
      isLoading,
      backendOnline,
      sessions,
      subjects,
      tasks,
      notes,
      goals,
      addSession,
      updateSession,
      deleteSession,
      saveSubject,
      saveAllSubjects,
      deleteSubject,
      saveTask,
      deleteTask,
      saveNote,
      deleteNote,
      saveGoals,
      exportAllData,
      importAllData,
      clearAllData,
    ]
  );

  return <StudyDataContext.Provider value={value}>{children}</StudyDataContext.Provider>;
};

export const useStudyData = (): StudyDataContextValue => {
  const ctx = useContext(StudyDataContext);
  if (!ctx) throw new Error('useStudyData must be used inside StudyDataProvider');
  return ctx;
};
