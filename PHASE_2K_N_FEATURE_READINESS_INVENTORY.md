# TrueDiet Phase 2K-N feature readiness inventory

This inventory is a source and isolated-QA review of the Phase 2K-M revision. It is not device or production verification. Statuses use the Phase 2K-N definitions.

| Feature | Frontend source | Backend source/API | Status | Evidence or blocker |
|---|---|---|---|---|
| Custom authentication, session restore and logout | `src/lib/auth-client.ts`, `src/context/AuthContext.tsx` | `routes/auth.ts` (`register`, `login`, `session`, `refresh`, `logout`, `logout-all`) | IMPLEMENTED, NOT FULLY TESTED | Isolated API QA and backend security tests pass; native live flow and provider deployment are not verified. |
| Registration and mandatory email verification | `AccountSetupScreen.tsx`, auth client | `/api/auth/register`, `/verify-email`, `/verify-email/confirm` | IMPLEMENTED, NOT FULLY TESTED | Token/rate-limit tests pass; SMTP/mail-sink delivery is blocked. |
| Password reset/change | auth client, profile settings | `/forgot-password`, `/reset-password`, `/change-password` | IMPLEMENTED, NOT FULLY TESTED | Security and token tests pass; real delivery is not run. |
| Google OAuth | auth client deep-link URL | `/google/start`, `/google/callback`, `/google/exchange` | IMPLEMENTED, NOT FULLY TESTED | Provider-independent state/code review passes; Google credentials and native authorization are unavailable. |
| Nutrition onboarding and profile | onboarding screens, `NutritionProfileScreen.tsx` | `/api/profile` | IMPLEMENTED, NOT FULLY TESTED | Profile ownership/cache tests pass; no current-device run in this phase. |
| Home dashboard | `src/screens/home/HomeScreen.tsx` | profile, meals, progress, content APIs | IMPLEMENTED, NOT FULLY TESTED | Loading/error tests exist; authenticated visual/device verification is not current-phase evidence. |
| Meal tracking, hunger/fullness, water and weight | `TrackScreen.tsx`, `MealLogScreen.tsx`, `HungerFullnessScreen.tsx` | `/api/meals`, `/api/hunger`, `/api/water`, `/api/weight` | IMPLEMENTED AND TESTED | Isolated API integration covered; physical-device testing excluded. |
| Progress and patterns | `ProgressPatternsScreen.tsx` | `/api/progress` | IMPLEMENTED, NOT FULLY TESTED | Component tests and API coverage exist; no device visual test in N. |
| Voice meal notes | `VoiceFoodLogScreen` in `CoreFeatureScreens.tsx`, `speech.ts` | `/api/voice/transcribe`, `/api/voice/parse`, tracking APIs | PARTIALLY IMPLEMENTED | Web/on-device speech path is source-reviewed; native audio and Groq/provider production behavior are not verified. |
| Learn articles and nutrition education | `learn/*`, `learnContent.ts` | `/api/content` and fallback content | IMPLEMENTED, NOT FULLY TESTED | Content source and API seed reviewed; all clinical claims await approval. |
| Recipes | `RecipesScreen`, `recipeContent.ts` | content API/fallback | IMPLEMENTED, NOT FULLY TESTED | UI/source exists; measured nutrition, allergens and dietitian approval remain open. |
| Myths and facts | `MythsScreen`, `MythDetailScreen`, `mythContent.ts` | content API/fallback | IMPLEMENTED, NOT FULLY TESTED | Content renders from source; clinical/legal register remains pending. |
| Nutrition Facts camera scanner | no camera/scanner screen or API; only `LabelReadingScreen` | no scanner endpoint | NOT IMPLEMENTED | Current feature is educational label reading, not barcode/OCR/nutrition-facts scanning. |
| Tools: balanced meal and label reading | `ToolsScreen`, `BalancedMealScreen`, `LabelReadingScreen` | mostly local/fallback content | IMPLEMENTED, NOT FULLY TESTED | Source-reviewed; clinical claims require approval. |
| Saved content | `SavedContentScreen`, `content.ts` | `/api/saved` | IMPLEMENTED AND TESTED | Isolated API integration and ownership coverage pass. |
| Resource hub, worksheets, checklists and meal plans | `ResourceScreens.tsx`, `resources/*` | `/api/resource/*` | IMPLEMENTED, NOT FULLY TESTED | Routes/endpoints exist and are source-reviewed; full populated-state/device coverage is absent. |
| Telehealth availability and appointments | `TelehealthScreen`, `appointments.ts`, `cal.ts` | `/api/cal/*`, `/api/appointments/*`, signed webhook | IMPLEMENTED, NOT FULLY TESTED | Mocked contract/security tests pass; no approved sandbox or live booking verification. |
| Dietitian messaging | `MessageDetail`/profile screens, `messages.ts` | `/api/messages/*` | IMPLEMENTED, NOT FULLY TESTED | Endpoint and ownership source review; no real dietitian-service test. |
| Webinars and registrations | webinar screens, `registrations.ts` | `/api/registrations`, content APIs | IMPLEMENTED, NOT FULLY TESTED | QA API coverage exists; join links/reminders require owner/provider verification. |
| Recorded classes | `RecordedClassesScreen` | content API | PARTIALLY IMPLEMENTED | Screen/content route exists; media URLs and playback delivery are not verified. |
| Podcast and playback | podcast screens | content API | PARTIALLY IMPLEMENTED | UI/content model exists; production media source and playback are not verified. |
| Profile/settings/preferences/notifications | profile and utility screens | `/api/profile`, `/api/preferences`, `/api/notifications`, `/api/push-tokens` | IMPLEMENTED, NOT FULLY TESTED | Source and API routes exist; Expo push credentials/device delivery are not verified. |
| Subscription plans and Premium gating | `SubscriptionScreen`, `CheckoutScreen`, `subscription.ts` | `/api/plans`, `/api/subscription`, entitlement checks | PARTIALLY IMPLEMENTED | Free/Premium entitlement enforcement was QA-tested; checkout/portal/webhook intentionally fail closed until provider selection. |
| Account export | profile export action, `account.ts` | `GET /api/account/export` | IMPLEMENTED AND TESTED | Isolated export QA and ownership checks pass; device-local AsyncStorage is not included. |
| Account deletion | profile account action | `DELETE /api/account` | PARTIALLY IMPLEMENTED | Server cascade exists; explicit owner/privacy workflow, local-cache cleanup, legal exceptions and deletion audit remain unresolved. |
| Privacy/legal screens | `Privacy`, `Legal` | no legal-content backend | BLOCKED BY OWNER INPUT | Technical pages exist; policy text, retention/deletion exceptions and jurisdiction review are not approved. |
| Support | `SupportScreen` | no verified support service endpoint | BLOCKED BY OWNER INPUT | Destination and operating process require owner approval; no fake destination added. |
| Admin functionality | no admin navigation/source found | no admin route/service found | NOT IMPLEMENTED | Out of the current user-facing implementation; requires a separate approved scope. |
| Backups/disaster recovery | no frontend surface | no R2 backup implementation in inspected backend | BLOCKED BY OWNER INPUT | Cloudflare R2 `truediet/production`/180-day context is a requirement to verify operationally, not source evidence. |

## N regression evidence

- Backend: 98 unit/security tests and 8 migration/recovery tests passed; TypeScript passed.
- Frontend: 5 Jest suites/10 tests and TypeScript passed in the isolated dependency checkout; 8 N source-level Node tests passed on this branch.
- The 40-check API harness was **NOT RUN** in N because disposable embedded PostgreSQL failed to initialize in the Windows sandbox before requests. The Phase 2K-L 40/40 result remains historical only.
