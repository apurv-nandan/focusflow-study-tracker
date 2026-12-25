import { randomUUID } from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { storageService } from '../services/storageService.js';
import { PomodoroSession } from '../types/index.js';

export const getSessions = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const sessions = await storageService.getSessions();
    res.json({ success: true, data: sessions });
  } catch (error) {
    next(error);
  }
};

export const createSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const body = req.body as Partial<PomodoroSession>;
    const now = new Date().toISOString();
    const session: PomodoroSession = {
      id: body.id ?? randomUUID(),
      date: body.date ?? now.slice(0, 10),
      startTime: body.startTime ?? now,
      endTime: body.endTime ?? now,
      durationMinutes: Number(body.durationMinutes ?? 25),
      mode: body.mode ?? 'pomodoro',
      subjectId: body.subjectId,
      subjectName: body.subjectName ?? 'General Study',
      topicId: body.topicId,
      topicName: body.topicName ?? 'Focus Session',
      notes: body.notes ?? '',
      createdAt: body.createdAt ?? now,
    };
    const created = await storageService.createSession(session);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

export const updateSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id);
    const updated = await storageService.updateSession(id, req.body as Partial<PomodoroSession>);
    if (!updated) {
      next(new AppError(`Session ${id} not found`, 404));
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id);
    const deleted = await storageService.deleteSession(id);
    if (!deleted) {
      next(new AppError(`Session ${id} not found`, 404));
      return;
    }
    res.json({ success: true, data: { id, deleted: true } });
  } catch (error) {
    next(error);
  }
};
