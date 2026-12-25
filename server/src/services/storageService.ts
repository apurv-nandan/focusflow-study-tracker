import crypto from 'node:crypto';
import Database from 'better-sqlite3';
import {
  PomodoroSession,
  PublicUser,
  StudyGoals,
  StudyNote,
  StudyTask,
  Subject,
  Topic,
  UserRecord,
  UserSettings,
} from '../types/index.js';
import { hashPassword } from '../utils/cryptoAuth.js';
import { initializeSqliteDatabase } from './database.js';

export interface StorageAdapter {
  // Users & Auth
  getUserById(id: string): Promise<UserRecord | undefined>;
  getUserByIdentifier(identifier: string): Promise<UserRecord | undefined>;
  getUserByGoogleSub(googleSub: string): Promise<UserRecord | undefined>;
  listPublicUsers(): Promise<PublicUser[]>;
  createUser(user: UserRecord): Promise<UserRecord>;
  updateUserLogin(id: string, updates: Partial<UserRecord>): Promise<void>;

  // Study Data (scoped strictly by userId)
  getSettings(userId: string): Promise<UserSettings>;
  saveSettings(userId: string, settings: Partial<UserSettings>): Promise<UserSettings>;
  getSessions(userId: string): Promise<PomodoroSession[]>;
  getSessionById(userId: string, id: string): Promise<PomodoroSession | undefined>;
  createSession(userId: string, session: PomodoroSession): Promise<PomodoroSession>;
  updateSession(
    userId: string,
    id: string,
    updates: Partial<PomodoroSession>
  ): Promise<PomodoroSession | undefined>;
  deleteSession(userId: string, id: string): Promise<boolean>;
  getSubjects(userId: string): Promise<Subject[]>;
  getSubjectById(userId: string, id: string): Promise<Subject | undefined>;
  createSubject(userId: string, subject: Subject): Promise<Subject>;
  updateSubject(
    userId: string,
    id: string,
    updates: Partial<Subject>
  ): Promise<Subject | undefined>;
  deleteSubject(userId: string, id: string): Promise<boolean>;
  getTasks(userId: string): Promise<StudyTask[]>;
  getTaskById(userId: string, id: string): Promise<StudyTask | undefined>;
  createTask(userId: string, task: StudyTask): Promise<StudyTask>;
  updateTask(
    userId: string,
    id: string,
    updates: Partial<StudyTask>
  ): Promise<StudyTask | undefined>;
  deleteTask(userId: string, id: string): Promise<boolean>;
  getNotes(userId: string): Promise<StudyNote[]>;
  getNoteById(userId: string, id: string): Promise<StudyNote | undefined>;
  createNote(userId: string, note: StudyNote): Promise<StudyNote>;
  updateNote(
    userId: string,
    id: string,
    updates: Partial<StudyNote>
  ): Promise<StudyNote | undefined>;
  deleteNote(userId: string, id: string): Promise<boolean>;
  getGoals(userId: string): Promise<StudyGoals>;
  saveGoals(userId: string, goals: Partial<StudyGoals>): Promise<StudyGoals>;
  reorderSubjects(userId: string, subjects: Subject[]): Promise<Subject[]>;
  importAll(
    userId: string,
    payload: {
      settings?: Partial<UserSettings>;
      sessions?: PomodoroSession[];
      subjects?: Subject[];
      tasks?: StudyTask[];
      notes?: StudyNote[];
      goals?: Partial<StudyGoals>;
    }
  ): Promise<void>;
  clearAll(userId: string): Promise<void>;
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

const buildSeedSubjects = (userId: string): Subject[] => {
  const now = new Date().toISOString();
  const prefix = `${userId}-`;
  return [
    {
      id: `${prefix}sub-dsa`,
      name: 'DSA',
      color: '#3B82F6',
      order: 0,
      createdAt: now,
      updatedAt: now,
      topics: [
        {
          id: `${prefix}top-arrays`,
          title: 'Arrays',
          completed: true,
          order: 0,
          subtopics: [
            {
              id: `${prefix}st-1`,
              title: 'Two Pointers & Sliding Window',
              completed: true,
              order: 0,
            },
            {
              id: `${prefix}st-2`,
              title: 'Prefix Sums & Kadane Algorithm',
              completed: true,
              order: 1,
            },
          ],
        },
        {
          id: `${prefix}top-sorting`,
          title: 'Sorting',
          completed: false,
          order: 1,
          subtopics: [
            { id: `${prefix}st-3`, title: 'Merge Sort & Quick Sort', completed: true, order: 0 },
            { id: `${prefix}st-4`, title: 'Counting & Radix Sort', completed: false, order: 1 },
          ],
        },
        {
          id: `${prefix}top-graphs`,
          title: 'Graphs',
          completed: false,
          order: 2,
          subtopics: [
            { id: `${prefix}st-5`, title: 'BFS & DFS Traversals', completed: true, order: 0 },
            {
              id: `${prefix}st-6`,
              title: 'Dijkstra & Topological Sort',
              completed: false,
              order: 1,
            },
          ],
        },
        {
          id: `${prefix}top-dp`,
          title: 'Dynamic Programming',
          completed: false,
          order: 3,
          subtopics: [
            { id: `${prefix}st-7`, title: '1D & 2D Memoization', completed: false, order: 0 },
            { id: `${prefix}st-8`, title: 'Knapsack & LCS Patterns', completed: false, order: 1 },
          ],
        },
      ],
    },
    {
      id: `${prefix}sub-os`,
      name: 'Operating Systems',
      color: '#10B981',
      order: 1,
      createdAt: now,
      updatedAt: now,
      topics: [
        {
          id: `${prefix}top-cpu`,
          title: 'CPU Scheduling',
          completed: true,
          order: 0,
          subtopics: [
            { id: `${prefix}st-9`, title: 'FCFS, SJF & Round Robin', completed: true, order: 0 },
          ],
        },
        {
          id: `${prefix}top-deadlock`,
          title: 'Deadlock',
          completed: false,
          order: 1,
          subtopics: [
            {
              id: `${prefix}st-10`,
              title: "Banker's Algorithm & Prevention",
              completed: false,
              order: 0,
            },
          ],
        },
        {
          id: `${prefix}top-memory`,
          title: 'Memory Management',
          completed: false,
          order: 2,
          subtopics: [
            {
              id: `${prefix}st-11`,
              title: 'Paging, Segmentation & Virtual Memory',
              completed: false,
              order: 0,
            },
          ],
        },
      ],
    },
    {
      id: `${prefix}sub-net`,
      name: 'Networking',
      color: '#8B5CF6',
      order: 2,
      createdAt: now,
      updatedAt: now,
      topics: [
        {
          id: `${prefix}top-transport`,
          title: 'Transport Layer',
          completed: false,
          order: 0,
          subtopics: [
            {
              id: `${prefix}st-12`,
              title: 'TCP Handshake & Congestion Control',
              completed: true,
              order: 0,
            },
            { id: `${prefix}st-13`, title: 'UDP vs TCP Reliability', completed: false, order: 1 },
          ],
        },
        {
          id: `${prefix}top-app`,
          title: 'Application Layer',
          completed: false,
          order: 1,
          subtopics: [
            { id: `${prefix}st-14`, title: 'HTTP/3, DNS & TLS', completed: false, order: 0 },
          ],
        },
      ],
    },
  ];
};

interface UserRow {
  id: string;
  login_id: string | null;
  email: string | null;
  name: string;
  role: 'user' | 'admin';
  auth_provider: 'local' | 'google';
  password_hash: string | null;
  google_sub: string | null;
  created_at: string;
  last_login_at: string | null;
}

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
  daily_minutes: number;
  weekly_minutes: number;
  monthly_minutes: number;
  daily_sessions_target: number;
  updated_at: string;
}

const mapUserRow = (row: UserRow): UserRecord => ({
  id: row.id,
  loginId: row.login_id ?? row.email ?? row.id,
  email: row.email,
  name: row.name,
  role: row.role ?? 'user',
  authProvider: row.auth_provider ?? 'local',
  passwordHash: row.password_hash,
  googleSub: row.google_sub,
  createdAt: row.created_at,
  lastLoginAt: row.last_login_at,
});

export const toPublicUser = (user: UserRecord): PublicUser => ({
  id: user.id,
  loginId: user.loginId,
  email: user.email,
  name: user.name,
  role: user.role,
  authProvider: user.authProvider,
  createdAt: user.createdAt,
  lastLoginAt: user.lastLoginAt,
});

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
    this.ensureAdminAccount();
  }

  private ensureAdminAccount(): void {
    const adminLoginId = (process.env.ADMIN_LOGIN_ID ?? 'admin').trim().toLowerCase();
    const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@focusflow.local').trim().toLowerCase();
    const existing = this.db
      .prepare(`SELECT * FROM users WHERE role = 'admin' OR login_id = ?`)
      .get(adminLoginId) as UserRow | undefined;

    const envPassword = process.env.ADMIN_PASSWORD;
    const now = new Date().toISOString();

    if (!existing) {
      const initialPassword =
        envPassword && envPassword.length >= 8
          ? envPassword
          : `${crypto.randomBytes(9).toString('base64url')}A1`;
      const adminId = 'admin-user';
      this.db
        .prepare(
          `INSERT INTO users (id, login_id, email, name, role, auth_provider, password_hash, google_sub, created_at, last_login_at)
           VALUES (?, ?, ?, ?, 'admin', 'local', ?, NULL, ?, NULL)`
        )
        .run(
          adminId,
          adminLoginId,
          adminEmail,
          'FocusFlow Admin',
          hashPassword(initialPassword),
          now
        );

      this.seedUserDefaults(adminId);

      if (process.env.NODE_ENV !== 'test' && !envPassword) {
        console.log(
          `[FocusFlow Admin] Provisioned admin loginId="${adminLoginId}" with generated password="${initialPassword}" (set ADMIN_PASSWORD in .env to override).`
        );
      }
    } else if (envPassword && envPassword.length >= 8) {
      this.db
        .prepare(`UPDATE users SET password_hash = ?, role = 'admin' WHERE id = ?`)
        .run(hashPassword(envPassword), existing.id);
    }
  }

  private seedUserDefaults(userId: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT OR IGNORE INTO settings (id, user_id, payload_json, updated_at) VALUES (?, ?, ?, ?)`
      )
      .run(
        `settings:${userId}`,
        userId,
        JSON.stringify({ ...DEFAULT_SETTINGS, updatedAt: now }),
        now
      );

    this.db
      .prepare(
        `INSERT OR IGNORE INTO goals (id, user_id, daily_minutes, weekly_minutes, monthly_minutes, daily_sessions_target, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        `goals:${userId}`,
        userId,
        DEFAULT_GOALS.dailyMinutes,
        DEFAULT_GOALS.weeklyMinutes,
        DEFAULT_GOALS.monthlyMinutes,
        DEFAULT_GOALS.dailySessionsTarget,
        now
      );

    const existingSubCount = (
      this.db.prepare(`SELECT COUNT(*) as cnt FROM subjects WHERE user_id = ?`).get(userId) as {
        cnt: number;
      }
    ).cnt;
    if (existingSubCount === 0) {
      const stmt = this.db.prepare(
        `INSERT OR IGNORE INTO subjects (id, user_id, name, color, sort_order, topics_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const s of buildSeedSubjects(userId)) {
        stmt.run(
          s.id,
          userId,
          s.name,
          s.color,
          s.order,
          JSON.stringify(s.topics),
          s.createdAt,
          s.updatedAt
        );
      }
    }
  }

  async getUserById(id: string): Promise<UserRecord | undefined> {
    const row = this.db.prepare(`SELECT * FROM users WHERE id = ?`).get(id) as UserRow | undefined;
    return row ? mapUserRow(row) : undefined;
  }

  async getUserByIdentifier(identifier: string): Promise<UserRecord | undefined> {
    const normalized = identifier.trim().toLowerCase();
    const row = this.db
      .prepare(`SELECT * FROM users WHERE lower(login_id) = ? OR lower(email) = ?`)
      .get(normalized, normalized) as UserRow | undefined;
    return row ? mapUserRow(row) : undefined;
  }

  async getUserByGoogleSub(googleSub: string): Promise<UserRecord | undefined> {
    const row = this.db.prepare(`SELECT * FROM users WHERE google_sub = ?`).get(googleSub) as
      UserRow | undefined;
    return row ? mapUserRow(row) : undefined;
  }

  async listPublicUsers(): Promise<PublicUser[]> {
    const rows = this.db.prepare(`SELECT * FROM users ORDER BY created_at DESC`).all() as UserRow[];
    return rows.map((r) => toPublicUser(mapUserRow(r)));
  }

  async createUser(user: UserRecord): Promise<UserRecord> {
    this.db
      .prepare(
        `INSERT INTO users (id, login_id, email, name, role, auth_provider, password_hash, google_sub, created_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        user.id,
        user.loginId.toLowerCase(),
        user.email ? user.email.toLowerCase() : null,
        user.name,
        user.role,
        user.authProvider,
        user.passwordHash,
        user.googleSub,
        user.createdAt,
        user.lastLoginAt
      );
    this.seedUserDefaults(user.id);
    return user;
  }

  async updateUserLogin(id: string, updates: Partial<UserRecord>): Promise<void> {
    const current = await this.getUserById(id);
    if (!current) return;
    this.db
      .prepare(
        `UPDATE users SET name = ?, google_sub = ?, auth_provider = ?, last_login_at = ? WHERE id = ?`
      )
      .run(
        updates.name ?? current.name,
        updates.googleSub ?? current.googleSub,
        updates.authProvider ?? current.authProvider,
        updates.lastLoginAt ?? current.lastLoginAt,
        id
      );
  }

  async getSettings(userId: string): Promise<UserSettings> {
    const row = this.db
      .prepare(`SELECT payload_json FROM settings WHERE user_id = ?`)
      .get(userId) as { payload_json: string } | undefined;
    if (!row) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.payload_json) as Partial<UserSettings>) };
  }

  async saveSettings(userId: string, updates: Partial<UserSettings>): Promise<UserSettings> {
    const current = await this.getSettings(userId);
    const next: UserSettings = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.db
      .prepare(
        `INSERT INTO settings (id, user_id, payload_json, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at`
      )
      .run(`settings:${userId}`, userId, JSON.stringify(next), next.updatedAt);
    return next;
  }

  async getSessions(userId: string): Promise<PomodoroSession[]> {
    const rows = this.db
      .prepare(`SELECT * FROM sessions WHERE user_id = ? ORDER BY start_time DESC`)
      .all(userId) as SessionRow[];
    return rows.map(mapSessionRow);
  }

  async getSessionById(userId: string, id: string): Promise<PomodoroSession | undefined> {
    const row = this.db
      .prepare(`SELECT * FROM sessions WHERE id = ? AND user_id = ?`)
      .get(id, userId) as SessionRow | undefined;
    return row ? mapSessionRow(row) : undefined;
  }

  async createSession(userId: string, session: PomodoroSession): Promise<PomodoroSession> {
    this.db
      .prepare(
        `INSERT INTO sessions (id, user_id, date, start_time, end_time, duration_minutes, mode, subject_id, subject_name, topic_id, topic_name, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
           notes = excluded.notes
         WHERE sessions.user_id = excluded.user_id`
      )
      .run(
        session.id,
        userId,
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
    userId: string,
    id: string,
    updates: Partial<PomodoroSession>
  ): Promise<PomodoroSession | undefined> {
    const existing = await this.getSessionById(userId, id);
    if (!existing) return undefined;
    const merged: PomodoroSession = { ...existing, ...updates, id };
    await this.createSession(userId, merged);
    return merged;
  }

  async deleteSession(userId: string, id: string): Promise<boolean> {
    const info = this.db
      .prepare(`DELETE FROM sessions WHERE id = ? AND user_id = ?`)
      .run(id, userId);
    return info.changes > 0;
  }

  async getSubjects(userId: string): Promise<Subject[]> {
    const rows = this.db
      .prepare(`SELECT * FROM subjects WHERE user_id = ? ORDER BY sort_order ASC`)
      .all(userId) as SubjectRow[];
    return rows.map(mapSubjectRow);
  }

  async getSubjectById(userId: string, id: string): Promise<Subject | undefined> {
    const row = this.db
      .prepare(`SELECT * FROM subjects WHERE id = ? AND user_id = ?`)
      .get(id, userId) as SubjectRow | undefined;
    return row ? mapSubjectRow(row) : undefined;
  }

  async createSubject(userId: string, subject: Subject): Promise<Subject> {
    this.db
      .prepare(
        `INSERT INTO subjects (id, user_id, name, color, sort_order, topics_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           color = excluded.color,
           sort_order = excluded.sort_order,
           topics_json = excluded.topics_json,
           updated_at = excluded.updated_at
         WHERE subjects.user_id = excluded.user_id`
      )
      .run(
        subject.id,
        userId,
        subject.name,
        subject.color,
        subject.order,
        JSON.stringify(subject.topics),
        subject.createdAt,
        subject.updatedAt
      );
    return subject;
  }

  async updateSubject(
    userId: string,
    id: string,
    updates: Partial<Subject>
  ): Promise<Subject | undefined> {
    const existing = await this.getSubjectById(userId, id);
    if (!existing) return undefined;
    const merged: Subject = {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.createSubject(userId, merged);
    return merged;
  }

  async deleteSubject(userId: string, id: string): Promise<boolean> {
    const info = this.db
      .prepare(`DELETE FROM subjects WHERE id = ? AND user_id = ?`)
      .run(id, userId);
    return info.changes > 0;
  }

  async getTasks(userId: string): Promise<StudyTask[]> {
    const rows = this.db
      .prepare(`SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC`)
      .all(userId) as TaskRow[];
    return rows.map(mapTaskRow);
  }

  async getTaskById(userId: string, id: string): Promise<StudyTask | undefined> {
    const row = this.db
      .prepare(`SELECT * FROM tasks WHERE id = ? AND user_id = ?`)
      .get(id, userId) as TaskRow | undefined;
    return row ? mapTaskRow(row) : undefined;
  }

  async createTask(userId: string, task: StudyTask): Promise<StudyTask> {
    this.db
      .prepare(
        `INSERT INTO tasks (id, user_id, date, title, subject_name, estimated_minutes, priority, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           date = excluded.date,
           title = excluded.title,
           subject_name = excluded.subject_name,
           estimated_minutes = excluded.estimated_minutes,
           priority = excluded.priority,
           status = excluded.status,
           updated_at = excluded.updated_at
         WHERE tasks.user_id = excluded.user_id`
      )
      .run(
        task.id,
        userId,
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

  async updateTask(
    userId: string,
    id: string,
    updates: Partial<StudyTask>
  ): Promise<StudyTask | undefined> {
    const existing = await this.getTaskById(userId, id);
    if (!existing) return undefined;
    const merged: StudyTask = {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.createTask(userId, merged);
    return merged;
  }

  async deleteTask(userId: string, id: string): Promise<boolean> {
    const info = this.db.prepare(`DELETE FROM tasks WHERE id = ? AND user_id = ?`).run(id, userId);
    return info.changes > 0;
  }

  async getNotes(userId: string): Promise<StudyNote[]> {
    const rows = this.db
      .prepare(`SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC`)
      .all(userId) as NoteRow[];
    return rows.map(mapNoteRow);
  }

  async getNoteById(userId: string, id: string): Promise<StudyNote | undefined> {
    const row = this.db
      .prepare(`SELECT * FROM notes WHERE id = ? AND user_id = ?`)
      .get(id, userId) as NoteRow | undefined;
    return row ? mapNoteRow(row) : undefined;
  }

  async createNote(userId: string, note: StudyNote): Promise<StudyNote> {
    this.db
      .prepare(
        `INSERT INTO notes (id, user_id, title, content, tags_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           content = excluded.content,
           tags_json = excluded.tags_json,
           updated_at = excluded.updated_at
         WHERE notes.user_id = excluded.user_id`
      )
      .run(
        note.id,
        userId,
        note.title,
        note.content,
        JSON.stringify(note.tags),
        note.createdAt,
        note.updatedAt
      );
    return note;
  }

  async updateNote(
    userId: string,
    id: string,
    updates: Partial<StudyNote>
  ): Promise<StudyNote | undefined> {
    const existing = await this.getNoteById(userId, id);
    if (!existing) return undefined;
    const merged: StudyNote = {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.createNote(userId, merged);
    return merged;
  }

  async deleteNote(userId: string, id: string): Promise<boolean> {
    const info = this.db.prepare(`DELETE FROM notes WHERE id = ? AND user_id = ?`).run(id, userId);
    return info.changes > 0;
  }

  async getGoals(userId: string): Promise<StudyGoals> {
    const row = this.db.prepare(`SELECT * FROM goals WHERE user_id = ?`).get(userId) as
      GoalsRow | undefined;
    return row ? mapGoalsRow(row) : { ...DEFAULT_GOALS };
  }

  async saveGoals(userId: string, updates: Partial<StudyGoals>): Promise<StudyGoals> {
    const current = await this.getGoals(userId);
    const next: StudyGoals = {
      ...current,
      ...updates,
      id: 'goals',
      updatedAt: new Date().toISOString(),
    };
    this.db
      .prepare(
        `INSERT INTO goals (id, user_id, daily_minutes, weekly_minutes, monthly_minutes, daily_sessions_target, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           daily_minutes = excluded.daily_minutes,
           weekly_minutes = excluded.weekly_minutes,
           monthly_minutes = excluded.monthly_minutes,
           daily_sessions_target = excluded.daily_sessions_target,
           updated_at = excluded.updated_at`
      )
      .run(
        `goals:${userId}`,
        userId,
        next.dailyMinutes,
        next.weeklyMinutes,
        next.monthlyMinutes,
        next.dailySessionsTarget,
        next.updatedAt
      );
    return next;
  }

  async reorderSubjects(userId: string, subjects: Subject[]): Promise<Subject[]> {
    const stmt = this.db.prepare(
      `UPDATE subjects SET sort_order = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    );
    const now = new Date().toISOString();
    const tx = this.db.transaction((items: Subject[]) => {
      for (const s of items) {
        stmt.run(s.order, now, s.id, userId);
      }
    });
    tx(subjects);
    return this.getSubjects(userId);
  }

  async importAll(
    userId: string,
    payload: {
      settings?: Partial<UserSettings>;
      sessions?: PomodoroSession[];
      subjects?: Subject[];
      tasks?: StudyTask[];
      notes?: StudyNote[];
      goals?: Partial<StudyGoals>;
    }
  ): Promise<void> {
    const tx = this.db.transaction(() => {
      this.db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(userId);
      this.db.prepare(`DELETE FROM subjects WHERE user_id = ?`).run(userId);
      this.db.prepare(`DELETE FROM tasks WHERE user_id = ?`).run(userId);
      this.db.prepare(`DELETE FROM notes WHERE user_id = ?`).run(userId);

      const sesStmt = this.db.prepare(
        `INSERT INTO sessions (id, user_id, date, start_time, end_time, duration_minutes, mode, subject_id, subject_name, topic_id, topic_name, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const s of payload.sessions ?? []) {
        sesStmt.run(
          s.id,
          userId,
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
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const sub of payload.subjects ?? []) {
        subStmt.run(
          sub.id,
          userId,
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
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const t of payload.tasks ?? []) {
        taskStmt.run(
          t.id,
          userId,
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
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      for (const n of payload.notes ?? []) {
        noteStmt.run(
          n.id,
          userId,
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
      await this.saveSettings(userId, payload.settings);
    }
    if (payload.goals) {
      await this.saveGoals(userId, payload.goals);
    }
  }

  async clearAll(userId: string): Promise<void> {
    const tx = this.db.transaction(() => {
      this.db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(userId);
      this.db.prepare(`DELETE FROM subjects WHERE user_id = ?`).run(userId);
      this.db.prepare(`DELETE FROM tasks WHERE user_id = ?`).run(userId);
      this.db.prepare(`DELETE FROM notes WHERE user_id = ?`).run(userId);
    });
    tx();
    await this.saveSettings(userId, DEFAULT_SETTINGS);
    await this.saveGoals(userId, DEFAULT_GOALS);
  }

  close(): void {
    this.db.close();
  }
}

export const createSqliteStorage = (dbPath?: string): StorageAdapter =>
  new SqliteStorageService(dbPath);

export const storageService: StorageAdapter = new SqliteStorageService();
