<<<<<<< HEAD
# Architecture

## System Overview

- **Frontend:** React 19 + Vite SPA (`workshop-ui/`) running on `http://localhost:5173` calling `http://localhost:8080/api/events`.
- **Backend:** Spring Boot 4.2.0 (Java 21) monolith listening on port `8080` (configurable via `SERVER_PORT`).
- **API Layer:** `CorsConfig` (CORS filter for `/api/**`) -> `EventController` (`@RestController` at `/api/events`) + `GlobalExceptionHandler` (`@RestControllerAdvice`).
- **Business Logic:** `EventService` (`@Service`) handling event lifecycle, invariants, and synchronized seat booking.
- **Database:** `EventRepository` (`JpaRepository<Event, Long>`) -> Hibernate ORM -> H2 in-memory database (`jdbc:h2:mem:eventsdb`), seeded by `data.sql`.
- **Authentication / External Services / Storage / Caching / Queues:** None required by current scope.

## Request Data Flow

```text
Frontend (workshop-ui)
   ↓ HTTP/JSON (CORS validated)
EventController (/api/events)
   ↓ Jakarta Bean Validation (@Valid)
EventService (Business rules & synchronized booking)
   ↓ Spring Data JPA
EventRepository
   ↓ Hibernate / JDBC
H2 Database (EVENT table)
```

## Error Flow

```text
Controller / Service / Validation throws exception
   ↓
GlobalExceptionHandler (@RestControllerAdvice)
   ↓
Normalized JSON response: { "error": "<message>" }
```
=======
# SYSTEM ARCHITECTURE

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│  - Vite + TypeScript + Tailwind                             │
│  - Public Catalogue                                          │
│  - Staff Dashboard, Circulation Desk                         │
│  - Member Management, Admin Settings                         │
└──────────────────┬──────────────────────────────────────────┘
                   │ HTTP/JSON (REST API)
                   │ Bearer Token Auth
┌──────────────────▼──────────────────────────────────────────┐
│                     Backend (Node.js + Express)              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │                   API Routes Layer                      │ │
│  │  - /api/auth/*          Authentication endpoints       │ │
│  │  - /api/catalogue/*     Public & staff catalogue       │ │
│  │  - /api/members/*       Member management              │ │
│  │  - /api/circulation/*   Issue/return/renew            │ │
│  │  - /api/reports/*       Dashboard + CSV export         │ │
│  │  - /api/admin/*         Policy + user role mgmt       │ │
│  └────────────────┬───────────────────────────────────────┘ │
│                   │                                          │
│  ┌────────────────▼───────────────────────────────────────┐ │
│  │                 Middleware Layer                        │ │
│  │  - Authentication (Bearer token verification)          │ │
│  │  - Authorization (role-based access control)           │ │
│  │  - Validation (request body/query validation)          │ │
│  │  - Error handling (unified error responses)            │ │
│  │  - Security headers                                     │ │
│  └────────────────┬───────────────────────────────────────┘ │
│                   │                                          │
│  ┌────────────────▼───────────────────────────────────────┐ │
│  │                   Controllers                           │ │
│  │  Handle HTTP request/response cycle                    │ │
│  │  Delegate to services, return JSON                     │ │
│  └────────────────┬───────────────────────────────────────┘ │
│                   │                                          │
│  ┌────────────────▼───────────────────────────────────────┐ │
│  │                 Business Logic Layer (Services)         │ │
│  │  - AuthService                                          │ │
│  │  - CatalogueService                                     │ │
│  │  - MemberService                                        │ │
│  │  - CirculationService (issue/return/renew)            │ │
│  │  - ReportService                                        │ │
│  │  - AuditService                                         │ │
│  │                                                          │ │
│  │  Business rules enforcement, fine calculation           │ │
│  └────────────────┬───────────────────────────────────────┘ │
│                   │                                          │
│  ┌────────────────▼───────────────────────────────────────┐ │
│  │                 Data Access Layer (Repositories)        │ │
│  │  - TenantRepository                                     │ │
│  │  - UserRepository                                       │ │
│  │  - TitleRepository                                      │ │
│  │  - CopyRepository                                       │ │
│  │  - MemberRepository                                     │ │
│  │  - LoanRepository                                       │ │
│  │  - TransactionRepository                                │ │
│  │  - AuditRepository                                      │ │
│  │                                                          │ │
│  │  CRUD operations, tenant-scoped queries                 │ │
│  └────────────────┬───────────────────────────────────────┘ │
│                   │                                          │
│  ┌────────────────▼───────────────────────────────────────┐ │
│  │                      Store Layer                        │ │
│  │  In-memory database state                               │ │
│  │  Load from / save to JSON file                          │ │
│  │  Atomic read-modify-write                               │ │
│  └────────────────┬───────────────────────────────────────┘ │
└───────────────────┼──────────────────────────────────────────┘
                    │
         ┌──────────▼──────────┐
         │ data/grantha-db.json │
         │  (Persistent Storage) │
         └──────────────────────┘
```

---

## Layer Responsibilities

### 1. API Routes
- Define HTTP endpoints and methods
- Map endpoints to controller methods
- Apply middleware chains (auth, validation)
- **No business logic**

### 2. Middleware
- **Authentication:** Verify Bearer tokens, resolve sessions
- **Authorization:** Check role permissions
- **Validation:** Validate request bodies/query params
- **Error Handling:** Catch exceptions, format error responses
- **Security:** Set security headers, rate limiting

### 3. Controllers
- Receive HTTP request
- Extract request parameters
- Call service layer
- Format response (JSON)
- Set HTTP status codes
- **No business logic**

### 4. Services (Business Logic)
- Implement business rules (see BUSINESS_RULES.md)
- Coordinate multiple repository calls
- Calculate fines, validate constraints
- Create audit events
- **Tenant-scoped operations**

### 5. Repositories (Data Access)
- CRUD operations on JSON data
- Filter by tenantId
- Find/search operations
- Relationship joins (e.g., title + copies)
- **No business logic**

### 6. Store (Persistence)
- Load JSON file into memory on startup
- Provide in-memory read access
- Save modified state back to file
- Atomic write operations

---

## Key Data Flows

### 1. Issue Book Flow

```
Frontend (POST /api/circulation/issue)
    ↓
Controller extracts memberId, copyId
    ↓
CirculationService.issueCopy(tenantId, memberId, copyId)
    ├─→ MemberRepository.getMember(tenantId, memberId)
    │   • Check member status = 'active'
    │   • Check activeLoanCount < maxActiveLoans
    ├─→ CopyRepository.getCopy(tenantId, copyId)
    │   • Check copy status = 'available'
    ├─→ PolicyRepository.getPolicy(tenantId)
    │   • Get current policy (loan duration, etc)
    ├─→ LoanRepository.createLoan(...)
    │   • Generate loanId
    │   • Calculate dueDate
    │   • Store applied policy version
    ├─→ CopyRepository.updateCopyStatus(copyId, 'issued')
    ├─→ MemberRepository.incrementActiveLoanCount(memberId)
    ├─→ TransactionRepository.recordTransaction('Issued', ...)
    ├─→ AuditService.logEvent('Book Issued', ...)
    └─→ Store.save()
    ↓
Controller returns 201 { loan, transaction }
```

### 2. Return Book with Fine Flow

```
Frontend (POST /api/circulation/return)
    ↓
Controller extracts copyIdOrLoanId, condition, waiverAmount
    ↓
CirculationService.returnCopy(...)
    ├─→ LoanRepository.findOpenLoanByCopyOrLoanId(...)
    ├─→ Calculate fine based on overdue days + applied policy
    ├─→ Apply waiver (waiverAmount)
    ├─→ LoanRepository.updateLoan(returnDate, netFine, returnCondition)
    ├─→ CopyRepository.updateCopyStatus(copyId, 'available' or 'damaged' or 'lost')
    ├─→ MemberRepository.decrementActiveLoanCount(memberId)
    ├─→ MemberRepository.addPendingFines(memberId, netFine)
    ├─→ TransactionRepository.recordTransaction('Returned', fineAmount)
    ├─→ AuditService.logEvent('Book Returned', ...)
    └─→ Store.save()
    ↓
Controller returns 200 { loan, transaction }
```

### 3. Authentication Flow

```
Frontend (POST /api/auth/login)
    ↓
Controller extracts identifier, password, role, tenantId
    ↓
AuthService.login(...)
    ├─→ UserRepository.findUserForLogin(tenantId, identifier, role)
    ├─→ Verify password hash using scrypt
    ├─→ Create session in memory (tokenId, userId, tenantId, expiresAt)
    ├─→ Sign token (tokenId + HMAC-SHA256)
    ├─→ AuditService.logEvent('Login Succeeded', ...)
    └─→ Store.save() (audit only)
    ↓
Controller returns { token, user, tenant }
```

---

## Multi-Tenant Isolation

Every API request (except public endpoints) is scoped to the authenticated user's tenant:

1. Frontend sends Bearer token
2. Middleware verifies token → resolves session → loads user + tenant
3. `req.auth.tenant.id` is attached to request
4. All service/repository calls receive `tenantId` as first parameter
5. All queries filter by `tenantId`

**Cross-tenant access is impossible** because tenantId comes from the authenticated session, never from client input.

---

## Session Management

```
In-Memory Session Store (Map<tokenId, SessionRecord>)
    ↓
SessionRecord = {
  tokenId: string,
  userId: string,
  tenantId: string,
  role: UserRole,
  expiresAt: number  // timestamp
}

Token Format: {tokenId}.{hmac_signature}
Signature: HMAC-SHA256(tokenId, SESSION_SECRET)
```

**Characteristics:**
- 30-minute sliding expiry (each request refreshes)
- Server restart invalidates all sessions
- No DB overhead for session lookups
- Constant-time signature verification

---

## Error Handling Strategy

### Error Types

1. **Validation Errors (400)** — invalid input, missing required fields
2. **Authentication Errors (401)** — missing/invalid token
3. **Authorization Errors (403)** — role not permitted
4. **Not Found Errors (404)** — resource doesn't exist
5. **Conflict Errors (409)** — duplicate record
6. **Rate Limit Errors (429)** — too many requests
7. **Server Errors (500)** — unexpected exceptions

### Error Response Format

```json
{
  "error": "Human-readable error message"
}
```

### Error Middleware

Catches all thrown errors from controllers/services and formats them as JSON.  
Never exposes stack traces or internal paths in production.

---

## Deployment Architecture

```
┌────────────────────────┐
│   Nginx / Load Balancer │
│   (HTTPS termination)   │
└───────────┬────────────┘
            │
┌───────────▼────────────┐
│   Node.js Process      │
│   (Express Server)     │
│   Port 3000            │
└───────────┬────────────┘
            │
┌───────────▼────────────┐
│  data/grantha-db.json  │
│  (File System)         │
└────────────────────────┘
```

**Production Considerations:**
- Use PM2 or systemd for process management
- Enable file system backup/rotation for grantha-db.json
- Set SESSION_SECRET as stable env var (not regenerated on restart)
- Enable HTTPS-only
- Add Helmet.js for security headers
- Configure CORS to allow only known frontend origin
- Set up log aggregation (Winston + centralized logging)

---

## Testing Strategy

### Unit Tests
- Services (business logic)
- Repositories (data access)
- Utilities (password hashing, date helpers, token signing)

### Integration Tests
- API endpoints with real HTTP requests
- Multi-tenant isolation verification
- Authentication/authorization flows
- Circulation operations end-to-end

### Critical Path Tests
- Issue book
- Return book with fine calculation
- Renew loan
- Member suspension enforcement
- Policy changes
- Fine adjustments

**Test Framework:** Jest or Vitest  
**Test Data:** Separate test database file (data/grantha-db.test.json)
>>>>>>> f8b6179 (Initial commit)
