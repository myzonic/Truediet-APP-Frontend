# iOS Phase 2 regression and distribution audit

Baseline frontend: 5e3d27bab920dc3f89f9c72c82404c19e1c2c258. Backend reviewed: 2fd3f10579e9ecf96a4ac889ccc576eeafa736bb. Both matched their remote main at inspection.

## Scope and evidence limits

This is a static source, automated-test, Hermes-export and binary-artifact audit. No interactive simulator session, physical iPhone test, production API mutation, production database access, Apple upload or new production build occurred. Account truediet returns simulator availability false. Consequently no screen has a complete visual/device PASS. Source presence and successful compilation are not evidence that every interaction works.

All 38 official screen definitions below were reconciled with the current navigation registry. Older SCREENS-PART1 and QA-SCREENS documents are stale: ProfileReady and Article are implemented; the five actual tabs are Home, Track, Tools, Learn and Profile; voice uses server-side Groq transcription rather than local STT. The registry includes additional screens beyond the original 38.

## Automated validation

- Frontend npm test: 42/42 passed, including font asset licensing/weights, recipe mapping, profile validation, notification destinations, storage classification, pricing and iOS config.
- TypeScript npx tsc --noEmit: passed.
- Component Jest tests with default timeout and --runInBand: 36/36 passed across 7 suites. Includes telehealth phone/video booking, appointment link gating, premium selection/payload, progress states, typography and ErrorBoundary.
- iOS Expo export: passed, 2969 modules, 56 assets, 5.63 MB Hermes bundle. Initial sandbox execution failed to execute hermesc.exe; rerun with approved execution permissions succeeded. This was an environment restriction, not a source defect.
- Expo Doctor: 17/18 passed. Native-directory/app-config synchronization check warns because tracked android/ exists. Do not delete/regenerate Android to suppress it. The actual iOS artifact confirms iOS prebuild configuration applied.
- Backend isolated validation and subscription unit tests: 27/27 passed. No database-dependent integration tests were run.

## Regression findings

No new SDK migration defect was reproduced by these checks; no application code was changed in this phase. SDK 54 legacy file-system import, notification banner/list fields and React 19 test adjustment from the migration remain in place. expo-av is still usable in SDK 54, but eventual removal in a future SDK needs a separate migration.

Authentication uses SecureStore bearer credentials, local handling of expected auth 401s, and global handling of protected-route 401s. Root routing waits for session resolution and routes unverified users to account verification. Forms have safe-area/keyboard wrappers; five-tab layout consumes bottom insets and hides on keyboard. These code paths still require actual keyboard, session-expiry and accessibility testing.

Nutrition calculator totals multiply each nutrient by servings and sum the entries; estimates are written to meal notes. Progress component tests pass. Neither validates clinical correctness or all locale/timezone scenarios. Fonts: 39 static TTFs across Pliant, Chivo, Sofia Sans and Encode Sans, four OFL licenses; bundled by iOS export. Native rendering remains unobserved.

Pre-existing issues to track separately (not attributed to SDK 54): api-client.ts parses JSON before handling HTTP errors, so an HTML proxy error can surface as a JSON parsing exception; requests have no client timeout. Some resource search/category failures are caught into empty collections, obscuring failure versus no results. No unrelated behavior changes were made.

## Official 38-screen results

Every row: source/route reconciliation and iOS compilation checked; visual and end-to-end interaction BLOCKED. Automated coverage is explicitly named where present.

| # | Official screen | Current route(s) | Evidence / remaining check |
|---|---|---|---|
| 1 | Welcome | Welcome | Compiled; visual/loading/error interaction unverified |
| 2 | Nutrition Goals | Goal | Compiled; visual/loading/error interaction unverified |
| 3 | Personal Details | PersonalDetails | Compiled; visual/loading/error interaction unverified |
| 4 | Allergies | Allergies | Compiled; visual/loading/error interaction unverified |
| 5 | Dietary Preferences | DietaryPreferences | Compiled; visual/loading/error interaction unverified |
| 6 | Profile Processing | BuildingProfile | Compiled; visual/loading/error interaction unverified |
| 7 | Profile Ready | ProfileReady | Compiled; visual/loading/error interaction unverified |
| 8 | Create Account | AccountSetup | Auth source traced; live signup/login untested |
| 9 | Assessment Results | NutritionProfile | Compiled; visual/loading/error interaction unverified |
| 10 | Home Dashboard | Home | Compiled; visual/loading/error interaction unverified |
| 11 | Education Hub | Learn | Compiled; visual/loading/error interaction unverified |
| 12 | Article Detail | Article | Compiled; visual/loading/error interaction unverified |
| 13 | Resource Detail | ResourceDetail | Compiled; visual/loading/error interaction unverified |
| 14 | Recipe Discovery | Recipes | Recipe mapping tests pass |
| 15 | Recipe Details | RecipeDetail | Recipe mapping tests pass |
| 16 | Food Diary | Track / MealLog | Compiled; visual/loading/error interaction unverified |
| 17 | Voice Food Log | VoiceFoodLog | Permission, record, upload and cleanup source traced; audio untested |
| 18 | Progress Dashboard | ProgressPatterns | Progress component tests pass |
| 19 | Ask the Dietitian | Dietitian | Compiled; visual/loading/error interaction unverified |
| 20 | Appointment Booking | Telehealth | Phone/video booking component tests pass; real booking untested |
| 21 | Professional Profile | MaureenProfile | Compiled; visual/loading/error interaction unverified |
| 22 | Blog Listing | Blog | Compiled; visual/loading/error interaction unverified |
| 23 | Blog Article | Article | Compiled; visual/loading/error interaction unverified |
| 24 | Resource Library | Resources | Compiled; visual/loading/error interaction unverified |
| 25 | Webinar Listing | Webinars | Compiled; visual/loading/error interaction unverified |
| 26 | Webinar Details | WebinarDetail | Compiled; visual/loading/error interaction unverified |
| 27 | Classes and Programs | RecordedClasses | Compiled; visual/loading/error interaction unverified |
| 28 | Podcast Listing | Podcast | Podcast resolution tests pass |
| 29 | Podcast Episode Details | PodcastDetail | Podcast resolution tests pass |
| 30 | Membership Plans | Packages | Package identity/selection tests pass |
| 31 | Premium Content | FreePremium | Premium component tests pass |
| 32 | Subscription Management | Subscription | Backend checkout/portal unimplemented |
| 33 | Saved Content | SavedContent | Compiled; visual/loading/error interaction unverified |
| 34 | Notifications | Notifications | Compiled; visual/loading/error interaction unverified |
| 35 | User Profile | Profile | Compiled; visual/loading/error interaction unverified |
| 36 | Nutrition Profile | NutritionProfileSettings | Compiled; visual/loading/error interaction unverified |
| 37 | Settings | Settings | Compiled; visual/loading/error interaction unverified |
| 38 | Privacy and Health Data Controls | Privacy | Export/deletion source audited; retention gaps below |

## Complete registered-route inventory

Imported components resolved below; successful iOS export validates bundling. This is structural coverage, not a device navigation traversal.

| Navigator | Route | Component source |
|---|---|---|
| AppNavigator.tsx | Welcome | `src/navigation/../screens/WelcomeScreen.tsx` (WelcomeScreen) |
| AppNavigator.tsx | Goal | `src/navigation/../screens/GoalScreen.tsx` (GoalScreen) |
| AppNavigator.tsx | PersonalDetails | `src/navigation/../screens/PersonalDetailsScreen.tsx` (PersonalDetailsScreen) |
| AppNavigator.tsx | Allergies | `src/navigation/../screens/AllergiesScreen.tsx` (AllergiesScreen) |
| AppNavigator.tsx | DietaryPreferences | `src/navigation/../screens/DietaryPreferencesScreen.tsx` (DietaryPreferencesScreen) |
| AppNavigator.tsx | BuildingProfile | `src/navigation/../screens/BuildingProfileScreen.tsx` (BuildingProfileScreen) |
| AppNavigator.tsx | ProfileReady | `src/navigation/../screens/ProfileReadyScreen.tsx` (ProfileReadyScreen) |
| AppNavigator.tsx | AccountSetup | `src/navigation/../screens/AccountSetupScreen.tsx` (AccountSetupScreen) |
| AppNavigator.tsx | NutritionProfile | `src/navigation/../screens/NutritionProfileScreen.tsx` (NutritionProfileScreen) |
| MainNavigator.tsx | MainTabs | `src/navigation/MainTabNavigator.tsx` (MainTabNavigator) |
| MainNavigator.tsx | Myths | `src/navigation/../screens/learn/MythsScreen.tsx` (MythsScreen) |
| MainNavigator.tsx | MythDetail | `src/navigation/../screens/learn/MythDetailScreen.tsx` (MythDetailScreen) |
| MainNavigator.tsx | Topic | `src/navigation/../screens/learn/TopicScreen.tsx` (TopicScreen) |
| MainNavigator.tsx | Article | `src/navigation/../screens/learn/ArticleScreen.tsx` (ArticleScreen) |
| MainNavigator.tsx | Recipes | `src/navigation/../screens/core/CoreFeatureScreens.tsx` (RecipesScreen) |
| MainNavigator.tsx | RecipeDetail | `src/navigation/../screens/core/CoreFeatureScreens.tsx` (RecipeDetailScreen) |
| MainNavigator.tsx | MealLog | `src/navigation/../screens/track/MealLogScreen.tsx` (MealLogScreen) |
| MainNavigator.tsx | VoiceFoodLog | `src/navigation/../screens/core/CoreFeatureScreens.tsx` (VoiceFoodLogScreen) |
| MainNavigator.tsx | HungerFullness | `src/navigation/../screens/track/HungerFullnessScreen.tsx` (HungerFullnessScreen) |
| MainNavigator.tsx | ProgressPatterns | `src/navigation/../screens/track/ProgressPatternsScreen.tsx` (ProgressPatternsScreen) |
| MainNavigator.tsx | Dietitian | `src/navigation/../screens/core/CoreFeatureScreens.tsx` (DietitianScreen) |
| MainNavigator.tsx | Telehealth | `src/navigation/../screens/core/CoreFeatureScreens.tsx` (TelehealthScreen) |
| MainNavigator.tsx | Tools | `src/navigation/../screens/tools/ToolsScreen.tsx` (ToolsScreen) |
| MainNavigator.tsx | BalancedMeal | `src/navigation/../screens/tools/BalancedMealScreen.tsx` (BalancedMealScreen) |
| MainNavigator.tsx | LabelReading | `src/navigation/../screens/tools/LabelReadingScreen.tsx` (LabelReadingScreen) |
| MainNavigator.tsx | NutritionAssessment | `src/navigation/../screens/tools/NutritionAssessmentScreen.tsx` (NutritionAssessmentScreen) |
| MainNavigator.tsx | HealthConditions | `src/navigation/../screens/tools/HealthConditionsScreen.tsx` (HealthConditionsScreen) |
| MainNavigator.tsx | RecipeFinder | `src/navigation/../screens/tools/RecipeFinderScreen.tsx` (RecipeFinderScreen) |
| MainNavigator.tsx | MealPlanner | `src/navigation/../screens/tools/MealPlannerScreen.tsx` (MealPlannerScreen) |
| MainNavigator.tsx | NutrientCalculator | `src/navigation/../screens/tools/NutrientCalculatorScreen.tsx` (NutrientCalculatorScreen) |
| MainNavigator.tsx | PortionGuide | `src/navigation/../screens/tools/PortionGuideScreen.tsx` (PortionGuideScreen) |
| MainNavigator.tsx | HydrationCalculator | `src/navigation/../screens/tools/HydrationCalculatorScreen.tsx` (HydrationCalculatorScreen) |
| MainNavigator.tsx | FoodSubstitution | `src/navigation/../screens/tools/FoodSubstitutionScreen.tsx` (FoodSubstitutionScreen) |
| MainNavigator.tsx | MaureenProfile | `src/navigation/../screens/profile/ProfileScreens.tsx` (MaureenProfileScreen) |
| MainNavigator.tsx | Resources | `src/navigation/../screens/resources/ResourceScreens.tsx` (ResourcesHubScreen) |
| MainNavigator.tsx | ResourceSearch | `src/navigation/../screens/resources/ResourceScreens.tsx` (ResourceSearchScreen) |
| MainNavigator.tsx | ResourceCategory | `src/navigation/../screens/resources/ResourceScreens.tsx` (ResourceCategoryScreen) |
| MainNavigator.tsx | ResourceDetail | `src/navigation/../screens/resources/ResourceScreens.tsx` (ResourceDetailScreen) |
| MainNavigator.tsx | MealPlans | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (MealPlansScreen) |
| MainNavigator.tsx | MealPlanDetail | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (MealPlanDetailScreen) |
| MainNavigator.tsx | GroceryLists | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (GroceryListsScreen) |
| MainNavigator.tsx | GroceryListDetail | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (GroceryListDetailScreen) |
| MainNavigator.tsx | Worksheets | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (WorksheetsScreen) |
| MainNavigator.tsx | WorksheetDetail | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (WorksheetDetailScreen) |
| MainNavigator.tsx | Checklists | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (ChecklistsScreen) |
| MainNavigator.tsx | ChecklistDetail | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (ChecklistDetailScreen) |
| MainNavigator.tsx | ResourceTemplates | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (TemplatesScreen) |
| MainNavigator.tsx | NutritionReference | `src/navigation/../screens/resources/ResourceScreens.tsx` (NutritionReferenceScreen) |
| MainNavigator.tsx | MyResources | `src/navigation/../screens/resources/InteractiveResourceScreens.tsx` (MyResourcesScreen) |
| MainNavigator.tsx | Blog | `src/navigation/../screens/resources/ResourceScreens.tsx` (BlogScreen) |
| MainNavigator.tsx | Webinars | `src/navigation/../screens/resources/ResourceScreens.tsx` (WebinarsScreen) |
| MainNavigator.tsx | WebinarDetail | `src/navigation/../screens/resources/ResourceScreens.tsx` (WebinarDetailScreen) |
| MainNavigator.tsx | RecordedClasses | `src/navigation/../screens/resources/ResourceScreens.tsx` (RecordedClassesScreen) |
| MainNavigator.tsx | Podcast | `src/navigation/../screens/resources/ResourceScreens.tsx` (PodcastScreen) |
| MainNavigator.tsx | PodcastDetail | `src/navigation/../screens/resources/ResourceScreens.tsx` (PodcastDetailScreen) |
| MainNavigator.tsx | Packages | `src/navigation/../screens/profile/ProfileScreens.tsx` (PackagesScreen) |
| MainNavigator.tsx | PackageDetail | `src/navigation/../screens/profile/ProfileScreens.tsx` (PackageDetailScreen) |
| MainNavigator.tsx | FreePremium | `src/navigation/../screens/utility/UtilityScreens.tsx` (FreePremiumScreen) |
| MainNavigator.tsx | SavedContent | `src/navigation/../screens/profile/ProfileScreens.tsx` (SavedContentScreen) |
| MainNavigator.tsx | Notifications | `src/navigation/../screens/utility/UtilityScreens.tsx` (NotificationsScreen) |
| MainNavigator.tsx | Profile | `src/navigation/../screens/profile/ProfileScreens.tsx` (ProfileHubScreen) |
| MainNavigator.tsx | NutritionProfileSettings | `src/navigation/../screens/profile/ProfileScreens.tsx` (NutritionProfileSettingsScreen) |
| MainNavigator.tsx | Settings | `src/navigation/../screens/profile/ProfileScreens.tsx` (SettingsScreen) |
| MainNavigator.tsx | Privacy | `src/navigation/../screens/profile/ProfileScreens.tsx` (PrivacyScreen) |
| MainNavigator.tsx | Login | `src/navigation/../screens/extended/ExtendedScreens.tsx` (ExtendedScreen) |
| MainNavigator.tsx | CreateAccount | `src/navigation/../screens/extended/ExtendedScreens.tsx` (ExtendedScreen) |
| MainNavigator.tsx | ForgotPassword | `src/navigation/../screens/extended/ExtendedScreens.tsx` (ExtendedScreen) |
| MainNavigator.tsx | ResetConfirmation | `src/navigation/../screens/extended/ExtendedScreens.tsx` (ExtendedScreen) |
| MainNavigator.tsx | MessageDetail | `src/navigation/../screens/extended/ExtendedScreens.tsx` (ExtendedScreen) |
| MainNavigator.tsx | SearchScreen | `src/navigation/../screens/learn/SearchScreen.tsx` (SearchScreen) |
| MainNavigator.tsx | Support | `src/navigation/../screens/utility/UtilityScreens.tsx` (SupportScreen) |
| MainNavigator.tsx | Subscription | `src/navigation/../screens/profile/ProfileScreens.tsx` (SubscriptionScreen) |
| MainNavigator.tsx | Checkout | `src/navigation/../screens/utility/UtilityScreens.tsx` (CheckoutScreen) |
| MainNavigator.tsx | AppointmentDetail | `src/navigation/../screens/utility/UtilityScreens.tsx` (AppointmentDetailScreen) |
| MainNavigator.tsx | WebinarConfirmation | `src/navigation/../screens/utility/UtilityScreens.tsx` (WebinarConfirmationScreen) |
| MainNavigator.tsx | Legal | `src/navigation/../screens/utility/UtilityScreens.tsx` (LegalScreen) |
| MainTabNavigator.tsx | Home | `src/navigation/../screens/home/HomeScreen.tsx` (HomeScreen) |
| MainTabNavigator.tsx | Track | `src/navigation/../screens/track/TrackScreen.tsx` (TrackScreen) |
| MainTabNavigator.tsx | Tools | `src/navigation/../screens/tools/ToolsScreen.tsx` (ToolsScreen) |
| MainTabNavigator.tsx | Learn | `src/navigation/../screens/learn/LearnScreen.tsx` (LearnScreen) |
| MainTabNavigator.tsx | Profile | `src/navigation/../screens/profile/ProfileScreens.tsx` (ProfileHubScreen) |
| RootNavigator.tsx | Onboarding | `src/navigation/AppNavigator.tsx` (AppNavigator) |
| RootNavigator.tsx | Main | `src/navigation/MainNavigator.tsx` (MainNavigator) |

## Simulator artifact verification

Build: https://expo.dev/accounts/truediet/projects/true-diet-welcome/builds/2d3cc1f3-a748-4256-a8ea-178b3efe1a25
Downloaded archive SHA256: 21AE9D25AE0E6FE105CA55235C233B031D405594660B2810D0ECB8A5FEE0ED4C.
Inspected the archive without installing it. TrueDiet.app includes a 77,201,312-byte executable, main.jsbundle and 12 privacy manifests. Info.plist confirms com.truediet.truedietwelcome, version 1.0.0, build 1, minimum iOS 16.4, iPhoneSimulator platform, iphonesimulator26.0 SDK and Xcode 2600. Microphone usage text present; camera usage key absent. Manifest presence does not establish full privacy compliance.
EAS metadata records baseline git commit e405361 because the source snapshot was uploaded before the migration commit was created; do not describe the build as a clean committed-HEAD build. The prior build used the migration working snapshot. No binary-to-commit reproducibility guarantee is claimed.

## Production IPA readiness

Production profile is structurally valid: store distribution defaults, simulator false by default, sdk-54 image and autoIncrement true. appVersionSource remains local; build numbers are NOT remotely managed. Ensure future local version changes are committed and uploaded build numbers remain unique. submit.production is empty and lacks an ASC app binding.
The simulator binary demonstrates native simulator compilation, not signed device-arm64 archive validation. No native distribution blocker is proven, but device slices, signing, entitlements and App Store validation remain untested. An unsigned custom device archive would not be TestFlight eligible. There is no useful credential-free standard EAS production IPA attempt; none was started.

Required: active Apple Developer membership; correct team and signing permissions; registered explicit bundle ID com.truediet.truedietwelcome (availability/ownership not verified); Apple Distribution certificate plus private key; App Store provisioning profile matching team, bundle ID and entitlements. EAS can generate/manage these after authorized Apple authentication (including 2FA); existing valid stored credentials can be reused. APNs key is separately needed for push delivery. For upload later: ASC app record/numeric ascAppId and authorized ASC authentication, typically API key .p8, Key ID and Issuer ID. These are not substitutes for signing credentials.
Use the user's real Pakistan account details and legal identity. Enrollment/identity verification, payment and agreements are user actions. No Apple credential inventory was authenticated in this phase, so absence from source does not prove the account has no existing credentials.

## Privacy implementation audit

| Data | Actual code path / sharing | Retention evidence and gaps |
|---|---|---|
| Name, email, avatar, password hash, account ID | Backend user/session/account schema; Google OAuth; email transport supports SMTP/Resend | Account-linked DB rows; sessions have expiry and IP/user-agent fields. Host/email/Google retention not established. |
| Age, sex, height, weight, allergies, diet preferences and goals | profile schema and authenticated profile APIs | Persisted linked to user. No comprehensive time-based retention policy found. |
| Meals, hunger/fullness, weight history, saved content and messages | track/resource/message APIs, user-linked tables | DB cascade deletion configured; export is incomplete (weight history, push data and newer resource records are absent; meal export also omits stored nutrition fields). |
| Voice audio/transcript | Client expo-av recording; legacy FileSystem read; authenticated backend forwards audio to Groq whisper-large-v3-turbo | Client attempts file deletion in cleanup. Backend buffers audio in memory and returns transcript; no audio persistence in this route. Vendor retention, backups and failure/crash cleanup guarantees are unverified. |
| Consultation name/email/timezone/phone, time and notes | Cal.com booking payload, stored appointment/booking identifiers | Account deletion deletes owned DB rows but does not call Cal.com to erase/cancel records. Third-party deletion procedure required. |
| Push token, platform and delivery logs | Expo push service, backend push tables | User-linked rows cascade in schema; sign-out unregisters device. Vendor retention and production cleanup scheduling unverified. |

Deletion endpoint requires DELETE confirmation and password reauthentication for password accounts, then deletes user row. SQL cascades do not establish erasure from backups, email, vendor systems, or verification records without user foreign keys. Define retention periods, backup expiry and vendor deletion handling. Do not claim immediate universal erasure. These findings were source-reviewed, not exercised against production.
Publish a complete public privacy policy and accurate Apple labels, including linked health/fitness data, contact info, identifiers, audio/user content and partner processing as applicable. Review explicit disclosure/consent before sending personal data to third-party AI transcription. The current brief in-app legal copy is insufficient to establish policy completeness. Confirm export-encryption exemption and required-reason API declarations for the final device archive. If Google login is offered on iOS, assess guideline 4.8's equivalent login requirement; no Sign in with Apple implementation was found.

## Premium payment audit

Backend PREMIUM_FEATURES includes expanded articles/resources, live and recorded classes, podcasts/notes and saved-content access. All three packages grant premium_content. These are digital app entitlements, generally requiring Apple IAP under 3.1.1. Current checkout returns 503 if unconfigured, 501 even if provider configuration is present; portal is similarly unfinished. No StoreKit purchase/restore/receipt integration is implemented.
Real-time one-to-one dietitian consultations may use external payment under 3.1.3(d); one-to-many classes do not qualify. Reader-app or multiplatform exceptions cannot be assumed for this mixed nutrition app. United States storefront external-link rules and region-specific entitlements differ; developer residence in Pakistan does not determine purchaser storefront eligibility. Do not enable a global external checkout on that basis. No payment/pricing changes were made.

## Repository preservation and synchronization plan

Desktop main remains 06f54f2 with package.json scripts changed from expo start --android/--ios to expo run:android/ios. Its android/ directory is untracked and includes Gradle files/wrapper, manifests, Kotlin application/activity classes, resources and debug.keystore. No files there were overwritten or removed.
Use the isolated integration checkout for iOS work. Before any desktop synchronization, make a separate full backup (including ignored Android files), preserve the local diff, compare its Android tree against remote tracked Android files, and reconcile file by file. Do not reset, clean, overwrite, or blindly pull: histories diverge and remote tracks paths that are locally untracked. A clean integration checkout does not imply the desktop checkout is clean.
This phase changes documentation only. Android files, app.json, eas.json, package dependencies, backend configuration/data and subscription prices remain unchanged from the audited baseline.

## Remaining gates

1. Obtain remote simulator access or an actual iPhone tester; perform all screen interactions, failure/loading/empty states, keyboard and safe-area checks, voice recording, push delivery, real OAuth and controlled Cal.com testing.
2. Resolve privacy/export/retention and login/payment review gaps in separately scoped work.
3. Complete Apple enrollment/agreements, reserve bundle ID and create ASC record; authorize signing credential setup.
4. With separate build authorization, produce and validate a signed device IPA. With separate upload authorization, submit and wait for Apple processing, then configure TestFlight groups and beta review.

Sources checked: [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), [EAS managed signing](https://docs.expo.dev/app-signing/managed-credentials/), [Apple enrollment](https://developer.apple.com/help/account/membership/program-enrollment/).
