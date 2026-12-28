# TrueDiet Screen Inventory and Audit Status

Audit baseline: frontend commit `68b3c29a49879c69c891c3c1b64ad37d3766745a` in the isolated audit worktree. The desktop checkout was not modified. The committed navigation source registers **59 screen instances** across **57 unique route names** (the `Resources` and `Profile` names are each registered once as a stack route and once as a tab route). This inventory is a source audit. It does not convert historical screenshots into current visual PASS results.

The consolidated missing-content and approval list for these routes is [`TRUE_DIET_CONTENT_GAP_REGISTER.md`](./TRUE_DIET_CONTENT_GAP_REGISTER.md). The clinical wording register is [`TRUE_DIET_CLINICAL_CLAIM_REVIEW.md`](./TRUE_DIET_CLINICAL_CLAIM_REVIEW.md).

## Status rules

- **PASS** means every required visual, interaction, state, scroll and responsive check was completed on this source revision.
- **FIXED** means a defect was corrected and the affected route was retested.
- **FAIL** means a reproducible defect remains.
- **PARTIAL** means the route has historical or source evidence, but required current checks remain incomplete.
- **BLOCKED** means an external dependency or safe-test restriction prevents inspection.
- **NOT TESTED** means the route was not opened in a current rendered session.

No route is marked PASS in this audit because a current simulator/device visual pass was not available in this phase.

## Registration inventory

| # | Registration | Route name | Component/source | Current status | Evidence or finding |
|---:|---|---|---|---|---|
| 1 | Onboarding stack | Welcome | `src/screens/WelcomeScreen.tsx` | PARTIAL | Historical Revyl welcome evidence exists; current typography/assets need a fresh render. |
| 2 | Onboarding stack | Goal | `src/screens/GoalScreen.tsx` | PARTIAL | Historical onboarding evidence exists; current interaction/keyboard checks incomplete. |
| 3 | Onboarding stack | PersonalDetails | `src/screens/PersonalDetailsScreen.tsx` | PARTIAL | Historical keyboard evidence exists; range/unit validation remains incomplete. |
| 4 | Onboarding stack | Allergies | `src/screens/AllergiesScreen.tsx` | PARTIAL | Historical selection evidence exists; current save/persistence path is incomplete. |
| 5 | Onboarding stack | DietaryPreferences | `src/screens/DietaryPreferencesScreen.tsx` | PARTIAL | Historical selection evidence exists; current profile persistence needs verification. |
| 6 | Onboarding stack | BuildingProfile | `src/screens/BuildingProfileScreen.tsx` | PARTIAL | Animation is rendered; profile save/error retry is not verified. |
| 7 | Onboarding stack | AccountSetup | `src/screens/AccountSetupScreen.tsx` | PARTIAL | Auth form exists; email delivery and session persistence require QA provider tests. |
| 8 | Onboarding stack | NutritionProfile | `src/screens/NutritionProfileScreen.tsx` | PARTIAL | Historical evidence exists; returning-user profile loading and recommendation links need testing. |
| 9 | Root stack | MainTabs | `src/navigation/MainTabNavigator.tsx` | PARTIAL | Container registration only; tab-bar safe-area and route restoration need current device evidence. |
| 10 | Main tab | Home | `src/screens/home/HomeScreen.tsx` | PARTIAL | Historical Home evidence exists; loading/error/empty and current API states incomplete. |
| 11 | Main tab | Learn | `src/screens/learn/LearnScreen.tsx` | PARTIAL | Historical Learn evidence exists; category/search interactions require a current pass. |
| 12 | Main tab | Track | `src/screens/track/TrackScreen.tsx` | PARTIAL | Historical Track evidence exists; date boundaries and data states require QA verification. |
| 13 | Main tab | Resources | `src/screens/resources/ResourceScreens.tsx` (`ResourcesHubScreen`) | PARTIAL | Historical Resources evidence exists; catalog provenance and save behavior require verification. |
| 14 | Main tab | Profile | `src/screens/profile/ProfileScreens.tsx` (`ProfileHubScreen`) | PARTIAL | Historical Profile evidence exists; account actions and long-scroll layout require a current pass. |
| 15 | Main stack | Myths | `src/screens/learn/MythsScreen.tsx` | PARTIAL | Historical evidence exists; source/API parity and empty states incomplete. |
| 16 | Main stack | MythDetail | `src/screens/learn/MythDetailScreen.tsx` | PARTIAL | Historical detail evidence exists; professional review of claims remains required. |
| 17 | Main stack | Topic | `src/screens/learn/TopicScreen.tsx` | NOT TESTED | No current rendered inspection in this audit. |
| 18 | Main stack | Article | `src/screens/learn/ArticleScreen.tsx` | PARTIAL | Source has API load plus bundled fallback; save/error/current visual behavior incomplete. |
| 19 | Main stack | Recipes | `src/screens/core/CoreFeatureScreens.tsx` (`RecipesScreen`) | PARTIAL | Historical recipe evidence exists; ingredients, allergens and nutrition validation remain open. |
| 20 | Main stack | RecipeDetail | `src/screens/core/CoreFeatureScreens.tsx` (`RecipeDetailScreen`) | PARTIAL | Historical detail evidence exists; save action and full data states require testing. |
| 21 | Main stack | MealLog | `src/screens/track/MealLogScreen.tsx` | PARTIAL | Source has API save and validation; current keyboard/error/offline behavior incomplete. |
| 22 | Main stack | VoiceFoodLog | `src/screens/core/CoreFeatureScreens.tsx` (`VoiceFoodLogScreen`) | PARTIAL | Historical screen evidence exists; consent, transcription and confirmation need provider QA. |
| 23 | Main stack | HungerFullness | `src/screens/track/HungerFullnessScreen.tsx` | PARTIAL | Historical evidence exists; persistence and validation require current QA. |
| 24 | Main stack | ProgressPatterns | `src/screens/track/ProgressPatternsScreen.tsx` | PARTIAL | Historical evidence exists; empty/loading/error and aggregate correctness require QA. |
| 25 | Main stack | Dietitian | `src/screens/core/CoreFeatureScreens.tsx` (`DietitianScreen`) | PARTIAL | Historical evidence exists; messaging delivery and staff response path incomplete. |
| 26 | Main stack | Telehealth | `src/screens/core/CoreFeatureScreens.tsx` (`TelehealthScreen`) | PARTIAL | Historical evidence exists; scheduling provider and booking safety require verification. |
| 27 | Main stack | Tools | `src/screens/tools/ToolsScreen.tsx` | PARTIAL | Historical evidence exists; every tool destination needs current interaction checks. |
| 28 | Main stack | BalancedMeal | `src/screens/tools/BalancedMealScreen.tsx` | PARTIAL | Historical evidence exists; nutrition wording requires professional review. |
| 29 | Main stack | LabelReading | `src/screens/tools/LabelReadingScreen.tsx` | PARTIAL | Historical evidence exists; sample label serving basis and copy require approval. |
| 30 | Main stack | MaureenProfile | `src/screens/profile/ProfileScreens.tsx` (`MaureenProfileScreen`) | PARTIAL | Source contains credentials/experience claims; owner verification and photo are required. |
| 31 | Main stack | Resources (stack) | `src/screens/resources/ResourceScreens.tsx` | PARTIAL | Duplicate registration; same catalog and scroll checks as registration 13. |
| 32 | Main stack | ResourceDetail | `src/screens/resources/ResourceScreens.tsx` | PARTIAL | Historical detail evidence exists; save/API/fallback states incomplete. |
| 33 | Main stack | Blog | `src/screens/resources/ResourceScreens.tsx` | PARTIAL | Historical evidence exists; article data and route parameters require verification. |
| 34 | Main stack | Webinars | `src/screens/resources/ResourceScreens.tsx` | PARTIAL | Historical evidence exists; schedules, time zones and registration are not verified. |
| 35 | Main stack | WebinarDetail | `src/screens/resources/ResourceScreens.tsx` | PARTIAL | Historical evidence exists; registration/reminder/join-link behavior incomplete. |
| 36 | Main stack | RecordedClasses | `src/screens/resources/ResourceScreens.tsx` | PARTIAL | Historical evidence exists; hosted media and playback are not verified. |
| 37 | Main stack | Podcast | `src/screens/resources/ResourceScreens.tsx` | PARTIAL | Historical evidence exists; audio links and current episodes are not verified. |
| 38 | Main stack | PodcastDetail | `src/screens/resources/ResourceScreens.tsx` | PARTIAL | Historical evidence exists; listen URL and episode metadata require owner input. |
| 39 | Main stack | Packages | `src/screens/profile/ProfileScreens.tsx` | PARTIAL | Historical evidence exists; benefits/pricing source and checkout state incomplete. |
| 40 | Main stack | PackageDetail | `src/screens/profile/ProfileScreens.tsx` | PARTIAL | Historical evidence exists; service inclusions and booking path require decisions. |
| 41 | Main stack | FreePremium | `src/screens/utility/UtilityScreens.tsx` | PARTIAL | Historical evidence exists; entitlement copy and store-compliant billing remain open. |
| 42 | Main stack | SavedContent | `src/screens/profile/ProfileScreens.tsx` | PARTIAL | Source has load/delete states; current empty/error/navigation pass incomplete. |
| 43 | Main stack | Notifications | `src/screens/utility/UtilityScreens.tsx` | PARTIAL | Historical evidence exists; push backend/provider is not verified. |
| 44 | Main stack | Profile (stack) | `src/screens/profile/ProfileScreens.tsx` | PARTIAL | Duplicate registration; same profile checks as registration 14. |
| 45 | Main stack | NutritionProfileSettings | `src/screens/profile/ProfileScreens.tsx` | PARTIAL | Source form exists; profile API persistence and validation need QA. |
| 46 | Main stack | Settings | `src/screens/profile/ProfileScreens.tsx` | PARTIAL | Historical evidence exists; notification/accessibility controls need interaction QA. |
| 47 | Main stack | Privacy | `src/screens/profile/ProfileScreens.tsx` | PARTIAL | Historical evidence exists; export/delete workflows and final legal text are blocked. |
| 48 | Main stack | Login | `src/screens/extended/ExtendedScreens.tsx` (`AuthScreen`) | PARTIAL | Form exists; production email/session/OAuth provider checks incomplete. |
| 49 | Main stack | CreateAccount | `src/screens/extended/ExtendedScreens.tsx` (`AuthScreen`) | PARTIAL | Form exists; verification email and duplicate-account behavior require QA. |
| 50 | Main stack | ForgotPassword | `src/screens/extended/ExtendedScreens.tsx` (`AuthScreen`) | BLOCKED | SMTP/reset provider and token flow are not configured for safe end-to-end QA. |
| 51 | Main stack | ResetConfirmation | `src/screens/extended/ExtendedScreens.tsx` (`AuthScreen`) | BLOCKED | Depends on a working reset email/token flow. |
| 52 | Main stack | MessageDetail | `src/screens/extended/ExtendedScreens.tsx` (`MessageThreadView`) | PARTIAL | Source loads/posts threads; owner-scoped delivery and error states need QA. |
| 53 | Main stack | SearchScreen | `src/screens/learn/SearchScreen.tsx` | PARTIAL | Historical search evidence exists; empty/error/debounce and navigation need current QA. |
| 54 | Main stack | Support | `src/screens/utility/UtilityScreens.tsx` | PARTIAL | Source presents support copy; contact submission backend is not implemented. |
| 55 | Main stack | Subscription | `src/screens/profile/ProfileScreens.tsx` | PARTIAL | Historical evidence exists; provider lifecycle and authoritative entitlement states incomplete. |
| 56 | Main stack | Checkout | `src/screens/utility/UtilityScreens.tsx` | BLOCKED | Payment provider is not configured/implemented; no checkout was triggered. |
| 57 | Main stack | AppointmentDetail | `src/screens/utility/UtilityScreens.tsx` | BLOCKED | Scheduling/video provider and join-link policy are unresolved. |
| 58 | Main stack | WebinarConfirmation | `src/screens/utility/UtilityScreens.tsx` | BLOCKED | Registration/reminder backend is not implemented. |
| 59 | Main stack | Legal | `src/screens/utility/UtilityScreens.tsx` | BLOCKED | Final authorized Terms, Privacy Policy and disclaimer copy is missing. |

## Confirmed source-level defects and disposition

1. **Content provenance is not uniform.** Articles, myths and recipes can come from bundled fallbacks while the backend has a different catalog count. A release must choose one approved source of truth and expose loading/empty/error states.
2. **Progress and tracking require current data-state QA.** The committed screens call the tracking APIs, but fallback and date-boundary behavior needs a controlled QA fixture before it can be called production-ready.
3. **Several actions intentionally stop at provider/content blockers.** Checkout, support submission, webinar registration, notifications, reset email and scheduling cannot be “fixed” by changing labels; their external contracts and owner decisions are missing.
4. **Typography does not meet the requested approved-family requirement.** The committed runtime loads Roboto files and the four named families are not present in `assets/fonts`. No font replacement was made because the actual licensed files and family mapping are not available.
5. **Nutrition claims and Maureen’s profile contain publishable assertions.** They require owner/dietitian review before release; no claims were invented or silently rewritten.

## Visual evidence limitation

The repository preserves historical Revyl screenshots under `.revyl/evidence/ios-e4b288e/`. They are useful references, but this audit did not establish a fresh current simulator session for all 59 registrations. A route-by-route current visual PASS therefore cannot be claimed. APK work remains intentionally unstarted.
