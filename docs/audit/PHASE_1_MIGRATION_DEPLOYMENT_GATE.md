# Phase 1 Migration & Deployment Gate

## Verified facts
- Backend startup (`server/src/index.ts` `startServer()`) always executes `ensureMigrationBaseline()` → `migrate()` → `seedContent()` **before** serving. If a migration fails, the process exits and never serves.
- Dokploy is documented to **auto-deploy on push to `main`** (`docs/release/BACKEND.md`). Deployment therefore implies migration execution.
- The production backup journal (Phase 0E) shows **all 20 migrations applied**, latest `0019` at 2026-12-02T08:26:40Z. 0010/0011 are applied; no re-run occurs.
- Production backup was restored successfully into an isolated PostgreSQL 18.7 cluster (32 tables, journal 20).
- Rollback: 0018/0019 are additive, so redeploying the previous image after them is safe.

## Gap
There is no gate separating code deployment from migration execution: any backend push can migrate production unattended, with no verified pre-deployment backup in the pipeline.

## Recommended gate (requires Dokploy access, BLOCKED)
1. Disable auto-deploy for the backend, or require manual approval per deployment.
2. Pre-deploy: take and verify a backup (documented procedure).
3. Run `GET /api/diagnostics/migrations` after deploy with the staff key; `pending` must be `[]`.
4. Post-deploy health check; rollback by redeploying the previous image.

No migration was run and no production startup configuration was changed in this phase.
