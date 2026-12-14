# Responsive Viewport Audit

Executed via the Playwright UI project against the exported Expo web build. This tests the app shell: boot without uncaught page errors and no horizontal overflow. It does not prove each screen is visually correct.

| Viewport | Requested | Executed | Result |
|---|---|---|---|
| 320 × 568 | yes | yes | PASS |
| 320 × 640 | yes | yes | PASS |
| 360 × 640 | yes | yes | PASS |
| 375 × 667 | yes | yes | PASS |
| 390 × 844 | yes | yes | PASS |
| 393 × 852 | yes | yes | PASS |
| 412 × 915 | yes | yes | PASS |
| 430 × 932 | yes | yes | PASS |
| 480 × 960 | yes | **no** (not in suite) | NOT TESTED |
| 768 × 1024 | yes | yes | PASS |
| 1000 × 700 | yes | yes | PASS |

- **Landscape:** NOT APPLICABLE by design - the app is portrait-locked (`app.json` orientation `portrait`; Android activity `screenOrientation="portrait"`).
- **Device classes** (small/standard/large Android, iPhone SE-class, notch/Dynamic Island): covered only by width ranges in the browser; real safe-area behavior requires devices. BLOCKED.
- No horizontal overflow detected at any executed viewport.
