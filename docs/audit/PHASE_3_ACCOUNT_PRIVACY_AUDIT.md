# Phase 3 Account & Privacy Audit

| Check | Evidence | Status |
|---|---|---|
| Profile editing | `PATCH /api/auth/profile`, `POST /api/profile` | PASS (API) |
| Password changes | `POST /api/auth/change-password` (re-hashes, signs out other devices per UI copy) | REVIEWED |
| Email verification | Mandatory on protected routes | PASS |
| Session management | `GET /api/auth/sessions`, `DELETE /api/auth/sessions/:id` (backend only) | PASS (backend); no UI |
| Logout / logout-all | Revokes sessions and JWTs | PASS |
| Account deletion | `DELETE /api/account` requires `confirm: "DELETE"` and current password for password accounts | PASS |
| Re-authentication | Password verified with scrypt before deletion | PASS |
| Data ownership | Owner-scoped exports; another member never receives the data | PASS |
| Cascade removal | FK `ON DELETE CASCADE` from `user.id` on all member tables | Reviewed in PG18.7 restore (32 tables) |
| Error handling | 400 wrong confirm/password, 202 success, generic 500 envelope | PASS |

Deletion is a hard delete of the user row and everything cascading from it, including sessions, so the account and related records are removed rather than anonymised. No real production account was touched; tests used disposable QA users on an isolated database.
