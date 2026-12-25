import { Request, Response, NextFunction } from 'express';
import { buildAnalyticsSummary } from '../services/analyticsService.js';
import { StorageAdapter } from '../services/storageService.js';
import { sendSuccess } from '../utils/response.js';

export const createAnalyticsController = (storage: StorageAdapter) => ({
  getAnalytics: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const [sessions, subjects] = await Promise.all([
        storage.getSessions(),
        storage.getSubjects(),
      ]);
      const summary = buildAnalyticsSummary(sessions, subjects);
      sendSuccess(res, summary);
    } catch (error) {
      next(error);
    }
  },
});
