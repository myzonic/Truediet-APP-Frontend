# UI Visual Defects

Confirmed defects found during this audit program (each was verified in code or by executed tests before fixing). No screenshot evidence exists for device-level visuals because no device was available.

| ID | Screen | Component/source | Problem | Expected | Priority | Status |
|---|---|---|---|---|---|---|
| VD-01 | Webinar Details (26) | ResourceScreens.tsx capacity block | Undefined `contentMeta`/`capacityInfo`/`maybeJoinUrl` broke compilation and capacity display | Compiles; NULL capacity shows "Unlimited seats" | P1 | FIXED AND VERIFIED |
| VD-02 | Webinar Details (26) | join URL copy | Join URL hidden from registered users; wrong `join_url` field | Registrants/staff receive stored join URL | P1 | FIXED AND VERIFIED |
| VD-03 | Classes (27) | RecordedClasses detail line | `"42 min · undefined"` when category missing | `"42 min"` | P3 | FIXED AND VERIFIED |
| VD-04 | Podcast (28) | PodcastScreen | Empty-state flash while loading; silent error; unsorted episodes; missing a11y | Loading/error/retry, episode ordering, labelled cards | P2 | FIXED AND VERIFIED |
| VD-05 | Packages (30) | PackagesScreen | Invented fallback plans rendered as real | Server catalogue only | P1 | FIXED AND VERIFIED |
| VD-06 | Premium (31) | FreePremiumScreen | CTA ignored sign-in state; tier not from server | Login routing; tier from /api/subscription | P2 | FIXED AND VERIFIED |
| VD-07 | Notifications (34) | NotificationsScreen | No inbox/badge/read states | Full inbox with deep links | P2 | FIXED AND VERIFIED |
| VD-08 | ErrorBoundary | ErrorBoundary.tsx | Logged error message (could embed PII) | Logs error name only | P2 | FIXED AND VERIFIED |

Open visual issues: none confirmed. Screens 1–25 have not received the screen-by-screen visual audit (BLOCKED on device access).
