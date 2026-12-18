# True Diet iOS Phase 3 — reproducible build and App Store preparation

Date of inspection: 2026-12-18. Frontend remote HEAD at inspection: `f8f5f771088bd1e73b228c663cd27f7c07b6541b`. The original desktop checkout was preserved separately and was not used for this build.

## Repository state

The isolated integration checkout was clean and matched `origin/main` at `f8f5f77` before the build. The desktop checkout remains at `06f54f2` with a modified `package.json` and an untracked `android/` directory containing 43 files. No Android file, Android profile, Android native configuration, or Android functionality was changed.

## Reproducible Simulator build

The fresh build was submitted from the clean isolated checkout at the exact committed HEAD:

- Build ID: `6e9f07c6-0ac1-4dab-a39d-e40cab3bb405`
- Status: `FINISHED`
- Source commit recorded by EAS: `f8f5f771088bd1e73b228c663cd27f7c07b6541b`
- Profile: `ios-simulator`
- SDK: Expo `54.0.0`
- Artifact: https://expo.dev/artifacts/eas/StNYuvHI-BuRqbxu0fP9Fv7KAh5u7lwPaKA5ptHvhXQ.tar.gz
- Build page: https://expo.dev/accounts/truediet/projects/true-diet-welcome/builds/6e9f07c6-0ac1-4dab-a39d-e40cab3bb405
- Archive SHA-256: `309A129D19F69C98E77CFB25328057F728ACDFB535BA5757572C1459CDFBD464`

The archive was inspected without installing it. `Info.plist` reports:

- Bundle ID `com.truediet.truedietwelcome`
- Version `1.0.0`, build `1`
- Minimum iOS `16.4`
- `iPhoneSimulator` platform
- `iphonesimulator26.0` SDK and Xcode `2600`
- Microphone usage description present
- Camera usage description absent
- `ITSAppUsesNonExemptEncryption=false`

The app contains a 77,201,312-byte main executable, a 5,631,168-byte `main.jsbundle`, the compiled icon assets, `Assets.car`, splash storyboard resources, and 12 `PrivacyInfo.xcprivacy` manifests. This is a Simulator artifact and cannot be installed on a physical iPhone or uploaded to TestFlight.

## Production IPA readiness

The production profile is structurally valid: it uses the SDK 54 image, store distribution defaults, and local automatic build-number incrementing. `submit.production` is empty, so App Store Connect credentials and app binding have not been configured. `appVersionSource` is `local`; every version/build change must therefore be committed and included in the source used for the next build.

No production IPA was submitted or attempted. The Simulator build proves cloud native compilation only. A signed device archive still requires Apple signing and has not been validated.

Required Apple and EAS inputs are:

1. An active Apple Developer Program membership and an Apple Account with two-factor authentication.
2. The Apple Team ID and the legal account holder identity. Pakistan address and identity information must be accurate; no substitute address or account is acceptable.
3. The explicit App ID/bundle identifier `com.truediet.truedietwelcome` registered in the Apple Developer account.
4. Apple Distribution signing credentials and an App Store provisioning profile matching the team, bundle ID, and entitlements. EAS can generate and store these after the user completes Apple authentication, or it can use existing valid credentials.
5. An App Store Connect app record with the same bundle ID.
6. For later EAS Submit, an App Store Connect API key (`.p8` private key, Key ID, and Issuer ID) or an authorized Apple upload session. These credentials are not present in the repository.
7. An APNs authentication key if production push notifications are required. APNs credentials are separate from code-signing credentials.

Apple enrollment, identity verification, membership payment, agreements, and credential authorization remain manual user actions. ([Apple enrollment](https://developer.apple.com/help/account/membership/program-enrollment/); [EAS managed credentials](https://docs.expo.dev/app-signing/managed-credentials/))

## iOS technical review

The resolved iOS configuration uses `expo-secure-store`, Sherpa ONNX, `expo-notifications`, `expo-build-properties`, `expo-asset`, `expo-font`, and `expo-web-browser`. The iOS deployment target is 16.4 because of the speech dependency.

The app requests microphone access for optional voice meal notes and records with `expo-av`; audio is posted to the authenticated backend for Groq transcription. No in-app camera API was found, and the camera usage key is absent. Notifications are configured in JavaScript, but real delivery still needs APNs/EAS credentials and a physical device or remote simulator.

Root navigation waits for session restoration before choosing onboarding or the main app. Protected 401 responses invoke the auth reset handler, while expected login/session failures remain local to the auth screen. Screens use `react-native-safe-area-context`; input-heavy screens use iOS keyboard-avoidance behavior. `ErrorBoundary` logs only the error name and renders a recovery state.

No confirmed iOS-specific defect was found in this phase, so no app code or shared backend behavior was changed. Visual layout, keyboard movement, app suspend/resume, microphone permissions, OAuth redirects, push delivery, and crash behavior on a real device remain unverified.

Google OAuth is implemented. No Sign in with Apple implementation was found. Review the current Apple login-equivalence requirement before submission if Google login remains available. ([App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/))

## Privacy data inventory

The implementation handles the following data:

| Category | Current use and sharing | Known retention/deletion status |
|---|---|---|
| Account/contact | Name, email, account ID, avatar, password hash, sessions, IP address and user agent | Account-linked database rows cascade on account deletion. Exact session, log, backup, and email-provider retention is **UNKNOWN — CONFIRM**. |
| Nutrition/health | Age, sex, height, weight, goals, allergies, dietary preferences, meals, hunger/fullness, weight history and messages | Stored in user-linked database tables. Backup expiry and retention period are **UNKNOWN — CONFIRM**. |
| Voice | Temporary local recording; authenticated upload to the backend; Groq Whisper transcription | Client cleanup is attempted and the backend route does not intentionally persist audio. Groq retention, subprocessors, failure cleanup and logs are **UNVERIFIED — CONFIRM**. |
| Consultations | Name, email, phone, timezone, notes, appointment time, booking ID and meeting URL | Data is sent to and synchronized with Cal.com. Account deletion removes local rows but does not establish deletion/cancellation in Cal.com. Vendor retention and deletion process are **UNKNOWN — CONFIRM**. |
| Notifications | Expo push token, platform and delivery records | User-linked rows cascade locally; Expo retention and delivery-log lifetime are **UNKNOWN — CONFIRM**. |
| Google OAuth | Google account identity and OAuth profile/token fields required by the login flow | Google retention and token revocation behavior require confirmation from the provider configuration and policy. |

The account export endpoint does not currently include every stored record, including weight history and some device/resource data. Database cascades do not prove deletion from third-party services, email systems, backups, or logs. App Store Connect privacy answers must reflect these facts accurately. Apple requires a privacy-policy URL and data-use disclosures. ([Apple privacy requirements](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/))

### Working privacy-policy draft — not published

This is a review draft only. Replace each bracketed item after confirming the underlying vendor contract and retention policy. It makes no HIPAA or other regulatory claim.

> True Diet collects account details such as your name and email address, authentication and session information, nutrition profile details, food and meal records, weight and hunger records, saved content, messages, consultation details, notification tokens, and information supplied through supported sign-in providers. We use this information to authenticate you, provide nutrition features, save your records, arrange consultations, deliver notifications, respond to support requests, and protect the service.
>
> If you choose Voice Food Log, the app records audio on your device and sends it to True Diet’s backend for transcription. The backend uses Groq’s Whisper transcription service. **[CONFIRM Groq retention, subprocessors, deletion, and international-transfer terms before publishing.]**
>
> If you book a consultation, relevant booking information is sent to Cal.com to schedule and manage the appointment. **[CONFIRM Cal.com retention, deletion, subprocessors, and transfer terms before publishing.]**
>
> If you enable notifications, True Diet and Expo may process your device push token and delivery information. **[CONFIRM Expo retention and delivery-log period before publishing.]**
>
> We retain account and nutrition records for **[CONFIRM PERIOD]**, subject to operational, legal, and backup requirements. We retain logs, sessions, email records, and vendor records for **[CONFIRM PERIODS]**. Account deletion removes the True Diet database records associated with your account, subject to **[CONFIRM BACKUP AND LEGAL EXCEPTIONS]**. Deletion requests for Cal.com, Groq, Google, Expo, email providers, and other vendors require **[CONFIRM PROCESS]**.
>
> You may request access, export, correction, or deletion through the Privacy & Data Controls screen or by contacting **[CONFIRM PRIVACY CONTACT]**. We will update this policy when our data practices change. Effective date: **[CONFIRM DATE]**.

## Premium payment plan

The Premium catalogue grants `premium_content` access to digital articles/resources, live and recorded classes, podcasts/notes, and saved-content features. These are digital features consumed in the app and generally require Apple In-App Purchase under guideline 3.1.1. The current backend checkout and billing portal are unfinished (`503` when disabled, `501` when provider integration is reached), and the frontend has no StoreKit purchase, restore, receipt validation, or App Store subscription implementation.

Real-time one-to-one dietitian consultations may qualify for Apple’s person-to-person services exception. One-to-many classes, digital content, and app subscriptions do not automatically qualify. The recommended implementation is:

1. Create App Store Connect auto-renewable subscription products for the monthly, six-month, and twelve-month digital packages.
2. Add StoreKit purchase, restore, transaction verification, entitlement refresh, cancellation, and expiration handling.
3. Verify transactions on the backend and make backend entitlements the source of truth.
4. Keep consultation payment separately scoped and document why it qualifies as a one-to-one real-time service.
5. Complete sandbox testing, refund/restore tests, subscription metadata, review notes, and App Store privacy disclosures.

This plan requires separate approval. No StoreKit, price, subscription, or backend changes were made.

## Visual and physical-device testing checklist

Expo Simulator availability for account `truediet` is currently `available: false`, so no remote visual session was started. The following remain unverified:

- Launch, splash, icon, orientation, and first-run onboarding on an iPhone
- Sign-up, email verification, login, logout, password reset, and Google OAuth redirect
- Safe-area layout on notched and Dynamic Island devices
- Keyboard movement and form scrolling on account, search, meal, profile, and resource screens
- Five-tab navigation, deep links, back gestures, and state restoration after suspend/resume
- Manual meal logging, macro totals, progress charts, empty states, loading states, and server failures
- Microphone permission denial, recording, pause/stop, upload, transcription failure, and local cleanup
- Phone and video Cal.com booking, timezone display, meeting-link launch, and cancellation/error states
- Notification permission, token registration, foreground presentation, tap routing, logout cleanup, and APNs delivery
- Account export, deletion confirmation, password reauthentication, and post-deletion session handling
- Premium catalogue, unavailable checkout state, and eventual StoreKit flows
- Crash recovery, network interruption, offline transitions, accessibility labels, text scaling, and dark/light system behavior

## Phase 3 result

The exact committed source now has a successful reproducible EAS Simulator build and a recorded artifact checksum. It remains a Simulator build, not an iPhone-installable IPA. Apple enrollment, signing, App Store Connect setup, privacy-policy confirmation, payment architecture, and real-device testing remain before TestFlight.
