import { randomUUID } from 'node:crypto';
import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { StorageAdapter } from '../services/storageService.js';
import { StudyNote } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';

const sanitizeNoteUpdates = (body: unknown): Partial<StudyNote> => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object', 400);
  }
  const raw = body as Record<string, unknown>;
  const updates: Partial<StudyNote> = {};

  if (raw.title !== undefined) {
    if (typeof raw.title !== 'string') {
      throw new AppError('title must be a string', 400);
    }
    updates.title = raw.title.trim().slice(0, 200) || 'Untitled Study Note';
  }

  if (raw.content !== undefined) {
    if (typeof raw.content !== 'string') {
      throw new AppError('content must be a string', 400);
    }
    updates.content = raw.content.slice(0, 50_000);
  }

  if (raw.tags !== undefined) {
    if (!Array.isArray(raw.tags)) {
      throw new AppError('tags must be an array of strings', 400);
    }
    updates.tags = raw.tags
      .filter((t): t is string => typeof t === 'string' && Boolean(t.trim()))
      .map((t) => t.trim().slice(0, 40));
  }

  return updates;
};

export const createNotesController = (storage: StorageAdapter) => ({
  getNotes: async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const notes = await storage.getNotes(req.user!.id);
      sendSuccess(res, notes);
    } catch (error) {
      next(error);
    }
  },

  createNote: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const sanitized = sanitizeNoteUpdates(req.body);
      const body = req.body as Partial<StudyNote>;
      const now = new Date().toISOString();
      const note: StudyNote = {
        id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : randomUUID(),
        title: sanitized.title ?? 'Untitled Study Note',
        content: sanitized.content ?? '',
        tags: sanitized.tags ?? [],
        createdAt: typeof body.createdAt === 'string' ? body.createdAt : now,
        updatedAt: now,
      };
      const created = await storage.createNote(req.user!.id, note);
      sendSuccess(res, created, 201);
    } catch (error) {
      next(error);
    }
  },

  updateNote: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = String(req.params.id).trim();
      const updates = sanitizeNoteUpdates(req.body);
      const updated = await storage.updateNote(req.user!.id, id, updates);
      if (!updated) {
        next(new AppError(`Note ${id} not found`, 404));
        return;
      }
      sendSuccess(res, updated);
    } catch (error) {
      next(error);
    }
  },

  deleteNote: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = String(req.params.id).trim();
      const deleted = await storage.deleteNote(req.user!.id, id);
      if (!deleted) {
        next(new AppError(`Note ${id} not found`, 404));
        return;
      }
      sendSuccess(res, { id, deleted: true });
    } catch (error) {
      next(error);
    }
  },
});
