# Test Coverage Matrix

Baseline `7c93ed3` / `6565ff0`. Counts are executed evidence from this audit program.

## Executed suites
| Suite | Command | Count | Result |
|---|---|---|---|
| Frontend unit | `npm test` | 35 | PASS |
| Frontend component (jest-expo) | `npm run test:components` | 4 | PASS |
| Playwright API | `npx playwright test --project=api` | 58 | PASS |
| Playwright UI responsive | `npx playwright test --project=ui` | 11 | PASS |
| Playwright total | `npx playwright test` | 105 | 104 PASS, 1 skipped (live Groq) |
| Backend unit | `npm test` (server) | 50 | PASS |
| QA database integration runner | `npm run qa:screen26` | 58 checks | PASS |
| Migration validation | `npm run db:validate` | all files | PASS |
| PostgreSQL 18.7 migration + seed | disposable cluster | 20 migrations + seed ×2 | PASS |
| Production backup restore | isolated PG18.7 cluster | full archive | PASS (32 tables, journal 20) |
| Frontend / backend TypeScript | `tsc --noEmit` | both | PASS |

## Coverage per feature area
| Area | Automated verification |
|---|---|
| Auth (register/login/logout/all/refresh/revocation/expiry) | API specs incl. JWT revocation and expired session |
| OAuth state validation | 5 API tests |
| Rate limits, body caps, headers, CORS | 7 API tests + 6 unit tests |
| Migration diagnostics | 3 API tests |
| Content / premium gating | screens 26-29 specs |
| Saved content | screen33 spec |
| Notifications inbox + devices | screen34 spec |
| Profile / nutrition profile / preferences / privacy / plans / subscription | screens 30-38 specs |
| Tracking (meals, water, hunger, weight) | tracking spec (8 tests) |
| Recipes | recipes spec (4 tests) |
| Voice upload limits | voice-size spec (3 tests + 1 skipped live Groq) |
| Error boundary | 4 component tests |

## Known gaps
- No real-device / emulator testing (no device, no SDK on this machine).
- No in-app UI journey tests (no web deep-linking).
- Google OAuth end-to-end not tested.
- Push delivery not tested (credentials/devices).
- Payment provider flows not tested (not integrated).
- Messages, appointments, Cal.com, resource-hub endpoints have no dedicated API tests yet.
- Live Groq transcription skipped by design.
