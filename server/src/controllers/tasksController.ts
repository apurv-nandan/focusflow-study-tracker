import { randomUUID } from 'node:crypto';
import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { StorageAdapter } from '../services/storageService.js';
import { StudyTask, TaskPriority, TaskStatus } from '../types/index.js';
import { toLocalDateKey } from '../utils/date.js';
import { sendSuccess } from '../utils/response.js';

const VALID_PRIORITIES = new Set<TaskPriority>(['high', 'medium', 'low']);
const VALID_STATUSES = new Set<TaskStatus>(['pending', 'completed', 'missed']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const sanitizeTaskUpdates = (body: unknown): Partial<StudyTask> => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object', 400);
  }
  const raw = body as Record<string, unknown>;
  const updates: Partial<StudyTask> = {};

  if (raw.title !== undefined) {
    if (typeof raw.title !== 'string' || !raw.title.trim()) {
      throw new AppError('title must be a non-empty string', 400);
    }
    updates.title = raw.title.trim().slice(0, 240);
  }

  if (raw.date !== undefined) {
    if (typeof raw.date !== 'string' || !DATE_RE.test(raw.date)) {
      throw new AppError('date must follow YYYY-MM-DD format', 400);
    }
    updates.date = raw.date;
  }

  if (raw.subjectName !== undefined) {
    updates.subjectName =
      typeof raw.subjectName === 'string' && raw.subjectName.trim()
        ? raw.subjectName.trim().slice(0, 120)
        : undefined;
  }

  if (raw.estimatedMinutes !== undefined) {
    const mins = Number(raw.estimatedMinutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 720) {
      throw new AppError('estimatedMinutes must be between 1 and 720', 400);
    }
    updates.estimatedMinutes = Math.round(mins);
  }

  if (raw.priority !== undefined) {
    if (!VALID_PRIORITIES.has(raw.priority as TaskPriority)) {
      throw new AppError('priority must be high, medium, or low', 400);
    }
    updates.priority = raw.priority as TaskPriority;
  }

  if (raw.status !== undefined) {
    if (!VALID_STATUSES.has(raw.status as TaskStatus)) {
      throw new AppError('status must be pending, completed, or missed', 400);
    }
    updates.status = raw.status as TaskStatus;
  }

  return updates;
};

export const createTasksController = (storage: StorageAdapter) => ({
  getTasks: async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tasks = await storage.getTasks(req.user!.id);
      sendSuccess(res, tasks);
    } catch (error) {
      next(error);
    }
  },

  createTask: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const sanitized = sanitizeTaskUpdates(req.body);
      if (!sanitized.title) {
        throw new AppError('title must be a non-empty string', 400);
      }

      const body = req.body as Partial<StudyTask>;
      const nowDate = new Date();
      const now = nowDate.toISOString();
      const task: StudyTask = {
        id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : randomUUID(),
        date: sanitized.date ?? toLocalDateKey(nowDate),
        title: sanitized.title,
        subjectName: sanitized.subjectName,
        estimatedMinutes: sanitized.estimatedMinutes ?? 30,
        priority: sanitized.priority ?? 'medium',
        status: sanitized.status ?? 'pending',
        createdAt: typeof body.createdAt === 'string' ? body.createdAt : now,
        updatedAt: now,
      };
      const created = await storage.createTask(req.user!.id, task);
      sendSuccess(res, created, 201);
    } catch (error) {
      next(error);
    }
  },

  updateTask: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = String(req.params.id).trim();
      const updates = sanitizeTaskUpdates(req.body);
      const updated = await storage.updateTask(req.user!.id, id, updates);
      if (!updated) {
        next(new AppError(`Task ${id} not found`, 404));
        return;
      }
      sendSuccess(res, updated);
    } catch (error) {
      next(error);
    }
  },

  deleteTask: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = String(req.params.id).trim();
      const deleted = await storage.deleteTask(req.user!.id, id);
      if (!deleted) {
        next(new AppError(`Task ${id} not found`, 404));
        return;
      }
      sendSuccess(res, { id, deleted: true });
    } catch (error) {
      next(error);
    }
  },
});
