# Post-content QA and production-readiness audit

Date: 2026-12-22
Source verified: frontend `2fe3fed` (`origin/main`)

## Inventory

- 67 MainNavigator stack declarations
- 9 onboarding stack declarations
- 5 bottom-tab declarations
- 41 screen files and 74 screen component implementations

The declaration totals overlap; they are not a claim of 81 unique screens.

## Automated verification

- Frontend static regression suite: **42 passed, 0 failed**.
- Backend build at pushed Cal.com commit `8641e2d`: TypeScript build passed.
- Backend unit suite: **84 passed, 0 failed**.
- Cal.com integration harness: blocked because the local embedded database could not start in this Windows session (`uv_os_get_passwd` returned `ENOMEM`); no production booking was attempted.
- Component suite: blocked because Jest is not installed in the checkout.
- Repository-wide TypeScript: blocked by missing existing dev/test packages (`@playwright/test`, `@testing-library/react-native`, Jest types); affected production files had no reported errors.

## Platform checks

- Expo SDK 54.0.0, React Native 0.81.5, iOS deployment target 16.4, bundle ID
  `com.truediet.truedietwelcome`, version `1.0.0`, iOS build number `1`.
- iOS simulator/physical-device visual testing: **not verified** in this Windows
  session; no simulator session was available.
- Android configuration targets compile/target SDK 35 and min SDK 24.
- Android debug build was attempted from the committed source. It failed before
  compilation because the checked-in Gradle wrapper is 8.10.2 while the resolved
  Android Gradle Plugin requires Gradle 8.13. This is a reproducible build
  blocker, not a claimed APK result. Android 17 device verification was not
  performed.
- `app.json` still declares `android.permission.CAMERA`; no camera feature was
  found in the frontend source. This should be removed or justified in a
  separately approved Android change.

## Functional/security findings

The route inventory and backend endpoint review found authenticated ownership
checks for tracking, messaging, saved content, appointments, registrations,
voice transcription, account export/deletion, push tokens, and subscriptions.
The pushed Cal.com integration keeps webhook HMAC verification and server-side
identity checks. No secrets or production data were changed.

## Release blockers

1. Install/align the Android Gradle wrapper with the Android Gradle Plugin, then
   rebuild and install an APK on a real device or emulator.
2. Install the missing Jest/React Native Testing Library/Playwright packages and
   rerun component and E2E suites.
3. Obtain an iOS Simulator session or physical iPhone for visual/lifecycle
   testing; no physical-device claim is made here.
4. Configure and verify payment provider integration before enabling Premium
   checkout. Current backend returns `paymentsConfigured: false` unless provider
   credentials or the explicit enable flag are present.

