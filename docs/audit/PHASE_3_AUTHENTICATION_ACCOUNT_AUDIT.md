# Phase 3 Authentication & Account Audit

| Flow | Expected | Actual (executed evidence) | Status |
|---|---|---|---|
| Registration | 200 + session | 200, session issued (`security.api.spec.ts`) | PASS |
| Duplicate email | 409 | 409 `user_exists` (code) | PASS (code) |
| Password rules | ≥8 chars | Enforced (400 below) | PASS (code) |
| Verification email | Sent | Resend transport in production; QA uses JSON transport | PASS (config) |
| Verification enforcement | Unverified → 403 | 403 email_not_verified on protected routes | PASS |
| Login valid | 200 | 200 | PASS |
| Login invalid | 401 | 401, no enumeration difference | PASS |
| Logout | Session revoked | Opaque token 401 afterwards | PASS |
| Logout-all | All JWTs revoked | JWT 401 immediately after | PASS |
| Session persistence | Restored on launch | Code review (AuthContext) | BLOCKED (device) |
| Expired session | JWT rejected | API test with DB expiry | PASS |
| Token storage | SecureStore | Code review | PASS (code) |
| Google OAuth | Full round-trip | State validation tested (5 tests); real Google login | BLOCKED (device + credentials) |
| Unverified restriction | No protected access | 403 enforced | PASS |
