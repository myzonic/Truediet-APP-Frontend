# Phase 1 Database Credential Rotation

## Finding SEC-20 / P0-1
- **Severity:** P0
- **Component:** Dokploy environment for the True Diet backend (`DATABASE_URL`) and the Dokploy PostgreSQL service.
- **Evidence:** A production database credential was pasted into the project chat earlier in the program. Its value is not reproduced here.
- **Root cause:** Secret handled outside its secure store; anyone with the transcript could connect.
- **Status:** **BLOCKED** - requires operator access to Dokploy and the database host. Nothing was retrieved, printed, generated or changed by the auditor.
- **Impact:** Full read/write access to production member data if the credential is used maliciously.

## Safe rotation procedure (operator)
1. In Dokploy, list every service that reads `DATABASE_URL` (backend app; any worker shares the same container env).
2. With DB admin access, create a **new role** with the same privileges as the current app role (do not drop anything).
3. Paste the new role's password **directly into Dokploy's environment editor** (never into chat, a file or shell history). Keep a copy in an approved secret vault.
4. Redeploy the backend in a maintenance window.
5. Verify: `GET https://api.true-diet.com/health` → `database: connected`, `schema: complete`; sign-in and one authenticated API call succeed.
6. Only after verification: `ALTER ROLE <old> NOLOGIN;` then drop it after a grace period.
7. **Rollback:** restore the previous secret in Dokploy until step 6 succeeds.

## Why old-credential revocation waits
PostgreSQL has one password per role; revoking before the new connection is verified risks a lockout of the backend.
