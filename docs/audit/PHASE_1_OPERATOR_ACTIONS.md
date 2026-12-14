# Phase 1 Operator Actions

Actions that require Dokploy, database-host or provider access. None were performed by the auditor.

| # | Action | Access needed | Priority |
|---|---|---|---|
| 1 | Rotate the exposed production database credential (new role → Dokploy secret → redeploy → verify → revoke old role) | Dokploy + DB admin | P0 |
| 2 | Take and verify a restorable production backup before the next backend deploy | DB admin / Dokploy | P0 |
| 3 | Decide the deploy gate: disable backend auto-deploy or require manual approval per release | Dokploy | P1 |
| 4 | Verify Traefik forwarded headers (X-Real-IP overwrite, XFF append, X-Forwarded-Proto) | Dokploy / server | P1 |
| 5 | Confirm `REDIS_URL` is set and the backend logs `[rate-limit] Redis store ready`; run `node scripts/redis-verify.mjs` in the container | Dokploy terminal | P1 |
| 6 | Verify Resend sending-domain SPF/DKIM; publish stronger DMARC (`p=quarantine`, `rua`) | Resend + DNS | P2 |
| 7 | Configure `EXPO_ACCESS_TOKEN` and FCM/APNs credentials; test push on a device | Expo + Google/Apple | P1 |
| 8 | Google OAuth device test (button → Google → callback → session) | Device | P1 |
| 9 | Apple Developer credentials for iOS builds | Apple | P1 |
| 10 | Google Play Console setup: app entry, store listing, privacy policy URL, data safety, content declarations, Play App Signing, internal testing track | Play Console | P1 |
| 11 | Real-device QA matrix (small/large Android, small/large iPhone) | Devices | P1 |
| 12 | Payment provider integration (deferred) | Provider | P1 |
| 13 | Triage `npm audit` (10 high, 3 critical) and upgrade affected packages with approval | Expo-managed deps | P2 |
