import {
  ExportPayload,
  PomodoroSession,
  StudyGoals,
  StudyNote,
  StudyTask,
  Subject,
  UserSettings,
} from '@/types';
import { DEFAULT_SETTINGS, toLocalDateKey } from '@/utils/constants';

const DB_NAME = 'focusflow_db';
const DB_VERSION = 1;

export const STORES = {
  SESSIONS: 'sessions',
  SUBJECTS: 'subjects',
  TASKS: 'tasks',
  NOTES: 'notes',
  GOALS: 'goals',
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

const SEED_FLAG_KEY = 'focusflow_seeded_v1';

const getSeedSubjects = (): Subject[] => {
  const now = new Date().toISOString();
  return [
    {
      id: 'sub-dsa',
      name: 'DSA',
      color: '#3B82F6',
      order: 0,
      createdAt: now,
      updatedAt: now,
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
      createdAt: now,
      updatedAt: now,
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
      createdAt: now,
      updatedAt: now,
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
};

const getSeedTasks = (): StudyTask[] => {
  const today = toLocalDateKey();
  const now = new Date().toISOString();
  return [
    {
      id: 'task-1',
      date: today,
      title: 'Solve 3 Graph BFS/DFS medium problems',
      subjectName: 'DSA',
      estimatedMinutes: 50,
      priority: 'high',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-2',
      date: today,
      title: 'Review Paging & TLB hit ratio examples',
      subjectName: 'Operating Systems',
      estimatedMinutes: 30,
      priority: 'medium',
      status: 'completed',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-3',
      date: today,
      title: 'Summarize TCP congestion window states',
      subjectName: 'Networking',
      estimatedMinutes: 25,
      priority: 'low',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
  ];
};

const getSeedSessions = (): PomodoroSession[] => {
  const now = Date.now();
  const makeSession = (
    id: string,
    daysAgo: number,
    durationMinutes: number,
    subjectName: string,
    topicName: string,
    notes: string
  ): PomodoroSession => {
    const end = new Date(now - daysAgo * 86_400_000);
    const start = new Date(end.getTime() - durationMinutes * 60_000);
    return {
      id,
      date: toLocalDateKey(end),
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      durationMinutes,
      mode: 'pomodoro',
      subjectName,
      topicName,
      notes,
      createdAt: end.toISOString(),
    };
  };

  return [
    makeSession('ses-1', 0, 25, 'DSA', 'Graphs', 'Completed topological sort implementation'),
    makeSession(
      'ses-2',
      1,
      25,
      'Operating Systems',
      'Memory Management',
      'Reviewed page replacement'
    ),
    makeSession('ses-3', 1, 25, 'DSA', 'Sorting', 'Quick sort partition edge cases'),
    makeSession(
      'ses-4',
      2,
      25,
      'Networking',
      'Transport Layer',
      'TCP slow start & congestion avoidance'
    ),
    makeSession('ses-5', 3, 25, 'DSA', 'Arrays', 'Sliding window maximum'),
  ];
};

const getSeedNotes = (): StudyNote[] => {
  const now = new Date().toISOString();
  return [
    {
      id: 'note-1',
      title: 'Graph Traversal Quick Cheat Sheet',
      content:
        '# Graph Traversals\n\n> Choose **BFS** for shortest unweighted paths and **DFS** for cycle detection or topological ordering.\n\n- Time Complexity: `O(V + E)`\n- Space Complexity: `O(V)`\n\n```ts\nconst visited = new Set<number>();\n```',
      tags: ['DSA', 'Graphs', 'Revision'],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'note-2',
      title: 'OS Memory Paging Notes',
      content:
        '## Virtual Memory & TLB\n\n- Page fault triggers OS trap to load frame from backing store.\n- **Effective Access Time** = `(1 - p) * ma + p * page_fault_time`\n- [x] Understand multi-level page tables\n- [ ] Practice inverted page table numericals',
      tags: ['Operating Systems', 'Memory'],
      createdAt: now,
      updatedAt: now,
    },
  ];
};

export const DEFAULT_GOALS: StudyGoals = {
  id: 'goals',
  dailyMinutes: 120,
  weeklyMinutes: 600,
  monthlyMinutes: 2400,
  dailySessionsTarget: 4,
  updatedAt: new Date().toISOString(),
};

let dbPromise: Promise<IDBDatabase> | null = null;

const openDB = (): Promise<IDBDatabase> => {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.SESSIONS)) {
        db.createObjectStore(STORES.SESSIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SUBJECTS)) {
        db.createObjectStore(STORES.SUBJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.TASKS)) {
        db.createObjectStore(STORES.TASKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.NOTES)) {
        db.createObjectStore(STORES.NOTES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.GOALS)) {
        db.createObjectStore(STORES.GOALS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });

  return dbPromise;
};

const runTransaction = async <T>(
  storeName: StoreName,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const request = executor(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error(`IndexedDB error in ${storeName}`));
  });
};

export const dbService = {
  async ensureSeeded(): Promise<void> {
    if (localStorage.getItem(SEED_FLAG_KEY) === 'true') return;

    const [subjects, sessions, tasks, notes, goals] = await Promise.all([
      this.getAll<Subject>(STORES.SUBJECTS),
      this.getAll<PomodoroSession>(STORES.SESSIONS),
      this.getAll<StudyTask>(STORES.TASKS),
      this.getAll<StudyNote>(STORES.NOTES),
      this.getById<StudyGoals>(STORES.GOALS, 'goals'),
    ]);

    const db = await openDB();
    const tx = db.transaction(
      [STORES.SUBJECTS, STORES.SESSIONS, STORES.TASKS, STORES.NOTES, STORES.GOALS],
      'readwrite'
    );

    if (subjects.length === 0) {
      getSeedSubjects().forEach((item) => tx.objectStore(STORES.SUBJECTS).put(item));
    }
    if (sessions.length === 0) {
      getSeedSessions().forEach((item) => tx.objectStore(STORES.SESSIONS).put(item));
    }
    if (tasks.length === 0) {
      getSeedTasks().forEach((item) => tx.objectStore(STORES.TASKS).put(item));
    }
    if (notes.length === 0) {
      getSeedNotes().forEach((item) => tx.objectStore(STORES.NOTES).put(item));
    }
    if (!goals) {
      tx.objectStore(STORES.GOALS).put(DEFAULT_GOALS);
    }

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed seeding IndexedDB'));
    });

    localStorage.setItem(SEED_FLAG_KEY, 'true');
  },

  async getAll<T>(storeName: StoreName): Promise<T[]> {
    const items = await runTransaction<T[]>(storeName, 'readonly', (store) => store.getAll());
    return items ?? [];
  },

  async getById<T>(storeName: StoreName, id: string): Promise<T | undefined> {
    return runTransaction<T | undefined>(storeName, 'readonly', (store) => store.get(id));
  },

  async put<T>(storeName: StoreName, value: T): Promise<T> {
    await runTransaction(storeName, 'readwrite', (store) => store.put(value));
    return value;
  },

  async putMany<T>(storeName: StoreName, values: T[]): Promise<void> {
    const db = await openDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    values.forEach((v) => store.put(v));
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed batch put in ${storeName}`));
    });
  },

  async delete(storeName: StoreName, id: string): Promise<void> {
    await runTransaction(storeName, 'readwrite', (store) => store.delete(id));
  },

  async clearAll(): Promise<void> {
    const db = await openDB();
    const tx = db.transaction(
      [STORES.SESSIONS, STORES.SUBJECTS, STORES.TASKS, STORES.NOTES, STORES.GOALS],
      'readwrite'
    );
    Object.values(STORES).forEach((name) => tx.objectStore(name).clear());
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed clearing IndexedDB'));
    });
  },

  async exportAll(settings: UserSettings): Promise<ExportPayload> {
    const [sessions, subjects, tasks, notes, goals] = await Promise.all([
      this.getAll<PomodoroSession>(STORES.SESSIONS),
      this.getAll<Subject>(STORES.SUBJECTS),
      this.getAll<StudyTask>(STORES.TASKS),
      this.getAll<StudyNote>(STORES.NOTES),
      this.getById<StudyGoals>(STORES.GOALS, 'goals'),
    ]);

    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      sessions,
      subjects,
      tasks,
      notes,
      goals: goals ?? DEFAULT_GOALS,
    };
  },

  async importAll(payload: ExportPayload): Promise<UserSettings> {
    await this.clearAll();
    const db = await openDB();
    const tx = db.transaction(
      [STORES.SESSIONS, STORES.SUBJECTS, STORES.TASKS, STORES.NOTES, STORES.GOALS],
      'readwrite'
    );

    (payload.sessions ?? []).forEach((s) => tx.objectStore(STORES.SESSIONS).put(s));
    (payload.subjects ?? []).forEach((s) => tx.objectStore(STORES.SUBJECTS).put(s));
    (payload.tasks ?? []).forEach((t) => tx.objectStore(STORES.TASKS).put(t));
    (payload.notes ?? []).forEach((n) => tx.objectStore(STORES.NOTES).put(n));
    tx.objectStore(STORES.GOALS).put(payload.goals ?? DEFAULT_GOALS);

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed importing IndexedDB data'));
    });

    localStorage.setItem(SEED_FLAG_KEY, 'true');
    return { ...DEFAULT_SETTINGS, ...(payload.settings ?? {}) };
  },
};
