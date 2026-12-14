# Phase 3 Webinar Audit

| Check | Evidence | Status |
|---|---|---|
| Listing | `GET /api/content?type=webinar/class` | PASS |
| Details | `GET /api/content/:slug` | PASS |
| Registration | `POST /api/registrations` | PASS |
| Duplicate registration | Idempotent (201 already_registered; unique user+slug) | PASS |
| Capacity enforcement | 30 concurrent registrations at capacity 10 → exactly 10 stored, 20 × 409 `capacity_full`, repeated 5× | PASS |
| Full webinar | 11th request → 409 | PASS |
| Join URL | Only registrants/staff; anonymous/unregistered see none; staff key verified | PASS |
| Session time/timezone | `starts_at` formatted client-side | REVIEWED |
| Cancellation | `DELETE /api/registrations/:slug` → count 9 → re-register → 10 | PASS |
| Registration status | Listed per member | PASS |
| Staff management | Staff key for join URL; no dedicated webinar admin CRUD | PARTIAL |
| API authorization | Requires a member session; owner-scoped | PASS |

Concurrency is enforced by a transaction that locks the content row (`SELECT … FOR UPDATE`) and counts registrations inside the same transaction; no over-booking was observed. The join URL is the stored `join_url`, never an invented one.
