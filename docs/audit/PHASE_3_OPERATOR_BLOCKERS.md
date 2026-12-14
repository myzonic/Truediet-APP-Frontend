# Phase 3 Operator Blockers

Items that cannot be completed from this environment. Each names exactly what is missing.

| # | Blocker | Missing |
|---|---|---|
| 1 | Google OAuth end-to-end | Physical device/browser + Google test credentials |
| 2 | Push delivery | `EXPO_ACCESS_TOKEN`, FCM/APNs credentials, a device |
| 3 | iOS builds | Apple Developer certificate/provisioning |
| 4 | Google Play internal testing | Play Console access + store listing/privacy/data-safety declarations |
| 5 | Real-device UI & interaction QA | Android device/emulator and iOS device |
| 6 | Traefik trust verification | Dokploy/server access to the proxy configuration |
| 7 | Production database credential rotation | Dokploy + database admin access |
| 8 | Deployment/migration gate | Dokploy access to change auto-deploy |
| 9 | Redis live verification | Container terminal + `REDIS_URL` |
| 10 | Resend/DKIM/DMARC hardening | Resend dashboard + DNS admin |
| 11 | Payment provider | Provider account and integration approval |
| 12 | Dependency advisory triage | Approval to upgrade Expo-managed packages |
