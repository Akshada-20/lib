import { store, type StoredUser } from './Store';
import type {
  Tenant,
  BookTitle,
  BookCopy,
  BookWithAvailability,
  MemberRecord,
  LoanRecord,
  CirculationPolicy,
  CirculationTransaction,
  AuditEvent,
  UserRole,
  CopyStatus,
  MemberStatus,
} from '../../../src/types';

export class TenantRepository {
  getTenants() {
    return store.getState().tenants.filter(t => t.status === 'active');
  }

  getTenantById(tenantId: string): Tenant | undefined {
    return store.getState().tenants.find(t => t.id === tenantId);
  }
}

export class UserRepository {
  findUserForLogin(tenantId: string, identifier: string, role: UserRole): StoredUser | undefined {
    return store.getState().users.find(u =>
      u.tenantId === tenantId &&
      u.identifier === identifier &&
      u.role === role
    );
  }

  getUserById(userId: string): StoredUser | undefined {
    return store.getState().users.find(u => u.id === userId);
  }

  getTenantUsers(tenantId: string): StoredUser[] {
    return store.getState().users.filter(u => u.tenantId === tenantId);
  }

  updateUserRole(tenantId: string, userId: string, newRole: UserRole): StoredUser | undefined {
    const user = store.getState().users.find(u => u.id === userId && u.tenantId === tenantId);
    if (!user) return undefined;
    user.role = newRole;
    return user;
  }

  bootstrapPasswords(passwordSalt: string, passwordHash: string): void {
    for (const user of store.getState().users) {
      user.passwordSalt = passwordSalt;
      user.passwordHash = passwordHash;
    }
  }
}

export class TitleRepository {
  getTitles(tenantId: string, includeInactive = false): BookTitle[] {
    return store.getState().titles.filter(t =>
      t.tenantId === tenantId && (includeInactive || t.status === 'active')
    );
  }

  getTitleById(tenantId: string, titleId: string): BookTitle | undefined {
    return store.getState().titles.find(t => t.id === titleId && t.tenantId === tenantId);
  }

  createTitle(title: BookTitle): BookTitle {
    store.getState().titles.push(title);
    return title;
  }

  updateTitle(title: BookTitle): BookTitle {
    const idx = store.getState().titles.findIndex(t => t.id === title.id);
    if (idx >= 0) store.getState().titles[idx] = title;
    return title;
  }

  searchTitles(tenantId: string, query: string, category: string, includeInactive: boolean): BookTitle[] {
    const q = query.toLowerCase();
    return this.getTitles(tenantId, includeInactive).filter(t => {
      const matchesQuery = !query || t.title.toLowerCase().includes(q) || t.author.toLowerCase().includes(q);
      const matchesCategory = category === 'all' || t.category === category;
      return matchesQuery && matchesCategory;
    });
  }
}

export class CopyRepository {
  getCopiesByTitleId(tenantId: string, titleId: string): BookCopy[] {
    return store.getState().copies.filter(c => c.tenantId === tenantId && c.titleId === titleId);
  }

  getCopyById(tenantId: string, copyIdOrInternalId: string): BookCopy | undefined {
    return store.getState().copies.find(c =>
      c.tenantId === tenantId && (c.id === copyIdOrInternalId || c.copyId === copyIdOrInternalId)
    );
  }

  getAvailableCopies(tenantId: string, titleId: string): BookCopy[] {
    return store.getState().copies.filter(c =>
      c.tenantId === tenantId && c.titleId === titleId && c.status === 'available'
    );
  }

  createCopy(copy: BookCopy): BookCopy {
    store.getState().copies.push(copy);
    return copy;
  }

  updateCopy(copy: BookCopy): BookCopy {
    const idx = store.getState().copies.findIndex(c => c.id === copy.id);
    if (idx >= 0) store.getState().copies[idx] = copy;
    return copy;
  }

  findCopies(tenantId: string, query: string): BookCopy[] {
    const q = query.toLowerCase();
    return store.getState().copies.filter(c =>
      c.tenantId === tenantId &&
      (!query || c.copyId.toLowerCase().includes(q) || c.rackShelf.toLowerCase().includes(q))
    );
  }
}

export class MemberRepository {
  getMemberByIdentifier(tenantId: string, memberId: string): MemberRecord | undefined {
    return store.getState().members.find(m => m.tenantId === tenantId && m.memberId === memberId);
  }

  getMembers(tenantId: string, query?: string): MemberRecord[] {
    const q = query?.toLowerCase() || '';
    return store.getState().members.filter(m =>
      m.tenantId === tenantId &&
      (!query || m.name.toLowerCase().includes(q) || m.memberId.toLowerCase().includes(q) || m.email.toLowerCase().includes(q))
    );
  }

  createMember(member: MemberRecord): MemberRecord {
    store.getState().members.push(member);
    return member;
  }

  updateMember(member: MemberRecord): MemberRecord {
    const idx = store.getState().members.findIndex(m => m.id === member.id);
    if (idx >= 0) store.getState().members[idx] = member;
    return member;
  }
}

export class LoanRepository {
  getOpenLoanByCopyId(tenantId: string, copyId: string): LoanRecord | undefined {
    return store.getState().loans.find(l =>
      l.tenantId === tenantId && l.copyId === copyId && l.status === 'open'
    );
  }

  getLoanById(tenantId: string, loanId: string): LoanRecord | undefined {
    return store.getState().loans.find(l =>
      l.tenantId === tenantId && (l.id === loanId || l.loanId === loanId)
    );
  }

  getLoans(tenantId: string, filters: {
    memberId?: string;
    status?: 'open' | 'returned' | 'overdue';
    copyId?: string;
  }): LoanRecord[] {
    return store.getState().loans.filter(l => {
      if (l.tenantId !== tenantId) return false;
      if (filters.memberId && l.memberId !== filters.memberId) return false;
      if (filters.copyId && l.copyId !== filters.copyId) return false;
      if (filters.status === 'overdue') {
        return l.status === 'open' && l.dueDate < new Date().toISOString().slice(0, 10);
      }
      if (filters.status && l.status !== filters.status) return false;
      return true;
    });
  }

  createLoan(loan: LoanRecord): LoanRecord {
    store.getState().loans.push(loan);
    return loan;
  }

  updateLoan(loan: LoanRecord): LoanRecord {
    const idx = store.getState().loans.findIndex(l => l.id === loan.id);
    if (idx >= 0) store.getState().loans[idx] = loan;
    return loan;
  }
}

export class PolicyRepository {
  getPolicy(tenantId: string): CirculationPolicy | undefined {
    return store.getState().policies[tenantId];
  }

  updatePolicy(policy: CirculationPolicy): CirculationPolicy {
    store.getState().policies[policy.tenantId] = policy;
    return policy;
  }
}

export class TransactionRepository {
  getTransactions(tenantId: string, startDate?: string, endDate?: string): CirculationTransaction[] {
    return store.getState().transactions.filter(t => {
      if (t.tenantId !== tenantId) return false;
      if (startDate && t.date < startDate) return false;
      if (endDate && t.date > endDate) return false;
      return true;
    });
  }

  createTransaction(txn: CirculationTransaction): CirculationTransaction {
    store.getState().transactions.push(txn);
    return txn;
  }
}

export class AuditRepository {
  getAuditEvents(tenantId: string): AuditEvent[] {
    return store.getState().auditEvents.filter(e => e.tenantId === tenantId);
  }

  appendAudit(event: AuditEvent): AuditEvent {
    store.getState().auditEvents.push(event);
    return event;
  }
}

// Export singleton instances
export const tenantRepo = new TenantRepository();
export const userRepo = new UserRepository();
export const titleRepo = new TitleRepository();
export const copyRepo = new CopyRepository();
export const memberRepo = new MemberRepository();
export const loanRepo = new LoanRepository();
export const policyRepo = new PolicyRepository();
export const transactionRepo = new TransactionRepository();
export const auditRepo = new AuditRepository();
