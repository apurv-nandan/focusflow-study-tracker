import { PomodoroSession, Subject, UserSettings } from '../types/index.js';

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
  soundVolume: 0.5,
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
          { id: 'st-10', title: 'Banker Algorithm & Prevention', completed: false, order: 0 },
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

/**
 * In-memory persistence adapter mirroring a repository pattern.
 * Can be swapped with PostgreSQL, SQLite, or MongoDB without modifying controllers.
 */
class InMemoryStorageService implements StorageAdapter {
  private settings: UserSettings = { ...DEFAULT_SETTINGS };
  private sessions: PomodoroSession[] = [];
  private subjects: Subject[] = structuredClone(SEED_SUBJECTS);

  async getSettings(): Promise<UserSettings> {
    return { ...this.settings };
  }

  async saveSettings(updates: Partial<UserSettings>): Promise<UserSettings> {
    this.settings = {
      ...this.settings,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return { ...this.settings };
  }

  async getSessions(): Promise<PomodoroSession[]> {
    return [...this.sessions].sort(
      (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    );
  }

  async getSessionById(id: string): Promise<PomodoroSession | undefined> {
    return this.sessions.find((session) => session.id === id);
  }

  async createSession(session: PomodoroSession): Promise<PomodoroSession> {
    this.sessions.unshift(session);
    return session;
  }

  async updateSession(
    id: string,
    updates: Partial<PomodoroSession>
  ): Promise<PomodoroSession | undefined> {
    const idx = this.sessions.findIndex((s) => s.id === id);
    if (idx === -1) return undefined;
    this.sessions[idx] = { ...this.sessions[idx], ...updates, id };
    return this.sessions[idx];
  }

  async deleteSession(id: string): Promise<boolean> {
    const before = this.sessions.length;
    this.sessions = this.sessions.filter((s) => s.id !== id);
    return this.sessions.length < before;
  }

  async getSubjects(): Promise<Subject[]> {
    return [...this.subjects].sort((a, b) => a.order - b.order);
  }

  async getSubjectById(id: string): Promise<Subject | undefined> {
    return this.subjects.find((sub) => sub.id === id);
  }

  async createSubject(subject: Subject): Promise<Subject> {
    this.subjects.push(subject);
    return subject;
  }

  async updateSubject(id: string, updates: Partial<Subject>): Promise<Subject | undefined> {
    const idx = this.subjects.findIndex((sub) => sub.id === id);
    if (idx === -1) return undefined;
    this.subjects[idx] = {
      ...this.subjects[idx],
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    return this.subjects[idx];
  }

  async deleteSubject(id: string): Promise<boolean> {
    const before = this.subjects.length;
    this.subjects = this.subjects.filter((sub) => sub.id !== id);
    return this.subjects.length < before;
  }
}

export const storageService: StorageAdapter = new InMemoryStorageService();
