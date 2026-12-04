import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middlewares/auth';
import { authService } from '../services/AuthService';
import { auditService } from '../services/AuditService';
import { userRepo, tenantRepo } from '../repositories';
import { store } from '../repositories/Store';
import { recordLoginAttempt } from '../middlewares/security';
import type { UserRole } from '../../../src/types';

function sanitizeUser(u: any) {
  return {
    id: u.id,
    tenantId: u.tenantId,
    identifier: u.identifier,
    email: u.email,
    name: u.name,
    initials: u.initials,
    title: u.title,
    role: u.role,
    memberId: u.memberId,
    status: u.status,
  };
}

export class AuthController {
  status(_req: Request, res: Response): void {
    const tenants = tenantRepo.getTenants();
    res.json({
      initialized: authService.isAuthInitialized(),
      envPasscodeConfigured: Boolean(process.env.GRANTHA_ADMIN_PASSCODE?.trim()),
      tenants,
    });
  }

  bootstrap(req: Request, res: Response): void {
    if (authService.isAuthInitialized()) {
      res.status(409).json({ error: 'Workspace passphrase is already initialized.' });
      return;
    }

    const passphrase = typeof req.body?.passphrase === 'string' ? req.body.passphrase.trim() : '';
    if (passphrase.length < 6) {
      res.status(400).json({ error: 'Passphrase must be at least 6 characters.' });
      return;
    }

    const ok = authService.bootstrapPassphrase(passphrase);
    if (!ok) {
      res.status(409).json({ error: 'Workspace passphrase is already initialized.' });
      return;
    }

    store.save();
    res.json({ initialized: true });
  }

  login(req: Request, res: Response): void {
    if (!authService.isAuthInitialized()) {
      res.status(400).json({ error: 'Complete first-run workspace passphrase setup before signing in.' });
      return;
    }

    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role = req.body?.role as UserRole;
    const tenantId = typeof req.body?.tenantId === 'string' ? req.body.tenantId : 'tnt-grantha-central';

    if (!identifier || !password || !['librarian', 'member', 'admin'].includes(role)) {
      res.status(400).json({ error: 'Enter your institutional ID, role, and password to continue.' });
      return;
    }

    const tenant = tenantRepo.getTenantById(tenantId);
    if (!tenant || tenant.status !== 'active') {
      res.status(400).json({ error: 'Selected library workspace is unavailable.' });
      return;
    }

    const user = userRepo.findUserForLogin(tenant.id, identifier, role);
    const valid = user && user.status === 'active' && authService.verifyUserCredential(user, password);

    if (!valid || !user) {
      recordLoginAttempt(req, false);
      auditService.log({
        tenantId: tenant.id,
        actor: identifier || 'Unknown',
        actorRole: role,
        action: 'Login Failed',
        target: `${role}:${identifier}`,
        outcome: 'Failed',
        reason: 'Invalid credentials or inactive account',
      });
      store.save();
      res.status(401).json({ error: 'Invalid institutional ID, role, or password.' });
      return;
    }

    recordLoginAttempt(req, true);
    const { token } = authService.createSession(user, tenant);

    auditService.log({
      tenantId: tenant.id,
      actor: user.name,
      actorRole: user.role,
      action: 'Login Succeeded',
      target: user.identifier,
      outcome: 'Success',
    });
    store.save();

    res.json({
      token,
      user: sanitizeUser(user),
      tenant,
    });
  }

  logout(req: AuthenticatedRequest, res: Response): void {
    if (req.auth) {
      authService.deleteSession(req.auth.tokenId);
      auditService.log({
        tenantId: req.auth.tenant.id,
        actor: req.auth.user.name,
        actorRole: req.auth.user.role,
        action: 'Logout',
        target: req.auth.user.identifier,
        outcome: 'Success',
      });
      store.save();
    }
    res.json({ ok: true });
  }

  me(req: AuthenticatedRequest, res: Response): void {
    res.json({
      user: sanitizeUser(req.auth!.user),
      tenant: req.auth!.tenant,
    });
  }
}

export const authController = new AuthController();
