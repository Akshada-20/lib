import type { Request, Response, NextFunction } from 'express';

export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
}

// Rate limiting bucket store
const loginAttemptBuckets = new Map<string, { count: number; resetAt: number }>();

export function loginRateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const bucket = loginAttemptBuckets.get(ip);

  if (bucket && now < bucket.resetAt && bucket.count >= 12) {
    res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute and try again.' });
    return;
  }

  next();
}

export function recordLoginAttempt(req: Request, success: boolean): void {
  if (success) {
    loginAttemptBuckets.delete(req.ip || 'unknown');
  } else {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const bucket = loginAttemptBuckets.get(ip);
    if (bucket && now < bucket.resetAt) {
      bucket.count++;
    } else {
      loginAttemptBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    }
  }
}
