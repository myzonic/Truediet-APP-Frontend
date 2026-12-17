export type CalVisitType = 'video' | 'phone';

export interface CalConsultationConfig {
  type: CalVisitType;
  label?: string;
  eventTypeId?: string | number;
  bookingUrl?: string;
  phoneNumberRequired?: boolean;
  configured?: boolean;
}

export interface CalConfig {
  configured: boolean;
  eventTypeId?: string | number;
  username?: string;
  apiBaseUrl?: string;
  bookingUrl?: string;
  /** Both consultation formats and the event type each one books against. */
  consultations?: {
    video?: CalConsultationConfig;
    phone?: CalConsultationConfig;
  };
}

export interface CalSlot {
  time: string;
}

export interface CalBookingResult {
  id?: string | number;
  uid?: string;
  title?: string;
  startTime: string;
  endTime?: string;
  status?: string;
  meetingUrl?: string | null;
  metadata?: any;
}

export interface CalConsultationSelection {
  visitType: CalVisitType;
  eventTypeId: number;
  bookingUrl: string;
  phoneNumberRequired: boolean;
}

/** Public, confirmed Cal.com mapping. These are not secrets. */
export const OFFICIAL_CAL_CONSULTATIONS: Record<CalVisitType, { eventTypeId: number; bookingUrl: string }> = {
  video: { eventTypeId: 7621486, bookingUrl: 'https://cal.com/truediet/videocall' },
  phone: { eventTypeId: 7735026, bookingUrl: 'https://cal.com/truediet/phonecall' },
};

export function isCalVisitType(value: unknown): value is CalVisitType {
  return value === 'video' || value === 'phone';
}

/**
 * Resolve a consultation strictly from backend config. Backend config is
 * authoritative: a missing or cross-wired value is rejected instead of being
 * replaced with a client-side ID. Phone never inherits the top-level/video
 * event ID.
 */
export function selectCalConsultation(
  config: CalConfig | null | undefined,
  visitType: CalVisitType
): CalConsultationSelection | null {
  const official = OFFICIAL_CAL_CONSULTATIONS[visitType];
  const consultation = config?.consultations?.[visitType];
  if (!consultation || consultation.configured === false) return null;

  const configuredId = Number(consultation.eventTypeId);
  if (!Number.isSafeInteger(configuredId) || configuredId !== official.eventTypeId) return null;

  const configuredUrl =
    typeof consultation.bookingUrl === 'string'
      ? consultation.bookingUrl.trim().replace(/\/+$/, '')
      : '';
  if (configuredUrl !== official.bookingUrl) return null;

  return {
    visitType,
    eventTypeId: configuredId,
    bookingUrl: configuredUrl,
    phoneNumberRequired: visitType === 'phone',
  };
}

/**
 * Normalize an attendee phone number to E.164 while preserving its country
 * code. Local numbers are rejected so a phone booking cannot be submitted
 * without a callable international number.
 */
export function normalizeCalPhone(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let normalized = value.trim().replace(/[\s().-]/g, '');
  if (normalized.startsWith('00')) normalized = `+${normalized.slice(2)}`;
  return /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : null;
}

/** A video join URL is shown for video visits only, and only when real. */
export function canShowMeetingUrl(visitType: CalVisitType, meetingUrl: unknown): meetingUrl is string {
  return visitType !== 'phone' && typeof meetingUrl === 'string' && /^https?:\/\//i.test(meetingUrl.trim());
}

export async function getCalConfig(): Promise<CalConfig> {
  const { apiFetch } = await import('./api-client');
  return apiFetch<CalConfig>('/api/cal/config', { method: 'GET' });
}

export async function getCalAvailableSlots(
  dateFrom: string,
  dateTo: string,
  eventTypeId?: string | number,
  visitType?: CalVisitType
): Promise<{ slots: Record<string, CalSlot[]> }> {
  const { apiFetch } = await import('./api-client');
  const params = new URLSearchParams({ dateFrom, dateTo });
  if (visitType) {
    params.set('visitType', visitType);
  } else if (eventTypeId) {
    params.set('eventTypeId', String(eventTypeId));
  }
  return apiFetch<{ slots: Record<string, CalSlot[]> }>(`/api/cal/slots?${params.toString()}`, { method: 'GET' });
}

export async function createCalBooking(payload: {
  visitType: CalVisitType;
  eventTypeId: string | number;
  start: string;
  name?: string;
  email?: string;
  notes?: string;
  timeZone?: string;
  phoneNumber?: string;
}): Promise<CalBookingResult> {
  const { apiFetch } = await import('./api-client');
  return apiFetch<CalBookingResult>('/api/cal/bookings', {
    method: 'POST',
    body: payload,
  });
}
