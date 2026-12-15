# Phase 6 Operator Blockers

| # | Blocker | Exact requirement |
|---|---|---|
| 1 | Production DB credential rotation (P0) | Dokploy + database admin access |
| 2 | Android device QA | Device with USB debugging, or JDK + Android SDK + emulator |
| 3 | iOS validation | Apple Developer account, certificate/provisioning, macOS or EAS device build |
| 4 | Google OAuth E2E | Device/browser + Google test credentials |
| 5 | Push delivery | `EXPO_ACCESS_TOKEN`, FCM/APNs credentials, device |
| 6 | Redis live verification | Deployed `6565ff0`+ and container terminal with `REDIS_URL` |
| 7 | Traefik trust | Dokploy/server access |
| 8 | Play Console internal testing | Console access + store metadata |
| 9 | Payment provider | Provider selection and authorization |
| 10 | Dependency triage | Approval to upgrade Expo-managed packages |
