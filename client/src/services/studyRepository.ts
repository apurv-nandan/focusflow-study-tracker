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

/**
 * Clean repository abstraction:
 * Frontend (Context) -> studyRepository -> Express API Service (primary sync) + IndexedDB (offline fallback & local store).
 */
export const studyRepository = {
  async loadSnapshot(): Promise<StudySnapshot> {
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

    let mergedSessions = dbSessions;
    if (backendOnline) {
      const remoteSessions = await apiService.fetchSessions();
      if (remoteSessions && remoteSessions.length > 0) {
        const localIds = new Set(dbSessions.map((s) => s.id));
        const missingLocally = remoteSessions.filter((s) => !localIds.has(s.id));
        if (missingLocally.length > 0) {
          await dbService.putMany(STORES.SESSIONS, missingLocally);
          mergedSessions = [...dbSessions, ...missingLocally];
        }
      }
    }

    return {
      sessions: mergedSessions.sort(
        (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      ),
      subjects: dbSubjects.sort((a, b) => a.order - b.order),
      tasks: dbTasks.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
      notes: dbNotes.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
      goals: dbGoals ?? DEFAULT_GOALS,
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
    subjects.forEach((subject) => {
      void apiService.syncUpdateSubject(subject.id, subject);
    });
  },

  async deleteSubject(id: string): Promise<void> {
    await dbService.delete(STORES.SUBJECTS, id);
    void apiService.syncDeleteSubject(id);
  },

  async saveTask(task: StudyTask): Promise<void> {
    await dbService.put(STORES.TASKS, task);
  },

  async deleteTask(id: string): Promise<void> {
    await dbService.delete(STORES.TASKS, id);
  },

  async saveNote(note: StudyNote): Promise<void> {
    await dbService.put(STORES.NOTES, note);
  },

  async deleteNote(id: string): Promise<void> {
    await dbService.delete(STORES.NOTES, id);
  },

  async saveGoals(goals: StudyGoals): Promise<void> {
    await dbService.put(STORES.GOALS, goals);
  },

  exportAll(settings: UserSettings): Promise<ExportPayload> {
    return dbService.exportAll(settings);
  },

  importAll(payload: ExportPayload): Promise<UserSettings> {
    return dbService.importAll(payload);
  },

  async clearAll(): Promise<void> {
    await dbService.clearAll();
    await dbService.put(STORES.GOALS, DEFAULT_GOALS);
  },
};
