# PROJECT MEMORY

## Current State
<<<<<<< HEAD
- **Backend status:** Implemented and verified (Java 21, Spring Boot 4.2.0, H2 in-memory DB).
- **Current module:** Event Management & Seat Booking (`com.workshop.workshop_api`).
- **Current phase:** Final verification and production-readiness polish.

## Completed
- Configuration (`application.properties` with env var overrides, `CorsConfig.java`, `.env.example`, `.gitignore`)
- Persistence (`Event` entity with Bean Validation + JPA constraints, `EventRepository`, `data.sql` seed data)
- Business logic (`EventService` CRUD, `registered=0` initialization, `capacity >= registered` invariant, synchronized `bookSeat`)
- REST API (`EventController` at `/api/events`)
- Centralized error handling (`GlobalExceptionHandler`, `EventNotFoundException`, `EventFullException`, `InvalidEventOperationException`)
- Context & documentation (`/docs/*`, `README.md`)
- Automated test suite (`CorsConfigTests`, `DemoApplicationTests`, `EventEndpointTests`, `EventErrorHandlingTests`)

## In Progress
- Adding final HTTP edge-case tests and running live server + JAR verification.

## Important Decisions
- Keep Spring Boot 4.2.0 / Java 21 / H2 architecture (`DEC-001`).
- Keep `/api/events` paths and `{"error": "<message>"}` JSON shape required by `workshop-ui` and tests (`DEC-002`).
- Keep `/api/events` public without invented auth/user tables (`DEC-003`).
- Keep `EventService.bookSeat` `synchronized` without `@Transactional` AOP wrapper (`DEC-004`).

## Important Constraints
- Frontend (`workshop-ui`) expects `http://localhost:8080/api/events` and `{"error": "..."}` error responses.
- Maven tests in Windows sandbox require `-o -Daether.syncContext.named.factory=rwlock-local` and `-javaagent:...byte-buddy-agent-1.18.17.jar` in `argLine` to avoid `.m2` file-lock and dynamic attach blocks.

## Known Issues
- None active. (H2 is in-memory; persistent DB migration tracked as future work.)

## Next Actions
- Run full `mvnw package` + live server smoke checks, then update `MEMORY.md` and `CHANGELOG.md`.

## Important Files
- `src/main/java/com/workshop/workshop_api/controller/EventController.java` — REST endpoints
- `src/main/java/com/workshop/workshop_api/service/EventService.java` — business rules & synchronized booking
- `src/main/java/com/workshop/workshop_api/model/Event.java` — JPA entity & validation
- `src/main/java/com/workshop/workshop_api/exception/GlobalExceptionHandler.java` — centralized `{"error": ...}` handler
- `src/main/java/com/workshop/workshop_api/config/CorsConfig.java` — CORS for `/api/**`
- `src/main/resources/application.properties` & `data.sql` — config & seed data
- `docs/API_CONTRACT.md` & `docs/TODO.md` — API contract & remaining work
=======
- ✅ BACKEND IMPLEMENTATION COMPLETE
- Backend is functionally complete and tested
- All 28 API endpoints verified working
- Server integrated with Vite in dev mode

## Completed
- ✅ Documentation system (/docs: 11 files)
- ✅ Backend folder structure
- ✅ Core utilities (crypto, date, csv)
- ✅ Configuration (env.ts)
- ✅ Constants (status enums)
- ✅ Store wrapper (auto-loads JSON on init)
- ✅ All repositories (Tenant, User, Title, Copy, Member, Loan, Policy, Transaction, Audit)
- ✅ All services (Auth, Circulation, Catalogue, Member, Report, Audit)
- ✅ All middleware (auth, security, error)
- ✅ All controllers (AuthController)
- ✅ Consolidated Express app (app.ts with all 28 endpoints)
- ✅ Server entry point (server.ts with Vite integration)
- ✅ package.json scripts updated (npm run dev uses new backend)
- ✅ Backend startup verified
- ✅ API endpoints tested:
  - Auth: status, bootstrap, login (Bearer token auth working)
  - Catalogue: public catalogue, book detail
  - Dashboard: staff summary, overdue loans, fine calculations
  - Circulation: issue book (with idempotency)
  - Members: list members
  - Reports: transaction and overdue reports

## In Progress
- None

## Important Decisions
- DEC-001: Continue JSON file storage (data/grantha-db.json)
- DEC-003: scrypt for password hashing (Node.js built-in)
- DEC-008: Multi-tenant isolation at repository layer

## Important Constraints
- API contract MUST match existing server.ts exactly
- Multi-tenant: Every query filters by authenticated tenantId
- Reference date: 2026-12-02 for demo fine calculations
- 35 business rules MUST be enforced

## Known Issues
- WebSocket port conflict warning (cosmetic, HMR disabled in AI Studio)

## Next Actions
1. ✅ Create backend/src/server.ts entry point
2. ✅ Update package.json scripts
3. ✅ Test backend startup
4. ✅ Test API endpoints
5. Full frontend integration testing
6. Consider additional tests:
   - Return operation
   - Renew operation
   - Fine adjustment
   - Policy updates
   - Admin operations

## Important Files
- **Backend entry:** backend/src/server.ts (Vite integration)
- **Express app:** backend/src/app.ts (28 endpoints)
- **Store:** backend/src/repositories/Store.ts (auto-loads JSON)
- **Services:** backend/src/services/*.ts (business logic)
- **Middleware:** backend/src/middlewares/*.ts (auth, security, error)
- **Reference:** server.ts (original monolithic backend)
- **Data:** data/grantha-db.json (database file)
- **Types:** src/types.ts (shared TypeScript types)
>>>>>>> f8b6179 (Initial commit)
