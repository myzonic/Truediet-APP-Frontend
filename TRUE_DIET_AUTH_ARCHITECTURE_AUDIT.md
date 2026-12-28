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

## Exact compatibility matrix: current frontend versus GitHub backend

| Flow | Frontend request currently generated | GitHub custom backend route/contract | Compatibility |
|---|---|---|---|
| Register | Better Auth `POST /api/auth/sign-up/email`, payload `{ name, email, password }`, Better Auth response envelope and cookie handling | `POST /api/auth/register`, same core fields, response `{ user, session, token, verificationEmailSent }` and `truediet_session` cookie | **Incompatible endpoint and response/session contract** |
| Login | Better Auth `POST /api/auth/sign-in/email`, Better Auth envelope/cookie | `POST /api/auth/login`, response `{ user, session, token }` | **Incompatible endpoint and response/session contract** |
| Current session | Better Auth client calls `GET /api/auth/get-session` and reads Better Auth session shape from SecureStore/cookie plugin | `GET /api/auth/session`, accepts `Authorization: Bearer <JWT|session-token>` or `truediet_session` cookie | **Incompatible path and token storage contract** |
| Current user | No direct custom `/me` call in current frontend auth client | `GET /api/auth/me`, returns `{ user }` and blocks unverified users with 403 | **Not wired** |
| Logout | Better Auth `POST /api/auth/sign-out` and Better Auth cookie/token cleanup | `POST /api/auth/logout`, body token optional; clears `truediet_session` and deletes a session row by supplied token | **Incompatible endpoint; exact-session revocation not guaranteed** |
| Refresh | No verified custom refresh call in current frontend | `POST /api/auth/refresh`, body `{ token }`, issues a new JWT but does not rotate/bind the database session | **Not wired and security-incomplete** |
| Password reset request | Better Auth `POST /api/auth/request-password-reset`, `redirectTo` option | `POST /api/auth/forgot-password`, email-based custom token flow | **Incompatible endpoint/payload** |
| Verification email | Better Auth `POST /api/auth/send-verification-email`, `callbackURL` | `POST /api/auth/verify-email` with email, plus `/verify-email/confirm` | **Incompatible endpoint/payload** |
| Google OAuth | Better Auth `POST /api/auth/sign-in/social` plus Expo authorization proxy/deep link | `GET /api/auth/google/start` then `/google/callback`, state stored in `verification` | **Different flow and callback contract** |
| Protected API calls | `apiFetch` tries `authClient.getCookie()` and sends a `Cookie` header only | Backend accepts `truediet_session` cookie or `Authorization: Bearer`; current cookie name/format is not proven to match Better Auth | **Not proven; likely incompatible** |

The frontend cannot be made compatible by changing only a URL: the request paths, response envelope, cookie name, SecureStore behavior, verification semantics and Google callback flow all differ.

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

## Implementation status (owner-approved remediation)

The isolated backend review worktree now preserves Direct PostgreSQL Authentication. The frontend review worktree no longer imports Better Auth and uses the custom `/api/auth/*` contract with Expo SecureStore bearer-token persistence.

### Canonical contract

| Operation | Contract |
|---|---|
| Register/login | `POST /api/auth/register` or `/login` with `{name?,email,password}`; response contains `user`, `session`, `token`. |
| Restore/current user | `GET /api/auth/session` or `/me` with `Authorization: Bearer <token>`. The exact session row is returned; no token is minted by a read. |
| Refresh | `POST /api/auth/refresh` with the authenticated bearer/cookie only. The database session `jti` and opaque token rotate atomically. Body-only arbitrary tokens are not accepted. |
| Logout | `POST /api/auth/logout`; revokes only the exact authenticated session. `logout-all` remains explicit and user-scoped. |
| Verification/reset | Existing `/verify-email`, `/verify-email/confirm`, `/forgot-password`, `/reset-password` routes remain custom-auth routes. |
| Google OAuth | State is single-use and allow-listed; callback redirects with a short-lived one-time `code`, never an access/session token. Native client exchanges it at `POST /api/auth/google/exchange`. |

### Security controls implemented

- JWT secret fallback removed; `JWT_SECRET`/`AUTH_SECRET` must be at least 32 characters or signing/verification fails closed.
- Exactly three signed HS256 JWT segments are required; algorithm, signature, expiry, `iat`, `userId` and `jti` are validated. Unsigned legacy tokens are rejected.
- `session.jti` migration `0020_auth_session_jti.sql` binds each JWT to its exact live user session. Existing rows are not deleted; legacy sessions require controlled re-login.
- Refresh rotates `jti`, opaque token and expiry using an exact-row update, making replay of the prior token fail.
- Password hashes are preserved; existing bcrypt/scrypt formats remain verifiable and successful legacy logins upgrade using the existing secure bcrypt path. No password or user-data migration was run.

## Migration/user impact

The migration adds one nullable column and a unique index only. It does not delete profiles, meals, check-ins, weights or other user data. Tokens issued before the migration have no bound `jti` and will be rejected, so affected users must sign in again. Rollback requires restoring the prior application/schema pair; do not drop the column while hardened code is deployed.

## Verification evidence

Backend build passed and 94 isolated unit/security/content tests plus the migration-journal test passed. Frontend TypeScript passed after the custom client integration. No production API/database/authentication request was made. Physical simulator/device verification remains outstanding.

## Required decision before implementation

The owner must choose one documented contract:

1. Restore/harden the historical direct-auth API while preserving existing password hashes and defining a safe Better Auth-to-custom migration, or
2. Explicitly approve Better Auth as the final architecture, which would contradict the current Direct PostgreSQL requirement.

No migration, endpoint alias, database change, password rewrite, production smoke test or code switch was performed.

## Proposed security-remediation plan (approval required before behavior changes)

This plan preserves custom Direct PostgreSQL Authentication; it does not introduce Better Auth.

1. **Secret fail-closed:** remove the hardcoded JWT fallback. Require a configured `JWT_SECRET` (or an explicitly approved equivalent) of an owner-approved minimum strength at process startup and refuse to issue or accept JWTs when absent. Never log the value.
2. **Signed-token-only:** remove the single-segment unsigned-token fallback. Require exactly three JWT segments, verify the header algorithm is `HS256`, verify the signature with a constant-time comparison, validate `userId`, `jti`, `iat` and `exp`, and reject all legacy unsigned tokens.
3. **Exact session binding:** add a `jti` (or equivalent opaque session identifier) to the PostgreSQL `session` record. `issueUserSession` writes the same identifier into the database and JWT. Protected requests must select the exact session by `jti + userId`, require `expiresAt > now`, and reject revoked rows. Opaque session-token requests remain bound to their exact token row.
4. **Refresh rotation:** refresh must authenticate the current exact session, rotate the session identifier/token in one transaction, revoke the old row/token, issue a new JWT with the new `jti` and aligned expiry, and return the same canonical session shape. No refresh from a merely valid user ID.
5. **Logout correctness:** logout must derive the current session from the authenticated cookie/bearer token and revoke that exact row. It must not accept an arbitrary body token as authority. Logout-all remains explicit and user-scoped.
6. **Migration safety:** existing sessions cannot be safely bound to a new `jti` without a migration policy. The proposed rollout is: add nullable `jti`, issue it only for new sessions, invalidate/force re-authentication for legacy sessions at a controlled release boundary, then make `jti` non-null and enforce it. Existing password hashes remain untouched.
7. **Regression coverage:** add isolated tests for signed/unsigned/tampered tokens, missing secret, exact-session binding, revoked/expired sessions, refresh rotation, logout of one of multiple sessions, logout-all, password reset and Google callback state.

### Approval gate

The historical plan below is retained as design history; it is superseded by the implementation status above. Production deployment remains a separate approval.

## Required QA evidence before release

Against an isolated QA database only: registration, password hashing/verification, correct/incorrect login, session creation and restart persistence, current-user retrieval, logout invalidation, verification required/optional behavior, reset, Google callback, protected routes, expired/revoked sessions and simultaneous sessions. Production authentication was not exercised.

