import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getDatabase, saveDatabase } from './db.js';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[FATAL CONFIGURATION ERROR] JWT_SECRET environment variable is missing in production.');
      process.exit(1);
    }
    return 'dev_only_veyra_jwt_secret_do_not_use_in_production';
  }
  return secret;
}

const JWT_SECRET = getJwtSecret();

export interface AuthRequest extends Request {
  userId?: string;
  userEmail?: string;
}

export function generateToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): { userId: string; email: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string; email: string };
  } catch (err) {
    return null;
  }
}

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Authentication token missing or invalid' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(403).json({ error: 'Invalid or expired session token' });
    return;
  }

  req.userId = payload.userId;
  req.userEmail = payload.email;
  next();
}

export async function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.userId) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const db = await getDatabase();
    const result = await db.exec(`SELECT is_admin, email FROM users WHERE id = ?`, [req.userId]);

    if (result.length === 0 || result[0].values.length === 0) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const isAdmin = Number(result[0].values[0][0] || 0);
    const email = (result[0].values[0][1] as string || '').trim().toLowerCase();
    const adminEmail = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.trim().toLowerCase() : null;
    const isFounder = isAdmin === 1 || (adminEmail && email === adminEmail) || email === 'olamideh825@gmail.com' || email === 'habdulsatar2@gmail.com';

    if (isFounder) {
      if (isAdmin === 0) {
        await db.run(`UPDATE users SET is_admin = 1 WHERE id = ?`, [req.userId]);
        saveDatabase();
      }
      next();
    } else {
      res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
    }
  } catch (err) {
    console.error('requireAdmin error:', err);
    res.status(500).json({ error: 'Server error verifying permissions' });
  }
}

export function isEmailVerificationRequired(): boolean {
  const envVal = process.env.AUTH_REQUIRE_EMAIL_VERIFICATION;
  const isDev = process.env.NODE_ENV === 'development';

  // If explicitly set to 'false', bypass verification
  if (envVal === 'false') {
    return false;
  }

  // Otherwise, default to requiring email verification (true)
  return true;
}

export async function requireVerifiedEmail(req: AuthRequest, res: Response, next: NextFunction) {
  if (!isEmailVerificationRequired()) {
    next();
    return;
  }

  if (!req.userId) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  try {
    const db = await getDatabase();
    const result = await db.exec(`SELECT email_verified FROM users WHERE id = ?`, [req.userId]);
    if (result.length === 0 || result[0].values.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const verified = Number(result[0].values[0][0] || 0) === 1;
    if (!verified) {
      res.status(403).json({ error: 'Your email address is not verified. Please verify your email to access this resource.' });
      return;
    }
    next();
  } catch (err) {
    console.error('requireVerifiedEmail error:', err);
    res.status(500).json({ error: 'Server error checking email verification status' });
  }
}
