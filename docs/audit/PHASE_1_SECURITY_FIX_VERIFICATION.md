# Phase 1 Security Fix Verification

No new application-level defect was confirmed in this phase, so no new code fix was required. This table records the security fixes completed earlier in the program and their regression evidence.

| Fix | Backend commit | Regression evidence |
|---|---|---|
| OAuth state mandatory, single-use, atomic | `9a5a0b5` | 5 API tests (missing/invalid/expired/replay/concurrent) |
| JWT honored only with a live session | `9e6fbb6` | Expired-session and logout-all/deletion tests |
| Rate limiting (IP + hashed account, fail-closed) | `9e6fbb6`, `a536e41`, `6565ff0` | 7 API tests + 8 unit tests |
| Trusted-hop client IP (no first-XFF trust) | `a536e41` | Unit tests for forged hops and X-Real-IP |
| Atomic Lua consume for Redis limiter | `6565ff0` | Unit tests incl. concurrency |
| Request body caps (incl. chunked, multipart, voice) | `a536e41` | Unit + HTTP 413 tests |
| Security headers incl. HSTS in production | `9e6fbb6`, `438f137` | Header and HSTS-mode tests |
| Account deletion requires confirm + password | `4616d1c` | 6 API tests |
| ErrorBoundary logs error name only | frontend `2819a86` | 4 component tests |

Latest full runs in this program: backend 50/50 unit, frontend 35/35 unit + 4/4 component, Playwright 104 passed / 1 skipped of 105, PostgreSQL 18.7 migration+seed PASS, isolated restore PASS.

Not fixed (no access or out of scope): credential rotation, Traefik trust, payment provider, push credentials, Apple signing.
