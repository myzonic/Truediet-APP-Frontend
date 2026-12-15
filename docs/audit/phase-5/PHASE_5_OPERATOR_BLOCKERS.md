# Phase 5 Operator Blockers

| # | Blocker | Exact requirement |
|---|---|---|
| 1 | Android device validation | Android SDK + emulator, or a physical Android device with adb, or an EAS internal-distribution install |
| 2 | iOS validation | Apple Developer account, certificate/provisioning, macOS or EAS device build |
| 3 | Google OAuth E2E | Device/browser + Google test credentials |
| 4 | Push delivery | `EXPO_ACCESS_TOKEN`, FCM/APNs credentials, a device |
| 5 | Production DB credential rotation (P0) | Dokploy + DB admin access |
| 6 | Traefik trust verification | Dokploy/server access |
| 7 | Navigation linking validation | Device run after implementation |
| 8 | Redis live re-run | Container terminal after deploying the Lua fix |
| 9 | Payment provider | Provider account and approval |
| 10 | Dependency advisory triage | Approval to upgrade 10 high / 3 critical advisories |
| 11 | Resend/DKIM/DMARC hardening | Resend dashboard + DNS admin |
| 12 | Play Console internal testing | Play Console access + store metadata |
