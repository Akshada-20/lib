# Validation Rules

All request payloads are validated server-side via Jakarta Bean Validation (`@Valid`) and domain checks in `EventService` (never relying solely on frontend validation).

## `Event` Input Validation (`POST /api/events`, `PUT /api/events/{id}`)

| Field | Required | Type | Constraints | Error Message |
| --- | --- | --- | --- | --- |
| `title` | Yes | `String` | `@NotBlank`, `@Size(max = 200)` | `Title is required` / `Title must be at most 200 characters` |
| `venue` | Yes | `String` | `@NotBlank`, `@Size(max = 200)` | `Venue is required` / `Venue must be at most 200 characters` |
| `category` | Yes | `String` | `@NotBlank`, `@Size(max = 50)` | `Category is required` / `Category must be at most 50 characters` |
| `capacity` | Yes | `int` | `@Min(1)` | `Capacity must be at least 1` |

## Business / Cross-Field Validation

- On `POST /api/events`: `registered` is always forced to `0`.
- On `PUT /api/events/{id}`: `capacity` must be `>= existing.registered` (`InvalidEventOperationException` -> `400 Bad Request`).
- On `POST /api/events/{id}/book`: `registered < capacity` (`EventFullException` -> `409 Conflict`).
