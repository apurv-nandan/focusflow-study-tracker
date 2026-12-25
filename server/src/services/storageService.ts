import Database from 'better-sqlite3';
import {
  PomodoroSession,
  StudyGoals,
  StudyNote,
  StudyTask,
  Subject,
  Topic,
  UserSettings,
} from '../types/index.js';
import { initializeSqliteDatabase } from './database.js';

export interface StorageAdapter {
  getSettings(): Promise<UserSettings>;
  saveSettings(settings: Partial<UserSettings>): Promise<UserSettings>;
  getSessions(): Promise<PomodoroSession[]>;
  getSessionById(id: string): Promise<PomodoroSession | undefined>;
  createSession(session: PomodoroSession): Promise<PomodoroSession>;
  updateSession(
    id: string,
    updates: Partial<PomodoroSession>
  ): Promise<PomodoroSession | undefined>;
  deleteSession(id: string): Promise<boolean>;
  getSubjects(): Promise<Subject[]>;
  getSubjectById(id: string): Promise<Subject | undefined>;
  createSubject(subject: Subject): Promise<Subject>;
  updateSubject(id: string, updates: Partial<Subject>): Promise<Subject | undefined>;
  deleteSubject(id: string): Promise<boolean>;
  getTasks(): Promise<StudyTask[]>;
  getTaskById(id: string): Promise<StudyTask | undefined>;
  createTask(task: StudyTask): Promise<StudyTask>;
  updateTask(id: string, updates: Partial<StudyTask>): Promise<StudyTask | undefined>;
  deleteTask(id: string): Promise<boolean>;
  getNotes(): Promise<StudyNote[]>;
  getNoteById(id: string): Promise<StudyNote | undefined>;
  createNote(note: StudyNote): Promise<StudyNote>;
  updateNote(id: string, updates: Partial<StudyNote>): Promise<StudyNote | undefined>;
  deleteNote(id: string): Promise<boolean>;
  getGoals(): Promise<StudyGoals>;
  saveGoals(goals: Partial<StudyGoals>): Promise<StudyGoals>;
  reorderSubjects(subjects: Subject[]): Promise<Subject[]>;
  importAll(payload: {
    settings?: Partial<UserSettings>;
    sessions?: PomodoroSession[];
    subjects?: Subject[];
    tasks?: StudyTask[];
    notes?: StudyNote[];
    goals?: Partial<StudyGoals>;
  }): Promise<void>;
  clearAll(): Promise<void>;
  close(): void;
}

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  accentColor: '#3B82F6',
  pomodoroDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  longBreakInterval: 4,
  notificationsEnabled: true,
  autoStartBreaks: false,
  autoStartPomodoros: false,
  soundEnabled: true,
  selectedSound: 'rain',
  soundVolume: 0.45,
  soundLoop: true,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_GOALS: StudyGoals = {
  id: 'goals',
  dailyMinutes: 120,
  weeklyMinutes: 600,
  monthlyMinutes: 2400,
  dailySessionsTarget: 4,
  updatedAt: new Date().toISOString(),
};

const SEED_SUBJECTS: Subject[] = [
  {
    id: 'sub-dsa',
    name: 'DSA',
    color: '#3B82F6',
    order: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    topics: [
      {
        id: 'top-arrays',
        title: 'Arrays',
        completed: true,
        order: 0,
        subtopics: [
          { id: 'st-1', title: 'Two Pointers & Sliding Window', completed: true, order: 0 },
          { id: 'st-2', title: 'Prefix Sums & Kadane Algorithm', completed: true, order: 1 },
        ],
      },
      {
        id: 'top-sorting',
        title: 'Sorting',
        completed: false,
        order: 1,
        subtopics: [
          { id: 'st-3', title: 'Merge Sort & Quick Sort', completed: true, order: 0 },
          { id: 'st-4', title: 'Counting & Radix Sort', completed: false, order: 1 },
        ],
      },
      {
        id: 'top-graphs',
        title: 'Graphs',
        completed: false,
        order: 2,
        subtopics: [
          { id: 'st-5', title: 'BFS & DFS Traversals', completed: true, order: 0 },
          { id: 'st-6', title: 'Dijkstra & Topological Sort', completed: false, order: 1 },
        ],
      },
      {
        id: 'top-dp',
        title: 'Dynamic Programming',
        completed: false,
        order: 3,
        subtopics: [
          { id: 'st-7', title: '1D & 2D Memoization', completed: false, order: 0 },
          { id: 'st-8', title: 'Knapsack & LCS Patterns', completed: false, order: 1 },
        ],
      },
    ],
  },
  {
    id: 'sub-os',
    name: 'Operating Systems',
    color: '#10B981',
    order: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    topics: [
      {
        id: 'top-cpu',
        title: 'CPU Scheduling',
        completed: true,
        order: 0,
        subtopics: [{ id: 'st-9', title: 'FCFS, SJF & Round Robin', completed: true, order: 0 }],
      },
      {
        id: 'top-deadlock',
        title: 'Deadlock',
        completed: false,
        order: 1,
        subtopics: [
          { id: 'st-10', title: "Banker's Algorithm & Prevention", completed: false, order: 0 },
        ],
      },
      {
        id: 'top-memory',
        title: 'Memory Management',
        completed: false,
        order: 2,
        subtopics: [
          {
            id: 'st-11',
            title: 'Paging, Segmentation & Virtual Memory',
            completed: false,
            order: 0,
          },
        ],
      },
    ],
  },
  {
    id: 'sub-net',
    name: 'Networking',
    color: '#8B5CF6',
    order: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    topics: [
      {
        id: 'top-transport',
        title: 'Transport Layer',
        completed: false,
        order: 0,
        subtopics: [
          { id: 'st-12', title: 'TCP Handshake & Congestion Control', completed: true, order: 0 },
          { id: 'st-13', title: 'UDP vs TCP Reliability', completed: false, order: 1 },
        ],
      },
      {
        id: 'top-app',
        title: 'Application Layer',
        completed: false,
        order: 1,
        subtopics: [{ id: 'st-14', title: 'HTTP/3, DNS & TLS', completed: false, order: 0 }],
      },
    ],
  },
];

interface SessionRow {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  mode: PomodoroSession['mode'];
  subject_id: string | null;
  subject_name: string;
  topic_id: string | null;
  topic_name: string;
  notes: string;
  created_at: string;
}

interface SubjectRow {
  id: string;
  name: string;
  color: string;
  sort_order: number;
  topics_json: string;
  created_at: string;
  updated_at: string;
}

interface TaskRow {
  id: string;
  date: string;
  title: string;
  subject_name: string | null;
  estimated_minutes: number;
  priority: StudyTask['priority'];
  status: StudyTask['status'];
  created_at: string;
  updated_at: string;
}

interface NoteRow {
  id: string;
  title: string;
  content: string;
  tags_json: string;
  created_at: string;
  updated_at: string;
}

interface GoalsRow {
  id: 'goals';
  daily_minutes: number;
  weekly_minutes: number;
  monthly_minutes: number;
  daily_sessions_target: number;
  updated_at: string;
}

const mapSessionRow = (row: SessionRow): PomodoroSession => ({
  id: row.id,
  date: row.date,
  startTime: row.start_time,
  endTime: row.end_time,
  durationMinutes: row.duration_minutes,
  mode: row.mode,
  subjectId: row.subject_id ?? undefined,
  subjectName: row.subject_name,
  topicId: row.topic_id ?? undefined,
  topicName: row.topic_name,
  notes: row.notes,
  createdAt: row.created_at,
});

const mapSubjectRow = (row: SubjectRow): Subject => ({
  id: row.id,
  name: row.name,
  color: row.color,
  order: row.sort_order,
  topics: JSON.parse(row.topics_json) as Topic[],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapTaskRow = (row: TaskRow): StudyTask => ({
  id: row.id,
  date: row.date,
  title: row.title,
  subjectName: row.subject_name ?? undefined,
  estimatedMinutes: row.estimated_minutes,
  priority: row.priority,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapNoteRow = (row: NoteRow): StudyNote => ({
  id: row.id,
  title: row.title,
  content: row.content,
  tags: JSON.parse(row.tags_json) as string[],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapGoalsRow = (row: GoalsRow): StudyGoals => ({
  id: 'goals',
  dailyMinutes: row.daily_minutes,
  weeklyMinutes: row.weekly_minutes,
  monthlyMinutes: row.monthly_minutes,
  dailySessionsTarget: row.daily_sessions_target,
  updatedAt: row.updated_at,
});

export class SqliteStorageService implements StorageAdapter {
  private readonly db: Database.Database;

  constructor(dbPath?: string) {
    this.db = initializeSqliteDatabase(dbPath);
    this.seedDefaultsIfEmpty();
  }

  private seedDefaultsIfEmpty(): void {
    const settingsCount = (
      this.db.prepare(`SELECT COUNT(*) as cnt FROM settings`).get() as { cnt: number }
    ).cnt;
    if (settingsCount === 0) {
      const now = new Date().toISOString();
      this.db
        .prepare(`INSERT INTO settings (id, user_id, payload_json, updated_at) VALUES (?, ?, ?, ?)`)
        .run('default', 'local-user', JSON.stringify({ ...DEFAULT_SETTINGS, updatedAt: now }), now);
    }

    const goalsCount = (
      this.db.prepare(`SELECT COUNT(*) as cnt FROM goals`).get() as { cnt: number }
    ).cnt;
    if (goalsCount === 0) {
      const now = new Date().toISOString();
      this.db
        .prepare(
          `INSERT INTO goals (id, user_id, daily_minutes, weekly_minutes, monthly_minutes, daily_sessions_target, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          'goals',
          'local-user',
          DEFAULT_GOALS.dailyMinutes,
          DEFAULT_GOALS.weeklyMinutes,
          DEFAULT_GOALS.monthlyMinutes,
          DEFAULT_GOALS.dailySessionsTarget,
          now
        );
    }

    const subjectCount = (
      this.db.prepare(`SELECT COUNT(*) as cnt FROM subjects`).get() as { cnt: number }
    ).cnt;
    if (subjectCount === 0) {
      const stmt = this.db.prepare(
        `INSERT INTO subjects (id, user_id, name, color, sort_order, topics_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const tx = this.db.transaction((subjects: Subject[]) => {
        for (const s of subjects) {
          stmt.run(
            s.id,
            'local-user',
            s.name,
            s.color,
            s.order,
            JSON.stringify(s.topics),
            s.createdAt,
            s.updatedAt
          );
        }
      });
      tx(SEED_SUBJECTS);
    }
  }

  async getSettings(): Promise<UserSettings> {
    const row = this.db.prepare(`SELECT payload_json FROM settings WHERE id = 'default'`).get() as
      { payload_json: string } | undefined;
    if (!row) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.payload_json) as Partial<UserSettings>) };
  }

  async saveSettings(updates: Partial<UserSettings>): Promise<UserSettings> {
    const current = await this.getSettings();
    const next: UserSettings = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.db
      .prepare(
        `INSERT INTO settings (id, user_id, payload_json, updated_at) VALUES ('default', 'local-user', ?, ?)
         ON CONFLICT(id) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at`
      )
      .run(JSON.stringify(next), next.updatedAt);
    return next;
  }

  async getSessions(): Promise<PomodoroSession[]> {
    const rows = this.db
      .prepare(`SELECT * FROM sessions ORDER BY start_time DESC`)
      .all() as SessionRow[];
    return rows.map(mapSessionRow);
  }

  async getSessionById(id: string): Promise<PomodoroSession | undefined> {
    const row = this.db.prepare(`SELECT * FROM sessions WHERE id = ?`).get(id) as
      SessionRow | undefined;
    return row ? mapSessionRow(row) : undefined;
  }

  async createSession(session: PomodoroSession): Promise<PomodoroSession> {
    this.db
      .prepare(
        `INSERT INTO sessions (id, user_id, date, start_time, end_time, duration_minutes, mode, subject_id, subject_name, topic_id, topic_name, notes, created_at)
         VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           date = excluded.date,
           start_time = excluded.start_time,
           end_time = excluded.end_time,
           duration_minutes = excluded.duration_minutes,
           mode = excluded.mode,
           subject_id = excluded.subject_id,
           subject_name = excluded.subject_name,
           topic_id = excluded.topic_id,
           topic_name = excluded.topic_name,
           notes = excluded.notes`
      )
      .run(
        session.id,
        session.date,
        session.startTime,
        session.endTime,
        session.durationMinutes,
        session.mode,
        session.subjectId ?? null,
        session.subjectName,
        session.topicId ?? null,
        session.topicName,
        session.notes,
        session.createdAt
      );
    return session;
  }

  async updateSession(
    id: string,
    updates: Partial<PomodoroSession>
  ): Promise<PomodoroSession | undefined> {
    const existing = await this.getSessionById(id);
    if (!existing) return undefined;
    const merged: PomodoroSession = { ...existing, ...updates, id };
    await this.createSession(merged);
    return merged;
  }

  async deleteSession(id: string): Promise<boolean> {
    const info = this.db.prepare(`DELETE FROM sessions WHERE id = ?`).run(id);
    return info.changes > 0;
  }

  async getSubjects(): Promise<Subject[]> {
    const rows = this.db
      .prepare(`SELECT * FROM subjects ORDER BY sort_order ASC`)
      .all() as SubjectRow[];
    return rows.map(mapSubjectRow);
  }

  async getSubjectById(id: string): Promise<Subject | undefined> {
    const row = this.db.prepare(`SELECT * FROM subjects WHERE id = ?`).get(id) as
      SubjectRow | undefined;
    return row ? mapSubjectRow(row) : undefined;
  }

  async createSubject(subject: Subject): Promise<Subject> {
    this.db
      .prepare(
        `INSERT INTO subjects (id, user_id, name, color, sort_order, topics_json, created_at, updated_at)
         VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           color = excluded.color,
           sort_order = excluded.sort_order,
           topics_json = excluded.topics_json,
           updated_at = excluded.updated_at`
      )
      .run(
        subject.id,
        subject.name,
        subject.color,
        subject.order,
        JSON.stringify(subject.topics),
        subject.createdAt,
        subject.updatedAt
      );
    return subject;
  }

  async updateSubject(id: string, updates: Partial<Subject>): Promise<Subject | undefined> {
    const existing = await this.getSubjectById(id);
    if (!existing) return undefined;
    const merged: Subject = {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.createSubject(merged);
    return merged;
  }

  async deleteSubject(id: string): Promise<boolean> {
    const info = this.db.prepare(`DELETE FROM subjects WHERE id = ?`).run(id);
    return info.changes > 0;
  }

  async getTasks(): Promise<StudyTask[]> {
    const rows = this.db.prepare(`SELECT * FROM tasks ORDER BY created_at DESC`).all() as TaskRow[];
    return rows.map(mapTaskRow);
  }

  async getTaskById(id: string): Promise<StudyTask | undefined> {
    const row = this.db.prepare(`SELECT * FROM tasks WHERE id = ?`).get(id) as TaskRow | undefined;
    return row ? mapTaskRow(row) : undefined;
  }

  async createTask(task: StudyTask): Promise<StudyTask> {
    this.db
      .prepare(
        `INSERT INTO tasks (id, user_id, date, title, subject_name, estimated_minutes, priority, status, created_at, updated_at)
         VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           date = excluded.date,
           title = excluded.title,
           subject_name = excluded.subject_name,
           estimated_minutes = excluded.estimated_minutes,
           priority = excluded.priority,
           status = excluded.status,
           updated_at = excluded.updated_at`
      )
      .run(
        task.id,
        task.date,
        task.title,
        task.subjectName ?? null,
        task.estimatedMinutes,
        task.priority,
        task.status,
        task.createdAt,
        task.updatedAt
      );
    return task;
  }

  async updateTask(id: string, updates: Partial<StudyTask>): Promise<StudyTask | undefined> {
    const existing = await this.getTaskById(id);
    if (!existing) return undefined;
    const merged: StudyTask = {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.createTask(merged);
    return merged;
  }

  async deleteTask(id: string): Promise<boolean> {
    const info = this.db.prepare(`DELETE FROM tasks WHERE id = ?`).run(id);
    return info.changes > 0;
  }

  async getNotes(): Promise<StudyNote[]> {
    const rows = this.db.prepare(`SELECT * FROM notes ORDER BY updated_at DESC`).all() as NoteRow[];
    return rows.map(mapNoteRow);
  }

  async getNoteById(id: string): Promise<StudyNote | undefined> {
    const row = this.db.prepare(`SELECT * FROM notes WHERE id = ?`).get(id) as NoteRow | undefined;
    return row ? mapNoteRow(row) : undefined;
  }

  async createNote(note: StudyNote): Promise<StudyNote> {
    this.db
      .prepare(
        `INSERT INTO notes (id, user_id, title, content, tags_json, created_at, updated_at)
         VALUES (?, 'local-user', ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           content = excluded.content,
           tags_json = excluded.tags_json,
           updated_at = excluded.updated_at`
      )
      .run(
        note.id,
        note.title,
        note.content,
        JSON.stringify(note.tags),
        note.createdAt,
        note.updatedAt
      );
    return note;
  }

  async updateNote(id: string, updates: Partial<StudyNote>): Promise<StudyNote | undefined> {
    const existing = await this.getNoteById(id);
    if (!existing) return undefined;
    const merged: StudyNote = {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.createNote(merged);
    return merged;
  }

  async deleteNote(id: string): Promise<boolean> {
    const info = this.db.prepare(`DELETE FROM notes WHERE id = ?`).run(id);
    return info.changes > 0;
  }

  async getGoals(): Promise<StudyGoals> {
    const row = this.db.prepare(`SELECT * FROM goals WHERE id = 'goals'`).get() as
      GoalsRow | undefined;
    return row ? mapGoalsRow(row) : { ...DEFAULT_GOALS };
  }

  async saveGoals(updates: Partial<StudyGoals>): Promise<StudyGoals> {
    const current = await this.getGoals();
    const next: StudyGoals = {
      ...current,
      ...updates,
      id: 'goals',
      updatedAt: new Date().toISOString(),
    };
    this.db
      .prepare(
        `INSERT INTO goals (id, user_id, daily_minutes, weekly_minutes, monthly_minutes, daily_sessions_target, updated_at)
         VALUES ('goals', 'local-user', ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           daily_minutes = excluded.daily_minutes,
           weekly_minutes = excluded.weekly_minutes,
           monthly_minutes = excluded.monthly_minutes,
           daily_sessions_target = excluded.daily_sessions_target,
           updated_at = excluded.updated_at`
      )
      .run(
        next.dailyMinutes,
        next.weeklyMinutes,
        next.monthlyMinutes,
        next.dailySessionsTarget,
        next.updatedAt
      );
    return next;
  }

  async reorderSubjects(subjects: Subject[]): Promise<Subject[]> {
    const stmt = this.db.prepare(`UPDATE subjects SET sort_order = ?, updated_at = ? WHERE id = ?`);
    const now = new Date().toISOString();
    const tx = this.db.transaction((items: Subject[]) => {
      for (const s of items) {
        stmt.run(s.order, now, s.id);
      }
    });
    tx(subjects);
    return this.getSubjects();
  }

  async importAll(payload: {
    settings?: Partial<UserSettings>;
    sessions?: PomodoroSession[];
    subjects?: Subject[];
    tasks?: StudyTask[];
    notes?: StudyNote[];
    goals?: Partial<StudyGoals>;
  }): Promise<void> {
    const tx = this.db.transaction(() => {
      this.db.prepare(`DELETE FROM sessions`).run();
      this.db.prepare(`DELETE FROM subjects`).run();
      this.db.prepare(`DELETE FROM tasks`).run();
      this.db.prepare(`DELETE FROM notes`).run();

      const sesStmt = this.db.prepare(
        `INSERT INTO sessions (id, user_id, date, start_time, end_time, duration_minutes, mode, subject_id, subject_name, topic_id, topic_name, notes, created_at)
         VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const s of payload.sessions ?? []) {
        sesStmt.run(
          s.id,
          s.date,
          s.startTime,
          s.endTime,
          s.durationMinutes,
          s.mode,
          s.subjectId ?? null,
          s.subjectName,
          s.topicId ?? null,
          s.topicName,
          s.notes ?? '',
          s.createdAt
        );
      }

      const subStmt = this.db.prepare(
        `INSERT INTO subjects (id, user_id, name, color, sort_order, topics_json, created_at, updated_at)
         VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?)`
      );
      for (const sub of payload.subjects ?? []) {
        subStmt.run(
          sub.id,
          sub.name,
          sub.color,
          sub.order,
          JSON.stringify(sub.topics ?? []),
          sub.createdAt,
          sub.updatedAt
        );
      }

      const taskStmt = this.db.prepare(
        `INSERT INTO tasks (id, user_id, date, title, subject_name, estimated_minutes, priority, status, created_at, updated_at)
         VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const t of payload.tasks ?? []) {
        taskStmt.run(
          t.id,
          t.date,
          t.title,
          t.subjectName ?? null,
          t.estimatedMinutes,
          t.priority,
          t.status,
          t.createdAt,
          t.updatedAt
        );
      }

      const noteStmt = this.db.prepare(
        `INSERT INTO notes (id, user_id, title, content, tags_json, created_at, updated_at)
         VALUES (?, 'local-user', ?, ?, ?, ?, ?)`
      );
      for (const n of payload.notes ?? []) {
        noteStmt.run(
          n.id,
          n.title,
          n.content,
          JSON.stringify(n.tags ?? []),
          n.createdAt,
          n.updatedAt
        );
      }
    });

    tx();

    if (payload.settings) {
      await this.saveSettings(payload.settings);
    }
    if (payload.goals) {
      await this.saveGoals(payload.goals);
    }
  }

  async clearAll(): Promise<void> {
    const tx = this.db.transaction(() => {
      this.db.prepare(`DELETE FROM sessions`).run();
      this.db.prepare(`DELETE FROM subjects`).run();
      this.db.prepare(`DELETE FROM tasks`).run();
      this.db.prepare(`DELETE FROM notes`).run();
    });
    tx();
    await this.saveSettings(DEFAULT_SETTINGS);
    await this.saveGoals(DEFAULT_GOALS);
  }

  close(): void {
    this.db.close();
  }
}

export const createSqliteStorage = (dbPath?: string): StorageAdapter =>
  new SqliteStorageService(dbPath);

export const storageService: StorageAdapter = new SqliteStorageService();
