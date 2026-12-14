# Phase 1 Traefik Trust Audit

## Status: BLOCKED (UNVERIFIED)

No Traefik configuration, middleware, entrypoint or Docker Compose file exists in either repository. The Dokploy API is unauthenticated from this environment, so the live proxy configuration could not be read. Standard Traefik defaults are **not** accepted as proof of this deployment's behavior.

## What the application assumes
`server/src/lib/rateLimit.ts` `clientIp()`:
1. Uses `X-Real-IP` when present.
2. Otherwise uses the **last** `X-Forwarded-For` hop.
3. Never trusts the first XFF entry.

This is safe **only if** Traefik overwrites `X-Real-IP` and appends the client address to XFF.

## Exact operator checks (Dokploy dashboard)
- Application (backend) → Domains / Advanced: entrypoint and middleware applied to `api.true-diet.com`.
- Settings → Web Server / Traefik configuration: forwarded-headers and trusted-IP settings.
- Confirm whether the backend container port is reachable without Traefik (internal network exposure).
- Confirm `X-Forwarded-Proto` is https so cookies stay `Secure`.

## Impact if unverified
A direct caller could spoof `X-Real-IP`/XFF and rotate identities to bypass IP rate limits. Account-keyed limits still apply. No proxy setting was changed.
