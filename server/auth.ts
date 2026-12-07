import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { loadDatabase, saveDatabase } from './db.ts';
import type { User } from './types.ts';

// Session signing key from process.env with secure per-boot random fallback (never hardcoded)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export interface AuthTokenPayload {
  sub: string; // userId or 'admin-operator'
  role: 'reader' | 'admin';
  email: string;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthTokenPayload;
  user?: User;
}

export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signToken(payload: Omit<AuthTokenPayload, 'exp'>, ttlHours = 72): string {
  const fullPayload: AuthTokenPayload = {
    ...payload,
    exp: Date.now() + ttlHours * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as AuthTokenPayload;
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function attachOptionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.auth = payload;
      const db = loadDatabase();
      const found = db.users.find((u) => u.id === payload.sub);
      if (found) {
        req.user = found;
      }
    }
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to access this feature.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }
  const db = loadDatabase();
  const user = db.users.find((u) => u.id === payload.sub);
  if (!user && payload.role !== 'admin') {
    res.status(401).json({ error: 'Account not found. Please sign in again.' });
    return;
  }
  req.auth = payload;
  if (user) {
    req.user = user;
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Administrator authentication is required.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges are required for this action.' });
    return;
  }
  req.auth = payload;
  next();
}

export function getAdminSetupStatus(): {
  configuredViaEnv: boolean;
  claimed: boolean;
  requiresFirstRunSetup: boolean;
} {
  const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
  const configuredViaEnv = envPasscode.length > 0;
  const db = loadDatabase();
  const claimed = Boolean(db.adminCredential);
  return {
    configuredViaEnv,
    claimed,
    requiresFirstRunSetup: !configuredViaEnv && !claimed,
  };
}

export function claimInitialAdminPasscode(passcode: string): { ok: boolean; error?: string } {
  const status = getAdminSetupStatus();
  if (!status.requiresFirstRunSetup) {
    return { ok: false, error: 'Admin access has already been configured.' };
  }
  if (typeof passcode !== 'string' || passcode.trim().length < 8) {
    return { ok: false, error: 'Choose an admin password of at least 8 characters.' };
  }
  const db = loadDatabase();
  const { hash, salt } = hashPassword(passcode.trim());
  db.adminCredential = {
    passwordHash: hash,
    salt,
    claimedAt: new Date().toISOString(),
  };
  saveDatabase(db);
  return { ok: true };
}

export function verifyAdminPasscode(passcode: string): boolean {
  const trimmed = passcode.trim();
  if (!trimmed) return false;

  // Configured env var always takes precedence over claimed fallback hash
  const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
  if (envPasscode.length > 0) {
    const a = crypto.createHash('sha256').update(trimmed).digest();
    const b = crypto.createHash('sha256').update(envPasscode).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const db = loadDatabase();
  if (!db.adminCredential) return false;
  return verifyPassword(trimmed, db.adminCredential.salt, db.adminCredential.passwordHash);
}
