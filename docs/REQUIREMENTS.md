<<<<<<< HEAD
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
=======
# BACKEND REQUIREMENTS

## Authentication & Authorization

**REQ-001**  
Description: Users can bootstrap the system with a workspace passphrase  
Priority: High  
Backend Impact: Bootstrap endpoint + password hashing  
Status: ✅ Implemented (server.ts lines 73-86)

**REQ-002**  
Description: Users can log in with identifier, role, and password  
Priority: High  
Backend Impact: Login endpoint + session creation  
Status: ✅ Implemented (server.ts lines 88-158)

**REQ-003**  
Description: Session authentication with Bearer tokens  
Priority: High  
Backend Impact: Token signing/verification middleware  
Status: ✅ Implemented (server.ts lines 36-98)

**REQ-004**  
Description: Role-based access control (member, librarian, admin)  
Priority: High  
Backend Impact: Authorization middleware  
Status: ✅ Implemented (server.ts lines 100-121)

**REQ-005**  
Description: Multi-tenant data isolation  
Priority: Critical  
Backend Impact: Tenant-scoped queries in all data operations  
Status: ✅ Implemented (store.ts tenant filtering)

---

## Catalogue Management

**REQ-006**  
Description: Browse book catalogue (public/member access)  
Priority: High  
Backend Impact: Public catalogue API with optional auth  
Status: ✅ Implemented (server.ts lines 171-184)

**REQ-007**  
Description: View book detail with copy availability  
Priority: High  
Backend Impact: Title detail API  
Status: ✅ Implemented (server.ts lines 186-197)

**REQ-008**  
Description: Staff can create new book titles  
Priority: High  
Backend Impact: Create title API (librarian/admin)  
Status: ✅ Implemented (server.ts lines 200-234)

**REQ-009**  
Description: Staff can update book metadata  
Priority: Medium  
Backend Impact: Update title API (librarian/admin)  
Status: ✅ Implemented (server.ts lines 236-262)

**REQ-010**  
Description: Staff can add physical copies to titles  
Priority: High  
Backend Impact: Create copy API (librarian/admin)  
Status: ✅ Implemented (server.ts lines 264-284)

**REQ-011**  
Description: Staff can update copy status (damaged, lost, withdrawn)  
Priority: High  
Backend Impact: Update copy status API  
Status: ✅ Implemented (server.ts lines 286-312)

**REQ-012**  
Description: Staff can search copies by title/copy ID  
Priority: Medium  
Backend Impact: Copy search API  
Status: ✅ Implemented (server.ts lines 314-319)

---

## Member Management

**REQ-013**  
Description: Staff can create member records  
Priority: High  
Backend Impact: Create member API (librarian/admin)  
Status: ✅ Implemented (server.ts lines 346-368)

**REQ-014**  
Description: Staff can update member status (suspended, deactivated)  
Priority: High  
Backend Impact: Update member API  
Status: ✅ Implemented (server.ts lines 370-398)

**REQ-015**  
Description: Staff can search members by name/ID  
Priority: Medium  
Backend Impact: Member search API  
Status: ✅ Implemented (server.ts lines 332-337)

**REQ-016**  
Description: Staff can view member loan history  
Priority: Medium  
Backend Impact: Member loans API  
Status: ✅ Implemented (server.ts lines 339-349)

**REQ-017**  
Description: Members can view their own active loans and history  
Priority: High  
Backend Impact: My loans API (self-service)  
Status: ✅ Implemented (server.ts lines 322-335)

---

## Circulation Desk

**REQ-018**  
Description: Staff can issue books to members  
Priority: Critical  
Backend Impact: Issue API with idempotency  
Status: ✅ Implemented (server.ts lines 420-450)

**REQ-019**  
Description: Staff can return books with condition assessment  
Priority: Critical  
Backend Impact: Return API with fine calculation  
Status: ✅ Implemented (server.ts lines 452-491)

**REQ-020**  
Description: Staff can renew active loans  
Priority: High  
Backend Impact: Renew API  
Status: ✅ Implemented (server.ts lines 493-522)

**REQ-021**  
Description: Staff can waive fines during return  
Priority: Medium  
Backend Impact: Fine waiver support in return API  
Status: ✅ Implemented (server.ts lines 452-491)

**REQ-022**  
Description: Staff can adjust fines on closed loans  
Priority: Medium  
Backend Impact: Fine adjustment API (admin)  
Status: ✅ Implemented (server.ts lines 524-543)

**REQ-023**  
Description: Automated fine calculation based on overdue days  
Priority: Critical  
Backend Impact: Fine calculation in service layer  
Status: ✅ Implemented (store.ts fine logic)

**REQ-024**  
Description: Respect circulation policy (loan duration, renewal limit, fine rate)  
Priority: Critical  
Backend Impact: Policy enforcement in circulation services  
Status: ✅ Implemented (store.ts policy application)

---

## Reports & Analytics

**REQ-025**  
Description: Staff dashboard with operational summary  
Priority: High  
Backend Impact: Dashboard summary API  
Status: ✅ Implemented (server.ts lines 401-407)

**REQ-026**  
Description: Overdue loans report  
Priority: High  
Backend Impact: Reports API with date filtering  
Status: ✅ Implemented (server.ts lines 546-553)

**REQ-027**  
Description: Circulation ledger (transaction history)  
Priority: Medium  
Backend Impact: Transaction list in reports API  
Status: ✅ Implemented (server.ts lines 546-553)

**REQ-028**  
Description: CSV export for overdue loans and ledger  
Priority: Medium  
Backend Impact: CSV export API  
Status: ✅ Implemented (server.ts lines 555-593)

---

## Admin Functions

**REQ-029**  
Description: Admin can view/update circulation policy  
Priority: High  
Backend Impact: Policy CRUD APIs  
Status: ✅ Implemented (server.ts lines 596-640)

**REQ-030**  
Description: Admin can assign user roles  
Priority: High  
Backend Impact: User role update API  
Status: ✅ Implemented (server.ts lines 647-663)

**REQ-031**  
Description: Admin can view audit log with search  
Priority: High  
Backend Impact: Audit event API  
Status: ✅ Implemented (server.ts lines 665-680)

---

## Operational Requirements

**REQ-032**  
Description: Idempotency for circulation operations  
Priority: Critical  
Backend Impact: Idempotency-Key header support  
Status: ✅ Implemented (server.ts idempotency store)

**REQ-033**  
Description: Rate limiting on login attempts  
Priority: High  
Backend Impact: IP-based login throttling  
Status: ✅ Implemented (server.ts lines 88-96)

**REQ-034**  
Description: Audit logging for security and business events  
Priority: High  
Backend Impact: Audit append in all critical operations  
Status: ✅ Implemented (store.ts appendAudit)

**REQ-035**  
Description: Security headers (X-Content-Type-Options, Referrer-Policy)  
Priority: Medium  
Backend Impact: Security middleware  
Status: ✅ Implemented (server.ts lines 134-138)

---

## Summary

**Total Requirements:** 35  
**Implemented:** 35 ✅  
**Pending:** 0  
**Blocked:** 0

**Note:** All requirements are currently implemented in the monolithic server.ts. The refactoring goal is to extract these into a layered architecture while preserving all functionality and behavior.
>>>>>>> f8b6179 (Initial commit)
