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
