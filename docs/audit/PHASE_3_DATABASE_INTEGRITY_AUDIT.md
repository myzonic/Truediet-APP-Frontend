# Phase 3 Database Integrity Audit

Executed on an **isolated PostgreSQL 18.7** cluster (never production):

| Check | Evidence | Status |
|---|---|---|
| Inserts / updates / deletes | Tracking spec: meal create/patch/delete, weight create/delete, water create, saved round-trip | PASS |
| Foreign keys | 31 FKs in the restored production schema | PASS |
| Cascading behavior | All member tables cascade from `user.id`; deletion test invalidates the session | PASS (review + API) |
| Transactions | Registration capacity uses a transaction with `SELECT … FOR UPDATE` | PASS |
| Unique constraints | 7 unique constraints; duplicate registration idempotent; push token unique | PASS |
| Concurrent writes | 30 concurrent registrations at capacity 10 → exactly 10 rows, ×5 iterations | PASS |
| Duplicate submissions | Duplicate hydrate/register/device token tests | PASS |
| User ownership | Cross-user reads blocked in profile/saved/subscription/notifications/registrations | PASS |
| Data consistency | Journal matched after migrate and after seed ×2 | PASS |
| Migration compatibility | 0000–0019 clean on PG18.7 | PASS |
| Date/timezone storage | Timestamps resolved to a sane window; date-boundary water test | PASS |

Production data was not read or modified in this phase.
