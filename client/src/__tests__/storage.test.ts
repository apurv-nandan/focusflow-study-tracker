import { beforeEach, describe, expect, it } from 'vitest';
import { dbService, STORES } from '@/services/db';
import { PomodoroSession, StudyTask } from '@/types';
import { DEFAULT_SETTINGS } from '@/utils/constants';
import {
  safeLocalStorageGet,
  safeLocalStorageSet,
  sanitizeExportPayload,
  sanitizeSettings,
} from '@/utils/storage';

describe('IndexedDB & safe localStorage utilities', () => {
  beforeEach(async () => {
    localStorage.clear();
    dbService.resetConnectionForTests();
    await dbService.ensureSeeded();
    await dbService.clearAll();
  });

  it('initializes an empty database without pre-fed sessions, subjects, tasks, or notes', async () => {
    await dbService.ensureSeeded();
    const [sessions, subjects, tasks, notes] = await Promise.all([
      dbService.getAll<PomodoroSession>(STORES.SESSIONS),
      dbService.getAll(STORES.SUBJECTS),
      dbService.getAll<StudyTask>(STORES.TASKS),
      dbService.getAll(STORES.NOTES),
    ]);
    expect(sessions).toEqual([]);
    expect(subjects).toEqual([]);
    expect(tasks).toEqual([]);
    expect(notes).toEqual([]);
  });

  it('saves and retrieves sessions and tasks from IndexedDB', async () => {
    const session: PomodoroSession = {
      id: 'test-ses-1',
      date: '2026-12-25',
      startTime: '2026-12-25T10:00:00.000Z',
      endTime: '2026-12-25T10:25:00.000Z',
      durationMinutes: 25,
      mode: 'pomodoro',
      subjectName: 'DSA',
      topicName: 'Dynamic Programming',
      notes: 'Knapsack practice',
      createdAt: '2026-12-25T10:25:00.000Z',
    };

    const task: StudyTask = {
      id: 'test-task-1',
      date: '2026-12-25',
      title: 'Solve 2 DP problems',
      estimatedMinutes: 45,
      priority: 'high',
      status: 'pending',
      createdAt: '2026-12-25T09:00:00.000Z',
      updatedAt: '2026-12-25T09:00:00.000Z',
    };

    await dbService.put(STORES.SESSIONS, session);
    await dbService.put(STORES.TASKS, task);

    const sessions = await dbService.getAll<PomodoroSession>(STORES.SESSIONS);
    const fetchedTask = await dbService.getById<StudyTask>(STORES.TASKS, 'test-task-1');

    expect(sessions).toHaveLength(1);
    expect(sessions[0].subjectName).toBe('DSA');
    expect(fetchedTask?.title).toBe('Solve 2 DP problems');
  });

  it('handles corrupted localStorage JSON safely and clamps out-of-range settings', () => {
    localStorage.setItem('corrupt_key', '{not valid json');
    const recovered = safeLocalStorageGet('corrupt_key', sanitizeSettings, DEFAULT_SETTINGS);
    expect(recovered).toEqual(DEFAULT_SETTINGS);

    safeLocalStorageSet('custom_settings', {
      theme: 'invalid-theme',
      pomodoroDuration: -50,
      soundVolume: 4.5,
      accentColor: 'not-hex',
    });

    const sanitized = safeLocalStorageGet('custom_settings', sanitizeSettings, DEFAULT_SETTINGS);
    expect(sanitized.theme).toBe('system');
    expect(sanitized.pomodoroDuration).toBe(1);
    expect(sanitized.soundVolume).toBe(1);
    expect(sanitized.accentColor).toBe(DEFAULT_SETTINGS.accentColor);
  });

  it('rejects malformed export payloads and preserves existing IndexedDB data on invalid import', async () => {
    const task: StudyTask = {
      id: 'keep-me',
      date: '2026-12-25',
      title: 'Must survive invalid import',
      estimatedMinutes: 25,
      priority: 'medium',
      status: 'pending',
      createdAt: '2026-12-25T09:00:00.000Z',
      updatedAt: '2026-12-25T09:00:00.000Z',
    };
    await dbService.put(STORES.TASKS, task);

    expect(sanitizeExportPayload(null)).toBeNull();
    expect(sanitizeExportPayload({ foo: 'bar' })).toBeNull();

    await expect(dbService.importAll({})).rejects.toThrow('Invalid FocusFlow backup payload');
    const kept = await dbService.getById<StudyTask>(STORES.TASKS, 'keep-me');
    expect(kept?.title).toBe('Must survive invalid import');

    expect(
      sanitizeExportPayload({
        sessions: [],
        subjects: [],
        tasks: [],
        notes: [],
      })
    ).not.toBeNull();
  });
});
