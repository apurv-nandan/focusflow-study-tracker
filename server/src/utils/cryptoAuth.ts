import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { UserRole } from '../types/index.js';

export const SESSION_COOKIE_NAME = 'focusflow_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export interface SessionTokenPayload {
  sub: string;
  loginId: string;
  role: UserRole;
  iat: number;
  exp: number;
}

let cachedSecret: string | null = null;

export const getSessionSecret = (secretFileDir?: string): string => {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
    return process.env.SESSION_SECRET;
  }
  if (cachedSecret) return cachedSecret;

  if (process.env.NODE_ENV === 'test') {
    cachedSecret = crypto.randomBytes(32).toString('hex');
    return cachedSecret;
  }

  const dir =
    secretFileDir ??
    (process.env.DB_PATH
      ? path.dirname(path.resolve(process.env.DB_PATH))
      : path.resolve(process.cwd(), 'data'));
  const secretPath = path.join(dir, '.session_secret');
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf8').trim();
      if (existing.length >= 32) {
        cachedSecret = existing;
        return cachedSecret;
      }
    }
    fs.mkdirSync(dir, { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    cachedSecret = generated;
    return cachedSecret;
  } catch {
    cachedSecret = crypto.randomBytes(32).toString('hex');
    return cachedSecret;
  }
};

export const hashPassword = (password: string): string => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt}$${derived.toString('hex')}`;
};

export const verifyPassword = (password: string, storedHash: string | null): boolean => {
  if (!storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

export const signSessionToken = (user: { id: string; loginId: string; role: UserRole }): string => {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      loginId: user.loginId,
      role: user.role,
      iat: nowSec,
      exp: nowSec + SESSION_TTL_SECONDS,
    } satisfies SessionTokenPayload)
  ).toString('base64url');

  const signingInput = `${header}.${payload}`;
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(signingInput)
    .digest('base64url');

  return `${signingInput}.${sig}`;
};

export const verifySessionToken = (token: string): SessionTokenPayload | null => {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');

  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (actualBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as SessionTokenPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed.sub || !parsed.exp || parsed.exp <= nowSec) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const parseCookies = (cookieHeader: string | undefined): Record<string, string> => {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
};
