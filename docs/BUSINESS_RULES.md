<<<<<<< HEAD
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
=======
# BUSINESS RULES

---

**BR-001**  
A member cannot borrow a book if their `activeLoanCount >= maxActiveLoans` (from circulation policy).

**BR-002**  
A member with `status = 'suspended'` or `status = 'deactivated'` cannot borrow books.

**BR-003**  
A book copy with `status != 'available'` cannot be issued.

**BR-004**  
A book title with `status = 'withdrawn'` cannot be issued (all its copies are unavailable).

**BR-005**  
Fine calculation: `fine = max(0, overdueDays - gracePeriodDays) × dailyFineRate`, capped at `maxFineCap`.  
`overdueDays = max(0, daysElapsed - loanDurationDays)`

**BR-006**  
Waivers cannot exceed the calculated fine amount. `netFine = calculatedFine - waiverAmount ≥ 0`.

**BR-007**  
A loan cannot be renewed if `renewalsUsed >= renewalLimit`.

**BR-008**  
A loan cannot be renewed if it is already overdue (dueDate < REFERENCE_DATE).

**BR-009**  
Renewing a loan extends the due date from the current due date (not from today).

**BR-010**  
When a book is returned in 'damaged' condition, the copy status is updated to 'damaged'.

**BR-011**  
When a book is returned as 'lost', the copy status is updated to 'lost'.

**BR-012**  
When a book is returned in 'good' condition, the copy status returns to 'available'.

**BR-013**  
Returning a book decrements the member's `activeLoanCount`.

**BR-014**  
Returning a book adds the `netFine` to the member's `pendingFines`.

**BR-015**  
Issuing a book increments the member's `activeLoanCount`.

**BR-016**  
Fines are calculated at time of return or during overdue check, using the policy that was active at issue time (stored on loan record).

**BR-017**  
The `maxFineCap` policy value cannot be less than `dailyFineRate`.

**BR-018**  
Circulation policy changes are effective immediately on new loans; existing loans retain the applied policy version they were issued under.

**BR-019**  
Only admins can update the circulation policy.

**BR-020**  
Only admins can change user roles.

**BR-021**  
Librarians and admins can access member data; members can only access their own data.

**BR-022**  
The public catalogue endpoint exposes book titles and availability counts only — no member or loan data.

**BR-023**  
Book copy IDs are unique within a tenant (not globally unique).

**BR-024**  
Member IDs are unique within a tenant.

**BR-025**  
ISBN-13 uniqueness is enforced per tenant (same ISBN in two tenants is allowed).

**BR-026**  
All data is strictly isolated per tenant. Cross-tenant access is never permitted.

**BR-027**  
Audit events are immutable and append-only. No audit event can be deleted or modified.

**BR-028**  
CSV exports containing member PII (name, member ID) are restricted to librarians and admins.

**BR-029**  
The workspace passphrase (bootstrap) can only be set once and cannot be reset via the API.

**BR-030**  
Login is rate-limited to 12 attempts per minute per IP address.

**BR-031**  
Fine adjustment on a closed (returned) loan requires a reason and is limited to waiver (not additional charge).

**BR-032**  
The reference date `REFERENCE_DATE = '2026-12-02'` is used as "today" for all fine and overdue calculations in the demo dataset.

**BR-033**  
When issuing, the member's `maxActiveLoans` is taken from the current policy (not from the member record). The member record's `maxActiveLoans` field is a denormalized convenience value that must stay in sync.

**BR-034**  
A member's `pendingFines` accumulates until manually cleared (there is no automatic payment flow).

**BR-035**  
Transaction records (TXN) are append-only. Corrections are recorded as 'Fine Adjusted' entries.
>>>>>>> f8b6179 (Initial commit)
