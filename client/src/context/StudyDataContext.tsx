import confetti from 'canvas-confetti';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiService } from '@/services/api';
import { dbService, DEFAULT_GOALS, STORES } from '@/services/db';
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
  const [isLoading, setIsLoading] = useState(true);
  const [sessions, setSessions] = useState<PomodoroSession[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [goals, setGoals] = useState<StudyGoals>(DEFAULT_GOALS);

  const loadAllFromDB = useCallback(async () => {
    setIsLoading(true);
    try {
      await dbService.ensureSeeded();
      const [dbSessions, dbSubjects, dbTasks, dbNotes, dbGoals] = await Promise.all([
        dbService.getAll<PomodoroSession>(STORES.SESSIONS),
        dbService.getAll<Subject>(STORES.SUBJECTS),
        dbService.getAll<StudyTask>(STORES.TASKS),
        dbService.getAll<StudyNote>(STORES.NOTES),
        dbService.getById<StudyGoals>(STORES.GOALS, 'goals'),
      ]);

      setSessions(
        dbSessions.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())
      );
      setSubjects(dbSubjects.sort((a, b) => a.order - b.order));
      setTasks(
        dbTasks.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      );
      setNotes(
        dbNotes.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      );
      setGoals(dbGoals ?? DEFAULT_GOALS);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllFromDB();
  }, [loadAllFromDB]);

  const addSession = useCallback(
    async (session: PomodoroSession) => {
      const todayKey = toLocalDateKey();
      const previousTodayMinutes = sessions
        .filter((s) => s.mode === 'pomodoro' && s.date === todayKey)
        .reduce((acc, s) => acc + s.durationMinutes, 0);

      await dbService.put(STORES.SESSIONS, session);
      setSessions((prev) => [session, ...prev]);
      void apiService.syncCreateSession(session);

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
      await dbService.put(STORES.SESSIONS, updated);
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
      void apiService.syncUpdateSession(id, updates);
    },
    [sessions]
  );

  const deleteSession = useCallback(async (id: string) => {
    await dbService.delete(STORES.SESSIONS, id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    void apiService.syncDeleteSession(id);
  }, []);

  const saveSubject = useCallback(async (subject: Subject, isNew = false) => {
    const nextSubject = { ...subject, updatedAt: new Date().toISOString() };
    await dbService.put(STORES.SUBJECTS, nextSubject);
    setSubjects((prev) => {
      const exists = prev.some((s) => s.id === nextSubject.id);
      const next = exists
        ? prev.map((s) => (s.id === nextSubject.id ? nextSubject : s))
        : [...prev, nextSubject];
      return next.sort((a, b) => a.order - b.order);
    });
    if (isNew) {
      void apiService.syncCreateSubject(nextSubject);
    } else {
      void apiService.syncUpdateSubject(nextSubject.id, nextSubject);
    }
  }, []);

  const saveAllSubjects = useCallback(async (nextSubjects: Subject[]) => {
    await dbService.putMany(STORES.SUBJECTS, nextSubjects);
    setSubjects([...nextSubjects].sort((a, b) => a.order - b.order));
  }, []);

  const deleteSubject = useCallback(async (id: string) => {
    await dbService.delete(STORES.SUBJECTS, id);
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    void apiService.syncDeleteSubject(id);
  }, []);

  const saveTask = useCallback(async (task: StudyTask) => {
    const nextTask = { ...task, updatedAt: new Date().toISOString() };
    await dbService.put(STORES.TASKS, nextTask);
    setTasks((prev) => {
      const exists = prev.some((t) => t.id === nextTask.id);
      return exists ? prev.map((t) => (t.id === nextTask.id ? nextTask : t)) : [nextTask, ...prev];
    });
  }, []);

  const deleteTask = useCallback(async (id: string) => {
    await dbService.delete(STORES.TASKS, id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const saveNote = useCallback(async (note: StudyNote) => {
    const nextNote = { ...note, updatedAt: new Date().toISOString() };
    await dbService.put(STORES.NOTES, nextNote);
    setNotes((prev) => {
      const exists = prev.some((n) => n.id === nextNote.id);
      const updated = exists
        ? prev.map((n) => (n.id === nextNote.id ? nextNote : n))
        : [nextNote, ...prev];
      return updated.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    });
  }, []);

  const deleteNote = useCallback(async (id: string) => {
    await dbService.delete(STORES.NOTES, id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const saveGoals = useCallback(async (nextGoals: StudyGoals) => {
    const updated = { ...nextGoals, id: 'goals' as const, updatedAt: new Date().toISOString() };
    await dbService.put(STORES.GOALS, updated);
    setGoals(updated);
  }, []);

  const exportAllData = useCallback((settings: UserSettings) => {
    return dbService.exportAll(settings);
  }, []);

  const importAllData = useCallback(
    async (payload: ExportPayload) => {
      const restoredSettings = await dbService.importAll(payload);
      await loadAllFromDB();
      return restoredSettings;
    },
    [loadAllFromDB]
  );

  const clearAllData = useCallback(async () => {
    await dbService.clearAll();
    setSessions([]);
    setSubjects([]);
    setTasks([]);
    setNotes([]);
    setGoals(DEFAULT_GOALS);
    await dbService.put(STORES.GOALS, DEFAULT_GOALS);
  }, []);

  const value = useMemo(
    () => ({
      isLoading,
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
