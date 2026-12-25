import { Request, Response } from 'express';
import { sendSuccess } from '../utils/response.js';

export const getHealth = (_req: Request, res: Response): void => {
  sendSuccess(res, {
    status: 'ok',
    service: 'focusflow-api',
    storage: 'sqlite',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
