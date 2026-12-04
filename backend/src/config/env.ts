import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 3000,
  sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  sessionIdleMs: 30 * 60 * 1000, // 30 minutes
  adminPasscode: process.env.GRANTHA_ADMIN_PASSCODE?.trim() || null,
  loginRateLimit: {
    maxAttempts: 12,
    windowMs: 60 * 1000, // 1 minute
  },
  referenceDate: '2026-12-02', // For demo seed data fine calculations
} as const;
