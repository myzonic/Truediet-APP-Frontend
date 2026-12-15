# TrueDiet Master Audit Matrix

Baseline: frontend `7c93ed3` = origin/main · backend `6565ff0` = origin/main (both clean).
Statuses: NOT REVIEWED · REVIEWED · PASS · FAIL · BLOCKED · NOT APPLICABLE · FIXED AND VERIFIED.

| ID | Phase | Area | Source | Expected | Actual | Evidence | Pri | Tests | Status | Next action |
|---|---|---|---|---|---|---|---|---|---|---|
| FE-CFG-01 | 0-A | Expo/RN versions | package.json | SDK 52-compatible | Expo 52.0.49, RN 0.76.9 | `expo install --check` PASS | P2 | expo check | PASS | none |
| FE-NAV-01 | 0-A | Navigation registration | src/navigation/* | All screens routed | 67 stack routes + 5 tabs | source count | P2 | none | REVIEWED | add nav smoke tests |
| FE-TS-01 | 0-A | TypeScript | src/** | Compiles | 0 errors | `tsc --noEmit` | P2 | executed | PASS | none |
| FE-UI-01 | 0-A | Responsive shell | web build | 10 viewports | no overflow, no crash | Playwright UI | P2 | 11/11 | PASS | per-screen visual audit on device |
| FE-UI-02 | 0-A | Screen-level visual audit | all screens | Every screen inspected | Not possible without device/browser screen access | — | P2 | none | BLOCKED | device QA |
| FE-A11Y-01 | 0-A | Accessibility | components | Roles/labels on controls | Improved on Screens 26-38 and shared Row | code review | P3 | component tests | REVIEWED | app-wide pass |
| BE-RUN-01 | 0-B | Hono entry/routes | server/src/index.ts | All routes mounted | 18 route modules | source | P2 | API suite | PASS | none |
| BE-MIG-01 | 0-C | Migration inventory | server/src/db/migrations | 0000-0019 | 20 files, 20 journal entries | `db:validate` | P1 | executed | PASS | none |
| BE-MIG-02 | 0-C | Production journal | production backup | All applied | 20/20 applied, latest 0019 | Phase 0E backup evidence | P1 | offline extract | PASS | re-verify live if desired |
| BE-MIG-03 | 0-C | Startup migrations | server/src/index.ts | Controlled | Migrations always run before serve | source | P1 | none | REVIEWED | migration gate proposal |
| BE-DB-01 | 0-C | Schema | server/src/db/schema.ts | Consistent | 32 public tables on fresh PG18.7 | Phase 1E run | P2 | executed | PASS | none |
| BE-SEC-01 | 0-G | Rate limiting | src/lib/rateLimit.ts | Present, fail-closed | Implemented; Redis-backed when REDIS_URL set | 68 API tests | P1 | executed | PASS | live Redis re-check after deploy |
| BE-SEC-02 | 0-G | Client IP trust | src/lib/rateLimit.ts | No spoof bypass | Uses X-Real-IP/last XFF hop | unit tests | P1 | executed | PASS | Traefik behavior UNVERIFIED |
| BE-SEC-03 | 0-G | Body limits | src/lib/bodyLimit.ts | Caps incl chunked | Content-Length + streamed chunked | unit + API tests | P1 | executed | PASS | none |
| BE-SEC-04 | 0-G | OAuth state | src/routes/auth.ts | Mandatory, atomic | DELETE..RETURNING, single-use | 5 API tests | P1 | executed | PASS | real Google E2E on device |
| BE-SEC-05 | 0-G | JWT revocation | src/lib/session.ts | Live session required | Implemented | expiry/revocation tests | P1 | executed | PASS | none |
| BE-SEC-06 | 0-G | Security headers | src/lib/securityHeaders.ts | Baseline headers | nosniff, DENY, referrer, HSTS in prod | API tests | P2 | executed | PASS | live production header check |
| BE-SEC-07 | 0-G | Staff diagnostics | src/routes/diagnostics.ts | Admin-only | Staff key, timing-safe | diagnostics tests | P2 | executed | PASS | none |
| INT-01 | 0-D | Frontend API calls | src/lib/*.ts | All routes exist | No unmatched call found | Phase 2C audit | P1 | API suite | REVIEWED | contract tests per domain |
| DB-01 | 0-C | Production schema | TDDB | Matches repo | Backup restored; 32 tables | Phase 1F restore | P1 | executed | PASS | none |
| SEC-01 | 0-G | Credential exposure | Dokploy env | No exposed secret | DB credential shared in chat | conversation | P0 | none | BLOCKED | rotate credential |
| SEC-02 | 0-G | Proxy trust | Dokploy/Traefik | Verified headers | No configuration available | Phase 1H | P1 | none | BLOCKED | operator inspect Traefik |
| PAY-01 | 0-E | Payment provider | src/routes/subscription.ts | Purchasable membership | Checkout/portal/webhook stubs | API tests | P1 | executed | BLOCKED | provider integration |
| PUSH-01 | 0-E | Push delivery | src/lib/notifications.ts | Working delivery | Registration + worker implemented; delivery unverified | mocked tests | P1 | partial | BLOCKED | credentials + device |
| AUTH-01 | 0-G | Google OAuth | auth.ts / auth-service.ts | Working sign-in | Configured in production; not device-tested | health flag true | P1 | none | BLOCKED | device test |
| DEV-01 | 0-H | Device testing | Android/iOS | Real-device QA | No device/emulator available | Phase 2G | P1 | none | BLOCKED | device QA |
| RELEASE-01 | 0-F | Play Console | Google Play | Internal testing ready | Console not inspectable from here | Phase 2J | P1 | none | BLOCKED | operator console setup |
| EAS-01 | 0-H | Android builds | EAS | Build succeeds | Preview APK + production AAB FINISHED | Phase 2I | P2 | executed | PASS | none |
| EAS-02 | 0-H | iOS builds | EAS | Build succeeds | Credentials missing | Phase 2I | P1 | none | BLOCKED | Apple Developer setup |

## Phase 1 update (evidence-backed)

| ID | Area | Evidence | Old status | New status | Remaining risk |
|---|---|---|---|---|---|
| BE-MIG-04 | PostgreSQL 18.7 compatibility | Disposable PG18.7 cluster: all 20 migrations + seed ×2 (idempotent), journal 20 | NOT TESTED | PASS | Production is PG18.7; most QA runs use PG16 |
| DB-02 | Production backup restore | Isolated PG18.7 restore, `pg_restore` exit 0, 32 tables, journal 20 | NOT TESTED | PASS | Backup age / future schedule |
| EAS-01 | Android release builds | EAS: preview APK FINISHED, production AAB FINISHED, remote keystore | PASS | PASS | Play Console setup absent |
| EAS-02 | iOS builds | `eas build --platform ios` → credentials not set up | BLOCKED | BLOCKED | Apple Developer account required |
| SEC-01 | DB credential exposure | Credential shared in chat earlier | BLOCKED | BLOCKED | Rotate in Dokploy (§ PHASE_1_DATABASE_CREDENTIAL_ROTATION) |
| SEC-02 | Traefik trust | No proxy config available in repos; Dokploy API unauthenticated | BLOCKED | BLOCKED | Verify headers in Dokploy |
| SEC-03 | DMARC | Live DNS: `v=DMARC1; p=none;` present | Previously reported missing | REVIEWED | Monitor-only policy; strengthen to quarantine |
| AUTH-01 | Google OAuth | Production `/health` reports `googleSignInEnabled: true`; device flow untested | BLOCKED | BLOCKED | Device test |
| SEC-21 | Dependency audit | `npm audit`: 77 advisories (64 moderate, 10 high, 3 critical) | NOT REVIEWED | REVIEWED | Triage and upgrade with approval |
| PAY-01 | Payment provider | Checkout/portal/webhook stubs refuse honestly | BLOCKED | BLOCKED | Provider integration |
| PUSH-01 | Push delivery | Code + mocked tests done; `EXPO_ACCESS_TOKEN` missing | BLOCKED | BLOCKED | Credentials + device |

## Phase 2 update (evidence-backed)

| ID | Area | Evidence | Status |
|---|---|---|---|
| UI-02 | Per-screen visual audit | No device/emulator; no per-screen web route | BLOCKED |
| UI-RSP-01 | Responsive viewports | Shell suite PASS at 10 sizes; 480×960 not covered | PASS (shell); 480×960 NOT TESTED |
| UI-NAV-01 | React Navigation linking | NavigationContainer has no `linking` prop | FAIL (confirmed gap; fix requires device validation) |
| UI-A11Y-01 | Accessibility | Labels/roles on 26-38; app-wide sweep absent | PARTIAL |
| UI-PERF-01 | Performance | Static review only; no measurement possible | NOT TESTED |
| TYPE-01 | Frontend TypeScript | `tsc --noEmit` 0 errors | PASS |
| UNIT-01 | Frontend unit tests | 35/35 | PASS |
| COMP-01 | Component tests | 4/4 | PASS |
| E2E-01 | Playwright suite | 104 passed, 1 skipped | PASS |

## Phase 3 update (evidence-backed)

| ID | Area | Evidence | Status |
|---|---|---|---|
| F3-01 | Feature matrix | 41 features: 20 PASS, 8 PARTIAL, 3 BLOCKED, 10 implemented-not-runtime-tested | REVIEWED |
| F3-02 | Auth/account flows | API suites (register, login, logout, logout-all, expiry, delete, OAuth state) | PASS (Google E2E BLOCKED) |
| F3-03 | Onboarding/profile | API + code review; UI journey BLOCKED | PARTIAL |
| F3-04 | Nutrition/tracking | meals, water (date boundary), hunger, weight, progress | PASS |
| F3-05 | Recipes/content | list, detail sections, save/unsave | PASS |
| F3-06 | Webinars | capacity 10/30 ×5, duplicates, join URL | PASS |
| F3-07 | Notifications | inbox, unread, mark-all, isolation | PASS (delivery BLOCKED) |
| F3-08 | Account/privacy | export, delete with re-auth, session invalidation | PASS |
| F3-09 | Admin/staff | staff key only; no full admin panel | PARTIAL |
| F3-10 | Contract audit | All inventoried calls matched | PASS |
| F3-11 | Database integrity | PG18.7 migrate/seed/restore; concurrency | PASS |
| F3-12 | Offline/network | Code reviewed; runtime NOT TESTED | REVIEWED |
| F3-13 | Navigation linking | Absent (device validation needed) | FAIL |
| F3-14 | Messages/appointments/Cal.com/resource hub API tests | No dedicated specs | NOT TESTED |

## Phase 4 update (evidence-backed)

| ID | Area | Evidence | Status |
|---|---|---|---|
| P4-PERF-01 | Mobile profiling | No device/emulator/SDK | BLOCKED |
| P4-PERF-02 | API latency / load test | No harness; production load-testing forbidden | NOT TESTED |
| P4-DB-01 | PostgreSQL performance | Schema/index/FK evidence from isolated PG18.7; no EXPLAIN measurements | PARTIAL |
| P4-REDIS-01 | Live Redis concurrency | Historical live run FAILED before fix; corrected script not yet re-run | BLOCKED |
| P4-NET-01 | Offline/network runtime | Code reviewed; no device | PARTIAL |
| P4-STAB-01 | Long-session stability | No native runtime | BLOCKED |
| P4-FIX-01 | Redis atomic consume | Fixed in `6565ff0`; unit tests PASS | FIXED IN CODE |
| P4-HYGIENE-01 | Request timeout/backoff | Missing in `api-client.ts` | P2 OBSERVATION |

## Phase 5 update (evidence-backed)

| ID | Area | Evidence | Status |
|---|---|---|---|
| P5-VIS-01 | Per-screen visual audit | No device/emulator; shell only | BLOCKED |
| P5-FUNC-01 | Functional testing | API suites PASS; UI runtime not executable | PARTIAL |
| P5-AUTH-01 | Google OAuth E2E | Device + credentials unavailable | BLOCKED |
| P5-CALC-01 | Calorie/macronutrient unit tests | No pure calculation module exists | BLOCKED |
| P5-NAV-01 | Navigation linking | Absent; safe implementation needs device validation | FAIL |
| P5-IOS-01 | iOS runtime | Apple credentials missing | BLOCKED |
| P5-AND-01 | Android device testing | No SDK/adb/emulator/device | BLOCKED |
| P5-SEC-01 | Security review | No control weakened; rotation still pending | REVIEWED |
| P5-DOC-01 | Phase 5 documentation | `docs/audit/phase-5/` (13 files) | PASS |

## Phase 6 update (evidence-backed)

| ID | Area | Evidence | Status |
|---|---|---|---|
| P6-ENV-01 | Android toolchain | Java 17 JRE only; no javac, SDK, adb or emulator | BLOCKED |
| P6-DEV-01 | Device visual/functional QA | No device available | BLOCKED |
| P6-RED-01 | Redis live re-run | Needs deployment + container terminal | BLOCKED |
| P6-CRED-01 | DB credential rotation (P0) | Operator access required | BLOCKED |
| P6-DEP-01 | Dependency triage | 77 advisories; not re-run | REVIEWED |
| P6-IOS-01 | iOS release | Apple credentials missing | BLOCKED |
| P6-DOC-01 | Phase 6 documentation | `docs/audit/phase-6/` (15 files) | PASS |

## Phase 8 update (evidence-backed)

| ID | Area | Evidence | Status |
|---|---|---|---|
| P8-DEF-01 | Meals This Week / Your Progress white screen | Root cause: chart had `minHeight:190` while columns used `height:'100%'` inside `ScrollView`; chart grew to viewport bottom and hid insight/Weight | FIXED AND VERIFIED IN CODE |
| P8-FIX-01 | Production fix | `bc0a656`: explicit `chart.height:190`, `safeCount()` normalization, malformed-day filtering, chart testID | FIXED AND VERIFIED IN CODE |
| P8-TEST-01 | Regression tests | `ProgressPatternsScreen.test.tsx`: 7 tests; component suite 11/11, frontend unit 35/35, backend unit 64/64 | PASS |
| P8-SUITE-01 | Full suites | Frontend TS PASS, Playwright 104 passed/1 skipped, Expo install check PASS, backend TS PASS | PASS |
| P8-BUILD-01 | Corrected preview APK | EAS `07370140-9208-4fe2-88d6-e961cebc3f74`, commit `bc0a656`, FINISHED, 161,793,335 bytes | PASS |
| P8-DEV-01 | Device verification, NOTE 23 | Android 14 / SDK 34 / 1080×2460 @480dpi; installed and retested; chart bounded `[51,1139][1029,1623]`; insight, check-ins, Weight, disclaimer reachable; revisit stable; no app errors | FIXED AND DEVICE VERIFIED |
| P8-REPRO-01 | Before evidence | Old build `044b2e79` from `47f99b3`: chart `[51,1139][1029,2338]` → `[51,106][1029,2338]`; no JS/native error | REVIEWED |
| P8-VP-01 | Viewport/OS/font coverage | Only NOTE 23 physically tested. 320–360, 361–393, 394–430, 431+, Android 10–13/15–16, font/display scaling, landscape, iOS: NOT TESTED | PARTIAL |
| P8-API-01 | Production API shape | `/api/progress`, `/api/hunger`, `/api/weight` returned 401 unauthenticated; no credentials used; malformed-data handling covered by unit tests | REVIEWED |
| P8-CAL-01 | Cal.com phone books video | Public phone event `7735026` / video `7621486`; `/api/cal/config` reports both consultation event IDs as `7621486`, booking URL `/truediet/30min`; phone number not sent by app | BLOCKED |
| P8-DOC-01 | Phase 8 documentation | `docs/audit/phase-8/MEALS_THIS_WEEK_WHITE_SCREEN.md`, `CAL_COM_PHONE_VIDEO_EVENT_MISMATCH.md`, screenshots/ | PASS |
