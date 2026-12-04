<<<<<<< HEAD
# TODO

[x] Inspect existing backend, frontend, and test suite
[x] Establish `/docs` persistent AI context system
[x] Core `Event` model, validation annotations, and `EventRepository`
[x] `EventService` CRUD, capacity invariant guard, and synchronized seat booking
[x] `EventController` REST endpoints (`/api/events/**`)
[x] `GlobalExceptionHandler` consistent `{"error": "..."}` responses & safe 500 logging
[x] `CorsConfig` with configurable allowed origins
[x] Integration, validation, concurrency, and CORS test suite
[x] `.env.example` and `README.md`
[ ] Persistent database migration (e.g., PostgreSQL + Flyway) when moving beyond H2 in-memory demo
=======
# IMPLEMENTATION TODO

## Phase 1: Backend Architecture Setup ✅

- [x] Create backend folder structure (src/routes, controllers, services, repositories, middlewares, validators, utils)
- [x] Extract types from src/types.ts into backend/src/types (share via import)
- [x] Create shared utilities (password hashing, date helpers, token signing)
- [x] Create configuration loader (env vars)
- [x] Set up store wrapper/repository base class

## Phase 2: Core Services Implementation ✅

- [x] Authentication service (bootstrap, login, logout, session management)
- [x] User service (find user, verify credential, update role)
- [x] Catalogue service (titles CRUD, copies CRUD, availability calc)
- [x] Member service (members CRUD, status management)
- [x] Circulation service (issue, return, renew, fine calc)
- [x] Policy service (get policy, update policy)
- [x] Audit service (append audit event, search events)
- [x] Report service (dashboard summary, overdue report, ledger, CSV export)

## Phase 3: Repositories Implementation ✅

- [x] Tenant repository
- [x] User repository
- [x] Title repository
- [x] Copy repository
- [x] Member repository
- [x] Loan repository
- [x] Transaction repository
- [x] Audit repository

## Phase 4: Middleware & Validators ✅

- [x] Authentication middleware (requireAuth)
- [x] Authorization middleware (requireRole)
- [x] Optional auth resolver
- [x] Validation middleware factory
- [x] Error handling middleware
- [x] Security headers middleware
- [x] Login rate limiting middleware

## Phase 5: Controllers & Routes ✅

- [x] Auth controller (status, bootstrap, login, logout, me)
- [x] Catalogue routes (public + staff)
- [x] Member management routes
- [x] Circulation routes (issue, return, renew, adjust-fine)
- [x] Reports routes (summary, export)
- [x] Admin routes (users, policy, audit)

## Phase 6: Integration & Testing ✅

- [x] Server entry point (backend/src/server.ts with Vite integration)
- [x] package.json scripts updated
- [x] Backend starts cleanly
- [x] Auth status endpoint verified
- [x] Bootstrap + login flow verified (Bearer token)
- [x] Catalogue endpoint verified (8 books, with availability)
- [x] Dashboard endpoint verified (overdue loans, fine calculations)
- [x] Circulation issue verified (idempotency working)
- [x] Members endpoint verified
- [x] Reports endpoint verified

## Phase 7: Documentation & Cleanup

- [x] MEMORY.md updated
- [x] TODO.md updated
- [ ] CHANGELOG.md updated
- [ ] README.md updated with new architecture
- [ ] Optional: Remove/archive old server.ts

## Remaining Optional Work

- Full return/renew/adjust-fine integration tests
- Policy update integration test  
- Admin user role change test
- CSV export endpoint test
- Frontend UI compatibility walkthrough (all 10 pages)
>>>>>>> f8b6179 (Initial commit)
