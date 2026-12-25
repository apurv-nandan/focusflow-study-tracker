import { randomUUID } from 'node:crypto';
import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { StorageAdapter } from '../services/storageService.js';
import { Subject, Topic } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

const sanitizeTopics = (rawTopics: unknown): Topic[] => {
  if (!Array.isArray(rawTopics)) {
    throw new AppError('topics must be an array', 400);
  }
  return rawTopics.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new AppError('Each topic must be an object', 400);
    }
    const t = item as Record<string, unknown>;
    const title = typeof t.title === 'string' ? t.title.trim() : '';
    if (!title) {
      throw new AppError('Each topic must have a non-empty title', 400);
    }
    const subtopics = Array.isArray(t.subtopics)
      ? t.subtopics.map((st, sIdx) => {
          const s = (st ?? {}) as Record<string, unknown>;
          return {
            id: typeof s.id === 'string' && s.id.trim() ? s.id : randomUUID(),
            title: typeof s.title === 'string' ? s.title.trim() : 'Untitled Subtopic',
            completed: Boolean(s.completed),
            order: typeof s.order === 'number' && Number.isFinite(s.order) ? s.order : sIdx,
          };
        })
      : [];

    return {
      id: typeof t.id === 'string' && t.id.trim() ? t.id : randomUUID(),
      title,
      completed: Boolean(t.completed),
      order: typeof t.order === 'number' && Number.isFinite(t.order) ? t.order : idx,
      subtopics,
    };
  });
};

const sanitizeSubjectUpdates = (body: unknown): Partial<Subject> => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object', 400);
  }
  const raw = body as Record<string, unknown>;
  const updates: Partial<Subject> = {};

  if (raw.name !== undefined) {
    if (typeof raw.name !== 'string' || !raw.name.trim()) {
      throw new AppError('name must be a non-empty string', 400);
    }
    updates.name = raw.name.trim().slice(0, 120);
  }

  if (raw.color !== undefined) {
    if (typeof raw.color !== 'string' || !HEX_COLOR_RE.test(raw.color)) {
      throw new AppError('color must be a 6-digit hex string (e.g. #3B82F6)', 400);
    }
    updates.color = raw.color;
  }

  if (raw.order !== undefined) {
    const order = Number(raw.order);
    if (!Number.isFinite(order) || order < 0) {
      throw new AppError('order must be a non-negative number', 400);
    }
    updates.order = Math.floor(order);
  }

  if (raw.topics !== undefined) {
    updates.topics = sanitizeTopics(raw.topics);
  }

  return updates;
};

export const createSubjectsController = (storage: StorageAdapter) => ({
  getSubjects: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const subjects = await storage.getSubjects(req.user!.id);
      sendSuccess(res, subjects);
    } catch (error) {
      next(error);
    }
  },

  createSubject: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const sanitized = sanitizeSubjectUpdates(req.body);
      if (!sanitized.name) {
        throw new AppError('name must be a non-empty string', 400);
      }

      const body = req.body as Partial<Subject>;
      const existing = await storage.getSubjects(req.user!.id);
      const now = new Date().toISOString();
      const subject: Subject = {
        id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : randomUUID(),
        name: sanitized.name,
        color: sanitized.color ?? '#3B82F6',
        order: sanitized.order ?? existing.length,
        topics: sanitized.topics ?? [],
        createdAt: typeof body.createdAt === 'string' ? body.createdAt : now,
        updatedAt: now,
      };

      const created = await storage.createSubject(req.user!.id, subject);
      sendSuccess(res, created, 201);
    } catch (error) {
      next(error);
    }
  },

  updateSubject: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = String(req.params.id).trim();
      const updates = sanitizeSubjectUpdates(req.body);
      const updated = await storage.updateSubject(req.user!.id, id, updates);
      if (!updated) {
        next(new AppError(`Subject ${id} not found`, 404));
        return;
      }
      sendSuccess(res, updated);
    } catch (error) {
      next(error);
    }
  },

  deleteSubject: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = String(req.params.id).trim();
      const deleted = await storage.deleteSubject(req.user!.id, id);
      if (!deleted) {
        next(new AppError(`Subject ${id} not found`, 404));
        return;
      }
      sendSuccess(res, { id, deleted: true });
    } catch (error) {
      next(error);
    }
  },
});
