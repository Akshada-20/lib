import express, { type Request, type Response } from 'express';
import { authController } from './controllers/AuthController';
import { requireAuth, requireRole, resolveOptionalAuth, type AuthenticatedRequest } from './middlewares/auth';
import { securityHeaders, loginRateLimit } from './middlewares/security';
import { errorHandler, notFound } from './middlewares/error';
import { circulationService } from './services/CirculationService';
import { catalogueService } from './services/CatalogueService';
import { memberService } from './services/MemberService';
import { reportService } from './services/ReportService';
import { auditService } from './services/AuditService';
import { userRepo, memberRepo, loanRepo, copyRepo, policyRepo } from './repositories';
import { store } from './repositories/Store';
import { arrayToCsv } from './utils/csv';
import { VALID_COPY_STATUSES, VALID_MEMBER_STATUSES } from './constants/status';
import type { CopyStatus, MemberStatus, UserRole } from '../../src/types';

const app = express();

app.use(express.json({ limit: '256kb' }));
app.use(securityHeaders);

// Idempotency store
const idempotencyStore = new Map<string, { status: number; body: unknown }>();

// Auth endpoints
app.get('/api/auth/status', (req, res) => authController.status(req, res));
app.post('/api/auth/bootstrap', (req, res) => authController.bootstrap(req, res));
app.post('/api/auth/login', loginRateLimit, (req, res) => authController.login(req, res));
app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => authController.logout(req, res));
app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => authController.me(req, res));

// Public catalogue
app.get('/api/catalogue', (req: AuthenticatedRequest, res) => {
  resolveOptionalAuth(req, res, () => {
    const requestedTenantId = typeof req.query.tenantId === 'string' ? req.query.tenantId : 'tnt-grantha-central';
    const tenantId = req.auth ? req.auth.tenant.id : requestedTenantId;
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const isStaff = req.auth && (req.auth.user.role === 'librarian' || req.auth.user.role === 'admin');
    const includeInactive = Boolean(isStaff && req.query.includeInactive === 'true');
    const items = catalogueService.getTitlesWithAvailability(tenantId, query, category, includeInactive);
    res.json({ tenantId, items });
  });
});

app.get('/api/catalogue/:id', (req: AuthenticatedRequest, res) => {
  resolveOptionalAuth(req, res, () => {
    const requestedTenantId = typeof req.query.tenantId === 'string' ? req.query.tenantId : 'tnt-grantha-central';
    const tenantId = req.auth ? req.auth.tenant.id : requestedTenantId;
    const detail = catalogueService.getTitleDetail(tenantId, String(req.params.id));
    if (!detail) {
      res.status(404).json({ error: 'Book title not found in this library catalogue.' });
      return;
    }
    res.json({ item: detail });
  });
});

// Staff catalogue
app.post('/api/catalogue', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const result = catalogueService.createTitle(req.auth!.tenant.id, {
    title: typeof req.body?.title === 'string' ? req.body.title.trim() : '',
    author: typeof req.body?.author === 'string' ? req.body.author.trim() : '',
    category: typeof req.body?.category === 'string' ? req.body.category.trim() : '',
    isbn13: typeof req.body?.isbn13 === 'string' ? req.body.isbn13.trim() : undefined,
    catalogueId: typeof req.body?.catalogueId === 'string' ? req.body.catalogueId.trim() : undefined,
    publisher: typeof req.body?.publisher === 'string' ? req.body.publisher.trim() : undefined,
    shelfLocation: typeof req.body?.shelfLocation === 'string' ? req.body.shelfLocation.trim() : undefined,
    description: typeof req.body?.description === 'string' ? req.body.description.trim() : undefined,
    initialCopies: Number(req.body?.initialCopies) || 1,
  });
  if (!result.ok) {
    res.status(409).json({ error: result.error });
    return;
  }
  auditService.log({
    tenantId: req.auth!.tenant.id,
    actor: req.auth!.user.name,
    actorRole: req.auth!.user.role,
    action: 'Book Title Created',
    target: result.data.id,
    outcome: 'Success',
  });
  store.save();
  res.status(201).json({ item: result.data });
});

app.patch('/api/catalogue/:id', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const updated = catalogueService.updateTitle(req.auth!.tenant.id, String(req.params.id), {
    title: typeof req.body?.title === 'string' ? req.body.title : undefined,
    author: typeof req.body?.author === 'string' ? req.body.author : undefined,
    category: typeof req.body?.category === 'string' ? req.body.category : undefined,
    isbn13: typeof req.body?.isbn13 === 'string' ? req.body.isbn13 : undefined,
    publisher: typeof req.body?.publisher === 'string' ? req.body.publisher : undefined,
    shelfLocation: typeof req.body?.shelfLocation === 'string' ? req.body.shelfLocation : undefined,
    description: typeof req.body?.description === 'string' ? req.body.description : undefined,
    status: req.body?.status === 'active' || req.body?.status === 'withdrawn' ? req.body.status : undefined,
  });
  if (!updated) {
    res.status(404).json({ error: 'Book title not found.' });
    return;
  }
  store.save();
  res.json({ item: updated });
});

app.post('/api/catalogue/:id/copies', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const result = catalogueService.addCopy(req.auth!.tenant.id, String(req.params.id), {
    copyId: typeof req.body?.copyId === 'string' ? req.body.copyId : undefined,
    rackShelf: typeof req.body?.rackShelf === 'string' ? req.body.rackShelf : undefined,
    condition: typeof req.body?.condition === 'string' ? req.body.condition : undefined,
  });
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  store.save();
  res.status(201).json({ copy: result.data });
});

app.patch('/api/copies/:copyId', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const status = req.body?.status as CopyStatus;
  if (!VALID_COPY_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid copy status.' });
    return;
  }
  const result = catalogueService.updateCopyStatus(req.auth!.tenant.id, String(req.params.copyId), {
    status,
    condition: typeof req.body?.condition === 'string' ? req.body.condition : undefined,
    rackShelf: typeof req.body?.rackShelf === 'string' ? req.body.rackShelf : undefined,
    reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
  });
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  store.save();
  res.json({ copy: result.data });
});

app.get('/api/copies', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const copies = copyRepo.findCopies(req.auth!.tenant.id, q);
  res.json({ copies });
});

// Member self-service
app.get('/api/my-loans', requireAuth, (req: AuthenticatedRequest, res) => {
  const memberId = req.auth!.user.memberId;
  if (!memberId) {
    res.json({ member: null, activeLoans: [], history: [], policy: policyRepo.getPolicy(req.auth!.tenant.id) });
    return;
  }
  const member = memberRepo.getMemberByIdentifier(req.auth!.tenant.id, memberId);
  const activeLoans = loanRepo.getLoans(req.auth!.tenant.id, { memberId, status: 'open' });
  const history = loanRepo.getLoans(req.auth!.tenant.id, { memberId, status: 'returned' });
  res.json({ member, activeLoans, history, policy: policyRepo.getPolicy(req.auth!.tenant.id) });
});

// Member management
app.get('/api/members', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const members = memberRepo.getMembers(req.auth!.tenant.id, q);
  res.json({ members });
});

app.get('/api/members/:memberId/loans', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const member = memberRepo.getMemberByIdentifier(req.auth!.tenant.id, String(req.params.memberId));
  if (!member) {
    res.status(404).json({ error: 'Member record not found.' });
    return;
  }
  const loans = loanRepo.getLoans(req.auth!.tenant.id, { memberId: member.memberId });
  res.json({ member, loans });
});

app.post('/api/members', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  if (!name || !email) {
    res.status(400).json({ error: 'Member full name and email are required.' });
    return;
  }
  const result = memberService.createMember(req.auth!.tenant.id, {
    memberId: typeof req.body?.memberId === 'string' ? req.body.memberId.trim() : undefined,
    name,
    email,
    department: typeof req.body?.department === 'string' ? req.body.department.trim() : undefined,
  });
  if (!result.ok) {
    res.status(409).json({ error: result.error });
    return;
  }
  store.save();
  res.status(201).json({ member: result.data });
});

app.patch('/api/members/:memberId', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const status = req.body?.status as MemberStatus | undefined;
  if (status !== undefined && !VALID_MEMBER_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid member status.' });
    return;
  }
  const updated = memberService.updateMember(req.auth!.tenant.id, String(req.params.memberId), {
    name: typeof req.body?.name === 'string' ? req.body.name : undefined,
    department: typeof req.body?.department === 'string' ? req.body.department : undefined,
    email: typeof req.body?.email === 'string' ? req.body.email : undefined,
    status,
    reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
  });
  if (!updated) {
    res.status(404).json({ error: 'Member not found.' });
    return;
  }
  store.save();
  res.json({ member: updated });
});

// Dashboard & circulation
app.get('/api/dashboard', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const policy = policyRepo.getPolicy(req.auth!.tenant.id)!;
  const summary = reportService.getDashboardSummary(req.auth!.tenant.id, policy);
  res.json({ summary, policy });
});

app.get('/api/loans', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const status = req.query.status === 'open' || req.query.status === 'returned' || req.query.status === 'overdue' ? req.query.status : undefined;
  const copyId = typeof req.query.copyId === 'string' ? req.query.copyId : undefined;
  const loans = loanRepo.getLoans(req.auth!.tenant.id, { status, copyId });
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

  const result = circulationService.issueCopy(req.auth!.tenant.id, memberId, copyId, req.auth!.user.name);
  if (!result.ok) {
    const body = { error: result.error };
    if (cacheKey) idempotencyStore.set(cacheKey, { status: 400, body });
    res.status(400).json(body);
    return;
  }

  auditService.log({
    tenantId: req.auth!.tenant.id,
    actor: req.auth!.user.name,
    actorRole: req.auth!.user.role,
    action: 'Book Issued',
    target: result.loan.loanId,
    outcome: 'Success',
  });
  store.save();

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

  const result = circulationService.returnCopy(req.auth!.tenant.id, copyIdOrLoanId, condition, waiverAmount, waiverReason, req.auth!.user.name);
  if (!result.ok) {
    const body = { error: result.error };
    if (cacheKey) idempotencyStore.set(cacheKey, { status: 400, body });
    res.status(400).json(body);
    return;
  }

  auditService.log({
    tenantId: req.auth!.tenant.id,
    actor: req.auth!.user.name,
    actorRole: req.auth!.user.role,
    action: 'Book Returned',
    target: result.loan.loanId,
    outcome: 'Success',
  });
  store.save();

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

  const result = circulationService.renewLoan(req.auth!.tenant.id, copyIdOrLoanId, req.auth!.user.name);
  if (!result.ok) {
    const body = { error: result.error };
    if (cacheKey) idempotencyStore.set(cacheKey, { status: 400, body });
    res.status(400).json(body);
    return;
  }

  store.save();
  const body = { loan: result.loan, transaction: result.transaction };
  if (cacheKey) idempotencyStore.set(cacheKey, { status: 200, body });
  res.json(body);
});

app.post('/api/loans/:loanId/adjust-fine', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const waiverAmount = Number(req.body?.waiverAmount || 0);
  const reason = typeof req.body?.reason === 'string' ? req.body.reason : '';
  const result = circulationService.adjustClosedLoanFine(req.auth!.tenant.id, String(req.params.loanId), waiverAmount, reason, req.auth!.user.name);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  store.save();
  res.json({ loan: result.loan });
});

// Reports
app.get('/api/reports', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
  const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;
  const report = reportService.getReports(req.auth!.tenant.id, startDate, endDate);
  res.json({ report });
});

app.get('/api/reports/export', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  const type = req.query.type === 'overdue' ? 'overdue' : 'ledger';
  const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
  const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;
  const report = reportService.getReports(req.auth!.tenant.id, startDate, endDate);

  let csv = '';
  if (type === 'overdue') {
    const headers = ['Loan ID', 'Book Title', 'Copy ID', 'Member Name', 'Member ID', 'Due Date', 'Overdue Days', 'Net Fine (INR)'];
    const rows = report.overdueLoans.map((l) => [l.loanId, l.bookTitle, l.copyId, l.memberName, l.memberId, l.dueDate, l.overdueDays ?? 0, l.netFine.toFixed(2)]);
    csv = arrayToCsv([headers, ...rows]);
  } else {
    const headers = ['Ref ID', 'Action', 'Loan ID', 'Book Title', 'Copy ID', 'Member Name', 'Member ID', 'Date', 'Fine (INR)'];
    const rows = report.transactions.map((t) => [t.refId, t.action, t.loanId, t.bookTitle, t.copyId, t.memberName, t.memberId, t.date, t.fineAmount.toFixed(2)]);
    csv = arrayToCsv([headers, ...rows]);
  }

  auditService.log({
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

// Admin policy
app.get('/api/policy', requireAuth, requireRole(['librarian', 'admin']), (req: AuthenticatedRequest, res) => {
  res.json({ policy: policyRepo.getPolicy(req.auth!.tenant.id) });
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
    res.status(400).json({ error: 'Invalid policy values: durations and limits must be positive, and max fine cap cannot be less than daily fine rate.' });
    return;
  }

  const existing = policyRepo.getPolicy(req.auth!.tenant.id)!;
  const versionParts = existing.version.split('.');
  const newVersion = `v${Number(versionParts[0].slice(1)) + 1}.0`;

  const updated = policyRepo.updatePolicy({
    ...existing,
    version: newVersion,
    loanDurationDays,
    maxActiveLoans,
    renewalLimit,
    dailyFineRate,
    gracePeriodDays,
    maxFineCap,
    effectiveDate: new Date().toISOString().slice(0, 10),
    updatedBy: req.auth!.user.name,
    updatedAt: new Date().toLocaleString('en-GB'),
  });

  auditService.log({
    tenantId: req.auth!.tenant.id,
    actor: req.auth!.user.name,
    actorRole: req.auth!.user.role,
    action: `Policy Updated (${newVersion})`,
    target: req.auth!.tenant.id,
    outcome: 'Success',
  });
  store.save();
  res.json({ policy: updated });
});

// Admin users
app.get('/api/admin/users', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
  const users = userRepo.getTenantUsers(req.auth!.tenant.id).map(u => ({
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
  }));
  res.json({ users });
});

app.patch('/api/admin/users/:userId/role', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
  const newRole = req.body?.role as UserRole;
  if (!['librarian', 'member', 'admin'].includes(newRole)) {
    res.status(400).json({ error: 'Invalid role selected.' });
    return;
  }
  const updated = userRepo.updateUserRole(req.auth!.tenant.id, String(req.params.userId), newRole);
  if (!updated) {
    res.status(404).json({ error: 'User account not found in this library tenant.' });
    return;
  }
  auditService.log({
    tenantId: req.auth!.tenant.id,
    actor: req.auth!.user.name,
    actorRole: req.auth!.user.role,
    action: 'User Role Changed',
    target: updated.identifier,
    outcome: 'Success',
    reason: `New role: ${newRole}`,
  });
  store.save();
  res.json({ user: { id: updated.id, tenantId: updated.tenantId, identifier: updated.identifier, email: updated.email, name: updated.name, initials: updated.initials, title: updated.title, role: updated.role, memberId: updated.memberId, status: updated.status } });
});

// Admin audit
app.get('/api/audit', requireAuth, requireRole(['admin']), (req: AuthenticatedRequest, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const events = auditService.getEvents(req.auth!.tenant.id, q);
  res.json({ events });
});

// Note: 404 handler is intentionally not registered here.
// - Dev server (server.ts): Vite handles unknown routes
// - Prod server (server.prod.ts): static files + SPA fallback handle unknown routes
// - API-only unknown routes return 404 via errorHandler's fallthrough
app.use(errorHandler);

export { notFound };
export default app;
