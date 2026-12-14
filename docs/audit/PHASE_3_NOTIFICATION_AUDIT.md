# Phase 3 Notification Audit

| Check | Evidence | Status |
|---|---|---|
| Notification listing | `GET /api/notifications` (auth) → items + unread | PASS |
| Unread counts | Server count matched (2 → 1 → 0 after actions) | PASS |
| Read / unread updates | `POST /api/notifications/:id/read` | PASS |
| Mark all as read | `POST /api/notifications/read-all` → unread 0 | PASS |
| Notification navigation | `resolveNotificationTarget` + deeplink parser (whitelisted) | PASS (unit tests); device BLOCKED |
| Notification preferences | `preferences.notifications` respected in reminder logic | PASS (mocked push tests) |
| Empty state | Exact copy rendered in code | REVIEWED |
| API persistence | Rows stored in `notifications` (migration 0019) | PASS |
| Duplicate notifications | Dedupe via `notification_log` unique key | PASS (mocked provider tests) |
| Ownership | qa-user-08 cannot read qa-user-07's rows (404) | PASS |
| Malformed ids | 404, not 500 | PASS |
| Push delivery | No FCM/APNs credentials or devices | BLOCKED |

Notification records existing in the database is not evidence that a push reached a device; delivery remains unverified.
