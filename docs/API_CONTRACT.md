<<<<<<< HEAD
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
=======
# API CONTRACT

Base path: `/api`  
Auth: Bearer {token} in Authorization header  
Content-Type: application/json

---

## Authentication Endpoints

### GET /api/auth/status
Auth: Public  
Response: `{ initialized: boolean, envPasscodeConfigured: boolean, tenants: Tenant[] }`

### POST /api/auth/bootstrap
Auth: Public  
Request: `{ passphrase: string }`  
Response: `{ initialized: true }` | 409 if already initialized  
Validation: passphrase ≥ 6 characters

### POST /api/auth/login
Auth: Public  
Rate Limit: 12 attempts/min per IP  
Request: `{ identifier: string, password: string, role: UserRole, tenantId?: string }`  
Response: `{ token: string, user: AuthUser, tenant: Tenant }`  
Errors: 400 (invalid input), 401 (bad credentials), 429 (rate limited)

### POST /api/auth/logout
Auth: Required (any role)  
Response: `{ ok: true }`

### GET /api/auth/me
Auth: Required (any role)  
Response: `{ user: AuthUser, tenant: Tenant }`

---

## Catalogue Endpoints

### GET /api/catalogue
Auth: Optional (staff sees inactive titles too if `includeInactive=true`)  
Query Params: `q, category, tenantId, includeInactive`  
Response: `{ tenantId: string, items: BookWithAvailability[] }`

### GET /api/catalogue/:id
Auth: Optional  
Query Params: `tenantId`  
Response: `{ item: BookWithAvailability }` | 404

### POST /api/catalogue
Auth: librarian, admin  
Request: `{ title, author, category, isbn13?, catalogueId?, publisher?, shelfLocation?, description?, initialCopies? }`  
Response: 201 `{ item: BookWithAvailability }`  
Errors: 400 (validation), 409 (ISBN conflict)

### PATCH /api/catalogue/:id
Auth: librarian, admin  
Request: `{ title?, author?, category?, isbn13?, publisher?, shelfLocation?, description?, status? }`  
Response: `{ item: BookTitle }` | 404

### POST /api/catalogue/:id/copies
Auth: librarian, admin  
Request: `{ copyId?, rackShelf?, condition? }`  
Response: 201 `{ copy: BookCopy }`  
Errors: 400

### PATCH /api/copies/:copyId
Auth: librarian, admin  
Request: `{ status: CopyStatus, condition?, rackShelf?, reason? }`  
Response: `{ copy: BookCopy }`  
Errors: 400 (invalid status), 404

### GET /api/copies
Auth: librarian, admin  
Query Params: `q`  
Response: `{ copies: BookCopy[] }`

---

## Member Endpoints

### GET /api/members
Auth: librarian, admin  
Query Params: `q`  
Response: `{ members: MemberRecord[] }`

### GET /api/members/:memberId/loans
Auth: librarian, admin  
Response: `{ member: MemberRecord, loans: LoanRecord[] }` | 404

### POST /api/members
Auth: librarian, admin  
Request: `{ name, email, department?, memberId? }`  
Response: 201 `{ member: MemberRecord }`  
Errors: 400 (validation), 409 (duplicate)

### PATCH /api/members/:memberId
Auth: librarian, admin  
Request: `{ name?, department?, email?, status?: MemberStatus, reason? }`  
Response: `{ member: MemberRecord }` | 404

### GET /api/my-loans
Auth: Required (member, librarian, admin — scoped to self)  
Response: `{ member: MemberRecord | null, activeLoans: LoanRecord[], history: LoanRecord[], policy: CirculationPolicy }`

---

## Circulation Endpoints

### GET /api/dashboard
Auth: librarian, admin  
Response: `{ summary: DashboardSummary, policy: CirculationPolicy }`

### GET /api/loans
Auth: librarian, admin  
Query Params: `status (open|returned|overdue), copyId`  
Response: `{ loans: LoanRecord[] }`

### POST /api/circulation/issue
Auth: librarian, admin  
Idempotency-Key: Header (optional)  
Request: `{ memberId, copyId }`  
Response: 201 `{ loan: LoanRecord, transaction: CirculationTransaction }`  
Errors: 400 (validation, business rules)

### POST /api/circulation/return
Auth: librarian, admin  
Idempotency-Key: Header (optional)  
Request: `{ copyIdOrLoanId, condition: 'good'|'damaged'|'lost', waiverAmount?, waiverReason? }`  
Response: `{ loan: LoanRecord, transaction: CirculationTransaction }`  
Errors: 400

### POST /api/circulation/renew
Auth: librarian, admin  
Idempotency-Key: Header (optional)  
Request: `{ copyIdOrLoanId }`  
Response: `{ loan: LoanRecord, transaction: CirculationTransaction }`  
Errors: 400

### POST /api/loans/:loanId/adjust-fine
Auth: librarian, admin  
Request: `{ waiverAmount, reason }`  
Response: `{ loan: LoanRecord }`  
Errors: 400

---

## Reports Endpoints

### GET /api/reports
Auth: librarian, admin  
Query Params: `startDate, endDate`  
Response: `{ report: ReportData }`

### GET /api/reports/export
Auth: librarian, admin  
Query Params: `type (overdue|ledger), startDate, endDate`  
Response: CSV file download (Content-Disposition attachment)

---

## Admin Endpoints

### GET /api/policy
Auth: librarian, admin  
Response: `{ policy: CirculationPolicy }`

### PUT /api/policy
Auth: admin only  
Request: `{ loanDurationDays, maxActiveLoans, renewalLimit, dailyFineRate, gracePeriodDays?, maxFineCap? }`  
Response: `{ policy: CirculationPolicy }`  
Validation: All must be positive finite numbers; maxFineCap ≥ dailyFineRate

### GET /api/admin/users
Auth: admin only  
Response: `{ users: AuthUser[] }`

### PATCH /api/admin/users/:userId/role
Auth: admin only  
Request: `{ role: UserRole }`  
Response: `{ user: AuthUser }` | 404

### GET /api/audit
Auth: admin only  
Query Params: `q`  
Response: `{ events: AuditEvent[] }`

---

## Standard Error Format

```json
{
  "error": "Human-readable error message"
}
```

## HTTP Status Code Reference

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request (validation/business error) |
| 401 | Unauthorized (no/expired session) |
| 403 | Forbidden (role not permitted) |
| 404 | Not Found |
| 409 | Conflict (duplicate record) |
| 429 | Too Many Requests (rate limit) |
| 500 | Internal Server Error |
>>>>>>> f8b6179 (Initial commit)
