<<<<<<< HEAD
# Database Design

- **Database Engine:** H2 in-memory relational database (`jdbc:h2:mem:eventsdb`) for local/dev; configurable via `SPRING_DATASOURCE_URL` for persistent SQL databases in production.
- **ORM:** Spring Data JPA / Hibernate (`EventRepository extends JpaRepository<Event, Long>`).
- **Seed Data:** `src/main/resources/data.sql` (`spring.jpa.defer-datasource-initialization=true`) inserts 6 initial campus events on startup.

## Entities

### `EVENT` (`com.workshop.workshop_api.model.Event`)

| Field | Java Type | SQL / Column Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `Long` | Primary key, auto-generated (`IDENTITY`) | Surrogate key |
| `title` | `String` | `NOT NULL`, max length 200 | Event title |
| `venue` | `String` | `NOT NULL`, max length 200 | Event location |
| `category` | `String` | `NOT NULL`, max length 50 | e.g., `Tech`, `Cultural`, `Sports`, `Career`, `Club` |
| `capacity` | `int` | `NOT NULL`, `>= 1` | Total seats available |
| `registered` | `int` | `NOT NULL`, `>= 0`, `<= capacity` | Current booked seat count |

## Relationships

- Single-entity domain (`Event` only); no foreign keys or join tables required.

## Indexes & Constraints

- Primary key index on `EVENT.ID`.
- No additional secondary indexes needed at current dataset size (`findAll` returns all events for the grid).

## Important Queries

- `findAll()` — fetches all events for the campus events grid.
- `findById(id)` — fetches a single event for detail retrieval, update, delete, and seat booking.

## Deletion & Audit Strategy

- **Deletion:** Hard delete (`eventRepository.delete(existing)`), matching `DELETE /api/events/{id}` (`204 No Content`) and frontend state removal.
- **Audit:** Standard application logging; no audit columns (`createdAt`/`updatedAt`) added because neither PRD nor frontend requires them.
=======
# DATABASE SCHEMA

Storage: JSON file at `data/grantha-db.json`  
Persistence: In-memory read-modify-write with explicit `store.save()` after mutations  
Atomic Ops: Single file write per save (consider file locking in production)

---

## DatabaseState Type

```typescript
interface DatabaseState {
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
```

---

## Entity: Tenant

```typescript
{
  id: string;              // e.g. 'tnt-grantha-central'
  name: string;            // 'Grantha Central Academic Library'
  shortName: string;       // 'Grantha Central'
  code: string;            // 'CENTRAL'
  deskLabel: string;       // 'Desk 01'
  timezone: string;        // 'Asia/Kolkata'
  status: 'active' | 'suspended';
}
```

**Indexes:** id (unique)  
**Relationships:** One tenant → many users, titles, copies, members, loans  
**Access Pattern:** Filtered by tenantId in every query

---

## Entity: StoredUser

```typescript
{
  id: string;                      // e.g. 'usr-meera'
  tenantId: string;                // FK to Tenant
  identifier: string;              // Email or institutional ID (login username)
  email: string;
  name: string;                    // Full name
  initials: string;                // 'MI'
  title: string;                   // 'Head Librarian'
  role: 'librarian' | 'member' | 'admin';
  memberId?: string;               // If role=member, links to MemberRecord
  status: 'active' | 'suspended' | 'disabled';
  passwordSalt?: string;           // Hex-encoded salt
  passwordHash?: string;           // Hex-encoded scrypt hash
}
```

**Indexes:** id (unique), (tenantId, identifier, role) for login  
**Relationships:** User belongsTo Tenant; User may reference MemberRecord via memberId

---

## Entity: BookTitle

```typescript
{
  id: string;                     // e.g. 'ttl-clean-arch'
  tenantId: string;               // FK to Tenant
  catalogueId: string;            // Library catalogue number (e.g. 'CAT-CS-0194')
  title: string;
  author: string;
  category: string;               // 'Computer Science', 'Engineering', etc
  isbn13: string;                 // '978-0134494166'
  publisher: string;
  publicationYear: number;
  shelfLocation: string;          // 'Rack CS-04'
  description: string;
  status: 'active' | 'withdrawn';
  createdAt: string;              // ISO date 'YYYY-MM-DD'
}
```

**Indexes:** id (unique), tenantId for filtering  
**Relationships:** One title → many copies  
**Access Pattern:** Catalogue search by title/author/category within tenantId

---

## Entity: BookCopy

```typescript
{
  id: string;                     // e.g. 'cpy-20419-a'
  tenantId: string;               // FK to Tenant
  titleId: string;                // FK to BookTitle
  copyId: string;                 // Physical label (e.g. 'CPY-20419-A')
  rackShelf: string;              // 'Rack CS-04 · Shelf 2'
  condition: string;              // 'Good', 'Binding repair', etc
  status: 'available' | 'issued' | 'damaged' | 'under_repair' | 'lost' | 'withdrawn';
  updatedAt: string;              // ISO date
}
```

**Indexes:** id (unique), copyId for search, titleId for joins, status for availability query  
**Relationships:** Copy belongsTo BookTitle  
**Access Pattern:** Find available copies for a title; find copy by copyId

---

## Entity: MemberRecord

```typescript
{
  id: string;                     // e.g. 'mem-0418'
  tenantId: string;               // FK to Tenant
  memberId: string;               // Institutional ID (e.g. 'MEM-2026-0418')
  name: string;
  department: string;             // 'B.Tech CSE · Sem 6'
  email: string;
  status: 'active' | 'suspended' | 'deactivated';
  activeLoanCount: number;        // Current # of open loans
  maxActiveLoans: number;         // Policy limit (usually 4)
  pendingFines: number;           // Accrued unpaid fines (INR)
  createdAt: string;              // ISO date
}
```

**Indexes:** id (unique), memberId (lookup), tenantId  
**Relationships:** Member belongsTo Tenant; Member has many LoanRecords  
**Access Pattern:** Search by name/memberId; check activeLoanCount before issue

---

## Entity: LoanRecord

```typescript
{
  id: string;                      // e.g. 'ln-8812'
  tenantId: string;                // FK to Tenant
  loanId: string;                  // Display ID (e.g. 'LN-8812')
  memberId: string;                // FK to MemberRecord
  memberName: string;              // Denormalized for reporting
  titleId: string;                 // FK to BookTitle
  bookTitle: string;               // Denormalized
  copyId: string;                  // Physical copy barcode
  issueDate: string;               // ISO date
  dueDate: string;                 // ISO date
  returnDate: string | null;       // ISO date or null
  status: 'open' | 'returned';
  renewalsUsed: number;
  appliedPolicyVersion: string;    // Policy version at issue time
  appliedDailyFineRate: number;    // INR
  appliedGraceDays: number;
  appliedMaxFineCap: number;       // INR
  calculatedFine: number;          // Current accrued fine (INR)
  waiverAmount: number;            // Fine reduction (INR)
  waiverReason?: string;
  netFine: number;                 // calculatedFine - waiverAmount
  returnCondition?: 'good' | 'damaged' | 'lost';
  overdueDays?: number;            // For convenience in reports
}
```

**Indexes:** id (unique), loanId for lookup, memberId for member history, copyId for copy history, status for open/overdue queries  
**Relationships:** Loan belongsTo Member, BookTitle, BookCopy  
**Access Pattern:** Get open loans; get overdue loans (status='open' && dueDate < today); member history

---

## Entity: CirculationPolicy

```typescript
{
  tenantId: string;                // Key in policies map
  version: string;                 // 'v2.1'
  loanDurationDays: number;        // 14
  maxActiveLoans: number;          // 4
  renewalLimit: number;            // 2
  dailyFineRate: number;           // 5 INR/day
  gracePeriodDays: number;         // 0 (charge from day 1 overdue)
  maxFineCap: number;              // 500 INR
  effectiveDate: string;           // ISO date
  updatedBy: string;               // Actor name
  updatedAt: string;               // Formatted timestamp
}
```

**Storage:** Keyed by tenantId in `policies: Record<string, CirculationPolicy>`  
**Relationships:** One policy per tenant (current active policy)  
**Access Pattern:** Load by tenantId for circulation operations

---

## Entity: CirculationTransaction

```typescript
{
  id: string;                      // e.g. 'tx-9041'
  tenantId: string;                // FK to Tenant
  refId: string;                   // TXN-2026-9041
  action: 'Issued' | 'Returned' | 'Renewed' | 'Fine Adjusted';
  loanId: string;                  // FK to LoanRecord
  bookTitle: string;               // Denormalized
  copyId: string;
  memberId: string;
  memberName: string;
  date: string;                    // ISO date
  fineAmount: number;              // INR charged/waived
  actorName: string;               // Staff who performed action
  note?: string;
}
```

**Indexes:** id (unique), tenantId, date for reports  
**Relationships:** Transaction references LoanRecord  
**Access Pattern:** Circulation ledger report (time-ordered list)

---

## Entity: AuditEvent

```typescript
{
  id: string;                      // e.g. 'aud-01'
  tenantId: string;                // FK to Tenant
  timestamp: string;               // Formatted '02 Dec 2026 · 10:14'
  actor: string;                   // User name
  actorRole: 'librarian' | 'member' | 'admin' | 'system';
  action: string;                  // 'Login Failed', 'Member Suspended', 'Policy Updated', etc
  target: string;                  // Resource identifier (e.g. 'MEM-2025-1104')
  outcome: 'Success' | 'Denied' | 'Failed';
  reason?: string;                 // Additional context
}
```

**Indexes:** id (unique), tenantId, timestamp  
**Relationships:** None (append-only log)  
**Access Pattern:** Admin audit log with text search

---

## Counters

- **nextTxnCounter**: Auto-increment for TXN-YYYY-{counter}
- **nextLoanCounter**: Auto-increment for LN-{counter}

---

## Important Queries

### Available Copies for a Title
```
copies.filter(c => c.tenantId === tid && c.titleId === titleId && c.status === 'available')
```

### Open Loans for a Member
```
loans.filter(l => l.tenantId === tid && l.memberId === mid && l.status === 'open')
```

### Overdue Loans
```
loans.filter(l => l.tenantId === tid && l.status === 'open' && l.dueDate < REFERENCE_DATE)
```

### Circulation Transactions in Date Range
```
transactions.filter(t => t.tenantId === tid && t.date >= start && t.date <= end)
```

---

## Soft Delete Strategy

**Titles:** `status: 'withdrawn'` (soft delete; not shown in public catalogue)  
**Copies:** `status: 'withdrawn'` (physically removed from circulation)  
**Members:** `status: 'deactivated'` (can no longer borrow; history preserved)  
**Users:** `status: 'disabled'` (login blocked; audit trail preserved)

**Rationale:** Preserves referential integrity for historical loans/transactions. Audit trail remains complete.
>>>>>>> f8b6179 (Initial commit)
