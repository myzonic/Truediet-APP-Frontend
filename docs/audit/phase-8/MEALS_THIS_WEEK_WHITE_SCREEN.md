# Phase 8 — Meals This Week / Your Progress white-screen defect

## Scope and verdict

- Defect: **Meals This Week / Your Progress appeared white or unreachable** on NOTE 23. The stats rendered, but the weekly chart expanded until the insight and Weight sections could not be reached.
- Corrected source commit: `bc0a6561136a42b8c250f9cf4b5dc69540e6ac61`
- Corrected EAS preview build: `07370140-9208-4fe2-88d6-e961cebc3f74` (FINISHED, built from `bc0a656`)
- Backend remained unchanged at `6565ff0ae781a72459309516dfc432401321e477`.
- Device verdict: **FIXED AND DEVICE VERIFIED on the available NOTE 23**. All unavailable device/OS/font configurations are explicitly `NOT TESTED` below.

## Environment

| Item | Evidence |
|---|---|
| Frontend HEAD before fix | `47f99b31c0586dc6c1e4f088e0053bcfb6adc059`, clean, equal to `origin/main` |
| Backend HEAD | `6565ff0ae781a72459309516dfc432401321e477`, clean, equal to `origin/main` |
| Working OS | Windows 10 Pro 64-bit |
| Java | `javac 17.0.21.1` |
| ADB | `F:\tools\platform-tools\adb.exe`, adb 1.0.41 |
| Device serial | `VN2305890303656` |
| Device model | NOTE 23, SSH Telecom SMC (Pvt.) Ltd. |
| Android | 14, SDK 34 |
| Screen | 1080 × 2460 px @ 480 dpi, portrait |
| ABI | `arm64-v8a` |
| Installed app | `com.truediet.truedietwelcome`, versionCode 13, versionName 1.0.0, minSdk 24, targetSdk 35 |

## Reproduction on the old build

The old preview build `044b2e79-3e60-4d48-a139-c678c44f34c8`, from `47f99b3`, was installed first. Navigation was driven from UI dumps rather than guessed coordinates:

1. Profile tab → **My Progress** (`[51,1193][523,1465]`).
2. Stats rendered (`4`, `1`, `1`) and `This Week` was present.
3. Initial chart bounds: `[51,1139][1029,2338]`.
4. After scrolling: chart bounds became `[51,106][1029,2338]` while it remained the only meaningful content in the viewport.
5. The insight and Weight sections could not be reached by swiping.

Evidence:

- [`screenshots/before-white-screen.png`](screenshots/before-white-screen.png)
- [`screenshots/after-scroll.png`](screenshots/after-scroll.png)
- [`screenshots/after-scroll-bottom.png`](screenshots/after-scroll-bottom.png)

Logcat was captured during reproduction. There was no `ReactNativeJS`, `AndroidRuntime`, `FATAL`, or JavaScript exception, so this was a layout defect rather than a render crash or failed API response.

## Root cause

The root cause was in `src/screens/track/ProgressPatternsScreen.tsx`:

- The chart container had only `minHeight: 190`.
- Its day columns used `height: '100%'`.
- Inside a `ScrollView`, Android/Yoga resolved the children's `100%` height against the remaining scroll space instead of against the intended compact chart box.
- The chart therefore grew to the bottom of the viewport and consumed the scrollable content below it.

Malformed or missing day/count values could also produce a non-finite chart height, so the same area was hardened with numeric normalization.

## Production fix

Changed files (committed as `bc0a656`):

- `src/screens/track/ProgressPatternsScreen.tsx`
  - Replaced `chart.minHeight: 190` with explicit `chart.height: 190`; the existing colors, spacing, borders, column layout, and all screen content are unchanged.
  - Added `safeCount()` so `NaN`, negative, undefined, and non-numeric counts become safe non-negative integers.
  - Filtered malformed day entries and reused the normalized check-in count for the stats and insight text.
  - Added `testID="weekly-activity-chart"` for regression assertions.
- `src/screens/track/ProgressPatternsScreen.test.tsx`
  - Added seven regression tests covering the populated screen, explicit chart height, empty week, partial data, load error, loading state, and malformed counts.

No component was hidden or replaced with static/mock data, and no production database write, deploy, credential access, or rotation was performed.

## Regression and full test results

| Check | Result |
|---|---|
| Component tests (`npm run test:components -- --runInBand`) | PASS, 11/11 tests, 2/2 suites |
| Frontend unit tests (`npm test`) | PASS, 35/35 |
| Frontend TypeScript (`node --stack-size=8192 node_modules/typescript/lib/tsc.js --noEmit`) | PASS, 0 errors |
| Playwright (`npx playwright test`) | PASS, 104 passed, 1 skipped of 105 |
| Expo install check (`npx expo install --check`) | PASS, dependencies up to date |
| Backend TypeScript (`npx tsc --noEmit` in `server/`) | PASS, 0 errors |
| Backend unit tests (`npm test` in `server/`) | PASS, 64/64 |

The default `npx tsc --noEmit` invocation hit a Node stack-size limit in this environment; the identical check with an enlarged stack completed with zero errors. No source error was reported.

Unauthenticated production API probes returned `401` for `/api/progress`, `/api/hunger`, and `/api/weight`. Authenticated production responses were not inspected because no credentials were used or exposed; the regression tests use in-memory fixtures for malformed-data handling.

## Corrected build and device verification

The corrected preview APK was downloaded from the FINISHED build and installed:

- Build: `07370140-9208-4fe2-88d6-e961cebc3f74`
- Source commit in build metadata: `bc0a6561136a42b8c250f9cf4b5dc69540e6ac61`
- APK size: 161,793,335 bytes
- `adb install -r`: **Success**
- App launch: success, no early `ReactNativeJS`, `AndroidRuntime`, or `FATAL` errors

Verification steps on NOTE 23:

1. Opened the app and used the visible **Meals this week** home button.
2. Confirmed the full screen: stats, weekly chart, insight, check-ins, Weight section, and disclaimer.
3. Scrolled to the top and then to the bottom; all sections were reachable.
4. Navigated away to Home and returned through **Meals this week**; the chart remained compact and the insight remained visible.
5. Captured logcat after each navigation: no app errors.

| UI element | Before fix | After fix |
|---|---|---|
| Chart, initial view | `[51,1139][1029,2338]` | `[51,1139][1029,1623]` |
| Chart after scrolling | `[51,106][1029,2338]` | `[51,106][1029,499]` |
| Insight after scrolling | Unreachable / not visible | `[102,757][978,997]` |
| Recent Check-ins | Unreachable | `Hunger 2/5 → Fullness 4/5` at `[94,1268][862,1321]` |
| Weight placeholder | Unreachable | `—` at `[99,1705][981,1803]` |
| Add weight button | Unreachable | `[858,1898][981,2016]` |
| Disclaimer | Unreachable | `[51,2129][1029,2223]` |

The top-of-screen dump after the fix showed stats `4`, `1`, `1` and the insight at `[102,1881][978,1918]`, proving the content below the chart is no longer pushed out of the viewport.

Evidence:

- [`screenshots/after-fix-top.png`](screenshots/after-fix-top.png)
- [`screenshots/after-fix-progress.png`](screenshots/after-fix-progress.png)
- [`screenshots/after-fix-bottom.png`](screenshots/after-fix-bottom.png)

## Viewport, OS, and scaling coverage

| Configuration | Status | Evidence |
|---|---|---|
| NOTE 23, Android 14, 1080 × 2460 @ 480 dpi, ~360 dp width, portrait, default font/display scale | TESTED — PASS | UI dumps and screenshots above |
| 320–360 dp other devices/emulators | NOT TESTED | Only one physical device available |
| 361–393 dp physical device | NOT TESTED | Shell Playwright viewport 393 × 852 passed, but not this screen on a device |
| 394–430 dp physical device | NOT TESTED | Shell Playwright viewports 412 × 915 and 430 × 932 passed, but not this screen on a device |
| 431 dp+ / tablet | NOT TESTED | No device available |
| Android 10, 11, 12, 13 | NOT TESTED | No devices available |
| Android 15, 16 | NOT TESTED | No devices available |
| Font scale / display size changes | NOT TESTED | Device was at default scaling |
| Landscape | NOT TESTED | Portrait was required for this pass |
| iOS | NOT TESTED | Apple credentials/device unavailable |

## Adjacent Cal.com finding

The separate phone/video booking question is documented in [`CAL_COM_PHONE_VIDEO_EVENT_MISMATCH.md`](CAL_COM_PHONE_VIDEO_EVENT_MISMATCH.md). It is an operator/configuration and booking-payload issue, not caused by the chart fix and not changed in this commit.

## Final status

FIXED AND DEVICE VERIFIED
