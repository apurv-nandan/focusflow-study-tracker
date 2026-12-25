import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { StorageAdapter } from '../services/storageService.js';
import { ThemeMode, UserSettings } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';

const VALID_THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

const sanitizeSettingsPayload = (body: unknown): Partial<UserSettings> => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Settings payload must be a JSON object', 400);
  }

  const raw = body as Record<string, unknown>;
  const updates: Partial<UserSettings> = {};

  if (raw.theme !== undefined) {
    if (!VALID_THEMES.has(raw.theme as ThemeMode)) {
      throw new AppError('theme must be light, dark, or system', 400);
    }
    updates.theme = raw.theme as ThemeMode;
  }

  if (raw.accentColor !== undefined) {
    if (typeof raw.accentColor !== 'string' || !HEX_COLOR_RE.test(raw.accentColor)) {
      throw new AppError('accentColor must be a 6-digit hex color', 400);
    }
    updates.accentColor = raw.accentColor;
  }

  const validateRange = (val: unknown, name: string, min: number, max: number): number => {
    const n = Number(val);
    if (!Number.isFinite(n) || n < min || n > max) {
      throw new AppError(`${name} must be between ${min} and ${max}`, 400);
    }
    return Math.round(n);
  };

  if (raw.pomodoroDuration !== undefined) {
    updates.pomodoroDuration = validateRange(raw.pomodoroDuration, 'pomodoroDuration', 1, 180);
  }
  if (raw.shortBreakDuration !== undefined) {
    updates.shortBreakDuration = validateRange(raw.shortBreakDuration, 'shortBreakDuration', 1, 60);
  }
  if (raw.longBreakDuration !== undefined) {
    updates.longBreakDuration = validateRange(raw.longBreakDuration, 'longBreakDuration', 1, 90);
  }
  if (raw.longBreakInterval !== undefined) {
    updates.longBreakInterval = validateRange(raw.longBreakInterval, 'longBreakInterval', 2, 12);
  }
  if (raw.notificationsEnabled !== undefined) {
    updates.notificationsEnabled = Boolean(raw.notificationsEnabled);
  }
  if (raw.autoStartBreaks !== undefined) {
    updates.autoStartBreaks = Boolean(raw.autoStartBreaks);
  }
  if (raw.autoStartPomodoros !== undefined) {
    updates.autoStartPomodoros = Boolean(raw.autoStartPomodoros);
  }
  if (raw.soundEnabled !== undefined) {
    updates.soundEnabled = Boolean(raw.soundEnabled);
  }
  if (raw.soundLoop !== undefined) {
    updates.soundLoop = Boolean(raw.soundLoop);
  }
  if (raw.selectedSound !== undefined && typeof raw.selectedSound === 'string') {
    updates.selectedSound = raw.selectedSound;
  }
  if (raw.soundVolume !== undefined) {
    const vol = Number(raw.soundVolume);
    if (!Number.isFinite(vol) || vol < 0 || vol > 1) {
      throw new AppError('soundVolume must be between 0 and 1', 400);
    }
    updates.soundVolume = Number(vol.toFixed(2));
  }

  return updates;
};

export const createSettingsController = (storage: StorageAdapter) => ({
  getSettings: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const settings = await storage.getSettings(req.user!.id);
      sendSuccess(res, settings);
    } catch (error) {
      next(error);
    }
  },
  saveSettings: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const updates = sanitizeSettingsPayload(req.body);
      const updated = await storage.saveSettings(req.user!.id, updates);
      sendSuccess(res, updated);
    } catch (error) {
      next(error);
    }
  },
});
