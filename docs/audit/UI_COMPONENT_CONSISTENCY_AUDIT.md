# UI Component Consistency Audit

## Design tokens (verified in source)
`src/theme/colors.ts` contains all six official brand colours exactly:
`#054B70` deepTeal · `#64A826` green · `#8DC63F` lime · `#F7931E` orange · `#FFDD3C` yellow · `#ED1C24` red, plus accessible text variants (`greenInk`, `orangeInk`) and surface tones. The design system is centralised in `src/theme/` (`colors.ts`, `responsive.ts`, `layout.ts`, `spacing`, `dimensions`).

## Typography
- **Discrepancy recorded:** the brief references Manrope/Inter, but the application loads and uses **Roboto** (`App.tsx`, all styles). This is the established brand typography; not changed (no redesign allowed).

## Component consistency
| Component | Usage | Notes |
|---|---|---|
| Pill (`src/components/Pill.tsx`) | badges/chips everywhere | Tones default/teal/green/orange/danger; has accessibility roles |
| Row (ProfileScreens) | profile/settings lists | Accessibility role + derived label added in Phase 2D |
| Toggle | preferences/consent | Consistent across Settings/Privacy |
| BaseButton/BaseInput | auth and forms | Shared states |
| ErrorBoundary | App root | Brand-styled recovery card |
| Head/Page | 30-38 screens | Consistent header hierarchy |

## Findings
- Buttons, cards and inputs follow the shared styles; a few early screens (1-25) use bespoke local styles - consistency NOT REVIEWED in this program for those screens.
- Touch targets: audited screens use ≥44pt (e.g., 44×44 remove buttons, 48+ buttons); full app sweep NOT TESTED.
