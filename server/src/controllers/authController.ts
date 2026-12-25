import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { StorageAdapter, toPublicUser } from '../services/storageService.js';
import { UserRecord } from '../types/index.js';
import {
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from '../utils/cryptoAuth.js';
import { sendSuccess } from '../utils/response.js';

const LOGIN_ID_RE = /^[a-zA-Z0-9._@-]{3,80}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getCookieSecurityOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    // Cross-origin Vercel frontend <-> Render backend requires SameSite=None; Secure in production
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    secure: isProd,
    path: '/',
  };
};

const setSessionCookie = (res: Response, user: UserRecord): void => {
  const token = signSessionToken({ id: user.id, loginId: user.loginId, role: user.role });
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...getCookieSecurityOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

const clearSessionCookie = (res: Response): void => {
  res.clearCookie(SESSION_COOKIE_NAME, getCookieSecurityOptions());
};

const validateStrongPassword = (password: unknown): string => {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new AppError('Password must be between 8 and 128 characters', 400);
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new AppError('Password must include at least one letter and one number', 400);
  }
  return password;
};

export interface AuthControllerOptions {
  verifyGoogleIdToken?: (
    idToken: string
  ) => Promise<{ sub: string; email: string; name: string; emailVerified: boolean }>;
}

export const createAuthController = (storage: StorageAdapter, options?: AuthControllerOptions) => {
  const googleClientId = process.env.GOOGLE_CLIENT_ID ?? '';
  const oauthClient = googleClientId ? new OAuth2Client(googleClientId) : null;

  const verifyGoogleToken =
    options?.verifyGoogleIdToken ??
    (async (idToken: string) => {
      if (!oauthClient || !googleClientId) {
        throw new AppError('Google authentication is not configured on the server', 503);
      }
      try {
        const ticket = await oauthClient.verifyIdToken({
          idToken,
          audience: googleClientId,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
          throw new AppError('Google account email is missing or unverified', 401);
        }
        return {
          sub: payload.sub,
          email: payload.email.toLowerCase(),
          name: payload.name?.trim() || payload.email.split('@')[0],
          emailVerified: Boolean(payload.email_verified),
        };
      } catch (err) {
        if (err instanceof AppError) throw err;
        throw new AppError('Invalid or expired Google credential', 401);
      }
    });

  return {
    getAuthConfig: (_req: Request, res: Response): void => {
      sendSuccess(res, {
        googleEnabled: Boolean(googleClientId),
        googleClientId: googleClientId || null,
        adminLoginId: (process.env.ADMIN_LOGIN_ID ?? 'admin').trim().toLowerCase(),
      });
    },

    register: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const body = req.body as Record<string, unknown> | undefined;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          throw new AppError('Request body must be a JSON object', 400);
        }

        const rawLoginId =
          typeof body.loginId === 'string' ? body.loginId.trim().toLowerCase() : '';
        const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const identifier = rawLoginId || rawEmail;
        if (!identifier || !LOGIN_ID_RE.test(identifier)) {
          throw new AppError(
            'Login ID or email must be 3-80 valid characters (letters, numbers, . _ @ -)',
            400
          );
        }
        if (rawEmail && !EMAIL_RE.test(rawEmail)) {
          throw new AppError('Please provide a valid email address', 400);
        }

        const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
        if (!name) {
          throw new AppError('Name is required', 400);
        }

        const password = validateStrongPassword(body.password);

        const existing = await storage.getUserByIdentifier(identifier);
        if (existing) {
          throw new AppError('An account with this Login ID or email already exists', 409);
        }
        if (rawEmail && rawEmail !== identifier) {
          const emailConflict = await storage.getUserByIdentifier(rawEmail);
          if (emailConflict) {
            throw new AppError('An account with this email already exists', 409);
          }
        }

        const now = new Date().toISOString();
        // Always enforce role='user' on public registration (prevents privilege escalation)
        const newUser: UserRecord = {
          id: randomUUID(),
          loginId: identifier,
          email: rawEmail || (EMAIL_RE.test(identifier) ? identifier : null),
          name,
          role: 'user',
          authProvider: 'local',
          passwordHash: hashPassword(password),
          googleSub: null,
          createdAt: now,
          lastLoginAt: now,
        };

        await storage.createUser(newUser);
        setSessionCookie(res, newUser);
        sendSuccess(res, toPublicUser(newUser), 201);
      } catch (error) {
        next(error);
      }
    },

    login: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const body = req.body as Record<string, unknown> | undefined;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          throw new AppError('Request body must be a JSON object', 400);
        }

        const identifier =
          typeof body.identifier === 'string' ? body.identifier.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';

        if (!identifier || !password) {
          throw new AppError('Login ID / email and password are required', 400);
        }

        const user = await storage.getUserByIdentifier(identifier);
        const valid = user ? verifyPassword(password, user.passwordHash) : false;

        if (!user || !valid) {
          throw new AppError('Invalid Login ID / email or password', 401);
        }

        const now = new Date().toISOString();
        await storage.updateUserLogin(user.id, { lastLoginAt: now });
        const refreshed: UserRecord = { ...user, lastLoginAt: now };

        setSessionCookie(res, refreshed);
        sendSuccess(res, toPublicUser(refreshed));
      } catch (error) {
        next(error);
      }
    },

    googleAuth: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const body = req.body as Record<string, unknown> | undefined;
        const credential =
          body && typeof body.credential === 'string' ? body.credential.trim() : '';
        if (!credential) {
          throw new AppError('Google ID token credential is required', 400);
        }

        let verified;
        try {
          verified = await verifyGoogleToken(credential);
        } catch (err) {
          if (err instanceof AppError) throw err;
          throw new AppError('Invalid or expired Google credential', 401);
        }
        if (!verified.emailVerified) {
          throw new AppError('Google account email must be verified', 401);
        }

        const now = new Date().toISOString();
        let user = await storage.getUserByGoogleSub(verified.sub);
        if (!user) {
          const byEmail = await storage.getUserByIdentifier(verified.email);
          if (byEmail) {
            await storage.updateUserLogin(byEmail.id, {
              googleSub: verified.sub,
              authProvider: byEmail.passwordHash ? byEmail.authProvider : 'google',
              name: byEmail.name || verified.name,
              lastLoginAt: now,
            });
            user = {
              ...byEmail,
              googleSub: verified.sub,
              lastLoginAt: now,
            };
          } else {
            user = await storage.createUser({
              id: randomUUID(),
              loginId: verified.email,
              email: verified.email,
              name: verified.name,
              role: 'user',
              authProvider: 'google',
              passwordHash: null,
              googleSub: verified.sub,
              createdAt: now,
              lastLoginAt: now,
            });
          }
        } else {
          await storage.updateUserLogin(user.id, { lastLoginAt: now });
          user = { ...user, lastLoginAt: now };
        }

        setSessionCookie(res, user);
        sendSuccess(res, toPublicUser(user));
      } catch (error) {
        next(error);
      }
    },

    logout: (_req: Request, res: Response): void => {
      clearSessionCookie(res);
      sendSuccess(res, { loggedOut: true });
    },

    me: (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      if (!req.user) {
        next(new AppError('Authentication required', 401));
        return;
      }
      sendSuccess(res, req.user);
    },

    listUsersAdmin: async (
      _req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const users = await storage.listPublicUsers();
        sendSuccess(res, users);
      } catch (error) {
        next(error);
      }
    },
  };
};
