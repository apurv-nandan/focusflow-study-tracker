import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { AuthControllerOptions } from './controllers/authController.js';
import { AppError, errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/index.js';
import { StorageAdapter, storageService } from './services/storageService.js';

const normalizeOrigin = (origin: string): string => origin.trim().replace(/\/+$/, '');

const parseAllowedOrigins = (): string[] => {
  const raw = process.env.CLIENT_ORIGIN;
  if (!raw) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return raw.split(',').map(normalizeOrigin).filter(Boolean);
};

const isOriginAllowed = (origin: string, allowedOrigins: string[]): boolean => {
  const normalized = normalizeOrigin(origin);
  return allowedOrigins.some((pattern) => {
    if (pattern === normalized) return true;
    if (pattern.startsWith('https://*.') && normalized.startsWith('https://')) {
      const suffix = pattern.slice('https://*'.length); // e.g. .vercel.app
      return normalized.endsWith(suffix);
    }
    return false;
  });
};

export const createApp = (
  storage: StorageAdapter = storageService,
  authOptions?: AuthControllerOptions
): express.Application => {
  const app = express();
  const allowedOrigins = parseAllowedOrigins();

  // Trust reverse proxy headers on Render/Vercel so req.ip & req.secure work accurately
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || isOriginAllowed(origin, allowedOrigins)) {
          callback(null, true);
          return;
        }
        callback(new AppError(`Origin ${origin} not allowed by CORS policy`, 403));
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.use('/', createApiRouter(storage, authOptions));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
