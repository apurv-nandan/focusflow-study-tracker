import { Request, Response } from 'express';

export const getHealth = (_req: Request, res: Response): void => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      service: 'focusflow-api',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
};
