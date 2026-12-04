import type { Request, Response, NextFunction } from 'express';
import { verifyTokenSignature } from '../utils/crypto';
import { authService } from '../services/AuthService';
import { userRepo, tenantRepo } from '../repositories';
import { config } from '../config/env';
import { auditService } from '../services/AuditService';
import type { StoredUser } from '../repositories/Store';
import type { Tenant, UserRole } from '../../../src/types';

export interface AuthenticatedRequest extends Request {
  auth?: {
    tokenId: string;
    user: StoredUser;
    tenant: Tenant;
  };
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

export function resolveOptionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const raw = extractBearer(req);
  if (!raw) {
    next();
    return;
  }

  const tokenId = verifyTokenSignature(raw, config.sessionSecret);
  if (!tokenId) {
    next();
    return;
  }

  const session = authService.getSession(tokenId);
  if (!session) {
    next();
    return;
  }

  if (authService.isSessionExpired(session)) {
    authService.deleteSession(tokenId);
    next();
    return;
  }

  const user = userRepo.getUserById(session.userId);
  const tenant = tenantRepo.getTenantById(session.tenantId);

  if (!user || user.status !== 'active' || !tenant || tenant.status !== 'active') {
    authService.deleteSession(tokenId);
    next();
    return;
  }

  authService.refreshSession(tokenId);
  req.auth = { tokenId, user, tenant };
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const raw = extractBearer(req);
  if (!raw) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }

  const tokenId = verifyTokenSignature(raw, config.sessionSecret);
  if (!tokenId) {
    res.status(401).json({ error: 'Session is invalid or expired. Please sign in again.' });
    return;
  }

  const session = authService.getSession(tokenId);
  if (!session || authService.isSessionExpired(session)) {
    if (session) authService.deleteSession(tokenId);
    res.status(401).json({ error: 'Session expired due to inactivity. Please sign in again.' });
    return;
  }

  const user = userRepo.getUserById(session.userId);
  const tenant = tenantRepo.getTenantById(session.tenantId);

  if (!user || user.status !== 'active' || !tenant || tenant.status !== 'active') {
    authService.deleteSession(tokenId);
    res.status(403).json({ error: 'Account or library workspace is not active.' });
    return;
  }

  authService.refreshSession(tokenId);
  req.auth = { tokenId, user, tenant };
  next();
}

export function requireRole(allowed: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    if (!allowed.includes(req.auth.user.role)) {
      auditService.log({
        tenantId: req.auth.tenant.id,
        actor: req.auth.user.name,
        actorRole: req.auth.user.role,
        action: `Unauthorized Access (${req.method} ${req.path})`,
        target: req.path,
        outcome: 'Denied',
        reason: `Role "${req.auth.user.role}" lacks required permission`,
      });
      res.status(403).json({ error: 'Access denied. Your role does not permit this operation.' });
      return;
    }

    next();
  };
}
