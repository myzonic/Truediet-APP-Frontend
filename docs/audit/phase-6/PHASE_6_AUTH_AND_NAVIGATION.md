# Phase 6 Auth and Navigation

| Item | Status |
|---|---|
| Auth API flows (register/login/logout/logout-all/expiry/verify/delete) | PASS (executed specs) |
| Google OAuth end-to-end | BLOCKED - needs a device/browser and Google test credentials; production reports it enabled but a redirect alone is not evidence |
| Session persistence / restoration on device | BLOCKED |
| React Navigation linking config | FAIL - still absent |
| OAuth callback preservation | Manual `Linking.parse` flow retained (code review) |
| Email verification / password reset links | Backend web pages (reviewed) |
| Push notification destinations | Whitelisted parser + navigationRef (unit tests PASS) |
| Unknown routes / malformed links | Safely ignored (no linking) |
| Android hardware back button | BLOCKED |
| Deep links on Android | BLOCKED (no device) |

Linking implementation remains deferred: adding it is only safe with a device run that proves the OAuth callback still works.
