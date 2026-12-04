# API Contract

Base URL: `http://localhost:8080/api/events`
Error format across all endpoints: `{ "error": "<message>" }`

---

## GET /api/events

- **Auth:** Public
- **Authorization:** None
- **Request:** No body
- **Response (`200 OK`):**
```json
[
  {
    "id": 1,
    "title": "Spring Boot Workshop",
    "venue": "Engineering Hall 101",
    "category": "Tech",
    "capacity": 30,
    "registered": 12
  }
]
```
- **Validation:** None
- **Errors:** `500 Internal Server Error` (`{"error": "An unexpected error occurred"}`)

---

## GET /api/events/{id}

- **Auth:** Public
- **Authorization:** None
- **Request:** Path variable `id` (`Long`)
- **Response (`200 OK`):** Single `Event` JSON object
- **Validation:** `id` must be a valid integer (`Long`)
- **Errors:**
  - `400 Bad Request`: invalid path variable type
  - `404 Not Found`: `{"error": "Event not found with id: <id>"}`

---

## POST /api/events

- **Auth:** Public
- **Authorization:** None
- **Request:**
```json
{
  "title": "AI Study Jam",
  "venue": "Room 302",
  "category": "Tech",
  "capacity": 50
}
```
- **Response (`201 Created`):** Created `Event` JSON object (`registered` forced to `0`)
- **Validation:**
  - `title`: `@NotBlank`, `@Size(max = 200)`
  - `venue`: `@NotBlank`, `@Size(max = 200)`
  - `category`: `@NotBlank`, `@Size(max = 50)`
  - `capacity`: `@Min(1)`
- **Errors:**
  - `400 Bad Request`: `{"error": "<validation message(s)>"}` or malformed JSON

---

## PUT /api/events/{id}

- **Auth:** Public
- **Authorization:** None
- **Request:** Same JSON shape as `POST /api/events`
- **Response (`200 OK`):** Updated `Event` JSON object (existing `registered` preserved)
- **Validation:** Same field validation as `POST /api/events`, plus `capacity >= existing.registered`
- **Errors:**
  - `400 Bad Request`: validation failure or `capacity < registered`
  - `404 Not Found`: `{"error": "Event not found with id: <id>"}`

---

## DELETE /api/events/{id}

- **Auth:** Public
- **Authorization:** None
- **Request:** Path variable `id` (`Long`)
- **Response (`204 No Content`):** Empty body
- **Validation:** `id` must be a valid `Long`
- **Errors:**
  - `400 Bad Request`: invalid path variable type
  - `404 Not Found`: `{"error": "Event not found with id: <id>"}`

---

## POST /api/events/{id}/book

- **Auth:** Public
- **Authorization:** None
- **Request:** Path variable `id` (`Long`), empty body
- **Response (`200 OK`):** Updated `Event` JSON object with `registered` incremented by `1`
- **Validation:** `id` must be a valid `Long`
- **Errors:**
  - `404 Not Found`: `{"error": "Event not found with id: <id>"}`
  - `409 Conflict`: `{"error": "Event is full with id: <id>"}`
