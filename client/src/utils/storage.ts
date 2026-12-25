import { AmbientSoundId, ExportPayload, ThemeMode, UserSettings } from '@/types';
import { AMBIENT_SOUNDS, DEFAULT_SETTINGS } from '@/utils/constants';

const VALID_THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);
const VALID_SOUNDS = new Set<AmbientSoundId>(AMBIENT_SOUNDS.map((s) => s.id));
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

const clampNumber = (val: unknown, min: number, max: number, fallback: number): number => {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
};

export const sanitizeSettings = (raw: unknown): UserSettings => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_SETTINGS };
  }

  const input = raw as Record<string, unknown>;
  const theme = VALID_THEMES.has(input.theme as ThemeMode)
    ? (input.theme as ThemeMode)
    : DEFAULT_SETTINGS.theme;

  const accentColor =
    typeof input.accentColor === 'string' && HEX_COLOR_RE.test(input.accentColor)
      ? input.accentColor
      : DEFAULT_SETTINGS.accentColor;

  const selectedSound = VALID_SOUNDS.has(input.selectedSound as AmbientSoundId)
    ? (input.selectedSound as AmbientSoundId)
    : DEFAULT_SETTINGS.selectedSound;

  const rawVolume =
    typeof input.soundVolume === 'number' ? input.soundVolume : Number(input.soundVolume);
  const soundVolume = Number.isFinite(rawVolume)
    ? Math.min(1, Math.max(0, Number(rawVolume.toFixed(2))))
    : DEFAULT_SETTINGS.soundVolume;

  return {
    theme,
    accentColor,
    pomodoroDuration: clampNumber(
      input.pomodoroDuration,
      1,
      180,
      DEFAULT_SETTINGS.pomodoroDuration
    ),
    shortBreakDuration: clampNumber(
      input.shortBreakDuration,
      1,
      60,
      DEFAULT_SETTINGS.shortBreakDuration
    ),
    longBreakDuration: clampNumber(
      input.longBreakDuration,
      1,
      90,
      DEFAULT_SETTINGS.longBreakDuration
    ),
    longBreakInterval: clampNumber(
      input.longBreakInterval,
      2,
      12,
      DEFAULT_SETTINGS.longBreakInterval
    ),
    notificationsEnabled:
      typeof input.notificationsEnabled === 'boolean'
        ? input.notificationsEnabled
        : DEFAULT_SETTINGS.notificationsEnabled,
    autoStartBreaks:
      typeof input.autoStartBreaks === 'boolean'
        ? input.autoStartBreaks
        : DEFAULT_SETTINGS.autoStartBreaks,
    autoStartPomodoros:
      typeof input.autoStartPomodoros === 'boolean'
        ? input.autoStartPomodoros
        : DEFAULT_SETTINGS.autoStartPomodoros,
    soundEnabled:
      typeof input.soundEnabled === 'boolean' ? input.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    selectedSound,
    soundVolume,
    soundLoop: typeof input.soundLoop === 'boolean' ? input.soundLoop : DEFAULT_SETTINGS.soundLoop,
  };
};

export const safeLocalStorageGet = <T>(
  key: string,
  validator: (raw: unknown) => T,
  fallback: T
): T => {
  try {
    const rawText = window.localStorage.getItem(key);
    if (rawText === null) return fallback;
    const parsed: unknown = JSON.parse(rawText);
    return validator(parsed);
  } catch {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors in restricted modes
    }
    return fallback;
  }
};

export const safeLocalStorageSet = (key: string, value: unknown): boolean => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const safeLocalStorageRemove = (key: string): void => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
};

export const sanitizeExportPayload = (raw: unknown): ExportPayload | null => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (
    !Array.isArray(obj.sessions) &&
    !Array.isArray(obj.subjects) &&
    !Array.isArray(obj.tasks) &&
    !Array.isArray(obj.notes)
  ) {
    return null;
  }

  return {
    version: typeof obj.version === 'number' ? obj.version : 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    settings: sanitizeSettings(obj.settings),
    sessions: Array.isArray(obj.sessions) ? obj.sessions : [],
    subjects: Array.isArray(obj.subjects) ? obj.subjects : [],
    tasks: Array.isArray(obj.tasks) ? obj.tasks : [],
    notes: Array.isArray(obj.notes) ? obj.notes : [],
    goals:
      obj.goals && typeof obj.goals === 'object' && !Array.isArray(obj.goals)
        ? (obj.goals as ExportPayload['goals'])
        : {
            id: 'goals',
            dailyMinutes: 120,
            weeklyMinutes: 600,
            monthlyMinutes: 2400,
            dailySessionsTarget: 4,
            updatedAt: new Date().toISOString(),
          },
  };
};
