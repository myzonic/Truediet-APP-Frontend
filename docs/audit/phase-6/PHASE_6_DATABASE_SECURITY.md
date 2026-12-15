# Phase 6 Database Security

| Item | Status |
|---|---|
| Exposed production DB credential rotation (P0) | **BLOCKED** - requires Dokploy + database admin access; nothing was retrieved, printed or changed |
| Production database integrity | Verified earlier by an isolated restore of the production backup (32 tables, journal 20 rows) |
| Production modifications in this phase | None |

Rotation procedure (operator, from `PHASE_1_DATABASE_CREDENTIAL_ROTATION.md`):
1. Take and verify a fresh backup (restore drill already PASSED).
2. Create a new PostgreSQL role with equivalent privileges.
3. Store the new password directly in Dokploy's environment editor; keep a copy in an approved vault.
4. Redeploy the backend and verify `GET /health` shows `database: connected`.
5. Verify sign-in and one authenticated API call, and confirm the migration diagnostic shows `pending: []`.
6. Revoke the old role (`NOLOGIN`, then drop after a grace period).
7. **Rollback:** restore the previous secret in Dokploy until step 5 succeeds.

Credential exposure review: the old secret appeared in chat; it was never written to a repository file, log or commit by the auditor.
