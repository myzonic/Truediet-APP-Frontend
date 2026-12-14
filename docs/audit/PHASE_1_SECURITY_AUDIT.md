# Phase 1 Security Audit

Baseline: frontend `fef98f9`, backend `6565ff0` (both = origin/main, clean). Evidence from executed tests in this program; no claim is made merely because middleware exists.

| ID | Area | Source | Evidence | Status |
|---|---|---|---|---|
| SEC-01 | Auth: register/login/logout/refresh | server/src/routes/auth.ts | auth-session, security API tests | PASS |
| SEC-02 | JWT validation requires live session | server/src/lib/session.ts | expired-session + revocation tests | PASS |
| SEC-03 | Session invalidation (logout-all, deletion) | auth.ts, account.ts | API tests | PASS |
| SEC-04 | Password hashing (scrypt) / reset / verification | lib/password.ts, auth.ts | unit tests, non-enumeration test | PASS |
| SEC-05 | Google OAuth state/callback | auth.ts | 5 API tests (missing/invalid/expired/replay/concurrent) | PASS |
| SEC-06 | Member ownership isolation | profile, saved, subscription, notifications, tracking | API tests across 6 domains | PASS |
| SEC-07 | Staff/admin authorization | diagnostics.ts, messages.ts | staff-key tests (valid/invalid) | PASS |
| SEC-08 | CORS | index.ts | allow-list test | PASS |
| SEC-09 | Security headers | lib/securityHeaders.ts | header + HSTS tests | PASS |
| SEC-10 | Rate limiting | lib/rateLimit.ts | 7 API + unit tests; Redis when configured | PASS (proxy trust unverified) |
| SEC-11 | Body limits (incl chunked) | lib/bodyLimit.ts | unit + HTTP tests | PASS |
| SEC-12 | Input validation | routes/* | profile/track tests | PASS (audited domains) |
| SEC-13 | SQL injection | drizzle usage | parameterized queries throughout | PASS (code review) |
| SEC-14 | XSS | mobile RN rendering; staff page HTML | RN escapes text; staff page reviewed | REVIEWED |
| SEC-15 | SSRF / URL handling | podcast listen URL validator | whitelist https, unit tests | PASS |
| SEC-16 | File upload validation | voice.ts | size/mime caps, 413 tests | PASS (live provider not tested) |
| SEC-17 | Error handling | index.ts onError | generic 500, no stack traces | PASS |
| SEC-18 | Logging | logger() | method/path only; ErrorBoundary logs name only | PASS (code review) |
| SEC-19 | Secrets in Git | both repos | secret-pattern scans clean; env files ignored | PASS |
| SEC-20 | Dependency security | npm audit | 77 vulnerabilities (64 moderate, 10 high, 3 critical) across the dev+app tree | REVIEWED - needs triage |

No application-level FAIL remains confirmed. The P0 is credential exposure (operator-only, see `PHASE_1_DATABASE_CREDENTIAL_ROTATION.md`).
