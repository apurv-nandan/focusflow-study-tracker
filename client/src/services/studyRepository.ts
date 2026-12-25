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

export interface StudySnapshot {
  sessions: PomodoroSession[];
  subjects: Subject[];
  tasks: StudyTask[];
  notes: StudyNote[];
  goals: StudyGoals;
  backendOnline: boolean;
}

const mergeById = <T extends { id: string }>(localItems: T[], remoteItems: T[] | null): T[] => {
  if (!remoteItems || remoteItems.length === 0) return localItems;
  const map = new Map<string, T>();
  localItems.forEach((item) => map.set(item.id, item));
  remoteItems.forEach((item) => {
    if (!map.has(item.id)) {
      map.set(item.id, item);
    }
  });
  return Array.from(map.values());
};

/**
 * Clean service/repository facade:
 * Frontend (Context) -> studyRepository -> Express API Service (primary) + IndexedDB (offline cache/fallback).
 */
export const studyRepository = {
  async loadSnapshot(isAuthenticated = true, userId?: string): Promise<StudySnapshot> {
    let switchedUser = false;
    if (isAuthenticated && userId) {
      const currentOwner = await dbService.getOwnerUserId();
      if (currentOwner !== userId) {
        switchedUser = true;
        await dbService.clearAll();
        await dbService.setOwnerUserId(userId);
      }
    }

    await dbService.ensureSeeded();
    const [dbSessions, dbSubjects, dbTasks, dbNotes, dbGoals] = await Promise.all([
      dbService.getAll<PomodoroSession>(STORES.SESSIONS),
      dbService.getAll<Subject>(STORES.SUBJECTS),
      dbService.getAll<StudyTask>(STORES.TASKS),
      dbService.getAll<StudyNote>(STORES.NOTES),
      dbService.getById<StudyGoals>(STORES.GOALS, 'goals'),
    ]);

    const health = await apiService.checkHealth();
    const backendOnline = Boolean(health && health.status === 'ok');

    let sessions = dbSessions;
    let subjects = dbSubjects;
    let tasks = dbTasks;
    let notes = dbNotes;
    let goals = dbGoals ?? DEFAULT_GOALS;

    if (backendOnline && isAuthenticated) {
      const [remoteSessions, remoteSubjects, remoteTasks, remoteNotes, remoteGoals] =
        await Promise.all([
          apiService.fetchSessions(),
          apiService.fetchSubjects(),
          apiService.fetchTasks(),
          apiService.fetchNotes(),
          apiService.fetchGoals(),
        ]);

      if (remoteGoals) {
        goals = remoteGoals;
        await dbService.put(STORES.GOALS, remoteGoals);
      }

      if (!switchedUser) {
        const remoteSessionIds = new Set((remoteSessions ?? []).map((s) => s.id));
        const remoteSubjectIds = new Set((remoteSubjects ?? []).map((s) => s.id));
        const remoteTaskIds = new Set((remoteTasks ?? []).map((t) => t.id));
        const remoteNoteIds = new Set((remoteNotes ?? []).map((n) => n.id));

        dbSessions
          .filter((s) => !remoteSessionIds.has(s.id))
          .forEach((s) => void apiService.syncCreateSession(s));
        dbSubjects
          .filter((s) => !remoteSubjectIds.has(s.id))
          .forEach((s) => void apiService.syncCreateSubject(s));
        dbTasks
          .filter((t) => !remoteTaskIds.has(t.id))
          .forEach((t) => void apiService.syncCreateTask(t));
        dbNotes
          .filter((n) => !remoteNoteIds.has(n.id))
          .forEach((n) => void apiService.syncCreateNote(n));
      }

      sessions = switchedUser ? (remoteSessions ?? []) : mergeById(dbSessions, remoteSessions);
      subjects = switchedUser ? (remoteSubjects ?? []) : mergeById(dbSubjects, remoteSubjects);
      tasks = switchedUser ? (remoteTasks ?? []) : mergeById(dbTasks, remoteTasks);
      notes = switchedUser ? (remoteNotes ?? []) : mergeById(dbNotes, remoteNotes);

      await Promise.all([
        sessions.length > 0 ? dbService.putMany(STORES.SESSIONS, sessions) : Promise.resolve(),
        subjects.length > 0 ? dbService.putMany(STORES.SUBJECTS, subjects) : Promise.resolve(),
        tasks.length > 0 ? dbService.putMany(STORES.TASKS, tasks) : Promise.resolve(),
        notes.length > 0 ? dbService.putMany(STORES.NOTES, notes) : Promise.resolve(),
      ]);
    }

    return {
      sessions: sessions.sort(
        (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      ),
      subjects: subjects.sort((a, b) => a.order - b.order),
      tasks: tasks.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
      notes: notes.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
      goals,
      backendOnline,
    };
  },

  async createSession(session: PomodoroSession): Promise<void> {
    await dbService.put(STORES.SESSIONS, session);
    void apiService.syncCreateSession(session);
  },

  async updateSession(updated: PomodoroSession, updates: Partial<PomodoroSession>): Promise<void> {
    await dbService.put(STORES.SESSIONS, updated);
    void apiService.syncUpdateSession(updated.id, updates);
  },

  async deleteSession(id: string): Promise<void> {
    await dbService.delete(STORES.SESSIONS, id);
    void apiService.syncDeleteSession(id);
  },

  async saveSubject(subject: Subject, isNew: boolean): Promise<void> {
    await dbService.put(STORES.SUBJECTS, subject);
    if (isNew) {
      void apiService.syncCreateSubject(subject);
    } else {
      void apiService.syncUpdateSubject(subject.id, subject);
    }
  },

  async saveAllSubjects(subjects: Subject[]): Promise<void> {
    await dbService.putMany(STORES.SUBJECTS, subjects);
    void apiService.syncReorderSubjects(subjects);
  },

  async deleteSubject(id: string): Promise<void> {
    await dbService.delete(STORES.SUBJECTS, id);
    void apiService.syncDeleteSubject(id);
  },

  async saveTask(task: StudyTask, isNew = false): Promise<void> {
    await dbService.put(STORES.TASKS, task);
    if (isNew) {
      void apiService.syncCreateTask(task);
    } else {
      void apiService.syncUpdateTask(task.id, task);
    }
  },

  async deleteTask(id: string): Promise<void> {
    await dbService.delete(STORES.TASKS, id);
    void apiService.syncDeleteTask(id);
  },

  async saveNote(note: StudyNote, isNew = false): Promise<void> {
    await dbService.put(STORES.NOTES, note);
    if (isNew) {
      void apiService.syncCreateNote(note);
    } else {
      void apiService.syncUpdateNote(note.id, note);
    }
  },

  async deleteNote(id: string): Promise<void> {
    await dbService.delete(STORES.NOTES, id);
    void apiService.syncDeleteNote(id);
  },

  async saveGoals(goals: StudyGoals): Promise<void> {
    await dbService.put(STORES.GOALS, goals);
    void apiService.syncSaveGoals(goals);
  },

  exportAll(settings: UserSettings): Promise<ExportPayload> {
    return dbService.exportAll(settings);
  },

  async importAll(payload: ExportPayload): Promise<UserSettings> {
    const restored = await dbService.importAll(payload);
    void apiService.syncImportAll(payload);
    return restored;
  },

  async clearAll(): Promise<void> {
    await dbService.clearAll();
    await dbService.put(STORES.GOALS, DEFAULT_GOALS);
    void apiService.syncClearAll();
  },
};
