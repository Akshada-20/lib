import { hashPassword, verifyPassword, generateTokenId, signToken } from '../utils/crypto';
import { userRepo, tenantRepo } from '../repositories';
import { store, type StoredUser } from '../repositories/Store';
import { config } from '../config/env';
import type { Tenant } from '../../../src/types';

export interface SessionRecord {
  tokenId: string;
  userId: string;
  tenantId: string;
  role: string;
  expiresAt: number;
}

const activeSessions = new Map<string, SessionRecord>();

export class AuthService {
  isAuthInitialized(): boolean {
    if (config.adminPasscode) return true;
    return store.getState().authInitialized;
  }

  bootstrapPassphrase(passphrase: string): boolean {
    if (this.isAuthInitialized()) return false;
    const { salt, hash } = hashPassword(passphrase);
    userRepo.bootstrapPasswords(salt, hash);
    store.getState().authInitialized = true;
    return true;
  }

  verifyUserCredential(user: StoredUser, password: string): boolean {
    // Check ENV override first
    if (config.adminPasscode && password === config.adminPasscode) return true;
    if (!user.passwordSalt || !user.passwordHash) return false;
    return verifyPassword(password, user.passwordSalt, user.passwordHash);
  }

  createSession(user: StoredUser, tenant: Tenant): { token: string; session: SessionRecord } {
    const tokenId = generateTokenId();
    const session: SessionRecord = {
      tokenId,
      userId: user.id,
      tenantId: tenant.id,
      role: user.role,
      expiresAt: Date.now() + config.sessionIdleMs,
    };
    activeSessions.set(tokenId, session);
    const token = signToken(tokenId, config.sessionSecret);
    return { token, session };
  }

  getSession(tokenId: string): SessionRecord | undefined {
    return activeSessions.get(tokenId);
  }

  refreshSession(tokenId: string): void {
    const session = activeSessions.get(tokenId);
    if (session) {
      session.expiresAt = Date.now() + config.sessionIdleMs;
    }
  }

  deleteSession(tokenId: string): void {
    activeSessions.delete(tokenId);
  }

  isSessionExpired(session: SessionRecord): boolean {
    return Date.now() > session.expiresAt;
  }
}

export const authService = new AuthService();
