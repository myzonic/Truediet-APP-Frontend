import {
  canShowMeetingUrl,
  normalizeCalPhone,
  OFFICIAL_CAL_CONSULTATIONS,
  selectCalConsultation,
  type CalConfig,
} from './cal';

function config(overrides: Partial<CalConfig> = {}): CalConfig {
  return {
    configured: true,
    eventTypeId: 7621486,
    consultations: {
      video: {
        type: 'video',
        eventTypeId: 7621486,
        bookingUrl: 'https://cal.com/truediet/videocall',
      },
      phone: {
        type: 'phone',
        eventTypeId: 7735026,
        bookingUrl: 'https://cal.com/truediet/phonecall',
      },
    },
    ...overrides,
  };
}

test('Phone Call selection uses the configured phone event and official phone URL', () => {
  const selection = selectCalConsultation(config(), 'phone');
  expect(selection).not.toBeNull();
  expect(selection?.visitType).toBe('phone');
  expect(selection?.eventTypeId).toBe(7735026);
  expect(selection?.bookingUrl).toBe('https://cal.com/truediet/phonecall');
  expect(selection?.phoneNumberRequired).toBe(true);
});

test('Video Call selection uses the configured video event and official video URL', () => {
  const selection = selectCalConsultation(config(), 'video');
  expect(selection).not.toBeNull();
  expect(selection?.visitType).toBe('video');
  expect(selection?.eventTypeId).toBe(7621486);
  expect(selection?.bookingUrl).toBe('https://cal.com/truediet/videocall');
  expect(selection?.phoneNumberRequired).toBe(false);
});

test('cross-wired phone config fails closed instead of using the video event', () => {
  const broken = config({
    consultations: {
      video: { type: 'video', eventTypeId: 7621486 },
      phone: { type: 'phone', eventTypeId: 7621486 },
    },
  });
  expect(selectCalConsultation(broken, 'phone')).toBeNull();
  expect(OFFICIAL_CAL_CONSULTATIONS.phone.eventTypeId).not.toBe(
    OFFICIAL_CAL_CONSULTATIONS.video.eventTypeId
  );
});

test('a top-level video event ID is never used for a phone consultation', () => {
  const broken = config({
    eventTypeId: 7621486,
    consultations: {
      phone: {
        type: 'phone',
        eventTypeId: 7621486,
        bookingUrl: 'https://cal.com/truediet/phonecall',
        configured: false,
      },
    },
  });
  expect(selectCalConsultation(broken, 'phone')).toBeNull();
});

test('missing configuration fails closed for both formats', () => {
  expect(selectCalConsultation({ configured: false }, 'phone')).toBeNull();
  expect(selectCalConsultation({ configured: false }, 'video')).toBeNull();
});

test('frontend phone validation preserves the country code', () => {
  expect(normalizeCalPhone('+1 (555) 123-4567')).toBe('+15551234567');
  expect(normalizeCalPhone('0044 20 7946 0958')).toBe('+442079460958');
  expect(normalizeCalPhone('555-1234')).toBeNull();
  expect(normalizeCalPhone('')).toBeNull();
});

test('a phone consultation never exposes a video link', () => {
  expect(canShowMeetingUrl('phone', 'https://cal.video/real-room')).toBe(false);
  expect(canShowMeetingUrl('video', 'https://cal.video/real-room')).toBe(true);
  expect(canShowMeetingUrl('video', '+15551234567')).toBe(false);
});
