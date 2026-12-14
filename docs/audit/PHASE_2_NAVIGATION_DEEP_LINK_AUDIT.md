# Phase 2 Navigation & Deep-Link Audit

| Item | Evidence | Status |
|---|---|---|
| Registered routes | `MainNavigator.tsx`: 67 `Stack.Screen` entries; `MainTabNavigator.tsx`: 5 tabs; onboarding stack: 8 routes | PASS (registered) |
| Navigation nesting | Root stack → onboarding / main stack → tabs | REVIEWED |
| Back behavior | `goBack` handlers on shells and headers | REVIEWED; runtime NOT TESTED |
| React Navigation linking config | **Absent** (`NavigationContainer` has no `linking` prop) | FAIL (confirmed gap) |
| App scheme | `truediet` (app.json) + Android intent filters (`truediet`, `com.truediet.truedietwelcome`, `exp+true-diet-welcome`) | PASS |
| OAuth callback | Handled manually via `WebBrowser.openAuthSessionAsync` + `Linking.parse` in `src/lib/auth-service.ts` | REVIEWED; device NOT TESTED |
| Password reset / email verification links | Route to the backend's web pages (`/reset`, `/verify-email`), not app screens | REVIEWED |
| Notification navigation | Push data mapped to screens via `resolveNotificationTarget` + `navigationRef` | PASS (unit tests for deeplink parser) |
| Invalid/unknown routes | No linking means URLs are ignored; no crash | REVIEWED |

## Recommended next action (not implemented)
Add a React Navigation `linking` configuration that maps only safe paths to routes (for example `webinars/:slug`, `podcast/:slug`, `resources`), while excluding the OAuth callback path so the existing manual handling is preserved. This must be validated on a device or on the web build before shipping; it was not implemented in this phase because it cannot be verified without a device run and risks breaking the OAuth flow.
