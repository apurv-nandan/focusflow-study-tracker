import { randomUUID } from 'node:crypto';
import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { StorageAdapter } from '../services/storageService.js';
import { PomodoroSession } from '../types/index.js';
import { toLocalDateKey } from '../utils/date.js';
import { sendSuccess } from '../utils/response.js';

const VALID_MODES = new Set<PomodoroSession['mode']>(['pomodoro', 'shortBreak', 'longBreak']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const sanitizeSessionUpdates = (body: unknown): Partial<PomodoroSession> => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object', 400);
  }
  const raw = body as Record<string, unknown>;
  const updates: Partial<PomodoroSession> = {};

  if (raw.durationMinutes !== undefined) {
    const duration = Number(raw.durationMinutes);
    if (!Number.isFinite(duration) || duration < 1 || duration > 600) {
      throw new AppError('durationMinutes must be a finite number between 1 and 600', 400);
    }
    updates.durationMinutes = Math.round(duration);
  }

  if (raw.mode !== undefined) {
    if (!VALID_MODES.has(raw.mode as PomodoroSession['mode'])) {
      throw new AppError('mode must be one of pomodoro, shortBreak, longBreak', 400);
    }
    updates.mode = raw.mode as PomodoroSession['mode'];
  }

  if (raw.date !== undefined) {
    if (typeof raw.date !== 'string' || !DATE_RE.test(raw.date)) {
      throw new AppError('date must follow YYYY-MM-DD format', 400);
    }
    updates.date = raw.date;
  }

  if (raw.startTime !== undefined) {
    if (typeof raw.startTime !== 'string' || Number.isNaN(Date.parse(raw.startTime))) {
      throw new AppError('startTime must be a valid ISO timestamp', 400);
    }
    updates.startTime = raw.startTime;
  }

  if (raw.endTime !== undefined) {
    if (typeof raw.endTime !== 'string' || Number.isNaN(Date.parse(raw.endTime))) {
      throw new AppError('endTime must be a valid ISO timestamp', 400);
    }
    updates.endTime = raw.endTime;
  }

  if (raw.subjectId !== undefined) {
    updates.subjectId = typeof raw.subjectId === 'string' ? raw.subjectId.trim() : undefined;
  }
  if (raw.subjectName !== undefined) {
    if (typeof raw.subjectName !== 'string' || !raw.subjectName.trim()) {
      throw new AppError('subjectName must be a non-empty string', 400);
    }
    updates.subjectName = raw.subjectName.trim().slice(0, 120);
  }
  if (raw.topicId !== undefined) {
    updates.topicId = typeof raw.topicId === 'string' ? raw.topicId.trim() : undefined;
  }
  if (raw.topicName !== undefined) {
    if (typeof raw.topicName !== 'string' || !raw.topicName.trim()) {
      throw new AppError('topicName must be a non-empty string', 400);
    }
    updates.topicName = raw.topicName.trim().slice(0, 160);
  }
  if (raw.notes !== undefined) {
    if (typeof raw.notes !== 'string') {
      throw new AppError('notes must be a string', 400);
    }
    updates.notes = raw.notes.trim().slice(0, 2000);
  }

  return updates;
};

export const createSessionsController = (storage: StorageAdapter) => ({
  getSessions: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const sessions = await storage.getSessions(req.user!.id);
      sendSuccess(res, sessions);
    } catch (error) {
      next(error);
    }
  },

  createSession: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const sanitized = sanitizeSessionUpdates(req.body);
      if (sanitized.durationMinutes === undefined) {
        throw new AppError('durationMinutes is required', 400);
      }

      const body = req.body as Partial<PomodoroSession>;
      const nowDate = new Date();
      const now = nowDate.toISOString();
      const session: PomodoroSession = {
        id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : randomUUID(),
        date: sanitized.date ?? toLocalDateKey(nowDate),
        startTime: sanitized.startTime ?? now,
        endTime: sanitized.endTime ?? now,
        durationMinutes: sanitized.durationMinutes,
        mode: sanitized.mode ?? 'pomodoro',
        subjectId: sanitized.subjectId,
        subjectName: sanitized.subjectName ?? 'General Study',
        topicId: sanitized.topicId,
        topicName: sanitized.topicName ?? 'Focus Session',
        notes: sanitized.notes ?? '',
        createdAt: typeof body.createdAt === 'string' ? body.createdAt : now,
      };

      const created = await storage.createSession(req.user!.id, session);
      sendSuccess(res, created, 201);
    } catch (error) {
      next(error);
    }
  },

  updateSession: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = String(req.params.id).trim();
      if (!id) throw new AppError('Invalid session id', 400);
      const updates = sanitizeSessionUpdates(req.body);
      const updated = await storage.updateSession(req.user!.id, id, updates);
      if (!updated) {
        next(new AppError(`Session ${id} not found`, 404));
        return;
      }
      sendSuccess(res, updated);
    } catch (error) {
      next(error);
    }
  },

  deleteSession: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = String(req.params.id).trim();
      const deleted = await storage.deleteSession(req.user!.id, id);
      if (!deleted) {
        next(new AppError(`Session ${id} not found`, 404));
        return;
      }
      sendSuccess(res, { id, deleted: true });
    } catch (error) {
      next(error);
    }
  },
});
