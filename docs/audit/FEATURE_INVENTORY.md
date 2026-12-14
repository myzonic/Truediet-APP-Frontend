# TrueDiet Feature Inventory

Statuses: VERIFIED (executed evidence) · IMPLEMENTED (code exists, no runtime evidence) · PARTIAL · BLOCKED · MISSING.

| # | Feature | Status | Evidence |
|---|---|---|---|
| 1 | Application startup | VERIFIED | Web boot test; AAB/APK builds |
| 2 | Splash and initialization | IMPLEMENTED | app.json splash; device test missing |
| 3 | Registration | VERIFIED (API) | security + auth specs |
| 4 | Email verification | VERIFIED (API) | enforcement tests; email delivery depends on SMTP |
| 5 | Login | VERIFIED (API) | security + auth specs |
| 6 | Logout | VERIFIED (API) | auth-session spec |
| 7 | Logout all sessions | VERIFIED (API) + UI implemented | `43b4c05`; UI journey device-only |
| 8 | Google authentication | BLOCKED | enabled in production; no device E2E |
| 9 | Password reset | VERIFIED (API) | non-enumeration test; email delivery external |
| 10 | Onboarding | IMPLEMENTED | no automated UI coverage |
| 11 | Profile management | VERIFIED (API) | screens 35/36 specs |
| 12 | Nutrition assessment | IMPLEMENTED | no automated coverage |
| 13 | Nutrition dashboard | IMPLEMENTED | no automated coverage |
| 14 | Food logging | VERIFIED (API) | tracking spec |
| 15 | Meal history | VERIFIED (API) | GET /api/meals tested |
| 16 | Nutrition calculations | IMPLEMENTED | client-side estimates; no tests |
| 17 | Recipe browsing | VERIFIED (API) | recipes spec |
| 18 | Recipe details | VERIFIED (API) | recipes spec |
| 19 | Water tracking | VERIFIED (API) | tracking spec incl. date boundary |
| 20 | Weight tracking | VERIFIED (API) | tracking spec |
| 21 | Hunger tracking | VERIFIED (API) | tracking spec |
| 22 | Voice food logging | PARTIAL | size/auth tested; live Groq not tested |
| 23 | Webinar listing | IMPLEMENTED | content API |
| 24 | Webinar registration | VERIFIED (API) | screen26 spec (capacity/concurrency) |
| 25 | Webinar management | PARTIAL | admin staff key only |
| 26 | Notifications | VERIFIED (API) / BLOCKED (delivery) | screen34 spec; no push credentials |
| 27 | Account settings | VERIFIED (API) | screen37 spec |
| 28 | Account deletion | VERIFIED (API) | screen38 spec |
| 29 | Offline functionality | IMPLEMENTED | caches + replay queue; device test missing |
| 30 | Synchronization | IMPLEMENTED | pending-tracking queue; no automated test |
| 31 | Deep links | PARTIAL | scheme configured; no navigation linking config |
| 32 | Push notifications | BLOCKED | no credentials/devices |
| 33 | Error handling | VERIFIED | error boundary component tests; API error tests |
| 34 | Accessibility | PARTIAL | roles/labels added on audited screens |
| 35 | Responsive layouts | PARTIAL | shell PASS at 10 viewports; per-screen visual audit blocked |
| 36 | Backend security | VERIFIED | 71 API tests, 50 unit tests |
| 37 | Database integrity | VERIFIED | fresh PG18.7 migrate + seed + restore |
| 38 | Admin panel for Maureen/team | PARTIAL | `/staff` chat page + staff key; no full admin UI |
| 39 | Production deployment | PARTIAL | Deployed API healthy; migration/payment/push gates open |
| 40 | Android release | PARTIAL | Signed AAB FINISHED; Play Console setup and device QA pending |
| 41 | iOS release | BLOCKED | Apple credentials missing |

Additional discovered functionality: resource hub (meal plans, grocery lists, worksheets, checklists), voice transcription, Cal.com appointment booking, data export, migration diagnostics.
