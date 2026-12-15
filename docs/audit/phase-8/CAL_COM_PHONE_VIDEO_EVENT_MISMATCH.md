# Phase 8 — Cal.com phone booking opens a video join

## User question

> Also Phone call does not have Phone call booking when user is booked it taking tto video Call to join why ?

Public booking pages checked: `https://cal.com/truediet/phonecall` and `https://cal.com/truediet/videocall`.

## Evidence from the public Cal.com pages

| Page | Event type ID | Location from page config | Agent document |
|---|---:|---|---|
| `phonecall` | `7735026` | `Attendee phone number`; event JSON has `"locations":[{"type":"phone"}]` | `https://cal.com/truediet/phonecall.md` |
| `videocall` | `7621486` | `Cal Video`; event JSON has `"locations":[{"type":"integrations:daily"}]` | `https://cal.com/truediet/videocall.md` |

Read-only public slot checks with header `cal-api-version: 2024-09-04` returned HTTP 200 for both event type IDs, so both Cal.com event types exist and are reachable.

Additional phone-page finding:

- The `attendeePhoneNumber` booking field exists but is `required: false`.
- The `location` radio group has `hideWhenJustOneOption: true`; because the phone event has only one location, the phone-number entry is not presented as a clear required step.
- `phonecall.md` states that the API booking needs `location.type: "attendeePhone"` with the attendee's phone number.

## Evidence from the production app configuration

A read-only request to `https://api.true-diet.com/api/cal/config` returned:

```json
{
  "configured": true,
  "eventTypeId": 7621486,
  "bookingUrl": "https://cal.com/truediet/30min",
  "consultations": {
    "video": { "type": "video", "label": "Video consultation", "eventTypeId": 7621486 },
    "phone": { "type": "phone", "label": "Phone consultation", "eventTypeId": 7621486 }
  }
}
```

This is the direct cause of the reported behavior: **the app's phone consultation is still pointed at the video event type `7621486`**. When the member chooses Phone Call, the app asks Cal.com to book a video event, so Cal.com returns a video meeting URL.

Supporting code review:

- `src/screens/core/CoreFeatureScreens.tsx` chooses `calConfig.consultations?.[visitType === 'phone' ? 'phone' : 'video']?.eventTypeId` for both availability and booking.
- `server/src/lib/cal.ts` reads `CAL_EVENT_TYPE_ID_PHONE` and falls back to `CAL_EVENT_TYPE_ID` when it is unset. A missing phone-specific variable therefore makes phone and video identical.
- `server/src/lib/cal.ts` `makeCalBooking()` does not send `location` or `attendeePhoneNumber`.
- `src/screens/utility/UtilityScreens.tsx` intentionally shows **Phone Call Instructions** instead of opening `meetingUrl` when `visitType === 'phone'`; it only opens a meeting URL for video. The video join therefore originates from the wrong booked event/config, not from that join handler.
- `CAL_BOOKING_URL` is also set to `https://cal.com/truediet/30min`, not either consultation page listed by the user.

## Why it happens

1. The two public Cal.com pages are correctly separate: phone `7735026`, video `7621486`.
2. The production API config used by the mobile app does not use the phone page/event. Both `consultations.phone.eventTypeId` and `consultations.video.eventTypeId` are `7621486`.
3. Consequently, a Phone Call selection books the video event and the confirmation contains a Cal Video join link.
4. Separately, the app never collects or sends an attendee phone number, so simply changing the event ID is not sufficient for a robust phone booking.

## Required operator/backend actions

No credentials were accessed and no production booking, environment variable, or deployment was changed during this audit.

1. In the API deployment, set `CAL_EVENT_TYPE_ID_PHONE=7735026` and keep `CAL_EVENT_TYPE_ID=7621486` for video. Verify `/api/cal/config` then reports `consultations.phone.eventTypeId: 7735026`.
2. Set `CAL_BOOKING_URL` to the intended booking hub or consultation page; `https://cal.com/truediet/30min` is neither of the two URLs supplied here.
3. In Cal.com, make the phone event's phone-number field required, or add an explicit required "Phone number" booking question.
4. Update the app booking payload so the phone number is available to the server and `makeCalBooking()` sends `location: { type: "attendeePhone", phone }` plus the matching `bookingFieldsResponses.attendeePhoneNumber` for phone bookings.
5. Do not treat a phone `location` value as a video `meetingUrl`.
6. Verify with a staging booking that the phone confirmation instructs the member to wait for an inbound call and does not show a video join button.

## Status

BLOCKED — operator configuration and a booking-payload change are required. This is not fixed by the Phase 8 chart commit.
