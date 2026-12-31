# TrueDiet Phase 2K-O external integration checklist

| Integration | Source contract | Current status | Required evidence before production |
|---|---|---|---|
| Email (SMTP/Resend) | backend `src/lib/email.ts`, auth routes | PARTIAL | Mail-sink delivery, HTML/text rendering, failure cleanup, sender/domain verification and provider retention |
| Google OAuth | custom `/google/start` → callback → one-time exchange | PARTIAL | Isolated client credentials, exact redirect/deep-link registration, state/PKCE decision, callback and replay tests |
| Cal.com | appointment service and signed webhook | PARTIAL | Cal sandbox event types for phone/video, availability, booking/cancel/ reschedule and signature replay evidence |
| Push notifications | push-token routes and Expo device service | PARTIAL | Device permission, token rotation, delivery/failure handling, secret-token deletion and provider retention |
| Premium payments | subscription/checkout routes | BLOCKED | Owner selects App Store/Play Store or web provider; receipt verification, entitlement source of truth, webhook signing and refund/cancel handling |
| Voice/Groq | speech/voice service | PARTIAL | Provider contract, audio/transcript retention, consent, rate/cost limit, redaction and failure UX |
| Media (classes/podcast) | content/media models and screens | PARTIAL | Rights, stable HTTPS assets, playback errors, captions/transcripts and monitoring |

No live provider request, real booking, payment, OAuth authorization or production email was made for Phase 2K-O.
