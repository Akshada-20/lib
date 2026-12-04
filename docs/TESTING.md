# Testing Strategy

## Test Runner
- JUnit 5 + Spring Boot Test (`@SpringBootTest` + `MockMvc`) via Maven Wrapper (`.\mvnw.cmd test` on Windows / `./mvnw test` on Unix).

## Test Suites

- `DemoApplicationTests`: Spring application context bootstrap verification.
- `CorsConfigTests`: Verifies `http://localhost:5173` allowed origin, allowed methods (`GET`, `POST`, `PUT`, `DELETE`), and rejection (`403`) of disallowed origins/methods.
- `EventEndpointTests`: Integration tests for event creation, update (preserving `registered` and validating input), capacity-below-registered guard, deletion (`204` & `404`), seat booking (`200` & `409` when full), and 8-thread concurrent booking safety.
- `EventErrorHandlingTests`: Verifies exception hierarchy, `404` / `400` / `409` / `500` JSON `{"error": ...}` formatting, and non-leakage of internal error details on unhandled `500` exceptions.

## Prioritized Coverage Areas
1. Data integrity (`registered` initialization, capacity invariants, concurrent booking).
2. Input validation & centralized error response format.
3. CORS policy enforcement.
