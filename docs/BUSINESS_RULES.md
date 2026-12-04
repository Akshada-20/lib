# Business Rules

## BR-001
New events always start with `registered = 0`, regardless of any `registered` value supplied in the `POST /api/events` request payload.

## BR-002
An event must have a capacity of at least `1` seat (`capacity >= 1`).

## BR-003
Updating an event via `PUT /api/events/{id}` preserves the current `registered` seat count and must not reduce `capacity` below `registered` (`capacity >= registered`).

## BR-004
Booking a seat (`POST /api/events/{id}/book`) increments `registered` by `1` only when `registered < capacity`; if `registered >= capacity`, the booking is rejected with `409 Conflict` (`EventFullException`).

## BR-005
Concurrent seat booking requests for the last remaining seat(s) must never oversell an event (`registered <= capacity` invariant).

## BR-006
Operations (`GET`, `PUT`, `DELETE`, `book`) targeting a non-existent event ID fail with `404 Not Found` (`EventNotFoundException`).
