<<<<<<< HEAD
# Architecture Decision Log

## DEC-001
- **Decision:** Keep the existing Spring Boot 4.2.0 / Java 21 / H2 / JPA backend structure (`com.workshop.workshop_api`) instead of scaffolding a separate Node.js backend.
- **Why:** A working Spring Boot backend and comprehensive test suite already exist in the repository and directly power `workshop-ui`.
- **Alternatives considered:** Rewriting the backend in Express/Node.js or restructuring packages.
- **Impact:** Preserves all working endpoints, tests, and Maven tooling while avoiding unnecessary churn.
- **Date:** 2026-12-04

## DEC-002
- **Decision:** Preserve `/api/events` routes (instead of `/api/v1/events`) and the `{"error": "<message>"}` error JSON shape.
- **Why:** Both `workshop-ui` (`App.jsx`, `EventForm.jsx`) and existing integration tests (`EventEndpointTests`, `EventErrorHandlingTests`) depend on `/api/events` and `$.error`.
- **Alternatives considered:** Versioning to `/api/v1/events` and switching to `{ success, message, code, errors }`.
- **Impact:** 100% compatibility with the existing frontend and test suite.
- **Date:** 2026-12-04

## DEC-003
- **Decision:** Do not introduce user authentication, roles, or multi-tenancy in this phase.
- **Why:** No PRD exists and `workshop-ui` has no login/registration/user concepts; inventing auth would break existing public endpoints and violate minimum-scope rules.
- **Alternatives considered:** Adding Spring Security + JWT auth unprompted.
- **Impact:** All `/api/events` endpoints remain public; browser origin access is controlled via CORS.
- **Date:** 2026-12-04

## DEC-004
- **Decision:** Keep `EventService.bookSeat` `synchronized` without wrapping it in a proxy `@Transactional` annotation.
- **Why:** Wrapping a `synchronized` method with Spring AOP `@Transactional` opens/commits the transaction outside the JVM monitor lock, causing race conditions under concurrency; `SimpleJpaRepository.save` executes transactionally inside the lock and passes the 8-thread concurrency test.
- **Alternatives considered:** Optimistic locking (`@Version`) or pessimistic DB write lock (`SELECT ... FOR UPDATE`).
- **Impact:** Safe single-instance concurrency for H2; if horizontally scaled across multiple instances in the future, replace with a DB conditional update or pessimistic lock.
- **Date:** 2026-12-04

## DEC-005
- **Decision:** Externalize `server.port`, H2 console / SQL logging flags, and `app.cors.allowed-origins` with existing local dev defaults.
- **Why:** Allows production deployments to disable H2 console / SQL logging and configure allowed origins via environment variables without breaking local dev or `CorsConfigTests`.
- **Alternatives considered:** Hardcoding configuration values.
- **Impact:** Clean separation between dev defaults and production environment overrides.
- **Date:** 2026-12-04
=======
# ARCHITECTURE DECISION LOG

---

**DEC-001**  
Decision: Continue JSON file storage rather than migrate to SQLite/PostgreSQL  
Why: The existing server.ts uses JSON file storage and the system is working. Database migration would require schema design, migration scripts, and ORM setup without clear benefit for academic library scale. JSON file is simple, requires no external infrastructure, and is easy to backup.  
Alternatives Considered: SQLite (better queries but adds native module dep), PostgreSQL (overengineered for scale)  
Impact: Persist `data/grantha-db.json` as single source of truth; in-memory read-modify-write pattern  
Date: 2026-12-04

---

**DEC-002**  
Decision: Keep existing HMAC-signed Bearer token authentication  
Why: The token signing pattern (tokenId + HMAC-SHA256 signature) is secure and already implemented. Session storage in memory means zero DB overhead for session lookups. The 30-min idle timeout is appropriate for library staff.  
Alternatives Considered: JWT (adds payload verification complexity, harder to revoke), Cookie-sessions (CORS complications)  
Impact: SESSION_SECRET must be stable per deployment; server restart invalidates all sessions  
Date: 2026-12-04

---

**DEC-003**  
Decision: Use scrypt for password hashing (not bcrypt)  
Why: Node.js built-in `crypto.scryptSync` removes dependency on bcrypt native bindings. scrypt is memory-hard (better against GPU attacks). Already implemented in existing code.  
Alternatives Considered: bcrypt (native module required), argon2 (external dependency)  
Impact: `passwordSalt` and `passwordHash` stored per user; timing-safe comparison via `crypto.timingSafeEqual`  
Date: 2026-12-04

---

**DEC-004**  
Decision: Layered architecture (routes → controllers → services → repositories)  
Why: Monolithic server.ts is 700+ lines mixing HTTP concerns, business logic, and data access. Layered architecture makes each layer testable in isolation, makes business rules explicit and auditable, and makes the codebase maintainable.  
Alternatives Considered: Keeping monolithic (doesn't scale), Event-sourcing (overkill for this scale)  
Impact: Code moves to `backend/src/` with clear module boundaries  
Date: 2026-12-04

---

**DEC-005**  
Decision: Use TypeScript in backend with esbuild compilation  
Why: Frontend is already TypeScript. Sharing types from `src/types.ts` avoids duplication. TypeScript is already in devDependencies. esbuild is fast.  
Alternatives Considered: JavaScript-only (loses type safety), Separate type package (unnecessary complexity)  
Impact: Backend TypeScript imports shared types from `src/types.ts`  
Date: 2026-12-04

---

**DEC-006**  
Decision: Keep in-memory idempotency store (not database-backed)  
Why: Idempotency for issue/return/renew is a safety net for duplicate button clicks. Server-restart clearing of idempotency keys is acceptable for circulation operations — a re-submitted operation will simply get a fresh response. Keys expire naturally due to server restarts.  
Alternatives Considered: Redis (adds infrastructure), DB table (adds migration complexity)  
Impact: Duplicate protection within a single server session  
Date: 2026-12-04

---

**DEC-007**  
Decision: Keep reference date REFERENCE_DATE = '2026-12-02' in store  
Why: Seed data is built around this reference date for realistic overdue calculation demos. Changing it would invalidate all seed loan data.  
Alternatives Considered: Use `Date.now()` (makes overdue calculations depend on real time, breaking demo data)  
Impact: Fine calculations in test/dev environment use 2026-12-02 as "today"  
Date: 2026-12-04

---

**DEC-008**  
Decision: Maintain multi-tenant isolation at the repository layer  
Why: All queries must filter by `tenantId` derived from the authenticated session, never from client input. This prevents data leakage between library tenants.  
Alternatives Considered: Row-level security (SQL feature, not applicable here), Separate JSON files per tenant (more filesystem ops, harder atomic consistency)  
Impact: Every repository method MUST receive and enforce tenantId  
Date: 2026-12-04

---

**DEC-009**  
Decision: Validation using manual checks in middleware/validators rather than introducing Zod/Joi  
Why: The codebase already uses manual validation. Introducing a schema validation library adds a dependency and migration cost with minimal benefit for this codebase size.  
Alternatives Considered: Zod (clean but new dep), Joi (older style), express-validator (middleware-focused)  
Impact: Validation logic lives in `backend/src/validators/`  
Date: 2026-12-04

---

**DEC-010**  
Decision: Keep the current password bootstrap architecture (all users share one workspace passphrase)  
Why: This is documented system behavior in existing code. Existing frontend setup flow depends on this. Changing to individual passwords would require a UI overhaul.  
Alternatives Considered: Per-user passwords set at enrollment (better security but requires UI changes)  
Impact: `store.bootstrapPassphrase()` applies one passphrase to all users; can be overridden with ENV var  
Date: 2026-12-04
>>>>>>> f8b6179 (Initial commit)
