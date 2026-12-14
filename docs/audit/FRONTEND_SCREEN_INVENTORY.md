# Frontend Screen Inventory

Baseline `7c93ed3`. Source of truth: `src/navigation/MainNavigator.tsx` (67 `Stack.Screen` entries), `MainTabNavigator.tsx` (5 tabs), onboarding navigator (8 routes), `docs/SCREENS-PART1/2.md`.
No screen was omitted; fields not verified in source are marked *not verified in source*.

## Official 38 screens
| # | Official title | Route | Component / file | Automated coverage |
|---|---|---|---|---|
| 1 | Welcome | Welcome | WelcomeScreen.tsx | none |
| 2 | Nutrition Goals | Goal | GoalScreen.tsx | none |
| 3 | Personal Details | PersonalDetails | PersonalDetailsScreen.tsx | none |
| 4 | Allergies | Allergies | AllergiesScreen.tsx | none |
| 5 | Dietary Preferences | DietaryPreferences | DietaryPreferencesScreen.tsx | none |
| 6 | Profile Processing | BuildingProfile | BuildingProfileScreen.tsx | none |
| 7 | Profile Ready | — | does not exist (official doc) | n/a |
| 8 | Create Account | AccountSetup | AccountSetupScreen.tsx | none |
| 9 | Assessment Results | NutritionProfile | NutritionProfileScreen.tsx | none |
| 10 | Home Dashboard | Home (tab) | home/HomeScreen.tsx | shell only |
| 11 | Education Hub | Learn (tab) | learn/LearnScreen.tsx | shell only |
| 12 | Article Detail | Article | placeholder per official doc | n/a |
| 13 | Resource Detail | ResourceDetail | ResourceScreens.tsx | none |
| 14 | Recipe Discovery | Recipes | CoreFeatureScreens.tsx | API (recipes spec) |
| 15 | Recipe Details | RecipeDetail | CoreFeatureScreens.tsx | API (recipes spec) |
| 16 | Food Diary | Track tab / MealLog | track/MealLogScreen.tsx | API (tracking spec) |
| 17 | Voice Food Log | VoiceFoodLog | CoreFeatureScreens.tsx | size limits only |
| 18 | Progress Dashboard | ProgressPatterns | track/ProgressPatternsScreen.tsx | API (tracking spec) |
| 19 | Ask the Dietitian | Dietitian | CoreFeatureScreens.tsx | none |
| 20 | Appointment Booking | Telehealth | CoreFeatureScreens.tsx | none |
| 21 | Maureen's Profile | MaureenProfile | ProfileScreens.tsx | none |
| 22 | Blog Listing | Blog | ResourceScreens.tsx | none |
| 23 | Blog Article | Article | learn/ArticleScreen.tsx | none |
| 24 | Resource Library | Resources | ResourceScreens.tsx | none |
| 25 | Webinar Listing | Webinars | ResourceScreens.tsx | none |
| 26 | Webinar Details | WebinarDetail | ResourceScreens.tsx | Playwright API (9) |
| 27 | Classes and Programs | RecordedClasses | ResourceScreens.tsx | Playwright API (5) |
| 28 | Podcast Listing | Podcast | ResourceScreens.tsx | Playwright API (2) |
| 29 | Podcast Episode Details | PodcastDetail | ResourceScreens.tsx | Playwright API (4) |
| 30 | Membership Plans | Packages, PackageDetail | ProfileScreens.tsx | Playwright API (6) |
| 31 | Premium Content | FreePremium | UtilityScreens.tsx | Playwright API (4) |
| 32 | Subscription Management | Subscription | ProfileScreens.tsx | Playwright API (4) |
| 33 | Saved Content | SavedContent | ProfileScreens.tsx | Playwright API (3) |
| 34 | Notifications | Notifications | UtilityScreens.tsx | Playwright API (5) |
| 35 | User Profile | Profile (tab) | ProfileScreens.tsx | Playwright API (4) |
| 36 | Nutrition Profile | NutritionProfileSettings | ProfileScreens.tsx | Playwright API (3) |
| 37 | Settings | Settings | ProfileScreens.tsx | Playwright API (3) |
| 38 | Privacy & Health Data Controls | Privacy | ProfileScreens.tsx | Playwright API (6) |

## Additional registered routes (beyond the official 38)
Auth: Login, CreateAccount, ForgotPassword, ResetConfirmation, MessageDetail.
Tools/content: Myths, MythDetail, Topic, HungerFullness, Tools, BalancedMeal, LabelReading, NutritionAssessment, HealthConditions, RecipeFinder, MealPlanner, NutrientCalculator, PortionGuide, HydrationCalculator, FoodSubstitution.
Resource hub: ResourceSearch, ResourceCategory, MealPlans, MealPlanDetail, GroceryLists, GroceryListDetail, Worksheets, WorksheetDetail, Checklists, ChecklistDetail, ResourceTemplates, NutritionReference, MyResources.
Account/utility: SearchScreen, Support, Checkout, AppointmentDetail, WebinarConfirmation, Legal, MainTabs.

## Configuration inventory
`app.json` (Expo config, permissions, bundle ids, EAS project id), `eas.json` (3 build profiles), `tsconfig.json` (extends expo base), `babel.config.js`, `metro.config.js`, `playwright.config.ts`, `jest` config in package.json, `.env` (gitignored; `EXPO_PUBLIC_AUTH_URL`).
