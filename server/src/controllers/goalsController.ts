import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { StorageAdapter } from '../services/storageService.js';
import { StudyGoals } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';

const sanitizeGoalsPayload = (body: unknown): Partial<StudyGoals> => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Goals payload must be a JSON object', 400);
  }
  const raw = body as Record<string, unknown>;
  const updates: Partial<StudyGoals> = {};

  const checkInt = (val: unknown, name: string, min: number, max: number): number => {
    const n = Number(val);
    if (!Number.isFinite(n) || n < min || n > max) {
      throw new AppError(`${name} must be between ${min} and ${max}`, 400);
    }
    return Math.round(n);
  };

  if (raw.dailyMinutes !== undefined) {
    updates.dailyMinutes = checkInt(raw.dailyMinutes, 'dailyMinutes', 10, 1440);
  }
  if (raw.weeklyMinutes !== undefined) {
    updates.weeklyMinutes = checkInt(raw.weeklyMinutes, 'weeklyMinutes', 30, 10_080);
  }
  if (raw.monthlyMinutes !== undefined) {
    updates.monthlyMinutes = checkInt(raw.monthlyMinutes, 'monthlyMinutes', 60, 45_000);
  }
  if (raw.dailySessionsTarget !== undefined) {
    updates.dailySessionsTarget = checkInt(raw.dailySessionsTarget, 'dailySessionsTarget', 1, 50);
  }

  return updates;
};

export const createGoalsController = (storage: StorageAdapter) => ({
  getGoals: async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const goals = await storage.getGoals(req.user!.id);
      sendSuccess(res, goals);
    } catch (error) {
      next(error);
    }
  },

  saveGoals: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const updates = sanitizeGoalsPayload(req.body);
      const saved = await storage.saveGoals(req.user!.id, updates);
      sendSuccess(res, saved);
    } catch (error) {
      next(error);
    }
  },
});
