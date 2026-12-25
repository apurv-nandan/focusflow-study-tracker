import { randomUUID } from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { storageService } from '../services/storageService.js';
import { Subject } from '../types/index.js';

export const getSubjects = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const subjects = await storageService.getSubjects();
    res.json({ success: true, data: subjects });
  } catch (error) {
    next(error);
  }
};

export const createSubject = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const body = req.body as Partial<Subject>;
    const existing = await storageService.getSubjects();
    const now = new Date().toISOString();
    const subject: Subject = {
      id: body.id ?? randomUUID(),
      name: String(body.name).trim(),
      color: body.color ?? '#3B82F6',
      order: body.order ?? existing.length,
      topics: Array.isArray(body.topics) ? body.topics : [],
      createdAt: body.createdAt ?? now,
      updatedAt: now,
    };
    const created = await storageService.createSubject(subject);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

export const updateSubject = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id);
    const updated = await storageService.updateSubject(id, req.body as Partial<Subject>);
    if (!updated) {
      next(new AppError(`Subject ${id} not found`, 404));
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteSubject = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id);
    const deleted = await storageService.deleteSubject(id);
    if (!deleted) {
      next(new AppError(`Subject ${id} not found`, 404));
      return;
    }
    res.json({ success: true, data: { id, deleted: true } });
  } catch (error) {
    next(error);
  }
};
