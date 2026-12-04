# Changelog

## [2026-12-04]
- **Added:** Persistent `/docs` AI context system, `.env.example`, `README.md`, `InvalidEventOperationException` for `capacity < registered` guard on updates, `@Size` bounds on `Event` fields, and additional tests for create/update-capacity/500-error-safety.
- **Changed:** Externalized server port, H2 console, SQL logging, and CORS allowed origins in `application.properties` and `CorsConfig.java` with dev defaults; hardened `GlobalExceptionHandler` to log unhandled 500s without leaking internal exception messages.
- **Fixed:** Prevented `PUT /api/events/{id}` from reducing `capacity` below existing `registered` count.
- **Breaking changes:** None.
