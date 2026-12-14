# Phase 3 Frontend ↔ Backend Contract Audit

All 18 frontend API service modules were mapped to backend routes (see `FRONTEND_BACKEND_INTEGRATION_MATRIX.md`).

| Check | Result |
|---|---|
| Incorrect HTTP methods | None found |
| Mismatched request fields | None found |
| Mismatched response fields | None found in audited domains; services read optional keys defensively |
| Incorrect status handling | Errors carry `status`/`code`; 401 vs 403 handled separately |
| Missing error handling | Most services catch and surface; a few silent catches were reviewed and justified |
| Duplicate requests | Guards on submit-heavy screens (registration, weight, save, delete, export) |
| Stale frontend state | Reload on focus + stale-response guards (Progress, Saved) |
| Race conditions | Sequence guards in Progress; DB row locks for registration capacity |
| Missing ownership checks | None found; backend scopes by session user |
| Unused endpoints | `subscription/webhook`, `auth/sessions` (UI missing), diagnostics/email |
| Incorrect environment URLs | None; release bundle uses `https://api.true-diet.com` |

Untested domains (no dedicated API specs yet): messages, appointments, Cal.com, resource hub. They are marked NOT TESTED rather than PASS.
