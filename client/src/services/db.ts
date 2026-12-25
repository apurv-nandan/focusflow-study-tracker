import {
  ExportPayload,
  PomodoroSession,
  StudyGoals,
  StudyNote,
  StudyTask,
  Subject,
  UserSettings,
} from '@/types';
import { DEFAULT_SETTINGS } from '@/utils/constants';
import { sanitizeExportPayload, sanitizeSettings } from '@/utils/storage';

const DB_NAME = 'focusflow_db';
const DB_VERSION = 3;

export const STORES = {
  SESSIONS: 'sessions',
  SUBJECTS: 'subjects',
  TASKS: 'tasks',
  NOTES: 'notes',
  GOALS: 'goals',
  META: 'meta',
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

interface SeedMetaRecord {
  id: 'seed_meta';
  schemaVersion: number;
  seededAt: string;
}

interface OwnerMetaRecord {
  id: 'owner_meta';
  userId: string | null;
  updatedAt: string;
}

export const DEFAULT_GOALS: StudyGoals = {
  id: 'goals',
  dailyMinutes: 120,
  weeklyMinutes: 600,
  monthlyMinutes: 2400,
  dailySessionsTarget: 4,
  updatedAt: new Date().toISOString(),
};

let dbPromise: Promise<IDBDatabase> | null = null;

const runMigrations = (db: IDBDatabase, tx: IDBTransaction | null, oldVersion: number): void => {
  if (oldVersion < 1) {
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
  }

  if (oldVersion < 2 && tx) {
    const sessionsStore = db.objectStoreNames.contains(STORES.SESSIONS)
      ? tx.objectStore(STORES.SESSIONS)
      : null;
    if (sessionsStore && !sessionsStore.indexNames.contains('by_date')) {
      sessionsStore.createIndex('by_date', 'date', { unique: false });
    }

    const tasksStore = db.objectStoreNames.contains(STORES.TASKS)
      ? tx.objectStore(STORES.TASKS)
      : null;
    if (tasksStore && !tasksStore.indexNames.contains('by_date')) {
      tasksStore.createIndex('by_date', 'date', { unique: false });
    }
  }

  if (oldVersion < 3) {
    if (!db.objectStoreNames.contains(STORES.META)) {
      db.createObjectStore(STORES.META, { keyPath: 'id' });
    }
  }
};

const openDB = (): Promise<IDBDatabase> => {
  if (dbPromise) return dbPromise;

  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this environment'));
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      runMigrations(request.result, request.transaction, event.oldVersion);
    };

    request.onblocked = () => {
      dbPromise = null;
      reject(new Error('IndexedDB upgrade blocked by another open tab'));
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB'));
    };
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
    let resultValue: T;

    request.onsuccess = () => {
      resultValue = request.result;
    };
    request.onerror = () => reject(request.error ?? new Error(`IndexedDB error in ${storeName}`));
    tx.oncomplete = () => resolve(resultValue);
    tx.onerror = () =>
      reject(tx.error ?? new Error(`IndexedDB transaction failed in ${storeName}`));
    tx.onabort = () =>
      reject(tx.error ?? new Error(`IndexedDB transaction aborted in ${storeName}`));
  });
};

export const dbService = {
  resetConnectionForTests(): void {
    dbPromise = null;
  },

  async getOwnerUserId(): Promise<string | null> {
    const meta = await this.getById<OwnerMetaRecord>(STORES.META, 'owner_meta');
    return meta?.userId ?? null;
  },

  async setOwnerUserId(userId: string | null): Promise<void> {
    await this.put<OwnerMetaRecord>(STORES.META, {
      id: 'owner_meta',
      userId,
      updatedAt: new Date().toISOString(),
    });
  },

  async ensureSeeded(): Promise<void> {
    const [goals, seedMeta] = await Promise.all([
      this.getById<StudyGoals>(STORES.GOALS, 'goals'),
      this.getById<SeedMetaRecord>(STORES.META, 'seed_meta'),
    ]);

    if (seedMeta && seedMeta.schemaVersion >= DB_VERSION && goals) {
      return;
    }

    const db = await openDB();
    const tx = db.transaction([STORES.GOALS, STORES.META], 'readwrite');

    if (!goals) {
      tx.objectStore(STORES.GOALS).put(DEFAULT_GOALS);
    }

    tx.objectStore(STORES.META).put({
      id: 'seed_meta',
      schemaVersion: DB_VERSION,
      seededAt: seedMeta?.seededAt ?? new Date().toISOString(),
    } satisfies SeedMetaRecord);

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed initializing IndexedDB metadata'));
      tx.onabort = () => reject(tx.error ?? new Error('Aborted initializing IndexedDB metadata'));
    });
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
    if (values.length === 0) return;
    const db = await openDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    values.forEach((v) => store.put(v));
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed batch put in ${storeName}`));
      tx.onabort = () => reject(tx.error ?? new Error(`Aborted batch put in ${storeName}`));
    });
  },

  async delete(storeName: StoreName, id: string): Promise<void> {
    await runTransaction(storeName, 'readwrite', (store) => store.delete(id));
  },

  async clearAll(): Promise<void> {
    const db = await openDB();
    const tx = db.transaction(
      [STORES.SESSIONS, STORES.SUBJECTS, STORES.TASKS, STORES.NOTES, STORES.GOALS, STORES.META],
      'readwrite'
    );
    [STORES.SESSIONS, STORES.SUBJECTS, STORES.TASKS, STORES.NOTES, STORES.GOALS].forEach((name) =>
      tx.objectStore(name).clear()
    );
    tx.objectStore(STORES.META).delete('owner_meta');
    tx.objectStore(STORES.META).put({
      id: 'seed_meta',
      schemaVersion: DB_VERSION,
      seededAt: new Date().toISOString(),
    } satisfies SeedMetaRecord);

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed clearing IndexedDB'));
      tx.onabort = () => reject(tx.error ?? new Error('Aborted clearing IndexedDB'));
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

  async importAll(rawPayload: unknown): Promise<UserSettings> {
    const validated = sanitizeExportPayload(rawPayload);
    if (!validated) {
      throw new Error('Invalid FocusFlow backup payload');
    }

    const db = await openDB();
    const tx = db.transaction(
      [STORES.SESSIONS, STORES.SUBJECTS, STORES.TASKS, STORES.NOTES, STORES.GOALS, STORES.META],
      'readwrite'
    );

    [STORES.SESSIONS, STORES.SUBJECTS, STORES.TASKS, STORES.NOTES, STORES.GOALS].forEach((name) =>
      tx.objectStore(name).clear()
    );

    validated.sessions.forEach((s) => tx.objectStore(STORES.SESSIONS).put(s));
    validated.subjects.forEach((s) => tx.objectStore(STORES.SUBJECTS).put(s));
    validated.tasks.forEach((t) => tx.objectStore(STORES.TASKS).put(t));
    validated.notes.forEach((n) => tx.objectStore(STORES.NOTES).put(n));
    tx.objectStore(STORES.GOALS).put(validated.goals ?? DEFAULT_GOALS);
    tx.objectStore(STORES.META).put({
      id: 'seed_meta',
      schemaVersion: DB_VERSION,
      seededAt: new Date().toISOString(),
    } satisfies SeedMetaRecord);

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed importing IndexedDB data'));
      tx.onabort = () => reject(tx.error ?? new Error('Aborted importing IndexedDB data'));
    });

    return sanitizeSettings({ ...DEFAULT_SETTINGS, ...validated.settings });
  },
};
