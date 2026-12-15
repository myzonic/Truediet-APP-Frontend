# Phase 6 Push Readiness

| Item | Status |
|---|---|
| Expo push token registration (app) | Implemented (`getExpoPushTokenAsync`, `/api/push-tokens`) |
| Backend token storage | Implemented (`push_tokens`, unique per device, owner 409) |
| Device registration endpoint | Implemented (`POST /api/devices` alias) |
| Permission prompts | Implemented (POST_NOTIFICATIONS + runtime request) |
| Notification channels | Implemented, matching backend category channels |
| Payload + navigation destination | Implemented (whitelisted deeplink parser) |
| `EXPO_ACCESS_TOKEN` in deployment | MISSING (documented in release notes) |
| FCM/APNs credentials | Not verified; `google-services.json` exists locally |
| Real notification delivery | BLOCKED |

Operator must configure `EXPO_ACCESS_TOKEN`, EAS push credentials for Android/iOS, and test on a real device. No token or secret was printed.
