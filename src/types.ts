export type UserRole = 'librarian' | 'member' | 'admin';

export type CopyStatus = 'available' | 'issued' | 'damaged' | 'under_repair' | 'lost' | 'withdrawn';

export type MemberStatus = 'active' | 'suspended' | 'deactivated';

export type LoanStatus = 'open' | 'returned';

export interface Tenant {
  id: string;
  name: string;
  shortName: string;
  code: string;
  deskLabel: string;
  timezone: string;
  status: 'active' | 'suspended';
}

export interface AuthUser {
  id: string;
  tenantId: string;
  identifier: string;
  email: string;
  name: string;
  initials: string;
  title: string;
  role: UserRole;
  memberId?: string;
  status: 'active' | 'suspended' | 'disabled';
}

export interface BookTitle {
  id: string;
  tenantId: string;
  catalogueId: string;
  title: string;
  author: string;
  category: string;
  isbn13: string;
  publisher: string;
  publicationYear: number;
  shelfLocation: string;
  description: string;
  status: 'active' | 'withdrawn';
  createdAt: string;
}

export interface BookCopy {
  id: string;
  tenantId: string;
  titleId: string;
  copyId: string;
  rackShelf: string;
  condition: string;
  status: CopyStatus;
  updatedAt: string;
}

export interface BookWithAvailability extends BookTitle {
  totalCopies: number;
  availableCopies: number;
  copies?: BookCopy[];
}

export interface MemberRecord {
  id: string;
  tenantId: string;
  memberId: string;
  name: string;
  department: string;
  email: string;
  status: MemberStatus;
  activeLoanCount: number;
  maxActiveLoans: number;
  pendingFines: number;
  createdAt: string;
}

export interface LoanRecord {
  id: string;
  tenantId: string;
  loanId: string;
  memberId: string;
  memberName: string;
  titleId: string;
  bookTitle: string;
  copyId: string;
  issueDate: string;
  dueDate: string;
  returnDate: string | null;
  status: LoanStatus;
  renewalsUsed: number;
  appliedPolicyVersion: string;
  appliedDailyFineRate: number;
  appliedGraceDays: number;
  appliedMaxFineCap: number;
  calculatedFine: number;
  waiverAmount: number;
  waiverReason?: string;
  netFine: number;
  returnCondition?: 'good' | 'damaged' | 'lost';
  overdueDays?: number;
}

export interface CirculationPolicy {
  tenantId: string;
  version: string;
  loanDurationDays: number;
  maxActiveLoans: number;
  renewalLimit: number;
  dailyFineRate: number;
  gracePeriodDays: number;
  maxFineCap: number;
  effectiveDate: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CirculationTransaction {
  id: string;
  tenantId: string;
  refId: string;
  action: 'Issued' | 'Returned' | 'Renewed' | 'Fine Adjusted';
  loanId: string;
  bookTitle: string;
  copyId: string;
  memberId: string;
  memberName: string;
  date: string;
  fineAmount: number;
  actorName: string;
  note?: string;
}

export interface AuditEvent {
  id: string;
  tenantId: string;
  timestamp: string;
  actor: string;
  actorRole: UserRole | 'system';
  action: string;
  target: string;
  outcome: 'Success' | 'Denied' | 'Failed';
  reason?: string;
}

export interface DashboardSummary {
  referenceDate: string;
  deskLabel: string;
  totalTitles: number;
  totalCopies: number;
  availableCopies: number;
  activeLoans: number;
  overdueLoansCount: number;
  totalAccruedFines: number;
  overdueLoans: LoanRecord[];
  todayStats: {
    issuedToday: number;
    returnedToday: number;
    renewedToday: number;
    finesRecordedToday: number;
  };
}
