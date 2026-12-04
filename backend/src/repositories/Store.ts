import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AuditEvent,
  BookCopy,
  BookTitle,
  CirculationPolicy,
  CirculationTransaction,
  LoanRecord,
  MemberRecord,
  Tenant,
  UserRole,
} from '../../../src/types';

export interface StoredUser {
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
  passwordSalt?: string;
  passwordHash?: string;
}

export interface DatabaseState {
  authInitialized: boolean;
  tenants: Tenant[];
  users: StoredUser[];
  titles: BookTitle[];
  copies: BookCopy[];
  members: MemberRecord[];
  loans: LoanRecord[];
  policies: Record<string, CirculationPolicy>;
  transactions: CirculationTransaction[];
  auditEvents: AuditEvent[];
  nextTxnCounter: number;
  nextLoanCounter: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'grantha-db.json');

function createSeedState(): DatabaseState {
  const t1 = 'tnt-grantha-central';
  const t2 = 'tnt-deccan-tech';

  const tenants: Tenant[] = [
    { id: t1, name: 'Grantha Central Academic Library', shortName: 'Grantha Central', code: 'CENTRAL', deskLabel: 'Desk 01', timezone: 'Asia/Kolkata', status: 'active' },
    { id: t2, name: 'Deccan Institute Library', shortName: 'Deccan Institute', code: 'DECCAN', deskLabel: 'Desk 02', timezone: 'Asia/Kolkata', status: 'active' },
  ];

  const users: StoredUser[] = [
    { id: 'usr-meera', tenantId: t1, identifier: 'meera.iyer@library.edu.in', email: 'meera.iyer@library.edu.in', name: 'Meera Iyer', initials: 'MI', title: 'Head Librarian', role: 'librarian', status: 'active' },
    { id: 'usr-ananya', tenantId: t1, identifier: 'MEM-2026-0418', email: 'ananya.deshmukh@library.edu.in', name: 'Ananya Deshmukh', initials: 'AD', title: 'B.Tech CSE · Sem 6', role: 'member', memberId: 'MEM-2026-0418', status: 'active' },
    { id: 'usr-admin', tenantId: t1, identifier: 'admin.office@library.edu.in', email: 'admin.office@library.edu.in', name: 'Admin Office', initials: 'AO', title: 'Library Administrator', role: 'admin', status: 'active' },
    { id: 'usr-deccan-lib', tenantId: t2, identifier: 'arjun.menon@deccan.edu.in', email: 'arjun.menon@deccan.edu.in', name: 'Arjun Menon', initials: 'AM', title: 'Chief Librarian', role: 'librarian', status: 'active' },
    { id: 'usr-deccan-mem', tenantId: t2, identifier: 'DEC-2026-0102', email: 'kavya.rao@deccan.edu.in', name: 'Kavya Rao', initials: 'KR', title: 'M.Tech AI · Sem 2', role: 'member', memberId: 'DEC-2026-0102', status: 'active' },
    { id: 'usr-deccan-admin', tenantId: t2, identifier: 'admin@deccan.edu.in', email: 'admin@deccan.edu.in', name: 'Deccan Registrar', initials: 'DR', title: 'Tenant Administrator', role: 'admin', status: 'active' },
  ];

  const titles: BookTitle[] = [
    { id: 'ttl-clean-arch', tenantId: t1, catalogueId: 'CAT-CS-0194', title: "Clean Architecture: A Craftsman's Guide to Software Structure and Design", author: 'Robert C. Martin', category: 'Computer Science', isbn13: '978-0134494166', publisher: 'Pearson Education', publicationYear: 2017, shelfLocation: 'Rack CS-04', description: 'Practical guide to building maintainable software systems through clear component boundaries, dependency inversion, and separation of business rules from delivery frameworks.', status: 'active', createdAt: '2026-01-10' },
    { id: 'ttl-ddia', tenantId: t1, catalogueId: 'CAT-CS-0218', title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', category: 'Computer Science', isbn13: '978-1449373320', publisher: "O'Reilly Media", publicationYear: 2017, shelfLocation: 'Rack CS-08', description: 'Deep dive into the principles, algorithms, and trade-offs behind reliable, scalable, and maintainable distributed data systems.', status: 'active', createdAt: '2026-01-15' },
    { id: 'ttl-clrs', tenantId: t1, catalogueId: 'CAT-CS-0042', title: 'Introduction to Algorithms (4th Ed.)', author: 'Thomas H. Cormen', category: 'Computer Science', isbn13: '978-0262046305', publisher: 'MIT Press', publicationYear: 2022, shelfLocation: 'Rack CS-01', description: 'Comprehensive reference covering data structures, graph algorithms, dynamic programming, and computational complexity with rigorous proofs.', status: 'active', createdAt: '2026-01-20' },
    { id: 'ttl-ogata', tenantId: t1, catalogueId: 'CAT-EE-0311', title: 'Modern Control Engineering', author: 'Katsuhiko Ogata', category: 'Engineering', isbn13: '978-0136156734', publisher: 'Prentice Hall', publicationYear: 2010, shelfLocation: 'Rack EE-12', description: 'Foundational treatment of continuous-time control systems, root-locus analysis, frequency response, and state-space design.', status: 'active', createdAt: '2026-02-02' },
    { id: 'ttl-axler', tenantId: t1, catalogueId: 'CAT-MA-0105', title: 'Linear Algebra Done Right', author: 'Sheldon Axler', category: 'Mathematics', isbn13: '978-3031410253', publisher: 'Springer', publicationYear: 2024, shelfLocation: 'Rack MA-03', description: 'Conceptual approach to vector spaces, linear maps, eigenvalues, and inner product spaces without early reliance on determinants.', status: 'active', createdAt: '2026-02-14' },
    { id: 'ttl-mankiw', tenantId: t1, catalogueId: 'CAT-EC-0088', title: 'Principles of Economics', author: 'N. Gregory Mankiw', category: 'Economics', isbn13: '978-0357722718', publisher: 'Cengage', publicationYear: 2023, shelfLocation: 'Rack EC-07', description: 'Clear introduction to microeconomic supply and demand, market efficiency, monetary policy, and macroeconomic fluctuations.', status: 'active', createdAt: '2026-03-01' },
    { id: 'ttl-os', tenantId: t1, catalogueId: 'CAT-CS-0071', title: 'Operating System Concepts', author: 'Abraham Silberschatz', category: 'Computer Science', isbn13: '978-1119800361', publisher: 'Wiley', publicationYear: 2018, shelfLocation: 'Rack CS-02', description: 'Core operating system design covering process scheduling, concurrency, virtual memory, file systems, and protection.', status: 'active', createdAt: '2026-03-05' },
    { id: 'ttl-dbms', tenantId: t1, catalogueId: 'CAT-CS-0115', title: 'Database System Concepts', author: 'Abraham Silberschatz', category: 'Computer Science', isbn13: '978-0078022159', publisher: 'McGraw-Hill', publicationYear: 2019, shelfLocation: 'Rack CS-03', description: 'Authoritative guide to relational algebra, SQL, query optimization, transaction isolation, and storage internals.', status: 'active', createdAt: '2026-03-11' },
    { id: 'ttl-dec-01', tenantId: t2, catalogueId: 'DEC-AI-0012', title: 'Deep Learning Foundations and Concepts', author: 'Christopher M. Bishop', category: 'Computer Science', isbn13: '978-3031454677', publisher: 'Springer', publicationYear: 2024, shelfLocation: 'Bay A-02', description: 'Modern mathematical foundations of neural architectures, transformers, and probabilistic generative models.', status: 'active', createdAt: '2026-04-01' },
  ];

  const copies: BookCopy[] = [
    { id: 'cpy-20419-a', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-A', rackShelf: 'Rack CS-04 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-10-14' },
    { id: 'cpy-20419-b', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-B', rackShelf: 'Rack CS-04 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-01' },
    { id: 'cpy-20419-c', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-C', rackShelf: 'Rack CS-04 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-01' },
    { id: 'cpy-20419-d', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-D', rackShelf: 'Rack CS-04 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-12-02' },
    { id: 'cpy-20419-e', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-E', rackShelf: 'Repair Desk', condition: 'Binding repair', status: 'under_repair', updatedAt: '2026-11-25' },
    { id: 'cpy-30192-a', tenantId: t1, titleId: 'ttl-ddia', copyId: 'CPY-30192-A', rackShelf: 'Rack CS-08 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-20' },
    { id: 'cpy-30192-b', tenantId: t1, titleId: 'ttl-ddia', copyId: 'CPY-30192-B', rackShelf: 'Rack CS-08 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-24' },
    { id: 'cpy-30192-c', tenantId: t1, titleId: 'ttl-ddia', copyId: 'CPY-30192-C', rackShelf: 'Rack CS-08 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-12' },
    { id: 'cpy-30192-d', tenantId: t1, titleId: 'ttl-ddia', copyId: 'CPY-30192-D', rackShelf: 'Rack CS-08 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-12' },
    { id: 'cpy-10284-a', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-A', rackShelf: 'Rack CS-01 · Shelf 3', condition: 'Good', status: 'issued', updatedAt: '2026-11-15' },
    { id: 'cpy-10284-b', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-B', rackShelf: 'Rack CS-01 · Shelf 3', condition: 'Good', status: 'issued', updatedAt: '2026-11-22' },
    { id: 'cpy-10284-c', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-C', rackShelf: 'Rack CS-01 · Shelf 3', condition: 'Good', status: 'issued', updatedAt: '2026-11-26' },
    { id: 'cpy-10284-d', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-D', rackShelf: 'Rack CS-01 · Shelf 3', condition: 'Good', status: 'issued', updatedAt: '2026-11-27' },
    { id: 'cpy-10284-e', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-E', rackShelf: 'Rack CS-01 · Shelf 4', condition: 'Good', status: 'issued', updatedAt: '2026-11-28' },
    { id: 'cpy-10284-f', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-F', rackShelf: 'Rack CS-01 · Shelf 4', condition: 'Spine wear', status: 'damaged', updatedAt: '2026-11-18' },
    { id: 'cpy-11904-a', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-A', rackShelf: 'Rack EE-12 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-10' },
    { id: 'cpy-11904-b', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-B', rackShelf: 'Rack EE-12 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-16' },
    { id: 'cpy-11904-c', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-C', rackShelf: 'Rack EE-12 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-10' },
    { id: 'cpy-11904-d', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-D', rackShelf: 'Rack EE-12 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-10' },
    { id: 'cpy-11904-e', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-E', rackShelf: 'Rack EE-12 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-10' },
    { id: 'cpy-41008-a', tenantId: t1, titleId: 'ttl-axler', copyId: 'CPY-41008-A', rackShelf: 'Rack MA-03 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-14' },
    { id: 'cpy-41008-b', tenantId: t1, titleId: 'ttl-axler', copyId: 'CPY-41008-B', rackShelf: 'Rack MA-03 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-28' },
    { id: 'cpy-41008-c', tenantId: t1, titleId: 'ttl-axler', copyId: 'CPY-41008-C', rackShelf: 'Rack MA-03 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-14' },
    { id: 'cpy-50112-a', tenantId: t1, titleId: 'ttl-mankiw', copyId: 'CPY-50112-A', rackShelf: 'Rack EC-07 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-12-01' },
    { id: 'cpy-50112-b', tenantId: t1, titleId: 'ttl-mankiw', copyId: 'CPY-50112-B', rackShelf: 'Rack EC-07 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-11-25' },
    { id: 'cpy-50112-c', tenantId: t1, titleId: 'ttl-mankiw', copyId: 'CPY-50112-C', rackShelf: 'Rack EC-07 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-11-26' },
    { id: 'cpy-50112-d', tenantId: t1, titleId: 'ttl-mankiw', copyId: 'CPY-50112-D', rackShelf: 'Rack EC-07 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-11-27' },
    { id: 'cpy-10412-a', tenantId: t1, titleId: 'ttl-os', copyId: 'CPY-10412-A', rackShelf: 'Rack CS-02 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-04' },
    { id: 'cpy-10412-b', tenantId: t1, titleId: 'ttl-os', copyId: 'CPY-10412-B', rackShelf: 'Rack CS-02 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-09-24' },
    { id: 'cpy-10412-c', tenantId: t1, titleId: 'ttl-os', copyId: 'CPY-10412-C', rackShelf: 'Rack CS-02 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-01' },
    { id: 'cpy-10890-a', tenantId: t1, titleId: 'ttl-dbms', copyId: 'CPY-10890-A', rackShelf: 'Rack CS-03 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-05' },
    { id: 'cpy-10890-b', tenantId: t1, titleId: 'ttl-dbms', copyId: 'CPY-10890-B', rackShelf: 'Rack CS-03 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-05' },
    { id: 'cpy-10890-c', tenantId: t1, titleId: 'ttl-dbms', copyId: 'CPY-10890-C', rackShelf: 'Rack CS-03 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-11-09' },
    { id: 'cpy-dec-01-a', tenantId: t2, titleId: 'ttl-dec-01', copyId: 'DEC-CPY-001-A', rackShelf: 'Bay A-02 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-20' },
    { id: 'cpy-dec-01-b', tenantId: t2, titleId: 'ttl-dec-01', copyId: 'DEC-CPY-001-B', rackShelf: 'Bay A-02 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-20' },
  ];

  const members: MemberRecord[] = [
    { id: 'mem-0418', tenantId: t1, memberId: 'MEM-2026-0418', name: 'Ananya Deshmukh', department: 'B.Tech CSE · Sem 6', email: 'ananya.deshmukh@library.edu.in', status: 'active', activeLoanCount: 2, maxActiveLoans: 4, pendingFines: 0, createdAt: '2026-07-15' },
    { id: 'mem-0215', tenantId: t1, memberId: 'MEM-2026-0215', name: 'Rohan Kulkarni', department: 'B.Tech ECE · Sem 4', email: 'rohan.k@library.edu.in', status: 'active', activeLoanCount: 3, maxActiveLoans: 4, pendingFines: 15, createdAt: '2026-07-18' },
    { id: 'mem-1104', tenantId: t1, memberId: 'MEM-2025-1104', name: 'Karthik Nair', department: 'M.Sc Physics · Sem 2', email: 'karthik.n@library.edu.in', status: 'suspended', activeLoanCount: 4, maxActiveLoans: 4, pendingFines: 70, createdAt: '2025-08-01' },
    { id: 'mem-0092', tenantId: t1, memberId: 'MEM-2026-0092', name: 'Priya Sharma', department: 'B.Tech IT · Sem 6', email: 'priya.s@library.edu.in', status: 'active', activeLoanCount: 2, maxActiveLoans: 4, pendingFines: 45, createdAt: '2026-07-10' },
    { id: 'mem-0871', tenantId: t1, memberId: 'MEM-2024-0871', name: 'Vikramaditya Rao', department: 'M.Tech Robotics · Sem 3', email: 'vikram.r@library.edu.in', status: 'active', activeLoanCount: 1, maxActiveLoans: 4, pendingFines: 10, createdAt: '2024-08-12' },
    { id: 'mem-dec-102', tenantId: t2, memberId: 'DEC-2026-0102', name: 'Kavya Rao', department: 'M.Tech AI · Sem 2', email: 'kavya.rao@deccan.edu.in', status: 'active', activeLoanCount: 0, maxActiveLoans: 4, pendingFines: 0, createdAt: '2026-08-01' },
  ];

  const loans: LoanRecord[] = [
    { id: 'ln-8812', tenantId: t1, loanId: 'LN-8812', memberId: 'MEM-2025-1104', memberName: 'Karthik Nair', titleId: 'ttl-os', bookTitle: 'Operating System Concepts', copyId: 'CPY-10412-A', issueDate: '2026-11-04', dueDate: '2026-11-18', returnDate: null, status: 'open', renewalsUsed: 0, appliedPolicyVersion: 'v2.1', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 70, waiverAmount: 0, netFine: 70 },
    { id: 'ln-8824', tenantId: t1, loanId: 'LN-8824', memberId: 'MEM-2026-0092', memberName: 'Priya Sharma', titleId: 'ttl-dbms', bookTitle: 'Database System Concepts', copyId: 'CPY-10890-C', issueDate: '2026-11-09', dueDate: '2026-11-23', returnDate: null, status: 'open', renewalsUsed: 0, appliedPolicyVersion: 'v2.1', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 45, waiverAmount: 0, netFine: 45 },
    { id: 'ln-8841', tenantId: t1, loanId: 'LN-8841', memberId: 'MEM-2026-0215', memberName: 'Rohan Kulkarni', titleId: 'ttl-clrs', bookTitle: 'Introduction to Algorithms (4th Ed.)', copyId: 'CPY-10284-A', issueDate: '2026-11-15', dueDate: '2026-11-29', returnDate: null, status: 'open', renewalsUsed: 0, appliedPolicyVersion: 'v2.1', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 15, waiverAmount: 0, netFine: 15 },
    { id: 'ln-8845', tenantId: t1, loanId: 'LN-8845', memberId: 'MEM-2024-0871', memberName: 'Vikramaditya Rao', titleId: 'ttl-ogata', bookTitle: 'Modern Control Engineering', copyId: 'CPY-11904-B', issueDate: '2026-11-16', dueDate: '2026-11-30', returnDate: null, status: 'open', renewalsUsed: 0, appliedPolicyVersion: 'v2.1', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 10, waiverAmount: 0, netFine: 10 },
    { id: 'ln-8852', tenantId: t1, loanId: 'LN-8852', memberId: 'MEM-2026-0418', memberName: 'Ananya Deshmukh', titleId: 'ttl-ddia', bookTitle: 'Designing Data-Intensive Applications', copyId: 'CPY-30192-A', issueDate: '2026-11-20', dueDate: '2026-12-04', returnDate: null, status: 'open', renewalsUsed: 1, appliedPolicyVersion: 'v2.1', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 0, waiverAmount: 0, netFine: 0 },
    { id: 'ln-8879', tenantId: t1, loanId: 'LN-8879', memberId: 'MEM-2026-0418', memberName: 'Ananya Deshmukh', titleId: 'ttl-axler', bookTitle: 'Linear Algebra Done Right', copyId: 'CPY-41008-B', issueDate: '2026-11-28', dueDate: '2026-12-12', returnDate: null, status: 'open', renewalsUsed: 0, appliedPolicyVersion: 'v2.1', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 0, waiverAmount: 0, netFine: 0 },
    { id: 'ln-8901', tenantId: t1, loanId: 'LN-8901', memberId: 'MEM-2026-0215', memberName: 'Rohan Kulkarni', titleId: 'ttl-clean-arch', bookTitle: "Clean Architecture: A Craftsman's Guide to Software Structure and Design", copyId: 'CPY-20419-D', issueDate: '2026-12-02', dueDate: '2026-12-16', returnDate: null, status: 'open', renewalsUsed: 0, appliedPolicyVersion: 'v2.1', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 0, waiverAmount: 0, netFine: 0 },
    { id: 'ln-8620', tenantId: t1, loanId: 'LN-8620', memberId: 'MEM-2026-0418', memberName: 'Ananya Deshmukh', titleId: 'ttl-clean-arch', bookTitle: "Clean Architecture: A Craftsman's Guide to Software Structure and Design", copyId: 'CPY-20419-A', issueDate: '2026-10-01', dueDate: '2026-10-15', returnDate: '2026-10-14', status: 'returned', renewalsUsed: 0, appliedPolicyVersion: 'v2.0', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 0, waiverAmount: 0, netFine: 0, returnCondition: 'good' },
    { id: 'ln-8511', tenantId: t1, loanId: 'LN-8511', memberId: 'MEM-2026-0418', memberName: 'Ananya Deshmukh', titleId: 'ttl-os', bookTitle: 'Operating System Concepts', copyId: 'CPY-10412-B', issueDate: '2026-09-10', dueDate: '2026-09-24', returnDate: '2026-09-24', status: 'returned', renewalsUsed: 0, appliedPolicyVersion: 'v2.0', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 0, waiverAmount: 0, netFine: 0, returnCondition: 'good' },
    { id: 'ln-8790', tenantId: t1, loanId: 'LN-8790', memberId: 'MEM-2024-0871', memberName: 'Vikramaditya Rao', titleId: 'ttl-mankiw', bookTitle: 'Principles of Economics', copyId: 'CPY-50112-A', issueDate: '2026-11-12', dueDate: '2026-11-26', returnDate: '2026-12-01', status: 'returned', renewalsUsed: 0, appliedPolicyVersion: 'v2.1', appliedDailyFineRate: 5, appliedGraceDays: 0, appliedMaxFineCap: 500, calculatedFine: 25, waiverAmount: 0, netFine: 25, returnCondition: 'good' },
  ];

  const policies: Record<string, CirculationPolicy> = {
    [t1]: { tenantId: t1, version: 'v2.1', loanDurationDays: 14, maxActiveLoans: 4, renewalLimit: 2, dailyFineRate: 5, gracePeriodDays: 0, maxFineCap: 500, effectiveDate: '2026-12-01', updatedBy: 'Admin Office', updatedAt: '01 Dec 2026 · 16:40' },
    [t2]: { tenantId: t2, version: 'v1.0', loanDurationDays: 21, maxActiveLoans: 5, renewalLimit: 2, dailyFineRate: 10, gracePeriodDays: 1, maxFineCap: 600, effectiveDate: '2026-11-01', updatedBy: 'Deccan Registrar', updatedAt: '01 Nov 2026 · 09:00' },
  };

  const transactions: CirculationTransaction[] = [
    { id: 'tx-9041', tenantId: t1, refId: 'TXN-2026-9041', action: 'Issued', loanId: 'LN-8901', bookTitle: 'Clean Architecture', copyId: 'CPY-20419-D', memberId: 'MEM-2026-0215', memberName: 'Rohan Kulkarni', date: '2026-12-02', fineAmount: 0, actorName: 'Meera Iyer' },
    { id: 'tx-9038', tenantId: t1, refId: 'TXN-2026-9038', action: 'Returned', loanId: 'LN-8790', bookTitle: 'Principles of Economics', copyId: 'CPY-50112-A', memberId: 'MEM-2024-0871', memberName: 'Vikramaditya Rao', date: '2026-12-01', fineAmount: 25, actorName: 'Meera Iyer' },
    { id: 'tx-9029', tenantId: t1, refId: 'TXN-2026-9029', action: 'Issued', loanId: 'LN-8879', bookTitle: 'Linear Algebra Done Right', copyId: 'CPY-41008-B', memberId: 'MEM-2026-0418', memberName: 'Ananya Deshmukh', date: '2026-11-28', fineAmount: 0, actorName: 'Meera Iyer' },
    { id: 'tx-9018', tenantId: t1, refId: 'TXN-2026-9018', action: 'Renewed', loanId: 'LN-8852', bookTitle: 'Designing Data-Intensive Applications', copyId: 'CPY-30192-A', memberId: 'MEM-2026-0418', memberName: 'Ananya Deshmukh', date: '2026-11-26', fineAmount: 0, actorName: 'Meera Iyer' },
  ];

  const auditEvents: AuditEvent[] = [
    { id: 'aud-01', tenantId: t1, timestamp: '02 Dec 2026 · 10:14', actor: 'Meera Iyer', actorRole: 'librarian', action: 'Member Suspended', target: 'MEM-2025-1104', outcome: 'Success', reason: '14 days overdue on Operating System Concepts' },
    { id: 'aud-02', tenantId: t1, timestamp: '01 Dec 2026 · 16:40', actor: 'Admin Office', actorRole: 'admin', action: 'Policy Updated (v2.1)', target: 'POL-CIRC-02', outcome: 'Success', reason: 'Approved academic term circulation schedule' },
  ];

  return { authInitialized: false, tenants, users, titles, copies, members, loans, policies, transactions, auditEvents, nextTxnCounter: 9042, nextLoanCounter: 8902 };
}

export class Store {
  private state: DatabaseState;

  constructor() {
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): DatabaseState {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.tenants) && Array.isArray(parsed.titles)) {
          return parsed;
        }
      }
    } catch {
      // Fall through to seed state on corrupt file
    }
    const seed = createSeedState();
    this.persist(seed);
    return seed;
  }

  private persist(targetState: DatabaseState = this.state): void {
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(DB_FILE, JSON.stringify(targetState, null, 2), 'utf-8');
    } catch {
      // Ignore write errors in read-only environments
    }
  }

  save(): void {
    this.persist();
  }

  getState(): DatabaseState {
    return this.state;
  }

  // Convenience ID generators
  nextLoanId(): string {
    const n = this.state.nextLoanCounter++;
    return `LN-${n}`;
  }

  nextTxnId(): string {
    const year = new Date().getUTCFullYear();
    const n = this.state.nextTxnCounter++;
    return `TXN-${year}-${n}`;
  }

  generateId(prefix: string): string {
    return `${prefix}-${crypto.randomUUID().split('-')[0]}`;
  }
}

// Singleton instance
export const store = new Store();
