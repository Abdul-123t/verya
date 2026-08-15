import { Request, Response, NextFunction } from 'express';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const limitsMap = new Map<string, RateLimitEntry>();

// Cleanup stale limit entries every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of limitsMap.entries()) {
    if (now > entry.resetAt) {
      limitsMap.delete(key);
    }
  }
}, 10 * 60 * 1000);

export function createRateLimiter(options: { windowMs: number; max: number; message?: string }) {
  const { windowMs, max, message } = options;

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();

    let entry = limitsMap.get(key);

    if (!entry || now > entry.resetAt) {
      entry = {
        count: 1,
        resetAt: now + windowMs
      };
      limitsMap.set(key, entry);
      return next();
    }

    if (entry.count >= max) {
      const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: message || `Too many requests. Please try again in ${retryAfterSeconds} seconds.`
      });
      return;
    }

    entry.count += 1;
    next();
  };
}
