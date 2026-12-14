# Phase 1 Email Domain Security

Live DNS evidence (read-only lookups, 2026-12-14):
| Record | Observed | Assessment |
|---|---|---|
| Root TXT / SPF | `v=spf1 include:spf.titan.email ~all` | SPF exists, but authorises **Titan**, while the backend sends through **Resend** (health endpoint reports `emailTransport: resend`) |
| `_dmarc.true-diet.com` TXT | `v=DMARC1; p=none;` | DMARC **now present** (earlier report said missing) but monitor-only; no `rua`, no `p=` quarantine/reject |
| MX | `mx1.titan.email` (10), `mx2.titan.email` (20) | Titan handles inbound mail |

## Findings
- **EMAIL-01 (P2):** Resend's sending-domain SPF/DKIM records are not verified from here. If `true-diet.com` is used as the From domain in Resend, its DNS page must show SPF and DKIM as verified, or mail may be rejected/spam-filtered. Operator action: Resend dashboard → Domains → check `true-diet.com` verification records (DKIM selector is provider-specific and cannot be guessed).
- **EMAIL-02 (P2):** DMARC is `p=none` with no reporting address. Recommended record after verification: `v=DMARC1; p=quarantine; rua=mailto:dmarc@true-diet.com; pct=100` (operator approval required before any DNS change).
- **EMAIL-03 (P3):** SPF `~all` softfail is acceptable; keep Titan include only if Titan still sends mail.
- TLS for SMTP inbound is managed by Titan; not inspected.
- Email verification and password-reset delivery both depend on this domain reputation; with Resend unverified, delivery is at risk.

No DNS record was changed.
