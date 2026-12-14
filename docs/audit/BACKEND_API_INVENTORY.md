# Backend API Inventory

Baseline `6565ff0`. Source: `server/src/index.ts` route mounts and `server/src/routes/*.ts`. Auth: **P** public, **A** session required, **S** staff key (`x-dietitian-key`).

| Group | Mount | Endpoints | Auth | Notes |
|---|---|---|---|---|
| Health | `/health` | GET | P | Checks DB + expected tables |
| Auth | `/api/auth` | POST register, login, logout, logout-all, refresh, verify-email, verify-email/confirm, forgot-password, reset-password, change-password; GET me, session, verify-email, google/start, google/callback, sessions; DELETE sessions/:id; PATCH profile | mixed | Rate limited; OAuth state mandatory |
| Profile | `/api/profile` | GET, POST | A | Owner-scoped |
| Content | `/api/content` | GET `/`, GET `/:slug` | P/A | Premium body gated |
| Saved | `/api/saved` | GET, POST, DELETE `/:contentId` | A | Owner-scoped |
| Messages | `/api/messages` | GET/POST `/`, `/threads`, `/threads/:id` | A or S | Staff key for dietitian replies |
| Subscription | `/api` | GET plans, GET plans/:id, GET subscription, POST subscription/checkout, POST subscription/portal, POST subscription/webhook | P/A | Provider-gated; webhook stub |
| Preferences | `/api/preferences` | GET, PUT | A | Partial merge |
| Account | `/api/account` | GET export, DELETE | A | Deletion requires confirm + password |
| Track | `/api` | meals (GET/POST/PATCH/DELETE), water (POST/PATCH/DELETE), water-summary, hunger (GET/POST), weight (GET/POST/DELETE), progress, tracking-settings (GET/POST), voice-transcriptions (GET/DELETE) | A | Owner-scoped; tested (tracking spec) |
| Push | `/api/push-tokens` | GET, POST, DELETE `/:token`, POST sign-out, GET history, GET diagnostics | A/S | Device tokens unique per account |
| Cal | `/api/cal` | config, slots, bookings | A | Cal.com |
| Cal webhook | `/api/webhooks` | POST calcom | P (HMAC) | Signature verified |
| Appointments | `/api/appointments` | GET `/`, `/current`, POST, PATCH/DELETE `/:id` | A | Owner-scoped |
| Registrations | `/api/registrations` | GET, POST, DELETE `/:slug` | A | Capacity atomic |
| Diagnostics | `/api/diagnostics` | GET email, migrations | S | Timing-safe staff key |
| Voice | `/api/voice` | POST transcribe, POST parse | A | 21 MiB cap; Groq key server-side |
| Notifications | `/api` | GET notifications, POST notifications/:id/read, POST notifications/read-all, POST devices | A | Owner-scoped; migration 0019 |

Middleware: Hono logger (no bodies), security headers, CORS allow-list, global body limit (1 MiB, voice exempt), generic error handler, per-route session/staff guards.
Validation: per-route type checks; arrays/limits in profile; UUID guards; capacity via transactions with row locks.
Error format: `{ error, message }` with 400/401/403/404/409/413/429/500/503.
Test coverage: Playwright API specs for auth/session, screens 26–38, recipes, tracking, voice size, diagnostics, security.
