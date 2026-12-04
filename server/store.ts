import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AuditEvent,
  BookCopy,
  BookTitle,
  BookWithAvailability,
  CirculationPolicy,
  CirculationTransaction,
  CopyStatus,
  DashboardSummary,
  LoanRecord,
  MemberRecord,
  MemberStatus,
  Tenant,
  UserRole,
} from '../src/types.ts';

export const REFERENCE_DATE = '2026-12-02';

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

export function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime();
  const b = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.floor((b - a) / 86400000);
}

export function formatDisplayDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function createSeedState(): DatabaseState {
  const t1 = 'tnt-grantha-central';
  const t2 = 'tnt-deccan-tech';

  const tenants: Tenant[] = [
    {
      id: t1,
      name: 'Grantha Central Academic Library',
      shortName: 'Grantha Central',
      code: 'CENTRAL',
      deskLabel: 'Desk 01',
      timezone: 'Asia/Kolkata',
      status: 'active',
    },
    {
      id: t2,
      name: 'Deccan Institute Library',
      shortName: 'Deccan Institute',
      code: 'DECCAN',
      deskLabel: 'Desk 02',
      timezone: 'Asia/Kolkata',
      status: 'active',
    },
  ];

  const users: StoredUser[] = [
    {
      id: 'usr-meera',
      tenantId: t1,
      identifier: 'meera.iyer@library.edu.in',
      email: 'meera.iyer@library.edu.in',
      name: 'Meera Iyer',
      initials: 'MI',
      title: 'Head Librarian',
      role: 'librarian',
      status: 'active',
    },
    {
      id: 'usr-ananya',
      tenantId: t1,
      identifier: 'MEM-2026-0418',
      email: 'ananya.deshmukh@library.edu.in',
      name: 'Ananya Deshmukh',
      initials: 'AD',
      title: 'B.Tech CSE · Sem 6',
      role: 'member',
      memberId: 'MEM-2026-0418',
      status: 'active',
    },
    {
      id: 'usr-admin',
      tenantId: t1,
      identifier: 'admin.office@library.edu.in',
      email: 'admin.office@library.edu.in',
      name: 'Admin Office',
      initials: 'AO',
      title: 'Library Administrator',
      role: 'admin',
      status: 'active',
    },
    {
      id: 'usr-deccan-lib',
      tenantId: t2,
      identifier: 'arjun.menon@deccan.edu.in',
      email: 'arjun.menon@deccan.edu.in',
      name: 'Arjun Menon',
      initials: 'AM',
      title: 'Chief Librarian',
      role: 'librarian',
      status: 'active',
    },
    {
      id: 'usr-deccan-mem',
      tenantId: t2,
      identifier: 'DEC-2026-0102',
      email: 'kavya.rao@deccan.edu.in',
      name: 'Kavya Rao',
      initials: 'KR',
      title: 'M.Tech AI · Sem 2',
      role: 'member',
      memberId: 'DEC-2026-0102',
      status: 'active',
    },
    {
      id: 'usr-deccan-admin',
      tenantId: t2,
      identifier: 'admin@deccan.edu.in',
      email: 'admin@deccan.edu.in',
      name: 'Deccan Registrar',
      initials: 'DR',
      title: 'Tenant Administrator',
      role: 'admin',
      status: 'active',
    },
  ];

  const titles: BookTitle[] = [
    {
      id: 'ttl-clean-arch',
      tenantId: t1,
      catalogueId: 'CAT-CS-0194',
      title: "Clean Architecture: A Craftsman's Guide to Software Structure and Design",
      author: 'Robert C. Martin',
      category: 'Computer Science',
      isbn13: '978-0134494166',
      publisher: 'Pearson Education',
      publicationYear: 2017,
      shelfLocation: 'Rack CS-04',
      description:
        'Practical guide to building maintainable software systems through clear component boundaries, dependency inversion, and separation of business rules from delivery frameworks.',
      status: 'active',
      createdAt: '2026-01-10',
    },
    {
      id: 'ttl-ddia',
      tenantId: t1,
      catalogueId: 'CAT-CS-0218',
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      category: 'Computer Science',
      isbn13: '978-1449373320',
      publisher: "O'Reilly Media",
      publicationYear: 2017,
      shelfLocation: 'Rack CS-08',
      description:
        'Deep dive into the principles, algorithms, and trade-offs behind reliable, scalable, and maintainable distributed data systems.',
      status: 'active',
      createdAt: '2026-01-15',
    },
    {
      id: 'ttl-clrs',
      tenantId: t1,
      catalogueId: 'CAT-CS-0042',
      title: 'Introduction to Algorithms (4th Ed.)',
      author: 'Thomas H. Cormen',
      category: 'Computer Science',
      isbn13: '978-0262046305',
      publisher: 'MIT Press',
      publicationYear: 2022,
      shelfLocation: 'Rack CS-01',
      description:
        'Comprehensive reference covering data structures, graph algorithms, dynamic programming, and computational complexity with rigorous proofs.',
      status: 'active',
      createdAt: '2026-01-20',
    },
    {
      id: 'ttl-ogata',
      tenantId: t1,
      catalogueId: 'CAT-EE-0311',
      title: 'Modern Control Engineering',
      author: 'Katsuhiko Ogata',
      category: 'Engineering',
      isbn13: '978-0136156734',
      publisher: 'Prentice Hall',
      publicationYear: 2010,
      shelfLocation: 'Rack EE-12',
      description:
        'Foundational treatment of continuous-time control systems, root-locus analysis, frequency response, and state-space design.',
      status: 'active',
      createdAt: '2026-02-02',
    },
    {
      id: 'ttl-axler',
      tenantId: t1,
      catalogueId: 'CAT-MA-0105',
      title: 'Linear Algebra Done Right',
      author: 'Sheldon Axler',
      category: 'Mathematics',
      isbn13: '978-3031410253',
      publisher: 'Springer',
      publicationYear: 2024,
      shelfLocation: 'Rack MA-03',
      description:
        'Conceptual approach to vector spaces, linear maps, eigenvalues, and inner product spaces without early reliance on determinants.',
      status: 'active',
      createdAt: '2026-02-14',
    },
    {
      id: 'ttl-mankiw',
      tenantId: t1,
      catalogueId: 'CAT-EC-0088',
      title: 'Principles of Economics',
      author: 'N. Gregory Mankiw',
      category: 'Economics',
      isbn13: '978-0357722718',
      publisher: 'Cengage',
      publicationYear: 2023,
      shelfLocation: 'Rack EC-07',
      description:
        'Clear introduction to microeconomic supply and demand, market efficiency, monetary policy, and macroeconomic fluctuations.',
      status: 'active',
      createdAt: '2026-03-01',
    },
    {
      id: 'ttl-os',
      tenantId: t1,
      catalogueId: 'CAT-CS-0071',
      title: 'Operating System Concepts',
      author: 'Abraham Silberschatz',
      category: 'Computer Science',
      isbn13: '978-1119800361',
      publisher: 'Wiley',
      publicationYear: 2018,
      shelfLocation: 'Rack CS-02',
      description:
        'Core operating system design covering process scheduling, concurrency, virtual memory, file systems, and protection.',
      status: 'active',
      createdAt: '2026-03-05',
    },
    {
      id: 'ttl-dbms',
      tenantId: t1,
      catalogueId: 'CAT-CS-0115',
      title: 'Database System Concepts',
      author: 'Abraham Silberschatz',
      category: 'Computer Science',
      isbn13: '978-0078022159',
      publisher: 'McGraw-Hill',
      publicationYear: 2019,
      shelfLocation: 'Rack CS-03',
      description:
        'Authoritative guide to relational algebra, SQL, query optimization, transaction isolation, and storage internals.',
      status: 'active',
      createdAt: '2026-03-11',
    },
    // Tenant 2 titles (isolated from Tenant 1)
    {
      id: 'ttl-dec-01',
      tenantId: t2,
      catalogueId: 'DEC-AI-0012',
      title: 'Deep Learning Foundations and Concepts',
      author: 'Christopher M. Bishop',
      category: 'Computer Science',
      isbn13: '978-3031454677',
      publisher: 'Springer',
      publicationYear: 2024,
      shelfLocation: 'Bay A-02',
      description: 'Modern mathematical foundations of neural architectures, transformers, and probabilistic generative models.',
      status: 'active',
      createdAt: '2026-04-01',
    },
  ];

  const copies: BookCopy[] = [
    // Clean Architecture (3 of 5 available)
    { id: 'cpy-20419-a', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-A', rackShelf: 'Rack CS-04 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-10-14' },
    { id: 'cpy-20419-b', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-B', rackShelf: 'Rack CS-04 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-01' },
    { id: 'cpy-20419-c', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-C', rackShelf: 'Rack CS-04 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-01' },
    { id: 'cpy-20419-d', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-D', rackShelf: 'Rack CS-04 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-12-02' },
    { id: 'cpy-20419-e', tenantId: t1, titleId: 'ttl-clean-arch', copyId: 'CPY-20419-E', rackShelf: 'Repair Desk', condition: 'Binding repair', status: 'under_repair', updatedAt: '2026-11-25' },

    // Designing Data-Intensive Applications (2 of 4 available)
    { id: 'cpy-30192-a', tenantId: t1, titleId: 'ttl-ddia', copyId: 'CPY-30192-A', rackShelf: 'Rack CS-08 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-20' },
    { id: 'cpy-30192-b', tenantId: t1, titleId: 'ttl-ddia', copyId: 'CPY-30192-B', rackShelf: 'Rack CS-08 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-24' },
    { id: 'cpy-30192-c', tenantId: t1, titleId: 'ttl-ddia', copyId: 'CPY-30192-C', rackShelf: 'Rack CS-08 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-12' },
    { id: 'cpy-30192-d', tenantId: t1, titleId: 'ttl-ddia', copyId: 'CPY-30192-D', rackShelf: 'Rack CS-08 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-12' },

    // Introduction to Algorithms (0 of 6 available)
    { id: 'cpy-10284-a', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-A', rackShelf: 'Rack CS-01 · Shelf 3', condition: 'Good', status: 'issued', updatedAt: '2026-11-15' },
    { id: 'cpy-10284-b', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-B', rackShelf: 'Rack CS-01 · Shelf 3', condition: 'Good', status: 'issued', updatedAt: '2026-11-22' },
    { id: 'cpy-10284-c', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-C', rackShelf: 'Rack CS-01 · Shelf 3', condition: 'Good', status: 'issued', updatedAt: '2026-11-26' },
    { id: 'cpy-10284-d', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-D', rackShelf: 'Rack CS-01 · Shelf 3', condition: 'Good', status: 'issued', updatedAt: '2026-11-27' },
    { id: 'cpy-10284-e', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-E', rackShelf: 'Rack CS-01 · Shelf 4', condition: 'Good', status: 'issued', updatedAt: '2026-11-28' },
    { id: 'cpy-10284-f', tenantId: t1, titleId: 'ttl-clrs', copyId: 'CPY-10284-F', rackShelf: 'Rack CS-01 · Shelf 4', condition: 'Spine wear', status: 'damaged', updatedAt: '2026-11-18' },

    // Modern Control Engineering (4 of 5 available)
    { id: 'cpy-11904-a', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-A', rackShelf: 'Rack EE-12 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-10' },
    { id: 'cpy-11904-b', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-B', rackShelf: 'Rack EE-12 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-16' },
    { id: 'cpy-11904-c', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-C', rackShelf: 'Rack EE-12 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-10' },
    { id: 'cpy-11904-d', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-D', rackShelf: 'Rack EE-12 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-10' },
    { id: 'cpy-11904-e', tenantId: t1, titleId: 'ttl-ogata', copyId: 'CPY-11904-E', rackShelf: 'Rack EE-12 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-10' },

    // Linear Algebra Done Right (2 of 3 available)
    { id: 'cpy-41008-a', tenantId: t1, titleId: 'ttl-axler', copyId: 'CPY-41008-A', rackShelf: 'Rack MA-03 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-14' },
    { id: 'cpy-41008-b', tenantId: t1, titleId: 'ttl-axler', copyId: 'CPY-41008-B', rackShelf: 'Rack MA-03 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-28' },
    { id: 'cpy-41008-c', tenantId: t1, titleId: 'ttl-axler', copyId: 'CPY-41008-C', rackShelf: 'Rack MA-03 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-14' },

    // Principles of Economics (1 of 4 available)
    { id: 'cpy-50112-a', tenantId: t1, titleId: 'ttl-mankiw', copyId: 'CPY-50112-A', rackShelf: 'Rack EC-07 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-12-01' },
    { id: 'cpy-50112-b', tenantId: t1, titleId: 'ttl-mankiw', copyId: 'CPY-50112-B', rackShelf: 'Rack EC-07 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-11-25' },
    { id: 'cpy-50112-c', tenantId: t1, titleId: 'ttl-mankiw', copyId: 'CPY-50112-C', rackShelf: 'Rack EC-07 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-11-26' },
    { id: 'cpy-50112-d', tenantId: t1, titleId: 'ttl-mankiw', copyId: 'CPY-50112-D', rackShelf: 'Rack EC-07 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-11-27' },

    // Operating System Concepts (2 of 3 available)
    { id: 'cpy-10412-a', tenantId: t1, titleId: 'ttl-os', copyId: 'CPY-10412-A', rackShelf: 'Rack CS-02 · Shelf 1', condition: 'Good', status: 'issued', updatedAt: '2026-11-04' },
    { id: 'cpy-10412-b', tenantId: t1, titleId: 'ttl-os', copyId: 'CPY-10412-B', rackShelf: 'Rack CS-02 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-09-24' },
    { id: 'cpy-10412-c', tenantId: t1, titleId: 'ttl-os', copyId: 'CPY-10412-C', rackShelf: 'Rack CS-02 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-01' },

    // Database System Concepts (2 of 3 available)
    { id: 'cpy-10890-a', tenantId: t1, titleId: 'ttl-dbms', copyId: 'CPY-10890-A', rackShelf: 'Rack CS-03 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-05' },
    { id: 'cpy-10890-b', tenantId: t1, titleId: 'ttl-dbms', copyId: 'CPY-10890-B', rackShelf: 'Rack CS-03 · Shelf 2', condition: 'Good', status: 'available', updatedAt: '2026-11-05' },
    { id: 'cpy-10890-c', tenantId: t1, titleId: 'ttl-dbms', copyId: 'CPY-10890-C', rackShelf: 'Rack CS-03 · Shelf 2', condition: 'Good', status: 'issued', updatedAt: '2026-11-09' },

    // Tenant 2 copy
    { id: 'cpy-dec-01-a', tenantId: t2, titleId: 'ttl-dec-01', copyId: 'DEC-CPY-001-A', rackShelf: 'Bay A-02 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-20' },
    { id: 'cpy-dec-01-b', tenantId: t2, titleId: 'ttl-dec-01', copyId: 'DEC-CPY-001-B', rackShelf: 'Bay A-02 · Shelf 1', condition: 'Good', status: 'available', updatedAt: '2026-11-20' },
  ];

  const members: MemberRecord[] = [
    {
      id: 'mem-0418',
      tenantId: t1,
      memberId: 'MEM-2026-0418',
      name: 'Ananya Deshmukh',
      department: 'B.Tech CSE · Sem 6',
      email: 'ananya.deshmukh@library.edu.in',
      status: 'active',
      activeLoanCount: 2,
      maxActiveLoans: 4,
      pendingFines: 0,
      createdAt: '2026-07-15',
    },
    {
      id: 'mem-0215',
      tenantId: t1,
      memberId: 'MEM-2026-0215',
      name: 'Rohan Kulkarni',
      department: 'B.Tech ECE · Sem 4',
      email: 'rohan.k@library.edu.in',
      status: 'active',
      activeLoanCount: 3,
      maxActiveLoans: 4,
      pendingFines: 15,
      createdAt: '2026-07-18',
    },
    {
      id: 'mem-1104',
      tenantId: t1,
      memberId: 'MEM-2025-1104',
      name: 'Karthik Nair',
      department: 'M.Sc Physics · Sem 2',
      email: 'karthik.n@library.edu.in',
      status: 'suspended',
      activeLoanCount: 4,
      maxActiveLoans: 4,
      pendingFines: 70,
      createdAt: '2025-08-01',
    },
    {
      id: 'mem-0092',
      tenantId: t1,
      memberId: 'MEM-2026-0092',
      name: 'Priya Sharma',
      department: 'B.Tech IT · Sem 6',
      email: 'priya.s@library.edu.in',
      status: 'active',
      activeLoanCount: 2,
      maxActiveLoans: 4,
      pendingFines: 45,
      createdAt: '2026-07-10',
    },
    {
      id: 'mem-0871',
      tenantId: t1,
      memberId: 'MEM-2024-0871',
      name: 'Vikramaditya Rao',
      department: 'M.Tech Robotics · Sem 3',
      email: 'vikram.r@library.edu.in',
      status: 'active',
      activeLoanCount: 1,
      maxActiveLoans: 4,
      pendingFines: 10,
      createdAt: '2024-08-12',
    },
    // Tenant 2 member
    {
      id: 'mem-dec-102',
      tenantId: t2,
      memberId: 'DEC-2026-0102',
      name: 'Kavya Rao',
      department: 'M.Tech AI · Sem 2',
      email: 'kavya.rao@deccan.edu.in',
      status: 'active',
      activeLoanCount: 0,
      maxActiveLoans: 4,
      pendingFines: 0,
      createdAt: '2026-08-01',
    },
  ];

  const loans: LoanRecord[] = [
    // Overdue active loans (matching Staff_Dashboard.html & Circulation_Desk.html)
    {
      id: 'ln-8812',
      tenantId: t1,
      loanId: 'LN-8812',
      memberId: 'MEM-2025-1104',
      memberName: 'Karthik Nair',
      titleId: 'ttl-os',
      bookTitle: 'Operating System Concepts',
      copyId: 'CPY-10412-A',
      issueDate: '2026-11-04',
      dueDate: '2026-11-18',
      returnDate: null,
      status: 'open',
      renewalsUsed: 0,
      appliedPolicyVersion: 'v2.1',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 70,
      waiverAmount: 0,
      netFine: 70,
    },
    {
      id: 'ln-8824',
      tenantId: t1,
      loanId: 'LN-8824',
      memberId: 'MEM-2026-0092',
      memberName: 'Priya Sharma',
      titleId: 'ttl-dbms',
      bookTitle: 'Database System Concepts',
      copyId: 'CPY-10890-C',
      issueDate: '2026-11-09',
      dueDate: '2026-11-23',
      returnDate: null,
      status: 'open',
      renewalsUsed: 0,
      appliedPolicyVersion: 'v2.1',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 45,
      waiverAmount: 0,
      netFine: 45,
    },
    {
      id: 'ln-8841',
      tenantId: t1,
      loanId: 'LN-8841',
      memberId: 'MEM-2026-0215',
      memberName: 'Rohan Kulkarni',
      titleId: 'ttl-clrs',
      bookTitle: 'Introduction to Algorithms (4th Ed.)',
      copyId: 'CPY-10284-A',
      issueDate: '2026-11-15',
      dueDate: '2026-11-29',
      returnDate: null,
      status: 'open',
      renewalsUsed: 0,
      appliedPolicyVersion: 'v2.1',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 15,
      waiverAmount: 0,
      netFine: 15,
    },
    {
      id: 'ln-8845',
      tenantId: t1,
      loanId: 'LN-8845',
      memberId: 'MEM-2024-0871',
      memberName: 'Vikramaditya Rao',
      titleId: 'ttl-ogata',
      bookTitle: 'Modern Control Engineering',
      copyId: 'CPY-11904-B',
      issueDate: '2026-11-16',
      dueDate: '2026-11-30',
      returnDate: null,
      status: 'open',
      renewalsUsed: 0,
      appliedPolicyVersion: 'v2.1',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 10,
      waiverAmount: 0,
      netFine: 10,
    },
    // Ananya Deshmukh's 2 active loans (matching My_Loans.html)
    {
      id: 'ln-8852',
      tenantId: t1,
      loanId: 'LN-8852',
      memberId: 'MEM-2026-0418',
      memberName: 'Ananya Deshmukh',
      titleId: 'ttl-ddia',
      bookTitle: 'Designing Data-Intensive Applications',
      copyId: 'CPY-30192-A',
      issueDate: '2026-11-20',
      dueDate: '2026-12-04',
      returnDate: null,
      status: 'open',
      renewalsUsed: 1,
      appliedPolicyVersion: 'v2.1',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 0,
      waiverAmount: 0,
      netFine: 0,
    },
    {
      id: 'ln-8879',
      tenantId: t1,
      loanId: 'LN-8879',
      memberId: 'MEM-2026-0418',
      memberName: 'Ananya Deshmukh',
      titleId: 'ttl-axler',
      bookTitle: 'Linear Algebra Done Right',
      copyId: 'CPY-41008-B',
      issueDate: '2026-11-28',
      dueDate: '2026-12-12',
      returnDate: null,
      status: 'open',
      renewalsUsed: 0,
      appliedPolicyVersion: 'v2.1',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 0,
      waiverAmount: 0,
      netFine: 0,
    },
    // Clean Architecture copy D active loan (for Rohan)
    {
      id: 'ln-8901',
      tenantId: t1,
      loanId: 'LN-8901',
      memberId: 'MEM-2026-0215',
      memberName: 'Rohan Kulkarni',
      titleId: 'ttl-clean-arch',
      bookTitle: "Clean Architecture: A Craftsman's Guide to Software Structure and Design",
      copyId: 'CPY-20419-D',
      issueDate: '2026-12-02',
      dueDate: '2026-12-16',
      returnDate: null,
      status: 'open',
      renewalsUsed: 0,
      appliedPolicyVersion: 'v2.1',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 0,
      waiverAmount: 0,
      netFine: 0,
    },
    // Historical returned loans for Ananya Deshmukh (matching My_Loans.html)
    {
      id: 'ln-8620',
      tenantId: t1,
      loanId: 'LN-8620',
      memberId: 'MEM-2026-0418',
      memberName: 'Ananya Deshmukh',
      titleId: 'ttl-clean-arch',
      bookTitle: "Clean Architecture: A Craftsman's Guide to Software Structure and Design",
      copyId: 'CPY-20419-A',
      issueDate: '2026-10-01',
      dueDate: '2026-10-15',
      returnDate: '2026-10-14',
      status: 'returned',
      renewalsUsed: 0,
      appliedPolicyVersion: 'v2.0',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 0,
      waiverAmount: 0,
      netFine: 0,
      returnCondition: 'good',
    },
    {
      id: 'ln-8511',
      tenantId: t1,
      loanId: 'LN-8511',
      memberId: 'MEM-2026-0418',
      memberName: 'Ananya Deshmukh',
      titleId: 'ttl-os',
      bookTitle: 'Operating System Concepts',
      copyId: 'CPY-10412-B',
      issueDate: '2026-09-10',
      dueDate: '2026-09-24',
      returnDate: '2026-09-24',
      status: 'returned',
      renewalsUsed: 0,
      appliedPolicyVersion: 'v2.0',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 0,
      waiverAmount: 0,
      netFine: 0,
      returnCondition: 'good',
    },
    // Historical returned loan for Reports
    {
      id: 'ln-8790',
      tenantId: t1,
      loanId: 'LN-8790',
      memberId: 'MEM-2024-0871',
      memberName: 'Vikramaditya Rao',
      titleId: 'ttl-mankiw',
      bookTitle: 'Principles of Economics',
      copyId: 'CPY-50112-A',
      issueDate: '2026-11-12',
      dueDate: '2026-11-26',
      returnDate: '2026-12-01',
      status: 'returned',
      renewalsUsed: 0,
      appliedPolicyVersion: 'v2.1',
      appliedDailyFineRate: 5,
      appliedGraceDays: 0,
      appliedMaxFineCap: 500,
      calculatedFine: 25,
      waiverAmount: 0,
      netFine: 25,
      returnCondition: 'good',
    },
  ];

  const policies: Record<string, CirculationPolicy> = {
    [t1]: {
      tenantId: t1,
      version: 'v2.1',
      loanDurationDays: 14,
      maxActiveLoans: 4,
      renewalLimit: 2,
      dailyFineRate: 5,
      gracePeriodDays: 0,
      maxFineCap: 500,
      effectiveDate: '2026-12-01',
      updatedBy: 'Admin Office',
      updatedAt: '01 Dec 2026 · 16:40',
    },
    [t2]: {
      tenantId: t2,
      version: 'v1.0',
      loanDurationDays: 21,
      maxActiveLoans: 5,
      renewalLimit: 2,
      dailyFineRate: 10,
      gracePeriodDays: 1,
      maxFineCap: 600,
      effectiveDate: '2026-11-01',
      updatedBy: 'Deccan Registrar',
      updatedAt: '01 Nov 2026 · 09:00',
    },
  };

  const transactions: CirculationTransaction[] = [
    {
      id: 'tx-9041',
      tenantId: t1,
      refId: 'TXN-2026-9041',
      action: 'Issued',
      loanId: 'LN-8901',
      bookTitle: 'Clean Architecture',
      copyId: 'CPY-20419-D',
      memberId: 'MEM-2026-0215',
      memberName: 'Rohan Kulkarni',
      date: '2026-12-02',
      fineAmount: 0,
      actorName: 'Meera Iyer',
    },
    {
      id: 'tx-9038',
      tenantId: t1,
      refId: 'TXN-2026-9038',
      action: 'Returned',
      loanId: 'LN-8790',
      bookTitle: 'Principles of Economics',
      copyId: 'CPY-50112-A',
      memberId: 'MEM-2024-0871',
      memberName: 'Vikramaditya Rao',
      date: '2026-12-01',
      fineAmount: 25,
      actorName: 'Meera Iyer',
    },
    {
      id: 'tx-9029',
      tenantId: t1,
      refId: 'TXN-2026-9029',
      action: 'Issued',
      loanId: 'LN-8879',
      bookTitle: 'Linear Algebra Done Right',
      copyId: 'CPY-41008-B',
      memberId: 'MEM-2026-0418',
      memberName: 'Ananya Deshmukh',
      date: '2026-11-28',
      fineAmount: 0,
      actorName: 'Meera Iyer',
    },
    {
      id: 'tx-9018',
      tenantId: t1,
      refId: 'TXN-2026-9018',
      action: 'Renewed',
      loanId: 'LN-8852',
      bookTitle: 'Designing Data-Intensive Applications',
      copyId: 'CPY-30192-A',
      memberId: 'MEM-2026-0418',
      memberName: 'Ananya Deshmukh',
      date: '2026-11-26',
      fineAmount: 0,
      actorName: 'Meera Iyer',
    },
  ];

  const auditEvents: AuditEvent[] = [
    {
      id: 'aud-01',
      tenantId: t1,
      timestamp: '02 Dec 2026 · 10:14',
      actor: 'Meera Iyer',
      actorRole: 'librarian',
      action: 'Member Suspended',
      target: 'MEM-2025-1104',
      outcome: 'Success',
      reason: '14 days overdue on Operating System Concepts',
    },
    {
      id: 'aud-02',
      tenantId: t1,
      timestamp: '01 Dec 2026 · 16:40',
      actor: 'Admin Office',
      actorRole: 'admin',
      action: 'Policy Updated (v2.1)',
      target: 'POL-CIRC-02',
      outcome: 'Success',
      reason: 'Approved academic term circulation schedule',
    },
  ];

  return {
    authInitialized: false,
    tenants,
    users,
    titles,
    copies,
    members,
    loans,
    policies,
    transactions,
    auditEvents,
    nextTxnCounter: 9042,
    nextLoanCounter: 8902,
  };
}

class GranthaStore {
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
      // Fall back to fresh seed state on corrupt file
    }
    const seed = createSeedState();
    this.persist(seed);
    return seed;
  }

  private persist(targetState: DatabaseState = this.state): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(targetState, null, 2), 'utf-8');
    } catch {
      // Ignore write error in read-only environments
    }
  }

  save(): void {
    this.persist();
  }

  getTenants(): Tenant[] {
    return this.state.tenants.filter((t) => t.status === 'active');
  }

  getTenantById(tenantId: string): Tenant | undefined {
    return this.state.tenants.find((t) => t.id === tenantId);
  }

  isAuthInitialized(): boolean {
    if (process.env.GRANTHA_ADMIN_PASSCODE && process.env.GRANTHA_ADMIN_PASSCODE.trim().length > 0) {
      return true;
    }
    return this.state.authInitialized;
  }

  bootstrapPassphrase(passphrase: string): boolean {
    if (this.isAuthInitialized()) {
      return false;
    }
    for (const user of this.state.users) {
      const { salt, hash } = hashPassword(passphrase);
      user.passwordSalt = salt;
      user.passwordHash = hash;
    }
    this.state.authInitialized = true;
    this.appendAudit({
      tenantId: this.state.tenants[0].id,
      actor: 'System Setup',
      actorRole: 'system',
      action: 'Workspace Passphrase Initialized',
      target: 'AUTH-BOOTSTRAP',
      outcome: 'Success',
      reason: 'First-run workspace credential setup completed',
    });
    this.save();
    return true;
  }

  findUserForLogin(tenantId: string, identifier: string, role: UserRole): StoredUser | undefined {
    const clean = identifier.trim().toLowerCase();
    return this.state.users.find(
      (u) =>
        u.tenantId === tenantId &&
        u.role === role &&
        (u.identifier.toLowerCase() === clean || u.email.toLowerCase() === clean)
    );
  }

  getUserById(userId: string): StoredUser | undefined {
    return this.state.users.find((u) => u.id === userId);
  }

  getTenantUsers(tenantId: string): StoredUser[] {
    return this.state.users.filter((u) => u.tenantId === tenantId);
  }

  updateUserRole(
    tenantId: string,
    targetUserId: string,
    newRole: UserRole,
    actorName: string,
    actorRole: UserRole
  ): StoredUser | null {
    const user = this.state.users.find((u) => u.id === targetUserId && u.tenantId === tenantId);
    if (!user) return null;
    const oldRole = user.role;
    user.role = newRole;
    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: `Role Updated (${oldRole} -> ${newRole})`,
      target: user.identifier,
      outcome: 'Success',
      reason: 'Tenant administrator role assignment',
    });
    this.save();
    return user;
  }

  verifyUserCredential(user: StoredUser, submittedPassword: string): boolean {
    const envPasscode = process.env.GRANTHA_ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      const a = Buffer.from(submittedPassword);
      const b = Buffer.from(envPasscode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return true;
      }
    }
    if (user.passwordSalt && user.passwordHash) {
      return verifyPassword(submittedPassword, user.passwordSalt, user.passwordHash);
    }
    return false;
  }

  getPolicy(tenantId: string): CirculationPolicy {
    return this.state.policies[tenantId];
  }

  updatePolicy(
    tenantId: string,
    updates: {
      loanDurationDays: number;
      maxActiveLoans: number;
      renewalLimit: number;
      dailyFineRate: number;
      gracePeriodDays: number;
      maxFineCap: number;
    },
    actorName: string,
    actorRole: UserRole
  ): CirculationPolicy {
    const current = this.state.policies[tenantId];
    const parts = current.version.replace('v', '').split('.');
    const minor = Number(parts[1] || 0) + 1;
    const nextVersion = `v${parts[0] || 2}.${minor}`;
    const updated: CirculationPolicy = {
      tenantId,
      version: nextVersion,
      loanDurationDays: updates.loanDurationDays,
      maxActiveLoans: updates.maxActiveLoans,
      renewalLimit: updates.renewalLimit,
      dailyFineRate: updates.dailyFineRate,
      gracePeriodDays: updates.gracePeriodDays,
      maxFineCap: updates.maxFineCap,
      effectiveDate: REFERENCE_DATE,
      updatedBy: actorName,
      updatedAt: `${formatDisplayDate(REFERENCE_DATE)} · Just now`,
    };
    this.state.policies[tenantId] = updated;
    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: `Policy Updated (${nextVersion})`,
      target: `POL-CIRC-${minor}`,
      outcome: 'Success',
      reason: `Loan ${updates.loanDurationDays}d, Max ${updates.maxActiveLoans}, Renew ${updates.renewalLimit}, Fine ₹${updates.dailyFineRate}/d`,
    });
    this.save();
    return updated;
  }

  getTitlesWithAvailability(tenantId: string, query?: string, category?: string, includeInactive = false): BookWithAvailability[] {
    const q = query?.trim().toLowerCase() || '';
    const cat = category && category !== 'all' ? category : '';
    const tenantTitles = this.state.titles.filter((t) => {
      if (t.tenantId !== tenantId) return false;
      if (!includeInactive && t.status !== 'active') return false;
      if (cat && t.category !== cat) return false;
      if (q) {
        const hay = `${t.title} ${t.author} ${t.isbn13} ${t.catalogueId} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return tenantTitles.map((t) => {
      const titleCopies = this.state.copies.filter((c) => c.tenantId === tenantId && c.titleId === t.id && c.status !== 'withdrawn');
      const availableCopies = titleCopies.filter((c) => c.status === 'available').length;
      return {
        ...t,
        totalCopies: titleCopies.length,
        availableCopies,
      };
    });
  }

  getTitleDetail(tenantId: string, titleIdOrCatId: string): BookWithAvailability | null {
    const title = this.state.titles.find(
      (t) => t.tenantId === tenantId && (t.id === titleIdOrCatId || t.catalogueId === titleIdOrCatId)
    );
    if (!title) return null;
    const titleCopies = this.state.copies.filter((c) => c.tenantId === tenantId && c.titleId === title.id);
    const activeCopies = titleCopies.filter((c) => c.status !== 'withdrawn');
    const availableCopies = activeCopies.filter((c) => c.status === 'available').length;
    return {
      ...title,
      totalCopies: activeCopies.length,
      availableCopies,
      copies: titleCopies,
    };
  }

  createTitle(
    tenantId: string,
    input: {
      title: string;
      author: string;
      isbn13: string;
      category: string;
      publisher?: string;
      publicationYear?: number;
      shelfLocation?: string;
      description?: string;
      initialCopies?: number;
      catalogueId?: string;
    },
    actorName: string,
    actorRole: UserRole
  ): { ok: true; data: BookWithAvailability } | { ok: false; error: string } {
    const catPrefix = input.category.slice(0, 2).toUpperCase();
    const generatedCatId = input.catalogueId?.trim() || `CAT-${catPrefix}-${String(Math.floor(1000 + Math.random() * 8999))}`;

    const duplicate = this.state.titles.find(
      (t) => t.tenantId === tenantId && t.catalogueId.toLowerCase() === generatedCatId.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: `Catalogue ID ${generatedCatId} already exists in this library.` };
    }

    const newTitle: BookTitle = {
      id: `ttl-${crypto.randomUUID().slice(0, 8)}`,
      tenantId,
      catalogueId: generatedCatId,
      title: input.title.trim(),
      author: input.author.trim(),
      category: input.category.trim(),
      isbn13: input.isbn13.trim() || '978-0000000000',
      publisher: input.publisher?.trim() || 'Academic Press',
      publicationYear: input.publicationYear || 2026,
      shelfLocation: input.shelfLocation?.trim() || `Rack ${catPrefix}-01`,
      description: input.description?.trim() || `Academic resource in ${input.category}.`,
      status: 'active',
      createdAt: REFERENCE_DATE,
    };

    this.state.titles.unshift(newTitle);

    const copyCount = Math.max(1, Math.min(20, input.initialCopies || 1));
    const baseNum = Math.floor(60000 + Math.random() * 30000);
    const createdCopies: BookCopy[] = [];
    for (let i = 0; i < copyCount; i++) {
      const suffix = String.fromCharCode(65 + i);
      const copy: BookCopy = {
        id: `cpy-${crypto.randomUUID().slice(0, 8)}`,
        tenantId,
        titleId: newTitle.id,
        copyId: `CPY-${baseNum}-${suffix}`,
        rackShelf: `${newTitle.shelfLocation} · Shelf 1`,
        condition: 'Good',
        status: 'available',
        updatedAt: REFERENCE_DATE,
      };
      this.state.copies.push(copy);
      createdCopies.push(copy);
    }

    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: 'Book Title Created',
      target: newTitle.catalogueId,
      outcome: 'Success',
      reason: `${newTitle.title} (${copyCount} copies)`,
    });
    this.save();

    return {
      ok: true,
      data: {
        ...newTitle,
        totalCopies: createdCopies.length,
        availableCopies: createdCopies.length,
        copies: createdCopies,
      },
    };
  }

  updateTitle(
    tenantId: string,
    titleId: string,
    updates: Partial<Pick<BookTitle, 'title' | 'author' | 'category' | 'isbn13' | 'publisher' | 'shelfLocation' | 'description' | 'status'>>,
    actorName: string,
    actorRole: UserRole
  ): BookWithAvailability | null {
    const title = this.state.titles.find((t) => t.tenantId === tenantId && t.id === titleId);
    if (!title) return null;
    const oldStatus = title.status;
    if (updates.title !== undefined) title.title = updates.title.trim();
    if (updates.author !== undefined) title.author = updates.author.trim();
    if (updates.category !== undefined) title.category = updates.category.trim();
    if (updates.isbn13 !== undefined) title.isbn13 = updates.isbn13.trim();
    if (updates.publisher !== undefined) title.publisher = updates.publisher.trim();
    if (updates.shelfLocation !== undefined) title.shelfLocation = updates.shelfLocation.trim();
    if (updates.description !== undefined) title.description = updates.description.trim();
    if (updates.status !== undefined) title.status = updates.status;

    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: updates.status && updates.status !== oldStatus ? `Title Status -> ${updates.status}` : 'Title Metadata Updated',
      target: title.catalogueId,
      outcome: 'Success',
    });
    this.save();
    return this.getTitleDetail(tenantId, title.id);
  }

  addCopy(
    tenantId: string,
    titleId: string,
    input: { copyId?: string; rackShelf?: string; condition?: string },
    actorName: string,
    actorRole: UserRole
  ): { ok: true; data: BookCopy } | { ok: false; error: string } {
    const title = this.state.titles.find((t) => t.tenantId === tenantId && t.id === titleId);
    if (!title) return { ok: false, error: 'Book title not found in this library.' };

    const existingForTitle = this.state.copies.filter((c) => c.tenantId === tenantId && c.titleId === titleId);
    const nextLetter = String.fromCharCode(65 + (existingForTitle.length % 26));
    const copyCode =
      input.copyId?.trim() ||
      `CPY-${title.catalogueId.replace(/\D/g, '').padStart(4, '0')}-${nextLetter}${existingForTitle.length >= 26 ? existingForTitle.length : ''}`;

    const duplicate = this.state.copies.find(
      (c) => c.tenantId === tenantId && c.copyId.toLowerCase() === copyCode.toLowerCase()
    );
    if (duplicate) return { ok: false, error: `Copy ID ${copyCode} already exists.` };

    const copy: BookCopy = {
      id: `cpy-${crypto.randomUUID().slice(0, 8)}`,
      tenantId,
      titleId: title.id,
      copyId: copyCode,
      rackShelf: input.rackShelf?.trim() || `${title.shelfLocation} · Shelf 1`,
      condition: input.condition?.trim() || 'Good',
      status: 'available',
      updatedAt: REFERENCE_DATE,
    };
    this.state.copies.push(copy);
    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: 'Physical Copy Added',
      target: copy.copyId,
      outcome: 'Success',
      reason: `Added to ${title.catalogueId}`,
    });
    this.save();
    return { ok: true, data: copy };
  }

  updateCopyStatus(
    tenantId: string,
    copyId: string,
    updates: { status: CopyStatus; condition?: string; rackShelf?: string; reason?: string },
    actorName: string,
    actorRole: UserRole
  ): { ok: true; data: BookCopy } | { ok: false; error: string } {
    const copy = this.state.copies.find(
      (c) => c.tenantId === tenantId && (c.id === copyId || c.copyId === copyId)
    );
    if (!copy) return { ok: false, error: 'Physical copy not found.' };
    if (copy.status === 'issued' && updates.status !== 'issued') {
      const openLoan = this.state.loans.find((l) => l.tenantId === tenantId && l.copyId === copy.copyId && l.status === 'open');
      if (openLoan) {
        return { ok: false, error: `Copy ${copy.copyId} has an active loan (${openLoan.loanId}). Record return first.` };
      }
    }
    const oldStatus = copy.status;
    copy.status = updates.status;
    if (updates.condition !== undefined) copy.condition = updates.condition.trim();
    if (updates.rackShelf !== undefined) copy.rackShelf = updates.rackShelf.trim();
    copy.updatedAt = REFERENCE_DATE;

    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: `Copy Status (${oldStatus} -> ${updates.status})`,
      target: copy.copyId,
      outcome: 'Success',
      reason: updates.reason || updates.condition || 'Inventory maintenance',
    });
    this.save();
    return { ok: true, data: copy };
  }

  findCopies(tenantId: string, query?: string): Array<BookCopy & { bookTitle: string; author: string; isbn13: string; availableForTitle: number; totalForTitle: number }> {
    const q = query?.trim().toLowerCase() || '';
    const tenantCopies = this.state.copies.filter((c) => c.tenantId === tenantId);
    return tenantCopies
      .map((c) => {
        const title = this.state.titles.find((t) => t.id === c.titleId && t.tenantId === tenantId);
        const siblings = tenantCopies.filter((s) => s.titleId === c.titleId && s.status !== 'withdrawn');
        return {
          ...c,
          bookTitle: title?.title || 'Unknown Title',
          author: title?.author || 'Unknown Author',
          isbn13: title?.isbn13 || '',
          availableForTitle: siblings.filter((s) => s.status === 'available').length,
          totalForTitle: siblings.length,
        };
      })
      .filter((item) => {
        if (!q) return true;
        return `${item.copyId} ${item.bookTitle} ${item.author} ${item.isbn13}`.toLowerCase().includes(q);
      });
  }

  private enrichMember(tenantId: string, member: MemberRecord): MemberRecord {
    const policy = this.getPolicy(tenantId);
    const openLoans = this.state.loans.filter(
      (l) => l.tenantId === tenantId && l.memberId === member.memberId && l.status === 'open'
    );
    const pendingFines = openLoans.reduce((sum, l) => sum + this.computeLiveLoanFine(l), 0);
    return {
      ...member,
      activeLoanCount: openLoans.length,
      maxActiveLoans: policy.maxActiveLoans,
      pendingFines,
    };
  }

  getMembers(tenantId: string, query?: string): MemberRecord[] {
    const q = query?.trim().toLowerCase() || '';
    return this.state.members
      .filter((m) => m.tenantId === tenantId)
      .map((m) => this.enrichMember(tenantId, m))
      .filter((m) => {
        if (!q) return true;
        return `${m.memberId} ${m.name} ${m.department} ${m.email}`.toLowerCase().includes(q);
      });
  }

  getMemberByIdentifier(tenantId: string, memberId: string): MemberRecord | null {
    const clean = memberId.trim().toLowerCase();
    const m = this.state.members.find(
      (item) =>
        item.tenantId === tenantId &&
        (item.memberId.toLowerCase() === clean || item.id.toLowerCase() === clean || item.email.toLowerCase() === clean)
    );
    return m ? this.enrichMember(tenantId, m) : null;
  }

  createMember(
    tenantId: string,
    input: { memberId?: string; name: string; department: string; email: string },
    actorName: string,
    actorRole: UserRole
  ): { ok: true; data: MemberRecord } | { ok: false; error: string } {
    const generatedId = input.memberId?.trim() || `MEM-2026-${String(Math.floor(1000 + Math.random() * 8999))}`;
    const duplicate = this.state.members.find(
      (m) => m.tenantId === tenantId && m.memberId.toLowerCase() === generatedId.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: `Member ID ${generatedId} already exists.` };
    }
    const policy = this.getPolicy(tenantId);
    const created: MemberRecord = {
      id: `mem-${crypto.randomUUID().slice(0, 8)}`,
      tenantId,
      memberId: generatedId,
      name: input.name.trim(),
      department: input.department.trim() || 'Academic Member',
      email: input.email.trim(),
      status: 'active',
      activeLoanCount: 0,
      maxActiveLoans: policy.maxActiveLoans,
      pendingFines: 0,
      createdAt: REFERENCE_DATE,
    };
    this.state.members.unshift(created);
    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: 'Member Registered',
      target: created.memberId,
      outcome: 'Success',
      reason: created.name,
    });
    this.save();
    return { ok: true, data: created };
  }

  updateMember(
    tenantId: string,
    memberId: string,
    updates: { name?: string; department?: string; email?: string; status?: MemberStatus; reason?: string },
    actorName: string,
    actorRole: UserRole
  ): MemberRecord | null {
    const m = this.state.members.find(
      (item) => item.tenantId === tenantId && (item.memberId === memberId || item.id === memberId)
    );
    if (!m) return null;
    const oldStatus = m.status;
    if (updates.name !== undefined) m.name = updates.name.trim();
    if (updates.department !== undefined) m.department = updates.department.trim();
    if (updates.email !== undefined) m.email = updates.email.trim();
    if (updates.status !== undefined) m.status = updates.status;

    if (updates.status && updates.status !== oldStatus) {
      const actionLabel =
        updates.status === 'suspended'
          ? 'Member Suspended'
          : updates.status === 'deactivated'
          ? 'Member Deactivated'
          : 'Member Activated';
      this.appendAudit({
        tenantId,
        actor: actorName,
        actorRole,
        action: actionLabel,
        target: m.memberId,
        outcome: 'Success',
        reason: updates.reason || `Status changed from ${oldStatus} to ${updates.status}`,
      });
    } else {
      this.appendAudit({
        tenantId,
        actor: actorName,
        actorRole,
        action: 'Member Profile Updated',
        target: m.memberId,
        outcome: 'Success',
      });
    }
    this.save();
    return this.enrichMember(tenantId, m);
  }

  computeLiveLoanFine(loan: LoanRecord, asOfDate: string = REFERENCE_DATE): number {
    if (loan.status === 'returned') return loan.netFine;
    const rawDays = diffDays(loan.dueDate, asOfDate);
    if (rawDays <= loan.appliedGraceDays) return 0;
    const billableDays = rawDays - loan.appliedGraceDays;
    return Math.min(loan.appliedMaxFineCap, billableDays * loan.appliedDailyFineRate);
  }

  enrichLoan(loan: LoanRecord): LoanRecord {
    if (loan.status === 'returned') {
      const rawOverdue = loan.returnDate ? Math.max(0, diffDays(loan.dueDate, loan.returnDate)) : 0;
      return { ...loan, overdueDays: rawOverdue };
    }
    const overdueDays = Math.max(0, diffDays(loan.dueDate, REFERENCE_DATE));
    const calculatedFine = this.computeLiveLoanFine(loan);
    return {
      ...loan,
      overdueDays,
      calculatedFine,
      netFine: Math.max(0, calculatedFine - (loan.waiverAmount || 0)),
    };
  }

  getLoans(tenantId: string, filters?: { memberId?: string; status?: 'open' | 'returned' | 'overdue'; copyId?: string }): LoanRecord[] {
    return this.state.loans
      .filter((l) => {
        if (l.tenantId !== tenantId) return false;
        if (filters?.memberId && l.memberId !== filters.memberId) return false;
        if (filters?.copyId && l.copyId.toLowerCase() !== filters.copyId.toLowerCase()) return false;
        if (filters?.status === 'open' && l.status !== 'open') return false;
        if (filters?.status === 'returned' && l.status !== 'returned') return false;
        if (filters?.status === 'overdue') {
          if (l.status !== 'open') return false;
          if (diffDays(l.dueDate, REFERENCE_DATE) <= 0) return false;
        }
        return true;
      })
      .map((l) => this.enrichLoan(l));
  }

  issueCopy(
    tenantId: string,
    input: { memberId: string; copyId: string },
    actorName: string,
    actorRole: UserRole
  ): { ok: true; loan: LoanRecord; transaction: CirculationTransaction } | { ok: false; error: string } {
    const member = this.getMemberByIdentifier(tenantId, input.memberId);
    if (!member) {
      return { ok: false, error: `Member "${input.memberId}" was not found in this library.` };
    }
    if (member.status !== 'active') {
      return { ok: false, error: `Borrowing blocked: ${member.name} (${member.memberId}) is currently ${member.status}.` };
    }

    const policy = this.getPolicy(tenantId);
    if (member.activeLoanCount >= policy.maxActiveLoans) {
      return {
        ok: false,
        error: `Borrowing limit reached: ${member.name} already holds ${member.activeLoanCount} of ${policy.maxActiveLoans} active loans.`,
      };
    }

    const copy = this.state.copies.find(
      (c) => c.tenantId === tenantId && c.copyId.toLowerCase() === input.copyId.trim().toLowerCase()
    );
    if (!copy) {
      return { ok: false, error: `Physical copy "${input.copyId}" not found.` };
    }
    if (copy.status !== 'available') {
      return { ok: false, error: `Copy ${copy.copyId} cannot be issued (current status: ${copy.status.replace('_', ' ')}).` };
    }

    const existingOpen = this.state.loans.find(
      (l) => l.tenantId === tenantId && l.copyId === copy.copyId && l.status === 'open'
    );
    if (existingOpen) {
      return { ok: false, error: `Copy ${copy.copyId} is already assigned to active loan ${existingOpen.loanId}.` };
    }

    const title = this.state.titles.find((t) => t.id === copy.titleId && t.tenantId === tenantId);
    const loanNum = this.state.nextLoanCounter++;
    const txnNum = this.state.nextTxnCounter++;
    const dueDate = addDays(REFERENCE_DATE, policy.loanDurationDays);

    const loan: LoanRecord = {
      id: `ln-${loanNum}`,
      tenantId,
      loanId: `LN-${loanNum}`,
      memberId: member.memberId,
      memberName: member.name,
      titleId: copy.titleId,
      bookTitle: title?.title || 'Unknown Title',
      copyId: copy.copyId,
      issueDate: REFERENCE_DATE,
      dueDate,
      returnDate: null,
      status: 'open',
      renewalsUsed: 0,
      appliedPolicyVersion: policy.version,
      appliedDailyFineRate: policy.dailyFineRate,
      appliedGraceDays: policy.gracePeriodDays,
      appliedMaxFineCap: policy.maxFineCap,
      calculatedFine: 0,
      waiverAmount: 0,
      netFine: 0,
    };

    copy.status = 'issued';
    copy.updatedAt = REFERENCE_DATE;

    const transaction: CirculationTransaction = {
      id: `tx-${txnNum}`,
      tenantId,
      refId: `TXN-2026-${txnNum}`,
      action: 'Issued',
      loanId: loan.loanId,
      bookTitle: loan.bookTitle,
      copyId: copy.copyId,
      memberId: member.memberId,
      memberName: member.name,
      date: REFERENCE_DATE,
      fineAmount: 0,
      actorName,
    };

    this.state.loans.unshift(loan);
    this.state.transactions.unshift(transaction);
    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: 'Loan Issued',
      target: `${loan.loanId} · ${copy.copyId}`,
      outcome: 'Success',
      reason: `Issued to ${member.memberId} until ${dueDate}`,
    });
    this.save();

    return { ok: true, loan: this.enrichLoan(loan), transaction };
  }

  returnCopy(
    tenantId: string,
    input: { copyIdOrLoanId: string; condition: 'good' | 'damaged' | 'lost'; waiverAmount?: number; waiverReason?: string },
    actorName: string,
    actorRole: UserRole
  ): { ok: true; loan: LoanRecord; transaction: CirculationTransaction } | { ok: false; error: string } {
    const key = input.copyIdOrLoanId.trim().toLowerCase();
    const openLoan = this.state.loans.find(
      (l) =>
        l.tenantId === tenantId &&
        l.status === 'open' &&
        (l.copyId.toLowerCase() === key || l.loanId.toLowerCase() === key)
    );

    if (!openLoan) {
      const closedLoan = this.state.loans.find(
        (l) =>
          l.tenantId === tenantId &&
          l.status === 'returned' &&
          (l.copyId.toLowerCase() === key || l.loanId.toLowerCase() === key)
      );
      if (closedLoan) {
        return { ok: false, error: `Loan ${closedLoan.loanId} for ${closedLoan.copyId} was already closed on ${closedLoan.returnDate}.` };
      }
      return { ok: false, error: `No active loan found for "${input.copyIdOrLoanId}".` };
    }

    const calculatedFine = this.computeLiveLoanFine(openLoan, REFERENCE_DATE);
    const waiver = Math.max(0, Math.min(calculatedFine, Number(input.waiverAmount || 0)));
    if (waiver > 0 && !input.waiverReason?.trim()) {
      return { ok: false, error: 'A written reason is required whenever a fine waiver or adjustment is applied.' };
    }
    const netFine = Math.max(0, calculatedFine - waiver);

    openLoan.status = 'returned';
    openLoan.returnDate = REFERENCE_DATE;
    openLoan.returnCondition = input.condition;
    openLoan.calculatedFine = calculatedFine;
    openLoan.waiverAmount = waiver;
    openLoan.waiverReason = waiver > 0 ? input.waiverReason?.trim() : undefined;
    openLoan.netFine = netFine;

    const copy = this.state.copies.find((c) => c.tenantId === tenantId && c.copyId === openLoan.copyId);
    if (copy) {
      copy.status = input.condition === 'good' ? 'available' : input.condition === 'damaged' ? 'damaged' : 'lost';
      copy.condition = input.condition === 'good' ? 'Good' : input.condition === 'damaged' ? 'Damaged (Inspect)' : 'Reported Lost';
      copy.updatedAt = REFERENCE_DATE;
    }

    const txnNum = this.state.nextTxnCounter++;
    const transaction: CirculationTransaction = {
      id: `tx-${txnNum}`,
      tenantId,
      refId: `TXN-2026-${txnNum}`,
      action: 'Returned',
      loanId: openLoan.loanId,
      bookTitle: openLoan.bookTitle,
      copyId: openLoan.copyId,
      memberId: openLoan.memberId,
      memberName: openLoan.memberName,
      date: REFERENCE_DATE,
      fineAmount: netFine,
      actorName,
      note: input.condition !== 'good' ? `Condition: ${input.condition}` : undefined,
    };

    this.state.transactions.unshift(transaction);
    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: waiver > 0 ? 'Return + Fine Adjustment' : 'Loan Returned',
      target: `${openLoan.loanId} · ${openLoan.copyId}`,
      outcome: 'Success',
      reason:
        waiver > 0
          ? `Fine ₹${calculatedFine} adjusted by -₹${waiver} (${input.waiverReason})`
          : `Condition: ${input.condition}; Fine: ₹${netFine}`,
    });
    this.save();

    return { ok: true, loan: this.enrichLoan(openLoan), transaction };
  }

  renewLoan(
    tenantId: string,
    copyIdOrLoanId: string,
    actorName: string,
    actorRole: UserRole
  ): { ok: true; loan: LoanRecord; transaction: CirculationTransaction } | { ok: false; error: string } {
    const key = copyIdOrLoanId.trim().toLowerCase();
    const loan = this.state.loans.find(
      (l) =>
        l.tenantId === tenantId &&
        l.status === 'open' &&
        (l.copyId.toLowerCase() === key || l.loanId.toLowerCase() === key)
    );
    if (!loan) {
      return { ok: false, error: `No active loan found for "${copyIdOrLoanId}".` };
    }
    const member = this.getMemberByIdentifier(tenantId, loan.memberId);
    if (!member || member.status !== 'active') {
      return { ok: false, error: `Renewal blocked: member ${loan.memberId} account is not active.` };
    }
    const policy = this.getPolicy(tenantId);
    if (loan.renewalsUsed >= policy.renewalLimit) {
      return { ok: false, error: `Renewal limit reached (${loan.renewalsUsed} of ${policy.renewalLimit} renewals used).` };
    }
    const overdueDays = diffDays(loan.dueDate, REFERENCE_DATE);
    if (overdueDays > 0) {
      return { ok: false, error: `Overdue loans (${overdueDays} days past due) cannot be renewed; record return instead.` };
    }

    loan.dueDate = addDays(loan.dueDate, policy.loanDurationDays);
    loan.renewalsUsed += 1;

    const txnNum = this.state.nextTxnCounter++;
    const transaction: CirculationTransaction = {
      id: `tx-${txnNum}`,
      tenantId,
      refId: `TXN-2026-${txnNum}`,
      action: 'Renewed',
      loanId: loan.loanId,
      bookTitle: loan.bookTitle,
      copyId: loan.copyId,
      memberId: loan.memberId,
      memberName: loan.memberName,
      date: REFERENCE_DATE,
      fineAmount: 0,
      actorName,
    };

    this.state.transactions.unshift(transaction);
    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: 'Loan Renewed',
      target: `${loan.loanId} · ${loan.copyId}`,
      outcome: 'Success',
      reason: `Extended to ${loan.dueDate} (${loan.renewalsUsed}/${policy.renewalLimit})`,
    });
    this.save();

    return { ok: true, loan: this.enrichLoan(loan), transaction };
  }

  adjustClosedLoanFine(
    tenantId: string,
    loanId: string,
    waiverAmount: number,
    reason: string,
    actorName: string,
    actorRole: UserRole
  ): { ok: true; loan: LoanRecord } | { ok: false; error: string } {
    const loan = this.state.loans.find((l) => l.tenantId === tenantId && l.loanId === loanId);
    if (!loan) return { ok: false, error: 'Loan record not found.' };
    if (!reason.trim()) return { ok: false, error: 'Adjustment reason is required.' };
    const cleanWaiver = Math.max(0, Math.min(loan.calculatedFine, waiverAmount));
    loan.waiverAmount = cleanWaiver;
    loan.waiverReason = reason.trim();
    loan.netFine = Math.max(0, loan.calculatedFine - cleanWaiver);

    this.appendAudit({
      tenantId,
      actor: actorName,
      actorRole,
      action: 'Fine Adjustment',
      target: loan.loanId,
      outcome: 'Success',
      reason: `Original ₹${loan.calculatedFine}, waived ₹${cleanWaiver}: ${reason.trim()}`,
    });
    this.save();
    return { ok: true, loan: this.enrichLoan(loan) };
  }

  getDashboardSummary(tenantId: string): DashboardSummary {
    const tenant = this.getTenantById(tenantId);
    const activeTitles = this.state.titles.filter((t) => t.tenantId === tenantId && t.status === 'active');
    const tenantCopies = this.state.copies.filter((c) => c.tenantId === tenantId && c.status !== 'withdrawn');
    const availableCopies = tenantCopies.filter((c) => c.status === 'available').length;
    const openLoans = this.state.loans
      .filter((l) => l.tenantId === tenantId && l.status === 'open')
      .map((l) => this.enrichLoan(l));

    const overdueLoans = openLoans
      .filter((l) => (l.overdueDays || 0) > 0)
      .sort((a, b) => (b.overdueDays || 0) - (a.overdueDays || 0));

    const totalAccruedFines = overdueLoans.reduce((sum, l) => sum + l.netFine, 0);
    const todayTxns = this.state.transactions.filter((tx) => tx.tenantId === tenantId && tx.date === REFERENCE_DATE);

    return {
      referenceDate: formatDisplayDate(REFERENCE_DATE),
      deskLabel: tenant?.deskLabel || 'Desk 01',
      totalTitles: activeTitles.length,
      totalCopies: tenantCopies.length,
      availableCopies,
      activeLoans: openLoans.length,
      overdueLoansCount: overdueLoans.length,
      totalAccruedFines,
      overdueLoans,
      todayStats: {
        issuedToday: todayTxns.filter((t) => t.action === 'Issued').length,
        returnedToday: todayTxns.filter((t) => t.action === 'Returned').length,
        renewedToday: todayTxns.filter((t) => t.action === 'Renewed').length,
        finesRecordedToday: todayTxns.reduce((sum, t) => sum + t.fineAmount, 0),
      },
    };
  }

  getReports(tenantId: string, startDate?: string, endDate?: string) {
    const start = startDate || '2026-01-01';
    const end = endDate || '2026-12-31';
    const txns = this.state.transactions.filter(
      (tx) => tx.tenantId === tenantId && tx.date >= start && tx.date <= end
    );
    const overdueLoans = this.getLoans(tenantId, { status: 'overdue' }).sort(
      (a, b) => (b.overdueDays || 0) - (a.overdueDays || 0)
    );
    return {
      startDate: start,
      endDate: end,
      issuesCount: txns.filter((t) => t.action === 'Issued').length,
      returnsCount: txns.filter((t) => t.action === 'Returned').length,
      finesCollected: txns.reduce((sum, t) => sum + t.fineAmount, 0),
      transactions: txns,
      overdueLoans,
    };
  }

  getAuditEvents(tenantId: string): AuditEvent[] {
    return this.state.auditEvents.filter((e) => e.tenantId === tenantId);
  }

  appendAudit(entry: Omit<AuditEvent, 'id' | 'timestamp'>): AuditEvent {
    const event: AuditEvent = {
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: `${formatDisplayDate(REFERENCE_DATE)} · ${new Date().toISOString().slice(11, 16)} UTC`,
      ...entry,
    };
    this.state.auditEvents.unshift(event);
    return event;
  }
}

export const store = new GranthaStore();
