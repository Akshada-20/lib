<<<<<<< HEAD
# Project Context

- **Project Name:** Campus Events (`workshop-api` / `workshop-ui`)
- **Project Purpose:** Full-stack campus event management and seat booking application allowing users to browse campus events, create events, book seats, and delete events.
- **Target Users:** Campus students, event organizers, and workshop participants (unauthenticated public access in current scope).
- **Core Modules:**
  - `Event` domain model & JPA persistence (`com.workshop.workshop_api.model`, `repository`)
  - `EventService` business logic & seat-booking concurrency control (`service`)
  - `EventController` REST API (`controller`)
  - Centralized exception handling (`exception`)
  - CORS web configuration (`config`)
  - React + Vite frontend (`workshop-ui/`)
- **Technology Stack:**
  - **Backend:** Java 21, Spring Boot 4.2.0 (`spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `spring-boot-starter-validation`), H2 Database (`jdbc:h2:mem:eventsdb`), Maven Wrapper (`mvnw`).
  - **Frontend:** React 19, Vite 8, plain CSS (`workshop-ui`).
- **Backend Architecture:** Layered MVC (`Controller -> Service -> Repository -> H2 Database`) with `@RestControllerAdvice` global error handling.
- **Database:** H2 in-memory relational database (`eventsdb`), seeded via `src/main/resources/data.sql`.
- **Authentication Strategy:** None (no user accounts or login flow in current frontend or backend).
- **Authorization Strategy:** Public access to `/api/events/**`; browser access restricted by CORS (`http://localhost:5173` by default).
- **Important Integrations:** None (standalone REST API consumed by `workshop-ui`).
- **Current Implementation Status:** Core backend CRUD, seat booking, validation, global error handling, CORS, seed data, and React UI are implemented and under hardening/documentation.
- **Current Development Phase:** Backend architecture alignment, documentation, hardening, and test verification.
- **Important Constraints:**
  - No separate PRD or architecture diagram exists in the repository; existing `workshop-ui` and backend code/tests are the source of truth.
  - API base path must remain `/api/events` (required by `workshop-ui` and existing tests).
  - Error JSON shape must remain `{"error": "<message>"}` (expected by `workshop-ui` and existing tests).
=======
# GRANTHA LIBRARY MANAGEMENT SYSTEM — PROJECT CONTEXT

**Project Name:** Grantha Library System  
**Purpose:** Central academic library management system for catalogue inventory, member records, book circulation, overdue fines, operational reporting, and audit logs

**Target Users:**
- **Members** (students/faculty) — browse catalogue, view active loans, check due dates
- **Librarians** (staff) — circulation desk operations, member management, copy tracking
- **Administrators** — policy configuration, role assignment, audit monitoring

---

## CORE MODULES

### Authentication & Authorization
- Multi-tenant isolation (each library workspace has separate data)
- Role-based access control (member, librarian, admin)
- Session-based authentication with Bearer tokens
- Bootstrap passphrase initialization
- Audit logging for security events

### Catalogue Management
- Book titles with metadata (ISBN, author, category, publisher, shelf location)
- Physical copy tracking with individual copy IDs
- Copy status lifecycle (available, issued, damaged, under_repair, lost, withdrawn)
- Multi-tenant catalogue isolation

### Member Management
- Member registration with institutional IDs
- Status tracking (active, suspended, deactivated)
- Active loan count enforcement
- Pending fines tracking

### Circulation Desk
- Issue/return/renew operations
- Idempotency for critical transactions
- Automated fine calculation based on circulation policy
- Conditional return processing (good, damaged, lost)
- Overdue tracking

### Financial Management
- Daily fine rate configuration
- Grace period support
- Maximum fine cap enforcement
- Fine waiver capability for librarians/admins
- Ledger of all circulation transactions

### Reports & Analytics
- Dashboard summary (titles, copies, active loans, overdue, fines)
- Overdue loans report with member details
- Circulation ledger with transaction history
- CSV export for financial/audit purposes
- Date range filtering

### Audit Trail
- Comprehensive logging of all security and business events
- Actor, action, target, outcome tracking
- Searchable audit history

---

## TECHNOLOGY STACK

### Frontend (Existing — AI Studio Generated)
- React 19 with TypeScript
- Vite build system
- Tailwind CSS
- Lucide React icons
- Motion animations

### Backend (To Be Built)
- **Runtime:** Node.js 22+
- **Language:** TypeScript
- **Framework:** Express.js
- **Database:** JSON file-based storage (data/grantha-db.json) — existing pattern to maintain
- **Authentication:** HMAC-signed Bearer tokens with in-memory session store
- **Environment:** dotenv for configuration

---

## BACKEND ARCHITECTURE

### Layered Architecture
```
API Routes (HTTP)
    ↓
Controllers (request/response handling)
    ↓
Services (business logic)
    ↓
Repositories (data access)
    ↓
Store (JSON file persistence)
```

### Key Design Patterns
- **Repository Pattern** for data access abstraction
- **Service Layer** for business rule encapsulation
- **Middleware Chain** for authentication, authorization, validation
- **Idempotency** for critical circulation operations
- **Tenant Isolation** at data layer

---

## DATABASE APPROACH

**Decision:** Continue using JSON file-based storage (existing pattern)

**Rationale:**
- Matches existing frontend expectations
- Simple deployment without external dependencies
- Sufficient for academic library scale (hundreds of members, thousands of books)
- Atomic write operations with read-modify-write cycle
- Easy backup (single file)

**Structure:**
- Single `data/grantha-db.json` file
- In-memory load on startup
- Explicit save() calls after mutations
- Atomic writes with file locking consideration

---

## AUTHENTICATION STRATEGY

### Bootstrap Phase
- System starts uninitialized
- Admin sets workspace passphrase (minimum 6 characters)
- Passphrase hashed with scrypt + per-user salt
- All seed users receive same passphrase hash
- ENV override: `GRANTHA_ADMIN_PASSCODE` for quick dev setup

### Session Management
- Bearer token format: `{tokenId}.{hmac_signature}`
- In-memory session store (server restart invalidates)
- 30-minute idle timeout with activity refresh
- Constant-time signature verification

### Authorization
- Role-based endpoint protection via middleware
- Tenant-scoped data access enforcement
- Audit logging for denied access attempts

---

## IMPORTANT CONSTRAINTS

1. **Multi-Tenant Isolation:** Every query MUST filter by tenantId from authenticated session
2. **No PII Leakage:** Public catalogue endpoints expose no member information
3. **Immutable Transactions:** Circulation transactions are append-only audit trail
4. **Fine Calculation:** Server-side only, never trust client calculations
5. **Idempotency:** Issue/return/renew operations MUST support idempotency keys
6. **Rate Limiting:** Login attempts throttled per IP (12 attempts/minute)

---

## CURRENT IMPLEMENTATION STATUS

✅ **Completed:**
- Frontend UI (all pages designed and implemented)
- In-memory backend with full business logic (server.ts + store.ts)
- Seed data with 2 tenants, 6 users, 9 titles, 36 copies, 6 members, 13 loans
- Reference date: 2026-12-02 for overdue calculations

🔄 **Current Phase:**
- **Converting in-memory backend to production-ready layered architecture**

---

## CURRENT DEVELOPMENT PHASE

**Phase:** Backend Architecture Implementation

**Goal:** Transform the existing monolithic server.ts into a production-ready, modular backend with:
- Clear separation of concerns (routes, controllers, services, repositories)
- Maintainable code structure
- Testable components
- Comprehensive documentation
- Production-grade error handling and validation

**Next Steps:**
1. ✅ Create documentation structure
2. Extract business requirements from PRD
3. Document API contracts from existing server.ts
4. Design database schema (JSON structure)
5. Implement backend module by module
6. Write tests for critical paths
7. Deploy and verify frontend compatibility
>>>>>>> f8b6179 (Initial commit)
