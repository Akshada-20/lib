# Database Design

- **Database Engine:** H2 in-memory relational database (`jdbc:h2:mem:eventsdb`) for local/dev; configurable via `SPRING_DATASOURCE_URL` for persistent SQL databases in production.
- **ORM:** Spring Data JPA / Hibernate (`EventRepository extends JpaRepository<Event, Long>`).
- **Seed Data:** `src/main/resources/data.sql` (`spring.jpa.defer-datasource-initialization=true`) inserts 6 initial campus events on startup.

## Entities

### `EVENT` (`com.workshop.workshop_api.model.Event`)

| Field | Java Type | SQL / Column Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `Long` | Primary key, auto-generated (`IDENTITY`) | Surrogate key |
| `title` | `String` | `NOT NULL`, max length 200 | Event title |
| `venue` | `String` | `NOT NULL`, max length 200 | Event location |
| `category` | `String` | `NOT NULL`, max length 50 | e.g., `Tech`, `Cultural`, `Sports`, `Career`, `Club` |
| `capacity` | `int` | `NOT NULL`, `>= 1` | Total seats available |
| `registered` | `int` | `NOT NULL`, `>= 0`, `<= capacity` | Current booked seat count |

## Relationships

- Single-entity domain (`Event` only); no foreign keys or join tables required.

## Indexes & Constraints

- Primary key index on `EVENT.ID`.
- No additional secondary indexes needed at current dataset size (`findAll` returns all events for the grid).

## Important Queries

- `findAll()` — fetches all events for the campus events grid.
- `findById(id)` — fetches a single event for detail retrieval, update, delete, and seat booking.

## Deletion & Audit Strategy

- **Deletion:** Hard delete (`eventRepository.delete(existing)`), matching `DELETE /api/events/{id}` (`204 No Content`) and frontend state removal.
- **Audit:** Standard application logging; no audit columns (`createdAt`/`updatedAt`) added because neither PRD nor frontend requires them.
