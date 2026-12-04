import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { store, type StoredUser } from './server/store.ts';
import type { CopyStatus, MemberStatus, Tenant, UserRole } from './src/types.ts';

dotenv.config();

const PORT = 3000;
const SESSION_IDLE_MS = 30 * 60 * 1000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface SessionRecord {
  tokenId: string;
  userId: string;
  tenantId: string;
  role: UserRole;
  expiresAt: number;
}

interface AuthenticatedRequest extends Request {
  auth?: {
    tokenId: string;
    user: StoredUser;
    tenant: Tenant;
  };
}

const activeSessions = new Map<string, SessionRecord>();
const loginAttemptBuckets = new Map<string, { count: number; resetAt: number }>();
const idempotencyStore = new Map<string, { status: number; body: unknown }>();

function signToken(tokenId: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(tokenId).digest('hex');
  return `${tokenId}.${sig}`;
}

function verifyTokenSignature(bearerToken: string): string | null {
  const dotIdx = bearerToken.indexOf('.');
  if (dotIdx <= 0) return null;
  const tokenId = bearerToken.slice(0, dotIdx);
  const sig = bearerToken.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(tokenId).digest('hex');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return tokenId;
}

function sanitizeUser(u: StoredUser) {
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

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function resolveOptionalAuth(req: AuthenticatedRequest): void {
  const raw = extractBearer(req);
  if (!raw) return;
  const tokenId = verifyTokenSignature(raw);
  if (!tokenId) return;
  const session = activeSessions.get(tokenId);
  if (!session) return;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(tokenId);
    return;
  }
  const user = store.getUserById(session.userId);
  const tenant = store.getTenantById(session.tenantId);
  if (!user || user.status !== 'active' || !tenant || tenant.status !== 'active') {
    activeSessions.delete(tokenId);
    return;
  }
  session.expiresAt = Date.now() + SESSION_IDLE_MS;
  req.auth = { tokenId, user, tenant };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const raw = extractBearer(req);
  if (!raw) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  const tokenId = verifyTokenSignature(raw);
  if (!tokenId) {
    res.status(401).json({ error: 'Session is invalid or expired. Please sign in again.' });
    return;
  }
  const session = activeSessions.get(tokenId);
  if (!session || Date.now() > session.expiresAt) {
    if (session) activeSessions.delete(tokenId);
    res.status(401).json({ error: 'Session expired due to inactivity. Please sign in again.' });
    return;
  }
  const user = store.getUserById(session.userId);
  const tenant = store.getTenantById(session.tenantId);
  if (!user || user.status !== 'active' || !tenant || tenant.status !== 'active') {
    activeSessions.delete(tokenId);
    res.status(403).json({ error: 'Account or library workspace is not active.' });
    return;
  }
  session.expiresAt = Date.now() + SESSION_IDLE_MS;
  req.auth = { tokenId, user, tenant };
  next();
}

function requireRole(allowed: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowed.includes(req.auth.user.role)) {
      store.appendAudit({
        tenantId: req.auth.tenant.id,
        actor: req.auth.user.name,
        actorRole: req.auth.user.role,
        action: `Unauthorized Access (${req.method} ${req.path})`,
        target: req.path,
        outcome: 'Denied',
        reason: `Role "${req.auth.user.role}" lacks required permission`,
      });
      store.save();
      res.status(403).json({ error: 'Access denied. Your role does not permit this operation.' });
      return;
    }
    next();
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // --- Auth & Tenant Discovery ---
  app.get('/api/auth/status', (_req, res) => {
    const tenants = store.getTenants();
    res.json({
      initialized: store.isAuthInitialized(),
      envPasscodeConfigured: Boolean(process.env.GRANTHA_ADMIN_PASSCODE?.trim()),
      tenants,
    });
  });

  app.post('/api/auth/bootstrap', (req, res) => {
    if (store.isAuthInitialized()) {
      res.status(409).json({ error: 'Workspace passphrase is already initialized.' });
      return;
    }
    const passphrase = typeof req.body?.passphrase === 'string' ? req.body.passphrase.trim() : '';
    if (passphrase.length < 6) {
      res.status(400).json({ error: 'Passphrase must be at least 6 characters.' });
      return;
    }
    const ok = store.bootstrapPassphrase(passphrase);
    if (!ok) {
      res.status(409).json({ error: 'Workspace passphrase is already initialized.' });
      return;
    }
    res.json({ initialized: true });
  });

  app.post('/api/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const bucket = loginAttemptBuckets.get(ip);
    if (bucket && now < bucket.resetAt && bucket.count >= 12) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute and try again.' });
      return;
    }

    if (!store.isAuthInitialized()) {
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

    const tenant = store.getTenantById(tenantId);
    if (!tenant || tenant.status !== 'active') {
      res.status(400).json({ error: 'Selected library workspace is unavailable.' });
      return;
    }

    const user = store.findUserForLogin(tenant.id, identifier, role);
    const valid = user && user.status === 'active' && store.verifyUserCredential(user, password);

    if (!valid || !user) {
      const prev = bucket && now < bucket.resetAt ? bucket : { count: 0, resetAt: now + 60_000 };
      loginAttemptBuckets.set(ip, { count: prev.count + 1, resetAt: prev.resetAt });
      store.appendAudit({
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

    loginAttemptBuckets.delete(ip);
    const tokenId = crypto.randomUUID();
    activeSessions.set(tokenId, {
      tokenId,
      userId: user.id,
      tenantId: tenant.id,
      role: user.role,
      expiresAt: now + SESSION_IDLE_MS,
    });

    store.appendAudit({
      tenantId: tenant.id,
      actor: user.name,
      actorRole: user.role,
      action: 'Login Succeeded',
      target: user.identifier,
      outcome: 'Success',
    });
    store.save();

    res.json({
      token: signToken(tokenId),
      user: sanitizeUser(user),
      tenant,
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.auth) {
      activeSessions.delete(req.auth.tokenId);
      store.appendAudit({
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
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      user: sanitizeUser(req.auth!.user),
      tenant: req.auth!.tenant,
    });
  });

  // --- Public / Member Catalogue (strictly no PII, tenant-scoped) ---
  app.get('/api/catalogue', (req: AuthenticatedRequest, res) => {
    resolveOptionalAuth(req);
    const requestedTenantId = typeof req.query.tenantId === 'string' ? req.query.tenantId : 'tnt-grantha-central';
    const tenantId = req.auth ? req.auth.tenant.id : requestedTenantId;
    if (!store.getTenantById(tenantId)) {
      res.status(404).json({ error: 'Library workspace not found.' });
      return;
    }
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const isStaff = req.auth && (req.auth.user.role === 'librarian' || req.auth.user.role === 'admin');
    const includeInactive = Boolean(isStaff && req.query.includeInactive === 'true');
    const items = store.getTitlesWithAvailability(tenantId, query, category, includeInactive);
    res.json({ tenantId, items });
  });

  app.get('/api/catalogue/:id', (req: AuthenticatedRequest, res) => {
    resolveOptionalAuth(req);
    const requestedTenantId = typeof req.query.tenantId === 'string' ? req.query.tenantId : 'tnt-grantha-central';
    const tenantId = req.auth ? req.auth.tenant.id : requestedTenantId;
    const detail = store.getTitleDetail(tenantId, String(req.params.id));
    if (!detail) {
      res.status(404).json({ error: 'Book title not found in this library catalogue.' });
      return;
    }
    res.json({ item: detail });
  });

  // --- Staff Catalogue & Copy Mutations ---
  app.post('/api/catalogue', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const author = typeof req.body?.author === 'string' ? req.body.author.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const isbn13 = typeof req.body?.isbn13 === 'string' ? req.body.isbn13.trim() : '';
    const catalogueId = typeof req.body?.catalogueId === 'string' ? req.body.catalogueId.trim() : undefined;
    const publisher = typeof req.body?.publisher === 'string' ? req.body.publisher.trim() : undefined;
    const shelfLocation = typeof req.body?.shelfLocation === 'string' ? req.body.shelfLocation.trim() : undefined;
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : undefined;
    const initialCopies = Number(req.body?.initialCopies || 1);

    if (!title || !author || !category) {
      res.status(400).json({ error: 'Title, author, and category are required.' });
      return;
    }

    const result = store.createTitle(
      req.auth!.tenant.id,
      { title, author, isbn13, category, catalogueId, publisher, shelfLocation, description, initialCopies },
      req.auth!.user.name,
      req.auth!.user.role
    );
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }
    res.status(201).json({ item: result.data });
  });

  app.patch('/api/catalogue/:id', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const updated = store.updateTitle(
      req.auth!.tenant.id,
      String(req.params.id),
      {
        title: typeof req.body?.title === 'string' ? req.body.title : undefined,
        author: typeof req.body?.author === 'string' ? req.body.author : undefined,
        category: typeof req.body?.category === 'string' ? req.body.category : undefined,
        isbn13: typeof req.body?.isbn13 === 'string' ? req.body.isbn13 : undefined,
        publisher: typeof req.body?.publisher === 'string' ? req.body.publisher : undefined,
        shelfLocation: typeof req.body?.shelfLocation === 'string' ? req.body.shelfLocation : undefined,
        description: typeof req.body?.description === 'string' ? req.body.description : undefined,
        status: req.body?.status === 'active' || req.body?.status === 'withdrawn' ? req.body.status : undefined,
      },
      req.auth!.user.name,
      req.auth!.user.role
    );
    if (!updated) {
      res.status(404).json({ error: 'Book title not found.' });
      return;
    }
    res.json({ item: updated });
  });

  app.post('/api/catalogue/:id/copies', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const result = store.addCopy(
      req.auth!.tenant.id,
      String(req.params.id),
      {
        copyId: typeof req.body?.copyId === 'string' ? req.body.copyId : undefined,
        rackShelf: typeof req.body?.rackShelf === 'string' ? req.body.rackShelf : undefined,
        condition: typeof req.body?.condition === 'string' ? req.body.condition : undefined,
      },
      req.auth!.user.name,
      req.auth!.user.role
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ copy: result.data });
  });

  app.patch('/api/copies/:copyId', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const allowedStatuses: CopyStatus[] = ['available', 'issued', 'damaged', 'under_repair', 'lost', 'withdrawn'];
    const status = req.body?.status as CopyStatus;
    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid copy status.' });
      return;
    }
    const result = store.updateCopyStatus(
      req.auth!.tenant.id,
      String(req.params.copyId),
      {
        status,
        condition: typeof req.body?.condition === 'string' ? req.body.condition : undefined,
        rackShelf: typeof req.body?.rackShelf === 'string' ? req.body.rackShelf : undefined,
        reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
      },
      req.auth!.user.name,
      req.auth!.user.role
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ copy: result.data });
  });

  app.get('/api/copies', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const copies = store.findCopies(req.auth!.tenant.id, q);
    res.json({ copies });
  });

  // --- Member Self-Service (strictly scoped to authenticated member) ---
  app.get('/api/my-loans', requireAuth, (req: AuthenticatedRequest, res) => {
    const memberId = req.auth!.user.memberId;
    if (!memberId) {
      res.json({ member: null, activeLoans: [], history: [], policy: store.getPolicy(req.auth!.tenant.id) });
      return;
    }
    const member = store.getMemberByIdentifier(req.auth!.tenant.id, memberId);
    const activeLoans = store.getLoans(req.auth!.tenant.id, { memberId, status: 'open' });
    const history = store.getLoans(req.auth!.tenant.id, { memberId, status: 'returned' });
    res.json({
      member,
      activeLoans,
      history,
      policy: store.getPolicy(req.auth!.tenant.id),
    });
  });

  // --- Staff Member Management ---
  app.get('/api/members', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const members = store.getMembers(req.auth!.tenant.id, q);
    res.json({ members });
  });

  app.get('/api/members/:memberId/loans', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const member = store.getMemberByIdentifier(req.auth!.tenant.id, String(req.params.memberId));
    if (!member) {
      res.status(404).json({ error: 'Member record not found.' });
      return;
    }
    const loans = store.getLoans(req.auth!.tenant.id, { memberId: member.memberId });
    res.json({ member, loans });
  });

  app.post('/api/members', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const department = typeof req.body?.department === 'string' ? req.body.department.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const memberId = typeof req.body?.memberId === 'string' ? req.body.memberId.trim() : undefined;
    if (!name || !email) {
      res.status(400).json({ error: 'Member full name and email are required.' });
      return;
    }
    const result = store.createMember(
      req.auth!.tenant.id,
      { memberId, name, department, email },
      req.auth!.user.name,
      req.auth!.user.role
    );
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }
    res.status(201).json({ member: result.data });
  });

  app.patch('/api/members/:memberId', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const status = req.body?.status as MemberStatus | undefined;
    if (status !== undefined && !['active', 'suspended', 'deactivated'].includes(status)) {
      res.status(400).json({ error: 'Invalid member status.' });
      return;
    }
    const updated = store.updateMember(
      req.auth!.tenant.id,
      String(req.params.memberId),
      {
        name: typeof req.body?.name === 'string' ? req.body.name : undefined,
        department: typeof req.body?.department === 'string' ? req.body.department : undefined,
        email: typeof req.body?.email === 'string' ? req.body.email : undefined,
        status,
        reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
      },
      req.auth!.user.name,
      req.auth!.user.role
    );
    if (!updated) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    res.json({ member: updated });
  });

  // --- Staff Dashboard & Circulation Desk ---
  app.get('/api/dashboard', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const summary = store.getDashboardSummary(req.auth!.tenant.id);
    const policy = store.getPolicy(req.auth!.tenant.id);
    res.json({ summary, policy });
  });

  app.get('/api/loans', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const status = req.query.status === 'open' || req.query.status === 'returned' || req.query.status === 'overdue'
      ? req.query.status
      : undefined;
    const copyId = typeof req.query.copyId === 'string' ? req.query.copyId : undefined;
    const loans = store.getLoans(req.auth!.tenant.id, { status, copyId });
    res.json({ loans });
  });

  app.post('/api/circulation/issue', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const idempKey = req.header('Idempotency-Key');
    const cacheKey = idempKey ? `${req.auth!.tenant.id}:${req.auth!.user.id}:issue:${idempKey}` : null;
    if (cacheKey && idempotencyStore.has(cacheKey)) {
      const cached = idempotencyStore.get(cacheKey)!;
      res.status(cached.status).json(cached.body);
      return;
    }

    const memberId = typeof req.body?.memberId === 'string' ? req.body.memberId.trim() : '';
    const copyId = typeof req.body?.copyId === 'string' ? req.body.copyId.trim() : '';
    if (!memberId || !copyId) {
      res.status(400).json({ error: 'Both Member ID and Copy ID are required.' });
      return;
    }

    const result = store.issueCopy(req.auth!.tenant.id, { memberId, copyId }, req.auth!.user.name, req.auth!.user.role);
    if (!result.ok) {
      const body = { error: result.error };
      if (cacheKey) idempotencyStore.set(cacheKey, { status: 400, body });
      res.status(400).json(body);
      return;
    }

    const body = { loan: result.loan, transaction: result.transaction };
    if (cacheKey) idempotencyStore.set(cacheKey, { status: 201, body });
    res.status(201).json(body);
  });

  app.post('/api/circulation/return', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const idempKey = req.header('Idempotency-Key');
    const cacheKey = idempKey ? `${req.auth!.tenant.id}:${req.auth!.user.id}:return:${idempKey}` : null;
    if (cacheKey && idempotencyStore.has(cacheKey)) {
      const cached = idempotencyStore.get(cacheKey)!;
      res.status(cached.status).json(cached.body);
      return;
    }

    const copyIdOrLoanId = typeof req.body?.copyIdOrLoanId === 'string' ? req.body.copyIdOrLoanId.trim() : '';
    const condition = req.body?.condition as 'good' | 'damaged' | 'lost';
    const waiverAmount = Number(req.body?.waiverAmount || 0);
    const waiverReason = typeof req.body?.waiverReason === 'string' ? req.body.waiverReason : undefined;

    if (!copyIdOrLoanId || !['good', 'damaged', 'lost'].includes(condition)) {
      res.status(400).json({ error: 'Copy ID or Loan ID and valid return condition are required.' });
      return;
    }

    const result = store.returnCopy(
      req.auth!.tenant.id,
      { copyIdOrLoanId, condition, waiverAmount, waiverReason },
      req.auth!.user.name,
      req.auth!.user.role
    );
    if (!result.ok) {
      const body = { error: result.error };
      if (cacheKey) idempotencyStore.set(cacheKey, { status: 400, body });
      res.status(400).json(body);
      return;
    }

    const body = { loan: result.loan, transaction: result.transaction };
    if (cacheKey) idempotencyStore.set(cacheKey, { status: 200, body });
    res.json(body);
  });

  app.post('/api/circulation/renew', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const idempKey = req.header('Idempotency-Key');
    const cacheKey = idempKey ? `${req.auth!.tenant.id}:${req.auth!.user.id}:renew:${idempKey}` : null;
    if (cacheKey && idempotencyStore.has(cacheKey)) {
      const cached = idempotencyStore.get(cacheKey)!;
      res.status(cached.status).json(cached.body);
      return;
    }

    const copyIdOrLoanId = typeof req.body?.copyIdOrLoanId === 'string' ? req.body.copyIdOrLoanId.trim() : '';
    if (!copyIdOrLoanId) {
      res.status(400).json({ error: 'Copy ID or Loan ID is required.' });
      return;
    }

    const result = store.renewLoan(req.auth!.tenant.id, copyIdOrLoanId, req.auth!.user.name, req.auth!.user.role);
    if (!result.ok) {
      const body = { error: result.error };
      if (cacheKey) idempotencyStore.set(cacheKey, { status: 400, body });
      res.status(400).json(body);
      return;
    }

    const body = { loan: result.loan, transaction: result.transaction };
    if (cacheKey) idempotencyStore.set(cacheKey, { status: 200, body });
    res.json(body);
  });

  app.post('/api/loans/:loanId/adjust-fine', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const waiverAmount = Number(req.body?.waiverAmount || 0);
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : '';
    const result = store.adjustClosedLoanFine(
      req.auth!.tenant.id,
      String(req.params.loanId),
      waiverAmount,
      reason,
      req.auth!.user.name,
      req.auth!.user.role
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ loan: result.loan });
  });

  // --- Reports & Exports ---
  app.get('/api/reports', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;
    const report = store.getReports(req.auth!.tenant.id, startDate, endDate);
    res.json({ report });
  });

  app.get('/api/reports/export', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    const type = req.query.type === 'overdue' ? 'overdue' : 'ledger';
    const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;
    const report = store.getReports(req.auth!.tenant.id, startDate, endDate);

    let csv = '';
    if (type === 'overdue') {
      const headers = ['Loan ID', 'Book Title', 'Copy ID', 'Member Name', 'Member ID', 'Due Date', 'Overdue Days', 'Net Fine (INR)'];
      const rows = report.overdueLoans.map((l) => [
        l.loanId,
        l.bookTitle,
        l.copyId,
        l.memberName,
        l.memberId,
        l.dueDate,
        l.overdueDays ?? 0,
        l.netFine.toFixed(2),
      ]);
      csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    } else {
      const headers = ['Ref ID', 'Action', 'Loan ID', 'Book Title', 'Copy ID', 'Member Name', 'Member ID', 'Date', 'Fine (INR)'];
      const rows = report.transactions.map((t) => [
        t.refId,
        t.action,
        t.loanId,
        t.bookTitle,
        t.copyId,
        t.memberName,
        t.memberId,
        t.date,
        t.fineAmount.toFixed(2),
      ]);
      csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    }

    store.appendAudit({
      tenantId: req.auth!.tenant.id,
      actor: req.auth!.user.name,
      actorRole: req.auth!.user.role,
      action: 'Report Exported',
      target: type === 'overdue' ? 'overdue-loans.csv' : 'circulation-ledger.csv',
      outcome: 'Success',
      reason: `${report.startDate} to ${report.endDate}`,
    });
    store.save();

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="grantha-${type}-report.csv"`);
    res.send(csv);
  });

  // --- Admin Policy, Role Assignment & Audit Log ---
  app.get('/api/policy', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
    res.json({ policy: store.getPolicy(req.auth!.tenant.id) });
  });

  app.put('/api/policy', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const loanDurationDays = Number(req.body?.loanDurationDays);
    const maxActiveLoans = Number(req.body?.maxActiveLoans);
    const renewalLimit = Number(req.body?.renewalLimit);
    const dailyFineRate = Number(req.body?.dailyFineRate);
    const gracePeriodDays = Number(req.body?.gracePeriodDays ?? 0);
    const maxFineCap = Number(req.body?.maxFineCap ?? 500);

    if (
      !Number.isFinite(loanDurationDays) ||
      loanDurationDays < 1 ||
      !Number.isFinite(maxActiveLoans) ||
      maxActiveLoans < 1 ||
      !Number.isFinite(renewalLimit) ||
      renewalLimit < 0 ||
      !Number.isFinite(dailyFineRate) ||
      dailyFineRate < 0 ||
      !Number.isFinite(gracePeriodDays) ||
      gracePeriodDays < 0 ||
      !Number.isFinite(maxFineCap) ||
      maxFineCap < dailyFineRate
    ) {
      res.status(400).json({
        error: 'Invalid policy values: durations and limits must be positive, and max fine cap cannot be less than daily fine rate.',
      });
      return;
    }

    const updated = store.updatePolicy(
      req.auth!.tenant.id,
      { loanDurationDays, maxActiveLoans, renewalLimit, dailyFineRate, gracePeriodDays, maxFineCap },
      req.auth!.user.name,
      req.auth!.user.role
    );
    res.json({ policy: updated });
  });

  app.get('/api/admin/users', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const users = store.getTenantUsers(req.auth!.tenant.id).map(sanitizeUser);
    res.json({ users });
  });

  app.patch('/api/admin/users/:userId/role', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const newRole = req.body?.role as UserRole;
    if (!['librarian', 'member', 'admin'].includes(newRole)) {
      res.status(400).json({ error: 'Invalid role selected.' });
      return;
    }
    const updated = store.updateUserRole(
      req.auth!.tenant.id,
      String(req.params.userId),
      newRole,
      req.auth!.user.name,
      req.auth!.user.role
    );
    if (!updated) {
      res.status(404).json({ error: 'User account not found in this library tenant.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  });

  app.get('/api/audit', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const events = store.getAuditEvents(req.auth!.tenant.id).filter((e) => {
      if (!q) return true;
      return `${e.actor} ${e.action} ${e.target} ${e.reason || ''}`.toLowerCase().includes(q);
    });
    res.json({ events });
  });

  // Catch-all for unknown /api routes
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Grantha Library System running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
