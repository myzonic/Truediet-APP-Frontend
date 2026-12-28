# TrueDiet Authentication Architecture Audit

Audit baseline: frontend `68b3c29a49879c69c891c3c1b64ad37d3766745a`; current backend source inspected at desktop `server/` commit `00c9bf2fc31e5274ccb2bc0ff59804f418720205`. This is a read-only architecture comparison. No production requests, account creation, migration or authentication change was performed.

## Executive result

The current source pair is **Better Auth**, not the owner’s requested Direct PostgreSQL Authentication architecture:

- Frontend `src/lib/auth-client.ts` imports `better-auth/react`, `@better-auth/expo/client` and SecureStore. It calls `signUp.email`, `signIn.email`, `getSession`, `signOut` and `signIn.social`.
- Backend `server/src/lib/auth.ts` calls `betterAuth(...)` with the Drizzle PostgreSQL adapter and the Better Auth Expo plugin. `server/src/index.ts` mounts `auth.handler` on `/api/auth/**`.
- The database is PostgreSQL, but using PostgreSQL through Better Auth is not the same as the owner’s custom direct-auth API contract.
- A historical custom implementation exists in backend commit `3597630` and frontend commit `43da059`, but it is not the current source pair and is not safe to restore without an approved migration/security plan.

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

## Historical custom PostgreSQL implementation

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

The historical implementation is not approved for restoration because the inspected code has concrete security gaps:

1. `createJWT` produced an unsigned base64url payload, and `verifyJWT` parsed it without a cryptographic signature.
2. `requireAuthUser` checked only the JWT user ID and did not bind the JWT to a specific database session row.
3. `refresh` validated the unsigned JWT but did not validate or renew the matching database session.
4. Logout deleted a database session by a submitted token, while protected requests authenticated from the separate unsigned JWT.
5. Session and JWT lifetimes were not validated together.

These facts explain the Better Auth discrepancy; they do not authorize an architecture switch. The owner’s Direct PostgreSQL Authentication requirement remains an approval gate.

## Required decision before implementation

The owner must choose one documented contract:

1. Restore/harden the historical direct-auth API while preserving existing password hashes and defining a safe Better Auth-to-custom migration, or
2. Explicitly approve Better Auth as the final architecture, which would contradict the current Direct PostgreSQL requirement.

No migration, endpoint alias, database change, password rewrite, production smoke test or code switch was performed.

## Required QA evidence before release

Against an isolated QA database only: registration, password hashing/verification, correct/incorrect login, session creation and restart persistence, current-user retrieval, logout invalidation, verification required/optional behavior, reset, Google callback, protected routes, expired/revoked sessions and simultaneous sessions. Production authentication was not exercised.

