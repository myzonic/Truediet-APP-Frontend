# TrueDiet Authentication Architecture Audit

Audit baseline: frontend `68b3c29a49879c69c891c3c1b64ad37d3766745a`; GitHub backend `origin/main` commit `6692ef06401125c698458fc8bb5f7b2e80a25d5c`. The desktop backend checkout at `00c9bf2` is stale and was not used as the source of truth. This is a read-only architecture comparison. No production requests, account creation, migration or authentication change was performed.

## Executive result

The current frontend review branch is **Better Auth**, while the fetched GitHub backend `origin/main` is **custom Direct PostgreSQL Authentication**. They are not a compatible release pair:

- Frontend `src/lib/auth-client.ts` imports `better-auth/react`, `@better-auth/expo/client` and SecureStore. It calls `signUp.email`, `signIn.email`, `getSession`, `signOut` and `signIn.social`.
- Backend `6692ef0` mounts custom routes from `server/src/routes/auth.ts` under `/api/auth`, and protected routes use `src/lib/session.ts` and signed bearer JWTs.
- The desktop backend at `00c9bf2` still contains Better Auth, which explains the earlier local mismatch; it is not the GitHub backend source of truth.
- The GitHub custom backend is closer to the owner’s requirement, but it still has security blockers and must not be treated as production-ready without approval and hardening.

## Current Better Auth contract

| Operation | Current frontend call | Current backend surface | Result of source comparison |
|---|---|---|---|
| Register | `authClient.signUp.email({ name, email, password })` in `src/screens/AccountSetupScreen.tsx` and `src/screens/extended/ExtendedScreens.tsx` | Better Auth handler under `/api/auth/**` | Compatible only with the Better Auth contract; not `/api/auth/register`. |
| Login | `authClient.signIn.email({ email, password })` | Better Auth handler under `/api/auth/**` | Compatible only with Better Auth. |
| Session | `authClient.getSession({})` in `src/context/AuthContext.tsx` | Better Auth session handler; protected routes call `auth.api.getSession` | Compatible only with Better Auth cookies/headers and Expo client plugin. |
| Logout | `authClient.signOut({})` | Better Auth handler | Separate from account deletion in current source. |
| Reset | Better Auth client reset method in auth screens | Better Auth reset handler; one-hour, single-use email token | Email configuration is guarded, but end-to-end delivery is not verified. |
| Verification | Better Auth email verification APIs | Better Auth verification handler; `EMAIL_VERIFICATION_ENABLED` controls sending, and `requireEmailVerification` is unset | Verification is not mandatory in current source. |
| Google OAuth | `authClient.signIn.social({ provider: 'google', ... })` | Better Auth Google provider only when `GOOGLE_CLIENT_ID/SECRET` exist | Configuration and callback flow are not verified. |

## Historical and current custom PostgreSQL implementation

Backend commit `3597630` added `src/routes/auth.ts`, `src/lib/password.ts` and `src/lib/session.ts`; frontend commit `43da059` added `src/lib/auth-service.ts` and changed the client to `/api/auth/register`, `/login`, `/logout`, `/refresh`, `/me` and `/session`.

Historical endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/logout-all`
- `POST /api/auth/refresh`
- `GET /api/auth/me`
- `GET /api/auth/session`
- verification/reset routes in the same custom route module

The fetched GitHub custom implementation has concrete security gaps that remain open:

1. `src/lib/password.ts` now signs HS256 JWTs, but `getJwtSecret()` still falls back to the hardcoded string `truediet-production-jwt-signing-secret-v1` when no configured secret exists.
2. `verifyJWT()` still accepts a legacy single-segment unsigned token fallback for rolling upgrades.
3. `src/lib/session.ts` checks that the user has any live session, but does not bind the JWT `jti` to the exact database session row that issued it.
4. Refresh issues a new JWT after validating the token but does not renew or bind the matching database session.
5. Logout/revocation behavior and JWT/session expiry are not yet proven by isolated end-to-end tests against a QA database.

The earlier historical commit `3597630` had the more severe unsigned-token implementation; GitHub `6692ef0` partially hardened it but retained the fallback/secret/session-binding blockers above.

These facts explain the Better Auth discrepancy; they do not authorize an architecture switch. The owner’s Direct PostgreSQL Authentication requirement remains an approval gate.

## Required decision before implementation

The owner must choose one documented contract:

1. Restore/harden the historical direct-auth API while preserving existing password hashes and defining a safe Better Auth-to-custom migration, or
2. Explicitly approve Better Auth as the final architecture, which would contradict the current Direct PostgreSQL requirement.

No migration, endpoint alias, database change, password rewrite, production smoke test or code switch was performed.

## Required QA evidence before release

Against an isolated QA database only: registration, password hashing/verification, correct/incorrect login, session creation and restart persistence, current-user retrieval, logout invalidation, verification required/optional behavior, reset, Google callback, protected routes, expired/revoked sessions and simultaneous sessions. Production authentication was not exercised.

