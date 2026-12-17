# Premium Typography Audit — TrueDiet frontend

## Scope and result

This audit covers the 38 official screens from `docs/audit/FRONTEND_SCREEN_INVENTORY.md`,
the shared UI primitives, tab/navigation labels, and all loading/error/empty/success
states reachable from those screens. The four approved Google Fonts are the only
families registered with Expo and the only families referenced by application
styles. Roboto and all legacy display families were retired from rendered styles.

**Result: PASS at code, asset, and test level.** No APK was built and no physical
device was used, per the explicit `DONT BUILD APK` instruction. Visual
screenshots and on-device weight/italic rendering are therefore *not* claimed.

## Official sources and verification

| Family | Official specimen | Verified styles from Google Fonts CSS API | Bundled static instances |
|---|---|---|---|
| Pliant | https://fonts.google.com/specimen/Pliant | upright `100`–`900`, italic `100`–`900`, variable width `100`–`125` | `300, 400, 600, 700, 800` upright; `300, 400, 600, 700` italic |
| Chivo | https://fonts.google.com/specimen/Chivo | upright `100`–`900`, italic `100`–`900` | `300, 400, 500, 600, 700, 800` upright; `300, 400, 600, 700` italic |
| Sofia Sans | https://fonts.google.com/specimen/Sofia+Sans | upright `1`–`1000`, italic `1`–`1000` | `300, 400, 500, 600, 700, 800` upright; `300, 400, 500, 600, 700` italic |
| Encode Sans Semi Expanded | https://fonts.google.com/specimen/Encode+Sans+Semi+Expanded | nine upright weights `100`–`900`; **no official italic** | `100, 200, 300, 400, 500, 600, 700, 800, 900` upright only |

Static TTF URLs came from the official `https://fonts.googleapis.com/css2`
responses. Family metadata and SIL Open Font Licenses came from the official
`google/fonts` repository (`ofl/<family>/METADATA.pb` and `OFL.txt`). The
reproducible downloader is `scripts/download-approved-fonts.py`.

`Encode Sans Semi Expanded` Thin/ExtraLight masters report OS/2 weights `250`
and `275` inside the binary while Google Fonts serves them as CSS weights
`100` and `200`; aliases intentionally use the official CSS weight names and
the integrity test records the binary values explicitly.

## Bundled assets

- `assets/fonts/pliant/` — 9 static TTFs
- `assets/fonts/chivo/` — 10 static TTFs
- `assets/fonts/sofiasans/` — 11 static TTFs
- `assets/fonts/encodesans/` — 9 static upright TTFs
- `assets/fonts/licenses/` — `Pliant-OFL.txt`, `Chivo-OFL.txt`,
  `SofiaSans-OFL.txt`, `EncodeSansSemiExpanded-OFL.txt`

Total: **39 static TTF files and 4 OFL licenses**. `scripts/font-assets.test.mjs`
opens every TTF, checks the `00010000` sfnt header, requires `OS/2` and `head`
tables, rejects `fvar` (no runtime variable-font reliance), asserts the exact
weight/italic flag, checks each license text, and verifies every asset is
registered in `APP_FONTS`.

## Semantic role mapping

| Role | Family | Token / alias rule |
|---|---|---|
| Hero and large brand display | Pliant | `FONT_ALIASES.pliant[800]`, `[700]` |
| Motivational / display italic accents | Pliant | real italic files, e.g. `[400 italic]` |
| H1–H3, section titles, eyebrows, card headings | Chivo | `[700]` / `[600]` |
| Body, labels, captions, forms, buttons, navigation | Sofia Sans | `[300]`–`[800]` plus real italics |
| Nutrition values, statistics, charts, timers, numeric results | Encode Sans Semi Expanded | `[100]`–`[900]`, upright only |
| Highlight italic | Sofia Sans | `[600 italic]` with `fontStyle: 'italic'` |

Central definitions live in `src/theme/typography.ts`:
`FONT_ALIASES`, `fontFamilies`, the complete `typeTokens` set
(`displayHero`, `display`, `displayItalic`, `h1`, `h2`, `h3`, `sectionTitle`,
`cardTitle`, `bodyLarge`, `body`, `bodySmall`, `label`, `caption`, `eyebrow`,
`button`, `navigation`, `nutritionValue`, `statistic`, `highlightItalic`), and
backward-compatible `typography` string aliases that now resolve to approved
files. `src/theme/tokens.ts` consumes `typeTokens`; no hardcoded Roboto remains.

Every style entry using `FONT_ALIASES` has an explicit `fontWeight` equal to the
alias weight. Italic aliases use a genuine italic TTF plus `fontStyle: 'italic'`;
upright aliases never set italic. Encode has no italic alias and no italic file.
No skew, rotation, or synthetic substitution is used for text.

## Screen and component coverage

All 38 official screens are covered either directly or through the shared
onboarding primitives:

- **1–6, onboarding shell:** `WelcomeScreen` is an SVG-only artboard and has no
  text nodes; `Goal`, `PersonalDetails`, `Allergies`, `DietaryPreferences` use
  `OnboardingLayout` + `OptionCard`; `BuildingProfile` now has explicit
  Pliant/Sofia styles.
- **7–9:** `ProfileReady`, `AccountSetup`, `NutritionProfile` — direct Pliant
  hero, Chivo section/eyebrow, Sofia form/body, Encode result values where
  numeric.
- **10–13:** `HomeScreen`, `LearnScreen`, `ArticleScreen`, `ResourceScreens` —
  dashboard, content hub, article and resource detail hierarchy.
- **14–20:** `CoreFeatureScreens` (recipes, voice log, dietitian, Telehealth),
  `MealLogScreen`, `ProgressPatternsScreen` — data/stat roles use Encode.
- **21–38:** `ProfileScreens`, `UtilityScreens`, resource/tool screens —
  settings, membership, notifications, privacy, podcasts, webinars, classes,
  and all auxiliary tools.

Shared components reviewed: `ScreenHeader`, `BaseButton`, `BaseInput`, `Pill`,
`OptionCard`, `OnboardingLayout`, `ErrorBoundary`, `MainTabNavigator` labels,
plus empty/loading/error/success and modal-style text in the screen modules.
Numeric examples include `HomeScreen` summary values, `LabelReadingScreen`
facts/calories, `NutrientCalculatorScreen`, `HydrationCalculatorScreen`,
`ProgressPatternsScreen`, timers and saved counts.

## Font loading

`src/theme/fontAssets.ts` registers only the 39 approved aliases.
`App.tsx` loads them via Expo's `useFonts(APP_FONTS)` and renders `null` until
`loaded` is true, so no fallback-face paint can flash. There are no browser CSS
links and no runtime variable-font assumptions.

## Verification performed

| Check | Result |
|---|---|
| `node --stack-size=8192 node_modules/typescript/lib/tsc.js --noEmit` | 0 errors |
| `npm test` (includes `scripts/font-assets.test.mjs`) | 36 pass, 0 fail |
| `npm run test:components -- --runInBand` | 6 suites, 29 tests pass |
| `npx expo install --check` | `Dependencies are up to date` |
| `git diff --check` | no whitespace errors; only CRLF/LF notices on touched files |
| Source scan for `fontFamily: 'Roboto'` and other legacy families | no matches |
| Weight/italic alignment scan over all `FONT_ALIASES` style entries | PASS |

`src/theme/typography.test.tsx` additionally enforces alias/asset binding,
role-to-family mapping, genuine italics, no Encode italic, and removal of
Roboto from `APP_FONTS`.

## Not verified / operator actions

- No APK/AAB was built; no install, screenshot, or device evidence was produced.
- Production Cal.com configuration/booking verification remains an operator task;
  no deploy, environment, secret, database, or payment change was made here.
- Phase 9 frontend sources (`src/lib/cal.ts`, `src/lib/appointments.ts`,
  `src/navigation/types.ts`, Telehealth/AppointmentDetail screens and tests)
  remain part of the same frontend change set and are not cross-wired with the
  typography work.
