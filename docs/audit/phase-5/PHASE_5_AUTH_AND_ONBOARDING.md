# Phase 5 Auth and Onboarding

Executed (API): register 200, duplicate 409, login 200/401, logout, logout-all (JWT 401 immediately), expiry (JWT rejected), verification enforcement (403), deletion with confirm+password (202), OAuth state (5 tests). PASS.

Google OAuth end-to-end: BLOCKED (requires a device/browser and Google test credentials; a redirect alone is not accepted as evidence).

Onboarding (8 routes): persistence, ordering, returning-user restore and profile load were code-reviewed; the full UI journey is BLOCKED without a device. Email verification remains mandatory and was not weakened. Public content stays accessible as before.
