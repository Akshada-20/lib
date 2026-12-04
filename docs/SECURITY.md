<<<<<<< HEAD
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
=======
# SECURITY SPECIFICATION

---

## Authentication

### Password Hashing
- Algorithm: scrypt via Node.js built-in `crypto.scryptSync`
- Key length: 64 bytes (512-bit)
- Salt: 16 random bytes, hex-encoded, stored per user
- Comparison: `crypto.timingSafeEqual()` to prevent timing attacks

### Bearer Tokens
- Format: `{tokenId}.{hmac_signature}`
- TokenId: `crypto.randomUUID()` (UUID v4)
- Signature: HMAC-SHA256 of tokenId using SESSION_SECRET
- SESSION_SECRET: From env var or generated fresh on startup
- In-memory session store with 30-minute idle timeout

### Session Security
- Tokens stored in memory, NOT localStorage (implemented in frontend via `src/lib/api.ts`)
- Sliding expiry: each authenticated request refreshes 30-minute window
- Server restart invalidates all sessions (acceptable trade-off)

---

## Authorization

### Role Hierarchy
```
admin     → all endpoints
librarian → all except admin-only (policy write, role assignment, audit)
member    → public catalogue, my-loans only
```

### Object-Level Authorization
- Every data access filters by `tenantId` from the authenticated session
- `tenantId` is NEVER accepted from the client
- Member self-service (`/api/my-loans`) uses `req.auth.user.memberId` only

### Denied Access Logging
Every `requireRole` denial appends an audit event automatically.

---

## Input Validation

### Required Validation Performed Server-Side
- All string fields: `.trim()` before use
- Enum fields validated against explicit allowlist
- Numeric policy fields validated with `Number.isFinite()` and range checks
- Role transitions validated against allowed values
- CopyStatus validated against explicit CopyStatus allowlist
- MemberStatus validated against explicit MemberStatus allowlist

### Injection Prevention
- No SQL or database queries (JSON file storage)
- CSV injection prevention: values starting with `=+-@\t\r` are prefixed with `'`
- JSON parsing wrapped in try/catch; malformed input returns 400

---

## Sensitive Data Handling

### Never Exposed in API Responses
- `passwordSalt`
- `passwordHash`
- Internal UUIDs/IDs beyond what frontend needs

### Sanitization Function
```typescript
function sanitizeUser(u: StoredUser) {
  return {
    id, tenantId, identifier, email, name, initials, title, role, memberId, status
    // passwordSalt and passwordHash EXCLUDED
  };
}
```

---

## Environment Variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `SESSION_SECRET` | HMAC signing key for tokens | Recommended in production |
| `GRANTHA_ADMIN_PASSCODE` | Bypass bootstrap setup | Optional (dev only) |
| `GEMINI_API_KEY` | Gemini API key | Required for AI features |
| `PORT` | Server port (default 3000) | Optional |

**Rules:**
- Never commit `.env` file
- SESSION_SECRET must be stable across restarts if sessions should survive
- Rotate SESSION_SECRET to invalidate all active sessions

---

## Rate Limiting

### Login Endpoint
- Limit: 12 attempts per minute per IP
- Storage: In-memory bucket (resets on server restart)
- Response on exceed: 429 Too Many Requests
- Auto-reset: 60 seconds after first failed attempt

---

## Security Headers

```
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

**Note:** In production, also add:
- `Content-Security-Policy` header
- `X-Frame-Options: DENY`
- Helmet.js for comprehensive header management
- HTTPS-only deployment

---

## CORS

Current: Vite proxy handles CORS in development  
Production: Restrict CORS to known frontend origin

---

## Error Information Leakage

API error responses return only user-friendly messages.  
Stack traces, file paths, and internal details are never exposed.  
In production, all unhandled errors log internally and return generic 500.

---

## File Upload Security

This system has no file upload endpoints. N/A.

---

## Audit Security Events

The following events are always logged:
- Login success
- Login failure
- Logout
- Unauthorized access attempts (role denials)
- Policy changes
- Role changes
- Member status changes
- Fine adjustments

Audit events cannot be deleted via any API endpoint.
>>>>>>> f8b6179 (Initial commit)
