# Phase 5 iOS Readiness

| Check | Status |
|---|---|
| Bundle identifier `com.truediet.truedietwelcome` | Configured |
| EAS iOS production profile | Defined (`autoIncrement`) |
| Apple credentials | MISSING - `eas build --platform ios` reports the distribution certificate is not set up |
| Native configuration / permission strings | Microphone and camera usage descriptions present |
| Deep links | `truediet` scheme configured; no navigation linking |
| Push configuration | APNs credentials absent |

iOS runtime validation: BLOCKED. Required: an Apple Developer account, distribution certificate + provisioning profile (or App Store Connect API key), and a macOS or EAS device workflow.
