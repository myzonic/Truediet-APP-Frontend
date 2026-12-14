# Frontend ↔ Backend Integration Matrix

Every frontend API call inventoried in `src/lib/*.ts` and `src/screens/*` was matched against the mounted backend routes (Phase 2C audit). **No frontend call without a backend route was found.**

| Frontend service | Call(s) | Backend route(s) | Auth | Coverage |
|---|---|---|---|---|
| api-client.ts | fetch wrapper, Bearer token from SecureStore, 401 handler | all | A | API suite |
| auth-service.ts | login, register, logout, session, forgot/reset, verify/confirm, google, profile PATCH, change-password | `/api/auth/*` | P/A | auth-session spec |
| profile.ts | GET/POST profile | `/api/profile` | A | screen35/36 specs |
| content.ts | GET `/api/content`, saved GET/POST/DELETE | `/api/content`, `/api/saved` | P/A | screen33, recipes |
| contentLibrary.ts | content list/detail, resource categories/featured/recent, search | `/api/content*`, `/api/resource*` | P/A | screens 24-29 |
| registrations.ts | GET/POST/DELETE registrations | `/api/registrations` | A | screen26 |
| subscription.ts | plans, plan by id, subscription, checkout, portal | `/api/plans*`, `/api/subscription*` | P/A | screens 30-32 |
| preferences.ts | GET/PUT preferences | `/api/preferences` | A | screens 37/38 |
| notificationInbox.ts | notifications list/read/read-all | `/api/notifications*` | A | screen34 |
| notifications.ts | push-token register/delete/sign-out | `/api/push-tokens*` | A | screen34 |
| account.ts | export, delete (confirm + password) | `/api/account` | A | screen38 |
| track.ts | meals, water, water-summary, hunger, weight, progress | `/api/meals`, `/api/water*`, `/api/hunger`, `/api/weight`, `/api/progress` | A | tracking spec |
| messages.ts | threads, thread, send | `/api/messages*` | A | none |
| appointments.ts | list/current/create/update/delete | `/api/appointments*` | A | none |
| cal.ts | config, slots, bookings | `/api/cal/*` | A | none |
| resourceHub.ts | meal plans, grocery lists, worksheets, checklists, templates, progress | `/api/resource/*` | A | none |
| speech.ts | transcribe, parse | `/api/voice/*` | A | voice-size spec |
| UtilityScreens | push-token history, notifications | `/api/push-tokens/history` | A | none |

## Mismatches and notes
- **HTTP methods/fields:** matched during audit; no incorrect method or field found.
- **Backend routes with no frontend consumer:** `POST /api/subscription/webhook` (provider callback), `GET /api/auth/sessions` and `DELETE /api/auth/sessions/:id` (session management UI not built), diagnostics `/email` (staff only).
- **Response assumptions:** most services read optional keys defensively (`res?.items ?? []`).
- **Incorrect environment URLs:** none found; release bundle uses `https://api.true-diet.com` (verified in the AAB JS bundle).
- **Appears implemented but not operational:** payments (provider missing), push delivery (credentials), Google OAuth (configured in production but not device-tested).
- **Missing authorization/validation:** none found in the audited routes; owner-scoping is enforced by the API suite for the tested domains.
