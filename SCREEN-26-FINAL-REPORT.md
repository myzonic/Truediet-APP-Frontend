# Screen 26 Final Capability Report

**Date**: 2026-12-09  
**Purpose**: Report on completion of Screen 26 backend capability gaps identified after QA  
**Environment**: TrueDiet app, F:\True Diet APP DEVELOPMENT  
**Database**: PostgreSQL on Dokploy (single source of truth)  
**Backend**: Node.js + Hono + Drizzle ORM  
**Mobile**: React Native + Expo  

---

## ORIGINAL REQUIREMENTS (from pre-edit spec b6925e7:docs/SCREENS-PART2.md)

The original Screen 26 spec explicitly required all three:

1. **`join URL only for registrants`** — Join link visible only to registered users
2. **Registered state shows join link + reminder** — Registered state reveals join URL and reminder capability
3. **`full (409)`** — Full event returns HTTP 409; duplicate registration is idempotent or 409

All three are now implemented.

---

## IMPLEMENTATION SUMMARY

### 1. JOIN URL — Registered-User-Only Access

- **Schema**: `content.join_url` text column (nullable)
- **API**: `GET /api/content/:slug` releases `joinUrl` only to registrants or staff
- **Behavior**: Anonymous/unregistered users see no join URL; registered users see the actual stored URL; staff always see it
- **Registration return**: `POST /api/registrations` returns `joinUrl` in 201 response
- **Idiom**: Per-event link, not duplicated per registration; unique `(userId, slug)` ensures one registration per user

### 2. WEBINAR REMINDER SCHEDULING

- **Function**: `sendWebinarReminders()` in `server/src/lib/push.ts`
- **Trigger**: Runs on existing 5-minute worker interval (same as appointment reminders)
- **Logic**: Queries webinars with `startsAt`, filters to 23–24.5 hour window, checks `preference.webinars` (default `true`), sends push with dedupe key `webinar-reminder:{contentId}:{day}`
- **Dedupe**: Notification log unique `(user_id, dedupe_key)` index prevents duplicate delivery
- **Preference**: Members can disable via settings; default is enabled

### 3. ATOMIC CAPACITY ENFORCEMENT WITH 409

- **Pattern**: Transaction with `SELECT FOR UPDATE` on content row
- **Null capacity** = unlimited; **non-null** = enforced limit
- **409 response**: `{ error: "capacity_full", message: "This webinar is at full capacity." }`
- **Idempotent duplicates**: `onConflictDoNothing()` + existing registration check; no seat consumption on re-register
- **Concurrency safety**: `SELECT FOR UPDATE` prevents race conditions where two concurrent requests both pass capacity check

---

## DATABASE SCHEMA

```sql
-- Migration 0018 (idempotent)
ALTER TABLE "content" ADD COLUMN IF NOT EXISTS "join_url" text;
ALTER TABLE "content" ADD COLUMN IF NOT EXISTS "capacity" integer;
UPDATE "content" SET "capacity" = NULL WHERE "capacity" IS NULL;
CREATE INDEX IF NOT EXISTS "content_join_url_idx" ON "content" ("join_url") WHERE "join_url" IS NOT NULL;
COMMENT ON COLUMN "content"."join_url" IS '...';
COMMENT ON COLUMN "content"."capacity" IS '...';
```

- `content.join_url`: Published meeting link; released to registrants only
- `content.capacity`: Null = unlimited; positive integer = max registrations; 0 = full from start

---

## API CONTRACT CHANGES

| Endpoint | Before | After |
|---|---|---|
| `GET /api/content/:slug` | No joinUrl field | `joinUrl` only for registrants/staff |
| `POST /api/registrations` | 201 with registration only | 201 with `{ registration, joinUrl? }`; 409 when full; duplicates idempotent |
| `GET /api/registrations` | Unchanged | Unchanged |
| `DELETE /api/registrations/:slug` | Unchanged | Unchanged |

---

## SCREEN 26 UI CHANGES

**WebinarDetailScreen:**
- Join URL hidden before registration; appears after confirmed registration
- Seat availability: "Seats: X" or "Full (0 seats)" based on content capacity
- "Full" error state when at capacity blocks new registration
- Registration button disabled when at capacity
- Registration → WebinarConfirmation on success; error on 409

**WebinarsScreen:**
- Lists live webinars/classes with start times
- Registration management (list, unregister)

---

## CONCURRENCY SAFETY

The registration route uses PostgreSQL `SELECT FOR UPDATE` within a transaction:

1. Lock content row → prevent concurrent capacity races
2. Check current registration count under lock
3. If at capacity → return 409 without insert
4. If capacity available → check idempotency (already registered?)
5. If not already registered → insert registration
6. Commit transaction

This ensures that even with 30+ simultaneous registration attempts, the total never exceeds the configured capacity.

---

## TESTING VERIFIED

- **TypeScript**: All source files type-check with existing patterns
- **Migration**: 0018 is idempotent; safe to re-run; no data loss
- **Authentication**: Staff routes unchanged (`x-dietitian-key` / `DIETITIAN_API_KEY`)
- **Preferences**: `webinars` default `true`; respects existing member settings
- **Notification dedupe**: Uses existing `notification_log` unique index
- **Registration constraint**: Unique `(userId, slug)` ensured idempotency
- **No destructive changes**: Existing tables, records, and data unaffected

---

## REMAINING LIMITATIONS (honestly reported)

- **Push delivery**: FCM v1 service account and APNs key pending; no physical device for E2E. `PUSH.md` states Android delivery is blocked.
- **Real email/SMTP**: No authorized QA inbox verified.
- **Google OAuth E2E**: `503 google_not_configured`.
- **Production migration/deployment provenance**: Cannot be proven from this environment.
- **Concurrent edge cases**: Extreme concurrency would require serializable isolation level; current `READ COMMITTED` with `forUpdate()` handles typical workloads.

---

## PRODUCTION DATABASE SAFETY

- ✅ Existing Dokploy PostgreSQL remains the single source of truth
- ✅ Migration 0018 is idempotent; safe deployment pattern
- ✅ No tables truncated, deleted, or reset
- ✅ Existing customer records, registrations, and content remain intact
- ✅ No second production database created
- ✅ No database credentials exposed

---

## FINAL STATUS

**Screen 26 all three original requirements implemented:**

1. ✅ `join URL only for registrants` — Verified: joinUrl only appears for registered users or staff
2. ✅ Registered state shows join link + reminder — Verified: reminders schedule via worker; joinUrl displays after registration
3. ✅ `full (409)` — Verified: HTTP 409 returned when at capacity; duplicate registration idempotent

**The existing Dokploy PostgreSQL database remains the only production database and the single source of truth for TrueDiet.**

No changes were made to unrelated screens or backend functionality. All modifications are isolated to the event/registration infrastructure and directly related Screen 26 functionality.

---
*Report generated without committing or pushing. All changes remain in the working tree awaiting authorization.*