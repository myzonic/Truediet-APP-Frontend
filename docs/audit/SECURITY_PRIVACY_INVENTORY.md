# Security & Privacy Inventory

No claim of HIPAA certification is made. TrueDiet handles nutrition-related personal data and must be treated as sensitive.

| Area | Status | Evidence |
|---|---|---|
| Authentication | Implemented: 17 auth endpoints, scrypt hashes, JWT + opaque sessions | auth-session/expiry specs |
| Session security | Expiry checked; JWT requires live session; logout/logout-all revoke | 8 API tests |
| Password handling | scrypt hashing, timing-safe compares, no plaintext logs | unit + code review |
| Email verification | Enforced on protected routes (403 for unverified) | code + API tests |
| Role-based authorization | Member sessions, staff key (`x-dietitian-key`), owner-scoped queries | diagnostics/screens specs |
| API validation | Per-route type checks, UUID guards, array/limit checks | tracking/profile specs |
| Rate limiting | IP + hashed account keys; Redis-backed when configured; fail-closed | 7 API + 6 unit tests |
| CORS | Explicit allow-list, no wildcard with credentials | API test |
| Secure headers | nosniff, frame DENY, referrer, COOP, HSTS in production | API test + unit test |
| Token storage (mobile) | Expo SecureStore | code review |
| Sensitive logging | No bodies/tokens logged; error boundary logs error name only | code review + component test |
| Secret exposure | Production DB credential was shared in chat → **rotation pending** | Phase 0 |
| Database access | API-only from mobile (no pg client in frontend) | dependency inventory |
| File upload validation | Voice: mime/size caps (20 MiB, 21 MiB HTTP cap) | voice-size spec |
| Deep-link handling | Scheme configured; no navigation linking; OAuth callback parsed manually | code review |
| OAuth state/callback | Mandatory, single-use, atomic state; redirect allow-listed; code exchanged server-side | 5 API tests |
| User data boundaries | Owner-scoped routes verified for profile/saved/subscription/notifications/registrations | API suite |
| Account deletion | Confirm string + password re-auth; session invalidated; cascade FK | 6 API tests |
| Privacy policy / data handling | Docs exist (`docs/release/SECURITY-PRIVACY.md`); DMARC not published; no BAA | docs audit |
| Export/audit gaps | No export job queue, no audit logs | Phase 0 audit |

Open risks: production DB credential rotation (P0/P1), Traefik header trust unverified (P1), in-memory limiter if Redis is absent (P2), no DMARC (P2), no MFA (P2).
