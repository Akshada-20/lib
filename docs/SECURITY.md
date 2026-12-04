# Security

## Authentication & Authorization
- **Current Scope:** Public single-campus event board (no user accounts, passwords, or JWT/sessions).
- **Principle:** If user accounts are introduced in a future PRD, Spring Security with password hashing (BCrypt), JWT/session verification, and resource-ownership checks must be added before exposing protected routes.

## CORS
- Configured in `CorsConfig.java` for `/api/**`.
- Allowed origins default to `http://localhost:5173` and are configurable via `APP_CORS_ALLOWED_ORIGINS` (`app.cors.allowed-origins`).
- Allowed HTTP methods are explicitly restricted to `GET`, `POST`, `PUT`, and `DELETE`.

## Input Validation & Injection Prevention
- All incoming request bodies on `POST` and `PUT` are validated with Jakarta Bean Validation (`@Valid`).
- All database access uses Spring Data JPA / parameterized queries (no raw string-concatenated SQL).
- Malformed JSON and invalid path variable types are caught centrally and return `400 Bad Request`.

## Error Information Leakage & Logging
- `GlobalExceptionHandler` logs unhandled `500` exceptions server-side and returns a generic `{"error": "An unexpected error occurred"}` message without stack traces or internal exception details.

## Secrets & Dev Tools
- No secrets or credentials are hardcoded in source code or committed in `.env`.
- H2 console (`SPRING_H2_CONSOLE_ENABLED`) and SQL logging (`SPRING_JPA_SHOW_SQL`) are enabled only by dev defaults and must be disabled (`false`) in production via environment variables.
