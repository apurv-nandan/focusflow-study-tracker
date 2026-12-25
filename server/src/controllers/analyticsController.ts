import { Request, Response, NextFunction } from 'express';
import { buildAnalyticsSummary } from '../services/analyticsService.js';
import { storageService } from '../services/storageService.js';

export const getAnalytics = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [sessions, subjects] = await Promise.all([
      storageService.getSessions(),
      storageService.getSubjects(),
    ]);
    const summary = buildAnalyticsSummary(sessions, subjects);
    res.json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
};
