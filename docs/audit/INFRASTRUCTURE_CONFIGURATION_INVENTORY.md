# Infrastructure Configuration Inventory

Names and status only. No secret values were read, printed or stored.

| Area | Configuration | Status |
|---|---|---|
| Production API | `https://api.true-diet.com` (Traefik reverse proxy, Dokploy) | VERIFIED (public health endpoint responds) |
| HTTPS / TLS | Traefik-managed certificate | VERIFIED (HTTPS works); certificate details unavailable |
| Deployment | Dokploy; backend repo auto-deploy on push to `main` (documented) | PARTIALLY VERIFIED (docs; live state not inspectable) |
| Backend runtime | Docker image from `server/Dockerfile` (node:20-alpine, non-root user, healthcheck) | VERIFIED (repo evidence) |
| PostgreSQL | Dokploy-hosted PostgreSQL 18.7, database TDDB | VERIFIED (backup header + health endpoint `database: connected`) |
| Redis | Dokploy Redis service, wired via `REDIS_URL` | CONFIGURED (repo code); live use NOT VERIFIED |
| Environment variables | `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID/SECRET`, `EMAIL_*`, `SMTP_*`, `DIETITIAN_API_KEY`, `CAL_*`, `REDIS_URL`, `EXPO_ACCESS_TOKEN` (missing) | Presence per docs; values never accessed |
| Email | Resend transport in production (health endpoint) | VERIFIED (reported by server) |
| OAuth | Google enabled in production (health flag) | VERIFIED flag; flow not device-tested |
| Firebase / push | `google-services.json` present locally; `EXPO_ACCESS_TOKEN` missing in Dokploy | PARTIAL |
| Groq | `GROQ_API_KEY` configured in production (health flag) | VERIFIED flag |
| Logging / monitoring | App logs via Hono logger; no monitoring/alerting evidence in repo | UNVERIFIED |
| Backups | Dokploy → R2, daily `0 0 * * *`, 180 retained; one manual backup restored successfully (Phase 1F) | VERIFIED (restore drill) |
| Migration execution | Automatic at backend startup | VERIFIED (source) |
| Health checks | `GET /health` (DB + tables), Docker HEALTHCHECK | VERIFIED |
| Domain / certificates | `api.true-diet.com` | VERIFIED reachable; DNS/cert config not inspected this phase |

Unavailable in this environment: Dokploy API (authentication failed), Traefik configuration, production database terminal, R2 tooling.
