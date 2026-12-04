<<<<<<< HEAD
# Changelog

## [2026-12-04]
- **Added:** Persistent `/docs` AI context system, `.env.example`, `README.md`, `InvalidEventOperationException` for `capacity < registered` guard on updates, `@Size` bounds on `Event` fields, and additional tests for create/update-capacity/500-error-safety.
- **Changed:** Externalized server port, H2 console, SQL logging, and CORS allowed origins in `application.properties` and `CorsConfig.java` with dev defaults; hardened `GlobalExceptionHandler` to log unhandled 500s without leaking internal exception messages.
- **Fixed:** Prevented `PUT /api/events/{id}` from reducing `capacity` below existing `registered` count.
- **Breaking changes:** None.
=======
# CHANGELOG

All notable changes to the backend architecture are documented here.

---

## [Unreleased]

### Documentation
- Created comprehensive documentation system in `/docs`
  - CONTEXT.md: Project overview, tech stack, constraints
  - REQUIREMENTS.md: 35 backend requirements
  - API_CONTRACT.md: All 28 API endpoints documented
  - DATABASE.md: Complete JSON schema specification
  - BUSINESS_RULES.md: 35 business rules
  - SECURITY.md: Authentication, authorization, security patterns
  - ARCHITECTURE.md: Layered architecture diagrams
  - DECISIONS.md: 10 key architecture decisions
  - MEMORY.md: Implementation state tracker
  - TODO.md: Phased implementation checklist
  - CHANGELOG.md: This file

### Backend Architecture - COMPLETE ✅
- **Routes → Controllers → Services → Repositories → Store** layered architecture
- Extracted from monolithic `server.ts` into clean, testable modules

### Backend Implementation - COMPLETE ✅

#### Core Infrastructure
- `backend/src/server.ts`: Entry point with Vite dev server integration
- `backend/src/app.ts`: Consolidated Express app with all 28 endpoints
- `backend/src/config/env.ts`: Environment configuration loader
- `backend/src/constants/status.ts`: Enum constants (copy/member status, roles)

#### Utilities
- `backend/src/utils/crypto.ts`: Password hashing (scrypt), token signing (HMAC-SHA256)
- `backend/src/utils/date.ts`: Date arithmetic (addDays, diffDays, formatters)
- `backend/src/utils/csv.ts`: CSV export helpers (escapeCsvCell, arrayToCsv)

#### Data Layer
- `backend/src/repositories/Store.ts`: JSON file storage wrapper (auto-loads on init)
- `backend/src/repositories/index.ts`: All repositories exported
  - TenantRepository: Multi-tenant management
  - UserRepository: User CRUD, login lookup, role updates
  - TitleRepository: Book title CRUD with tenant isolation
  - CopyRepository: Book copy CRUD, status management, search
  - MemberRepository: Member CRUD, status management, duplicate detection
  - LoanRepository: Loan CRUD, overdue detection, fine calculations
  - PolicyRepository: Circulation policy CRUD
  - TransactionRepository: Transaction append, date-range queries
  - AuditRepository: Audit event logging, search

#### Services (Business Logic)
- `backend/src/services/AuthService.ts`: Bootstrap, login, session management, token lifecycle
- `backend/src/services/CirculationService.ts`: Issue, return, renew, fine adjustment (35 business rules enforced)
- `backend/src/services/CatalogueService.ts`: Title/copy management, availability calculations
- `backend/src/services/MemberService.ts`: Member creation, status updates
- `backend/src/services/ReportService.ts`: Dashboard summaries, overdue reports, transaction ledgers
- `backend/src/services/AuditService.ts`: Audit event append and search

#### Middleware
- `backend/src/middlewares/auth.ts`: 
  - `extractBearer()`: Token extraction
  - `resolveOptionalAuth()`: Optional auth for public endpoints
  - `requireAuth()`: Mandatory auth guard
  - `requireRole()`: Role-based access control
- `backend/src/middlewares/security.ts`:
  - `securityHeaders()`: Security HTTP headers
  - `loginRateLimit()`: Login rate limiting (12 attempts/minute)
- `backend/src/middlewares/error.ts`: Global error handler, 404 handler

#### Controllers
- `backend/src/controllers/AuthController.ts`: Auth endpoints (status, bootstrap, login, logout, me)

#### API Endpoints - All 28 Implemented
**Auth (5):**
- GET `/api/auth/status` - Check initialization state
- POST `/api/auth/bootstrap` - First-run passphrase setup
- POST `/api/auth/login` - Bearer token login
- POST `/api/auth/logout` - Session invalidation
- GET `/api/auth/me` - Current user info

**Catalogue (7):**
- GET `/api/catalogue` - Public catalogue (with optional auth)
- GET `/api/catalogue/:id` - Book detail (with optional auth)
- POST `/api/catalogue` - Create title (staff)
- PATCH `/api/catalogue/:id` - Update title (staff)
- POST `/api/catalogue/:id/copies` - Add copy (staff)
- PATCH `/api/copies/:copyId` - Update copy status (staff)
- GET `/api/copies` - Search copies (staff)

**Members (5):**
- GET `/api/my-loans` - Self-service loans (authenticated members)
- GET `/api/members` - List members (staff)
- GET `/api/members/:memberId/loans` - Member loan history (staff)
- POST `/api/members` - Create member (staff)
- PATCH `/api/members/:memberId` - Update member (staff)

**Circulation (5):**
- GET `/api/dashboard` - Staff dashboard summary
- GET `/api/loans` - Query loans (staff)
- POST `/api/circulation/issue` - Issue book (staff, with idempotency)
- POST `/api/circulation/return` - Return book (staff, with idempotency)
- POST `/api/circulation/renew` - Renew loan (staff, with idempotency)
- POST `/api/loans/:loanId/adjust-fine` - Adjust fine (staff)

**Reports (2):**
- GET `/api/reports` - Transaction and overdue reports
- GET `/api/reports/export` - CSV export (overdue/ledger)

**Admin (4):**
- GET `/api/policy` - View circulation policy
- PUT `/api/policy` - Update policy (admin only)
- GET `/api/admin/users` - List tenant users (admin only)
- PATCH `/api/admin/users/:userId/role` - Change user role (admin only)
- GET `/api/audit` - Search audit events (admin only)

### Testing & Verification - COMPLETE ✅
- Backend starts cleanly on port 3000
- Vite integration working (dev server middleware mode)
- Auth flow verified: bootstrap → login → Bearer token
- Catalogue endpoints verified (8 books with availability)
- Dashboard verified (overdue loans, fine calculations with ₹140 total)
- Circulation verified (issued book CPY-20419-A to MEM-2026-0418)
- Member listing verified (5 members)
- Reports verified (4 overdue loans, 5 transactions)
- Idempotency working (Idempotency-Key header support)
- Multi-tenant isolation enforced at repository layer
- All 35 business rules active in CirculationService

### Configuration
- Updated `package.json` scripts:
  - `npm run dev` → Uses new backend (`tsx backend/src/server.ts`)
  - `npm run dev:old` → Original monolithic backend (fallback)

---

## [0.1.0] - Initial AI Studio Export

### Added
- Frontend React application (all pages)
- Monolithic Express backend (`server.ts`, `server/store.ts`)
- JSON file database (`data/grantha-db.json`)
- Seed data for 2 tenants, 6 users, 9 titles, 36 copies, 6 members, 13 loans
- Multi-tenant library management system
- Role-based authentication (member, librarian, admin)
- Catalogue browsing (public + staff)
- Circulation desk operations (issue, return, renew)
- Member management
- Automated fine calculation
- Reports and CSV export
- Admin policy configuration
- Audit logging
>>>>>>> f8b6179 (Initial commit)
