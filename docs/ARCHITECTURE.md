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
