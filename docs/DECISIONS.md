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
