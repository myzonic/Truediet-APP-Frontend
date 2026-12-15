# Phase 6 Functional QA

Distinguishing executed functional tests from blocked device flows.

| Area | Automated evidence (executed) | Device flow |
|---|---|---|
| Auth (register/login/logout/logout-all/expiry/verification/deletion) | PASS (API specs) | BLOCKED |
| Google OAuth | State validation PASS (5 tests) | BLOCKED (device + Google creds) |
| Content/recipes/saved | PASS (API specs) | BLOCKED |
| Webinars/registrations | PASS (capacity 10/30 ×5, join URL) | BLOCKED |
| Notifications inbox | PASS (API) | BLOCKED |
| Tracking (meals/water/hunger/weight/progress) | PASS (8 tests) | BLOCKED |
| Plans/subscription/preferences/profile/privacy | PASS (API specs) | BLOCKED |
| Voice food logging | Size/auth guards PASS | BLOCKED (live STT/device) |
| Push delivery | Mocked provider tests PASS | BLOCKED (credentials) |
| Offline/reconnect queue | Code reviewed | BLOCKED |
| Deep links / hardware back / keyboard / permissions | - | BLOCKED |

Latest full automated run in this program: Playwright 104 passed, 1 skipped of 105; backend unit 50/50; frontend unit 35/35; component 4/4.
