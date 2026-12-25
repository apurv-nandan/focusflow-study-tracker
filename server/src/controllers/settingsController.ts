import { Request, Response, NextFunction } from 'express';
import { storageService } from '../services/storageService.js';
import { UserSettings } from '../types/index.js';

export const getSettings = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const settings = await storageService.getSettings();
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

export const saveSettings = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const payload = req.body as Partial<UserSettings>;
    const updated = await storageService.saveSettings(payload);
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};
