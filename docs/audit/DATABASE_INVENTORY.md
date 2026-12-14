# Database Inventory

Baseline: `server/src/db/schema.ts`, migrations `0000`–`0019` (20 files, journal 20 entries). Verified on a fresh PostgreSQL 18.7 cluster in Phase 1E: **32 public tables, 71 indexes, 31 foreign keys, 7 unique constraints, 202 check constraints**, journal 20 rows.

## Table groups
| Group | Tables | Purpose | Key relations |
|---|---|---|---|
| Auth core | user, account, session, verification | Identity, credentials, sessions, email/OAuth tokens | session.user_id → user (cascade) |
| Profile | profile | Nutrition profile (goal, allergies, dietary prefs, age/height/weight) | user_id unique, → user cascade |
| Content | content | Articles, resources, webinars, classes, podcasts, myths, recipes, topics | slug unique; join_url indexed (0018) |
| Member data | saved_items, message_threads, messages, registrations, preferences, push_tokens, notification_log, notifications, appointments | Saved content, messaging, webinar registrations, settings, devices, push ledger/inbox, visits | All user-owned, cascade; saved_items unique (user, content); push token unique |
| Tracking | meal_logs, hunger_checkins, weight_entries | Food/water/hunger/weight entries | user-owned, indexed by (user, time) |
| Billing | plans, subscriptions, entitlements | Plan catalogue ($9/$45/$80), member subscription, access keys | subscriptions.user_id unique; entitlements unique (user, key) |
| Resource hub | resource_categories, resource_templates, worksheets, worksheet_responses, checklists, checklist_progress, resource_progress, meal_plans, meal_plan_entries, grocery_lists, grocery_items | Worksheets, checklists, meal plans, grocery lists, progress | All cascade from user; unique progress keys |

## Migration map (notable)
- 0000–0005: auth/profile baseline · 0006: production baseline · 0007: appointments + registrations · 0008–0009: content slugs · 0010–0011: duplicate-content dedupe (destructive, **applied in production**) · 0012–0013: tracking/weight · 0014: push · 0015: resource hub · 0016: user password · 0017: resource seed · 0018: webinar join_url/capacity · 0019: notifications.

## Integrity checks
- **PASS:** journal matches files; full fresh migration and seed (twice, idempotent) on PG18.7; no missing/duplicate migrations.
- **Reviewed:** every member-owned table cascades from `user.id`; unique pairs on saved items, registrations, entitlements, progress; indexes on user lookups.
- **Risks:** production PostgreSQL is 18.7 while QA uses 16.14 for most runs; 0010/0011 are destructive dedupe migrations (already applied in production per backup journal); no audit_logs / data_export_jobs tables (Screen 38 gaps); no orphan cleanup job.
- Production was not queried or modified for this inventory.
