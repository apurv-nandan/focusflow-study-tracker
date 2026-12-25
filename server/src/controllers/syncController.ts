import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { StorageAdapter } from '../services/storageService.js';
import { Subject } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';

export const createSyncController = (storage: StorageAdapter) => ({
  reorderSubjects: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const body = req.body as { subjects?: Subject[] } | undefined;
      if (!body || !Array.isArray(body.subjects)) {
        throw new AppError('subjects array is required', 400);
      }
      const reordered = await storage.reorderSubjects(req.user!.id, body.subjects);
      sendSuccess(res, reordered);
    } catch (error) {
      next(error);
    }
  },

  importAll: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new AppError('Import payload must be a JSON object', 400);
      }
      if (
        !Array.isArray(body.sessions) &&
        !Array.isArray(body.subjects) &&
        !Array.isArray(body.tasks) &&
        !Array.isArray(body.notes)
      ) {
        throw new AppError('Import payload must include study data arrays', 400);
      }
      await storage.importAll(req.user!.id, body);
      sendSuccess(res, { imported: true });
    } catch (error) {
      next(error);
    }
  },

  clearAll: async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await storage.clearAll(req.user!.id);
      sendSuccess(res, { cleared: true });
    } catch (error) {
      next(error);
    }
  },
});
