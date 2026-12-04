# Error Handling

## Standard Error Response Format

All error responses from the API use a consistent JSON object expected by `workshop-ui` and the backend test suite:

```json
{
  "error": "Human-readable error message"
}
```

## Centralized Exception Handling (`GlobalExceptionHandler`)

| Exception | HTTP Status | Error Message |
| --- | --- | --- |
| `EventNotFoundException` | `404 Not Found` | `Event not found with id: {id}` |
| `EventFullException` | `409 Conflict` | `Event is full with id: {id}` |
| `InvalidEventOperationException` | `400 Bad Request` | Business rule violation message (e.g., capacity below registered) |
| `MethodArgumentNotValidException` | `400 Bad Request` | Comma-separated Bean Validation messages |
| `ConstraintViolationException` | `400 Bad Request` | Comma-separated constraint violation messages |
| `HttpMessageNotReadableException` | `400 Bad Request` | `Invalid request body` (or safe parse summary) |
| `MethodArgumentTypeMismatchException` | `400 Bad Request` | `Invalid parameter value` |
| `ErrorResponse` (Spring MVC 4xx) | Matching status | Framework error detail or reason |
| Unhandled `Exception` | `500 Internal Server Error` | `An unexpected error occurred` (full exception logged server-side) |
