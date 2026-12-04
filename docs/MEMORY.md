# PROJECT MEMORY

## Current State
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
