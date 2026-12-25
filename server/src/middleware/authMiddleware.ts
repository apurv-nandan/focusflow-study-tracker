import { NextFunction, Request, Response } from 'express';
import { StorageAdapter } from '../services/storageService.js';
import { PublicUser } from '../types/index.js';
import { parseCookies, SESSION_COOKIE_NAME, verifySessionToken } from '../utils/cryptoAuth.js';
import { AppError } from './errorHandler.js';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

export const createRequireAuth = (storage: StorageAdapter) => {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const cookies = parseCookies(req.headers.cookie);
      const token = cookies[SESSION_COOKIE_NAME];
      if (!token) {
        next(new AppError('Authentication required', 401));
        return;
      }

      const payload = verifySessionToken(token);
      if (!payload) {
        next(new AppError('Invalid or expired session', 401));
        return;
      }

      const user = await storage.getUserById(payload.sub);
      if (!user) {
        next(new AppError('User account no longer exists', 401));
        return;
      }

      req.user = {
        id: user.id,
        loginId: user.loginId,
        email: user.email,
        name: user.name,
        role: user.role,
        authProvider: user.authProvider,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
};

export const requireAdmin = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    next(new AppError('Authentication required', 401));
    return;
  }
  if (req.user.role !== 'admin') {
    next(new AppError('Administrator privileges required', 403));
    return;
  }
  next();
};
