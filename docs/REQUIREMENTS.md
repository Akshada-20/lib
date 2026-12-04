# Backend Requirements

Derived from the existing `workshop-ui` frontend, existing backend implementation, and test suite (no standalone PRD exists in the repository).

## REQ-001
- **Description:** List all campus events with title, venue, category, capacity, and registered count.
- **Source:** `workshop-ui/src/App.jsx`, `EventController.java`
- **Priority:** High
- **Backend impact:** `GET /api/events` returning `List<Event>`
- **Status:** Implemented

## REQ-002
- **Description:** Retrieve a single event by its numeric ID.
- **Source:** `EventController.java`, `EventErrorHandlingTests.java`
- **Priority:** Medium
- **Backend impact:** `GET /api/events/{id}` returning `Event` or `404` error JSON
- **Status:** Implemented

## REQ-003
- **Description:** Create a new campus event with `title`, `venue`, `category`, and `capacity`, initializing `registered` to `0` and validating inputs server-side.
- **Source:** `workshop-ui/src/EventForm.jsx`, `EventController.java`, `Event.java`
- **Priority:** High
- **Backend impact:** `POST /api/events` returning `201 Created` with created `Event`, or `400 Bad Request` with `{"error": "..."}`
- **Status:** Implemented

## REQ-004
- **Description:** Update an existing event's `title`, `venue`, `category`, and `capacity` while preserving `registered` count and enforcing `capacity >= registered`.
- **Source:** `EventController.java`, `EventEndpointTests.java`
- **Priority:** Medium
- **Backend impact:** `PUT /api/events/{id}` + capacity invariant check in `EventService`
- **Status:** Implemented (capacity >= registered guard being added)

## REQ-005
- **Description:** Book a single seat for an event atomically/safely under concurrent requests, rejecting requests when full (`409 Conflict`) or missing (`404 Not Found`).
- **Source:** `workshop-ui/src/EventCard.jsx`, `workshop-ui/src/App.jsx`, `EventController.java`, `EventEndpointTests.java`
- **Priority:** High
- **Backend impact:** `POST /api/events/{id}/book` synchronized in `EventService`
- **Status:** Implemented

## REQ-006
- **Description:** Delete an event by ID, returning `204 No Content` on success or `404 Not Found` if missing.
- **Source:** `workshop-ui/src/EventCard.jsx`, `workshop-ui/src/App.jsx`, `EventController.java`
- **Priority:** High
- **Backend impact:** `DELETE /api/events/{id}`
- **Status:** Implemented

## REQ-007
- **Description:** Enable CORS for the Vite frontend origin (`http://localhost:5173` by default) for `GET`, `POST`, `PUT`, and `DELETE` on `/api/**`.
- **Source:** `CorsConfig.java`, `CorsConfigTests.java`
- **Priority:** High
- **Backend impact:** `CorsConfig` (`WebMvcConfigurer`)
- **Status:** Implemented

## REQ-008 [ASSUMPTION]
- **Description:** Seed initial sample campus events on startup for immediate local evaluation (`data.sql`).
- **Source:** ASSUMPTION (derived from `src/main/resources/data.sql` and `spring.jpa.defer-datasource-initialization=true`)
- **Priority:** Low
- **Backend impact:** `src/main/resources/data.sql`
- **Status:** Implemented
