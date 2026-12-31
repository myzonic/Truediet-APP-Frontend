# TrueDiet Phase 2K-O feature-gap review

**Scope.** Source review of the Phase 2K-N frontend and its paired backend. This is a planning and readiness document, not evidence of production operation or device testing. `PASS` means source plus isolated automated evidence exists; `PARTIAL` means an implementation exists but an important operational or state is unverified; `NOT IMPLEMENTED` means no implementation was found; `BLOCKED` means an external decision or provider is required.

| Capability | Route/source | Current state | Exact remaining gap | Owner/approver |
|---|---|---|---|---|
| Registration, login, session restore and logout | `src/lib/auth-client.ts`, `src/context/AuthContext.tsx` | PARTIAL | Native/provider end-to-end evidence is absent; production deployment revision is not verified. | Engineering owner |
| Email verification and password reset | auth client, account/auth screens | PARTIAL | Mail-sink/provider delivery and expiry UX require isolated QA evidence. | Engineering + privacy owner |
| Google OAuth | auth client deep-link flow | PARTIAL | Isolated Google credentials, redirect registration and native callback run are not available. | Owner + Google/OAuth operator |
| Profile/onboarding | onboarding screens, `NutritionProfileScreen.tsx` | PARTIAL | Current-source authenticated visual/device run is not part of this phase. | Engineering |
| Dashboard and tracking | home/track/meal/hunger/water/weight screens | PARTIAL | Physical visual verification and populated/empty/error matrix remain outstanding. | QA owner |
| Progress and patterns | `ProgressPatternsScreen.tsx` | PARTIAL | Chart fixtures, accessibility and device layout evidence remain outstanding. | QA + Maureen for interpretation |
| Voice meal notes | `VoiceFoodLogScreen`, `src/lib/speech.ts` | PARTIAL | Native microphone permission, provider credentials, transcription quality and deletion policy are unverified. | Owner + privacy + Maureen |
| Articles, myths and nutrition education | `src/screens/learn/*`, `learnContent.ts`, `mythContent.ts` | PARTIAL | 61 clinical claims remain unreviewed; publication approval is missing. | Maureen/dietitian |
| Recipes | `RecipesScreen`, `recipeContent.ts` | PARTIAL | Complete ingredient, serving, calorie/macro, allergen and source register is missing. | Maureen/dietitian |
| Nutrition Facts scanner | no scanner route/API; `LabelReadingScreen` is educational | NOT IMPLEMENTED | Camera/barcode/OCR pipeline, correction UI, nutrition schema, retention and provider decision are absent. | Owner + Maureen + privacy |
| Balanced meal and label reading education | tools screens | PARTIAL | Content is present but claims are pending clinical review and full device state coverage is absent. | Maureen/dietitian |
| Saved content | `SavedContentScreen`, content service | PARTIAL | Isolated API ownership evidence exists; current-source device and export UX are not verified. | Engineering |
| Resources and progress | resource screens/services | PARTIAL | Complete populated/empty/offline states and asset delivery are unverified. | Owner |
| Telehealth/appointments | `TelehealthScreen`, `appointments.ts`, `cal.ts` | PARTIAL | No approved sandbox booking; availability, confirmation and cancellation provider evidence is missing. | Owner + Cal.com operator |
| Dietitian messaging | message screens/services | PARTIAL | Operating hours, response SLA, moderation and actual service workflow are unspecified. | Maureen + owner |
| Webinars/classes | webinar/recorded-class screens | PARTIAL | Join URLs, recordings, reminders and access policy require owner/provider data. | Maureen + owner |
| Podcast | podcast screens/content | PARTIAL | Production media URLs, rights and playback monitoring are unverified. | Maureen + owner |
| Profile/settings/notifications | profile/settings/notification screens | PARTIAL | Device push delivery and account-switch/cache isolation need current-device evidence. | Engineering + QA |
| Premium entitlement and subscription | `SubscriptionScreen`, `CheckoutScreen`, subscription service | PARTIAL | Entitlement checks fail closed, but no provider, checkout, webhook or receipt verification is configured. | Owner + finance/legal |
| Account export | profile export action and backend `/api/account/export` | PASS (isolated source/API) | Weight entries are included; push token secrets are intentionally excluded. AsyncStorage-only values are not included. | Privacy owner |
| Account deletion | profile action, backend `DELETE /api/account` | PARTIAL | Endpoint cascades app rows, but verification rows and third-party records are not explicitly handled; retention policy/notice needs approval. | Owner + privacy/legal |
| Privacy/legal | Privacy and Legal routes | BLOCKED | Policy wording, retention exceptions, processor list and jurisdiction review are not approved. | Owner + privacy/legal |
| Support | `SupportScreen` | BLOCKED | Support destination, staffing, SLA and escalation path are unknown. | Owner |
| Admin console | no admin route/UI found | NOT IMPLEMENTED | RBAC, content review, appointment operations, audit log and break-glass controls need separate scope. | Owner |
| Backup/disaster recovery | no R2 backup implementation found | BLOCKED | Backup provider, schedule, encryption, restore test and retention evidence are absent from source. | Backend operator + owner |

## Highest-priority implementation order

1. Approve clinical/content and privacy/legal ownership decisions.
2. Select and configure subscription provider; keep checkout disabled until receipt/webhook verification exists.
3. Define scanner provider/data contract before camera code is written.
4. Establish admin RBAC and audit requirements before exposing operational actions.
5. Establish encrypted backup/restore runbook and perform a disposable restore drill.
6. Complete isolated email/OAuth/Cal.com QA and current-source device QA.

No feature in this document authorizes production deployment, real payments, real bookings or APK/iOS builds.
