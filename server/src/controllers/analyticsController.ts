import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { buildAnalyticsSummary } from '../services/analyticsService.js';
import { StorageAdapter } from '../services/storageService.js';
import { sendSuccess } from '../utils/response.js';

export const createAnalyticsController = (storage: StorageAdapter) => ({
  getAnalytics: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const [sessions, subjects] = await Promise.all([
        storage.getSessions(userId),
        storage.getSubjects(userId),
      ]);
      const summary = buildAnalyticsSummary(sessions, subjects);
      sendSuccess(res, summary);
    } catch (error) {
      next(error);
    }
  },
});
