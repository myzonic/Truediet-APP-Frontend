export interface CalConsultationConfig {
  type: 'video' | 'phone';
  label?: string;
  configured?: boolean;
  eventTypeId?: string | number;
  bookingUrl?: string;
  phoneNumberRequired?: boolean;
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
  start: string;
  end?: string;
}

export interface CalBookingResult {
  id?: string | number;
  uid: string;
  title?: string;
  startTime: string;
  endTime?: string;
  status?: string;
  meetingUrl?: string;
  metadata?: any;
}

export async function getCalConfig(): Promise<CalConfig> {
  const { apiFetch } = await import('./api-client');
  return apiFetch<CalConfig>('/api/cal/config', { method: 'GET' });
}

export async function getCalAvailableSlots(dateFrom: string, dateTo: string, eventTypeId?: string | number, timeZone?: string): Promise<{ slots: Record<string, CalSlot[]> }> {
  const { apiFetch } = await import('./api-client');
  const params = new URLSearchParams({ start: dateFrom, end: dateTo, timeZone: timeZone || 'UTC' });
  if (eventTypeId) {
    params.set('eventTypeId', String(eventTypeId));
  }
  return apiFetch<{ slots: Record<string, CalSlot[]> }>(`/api/cal/slots?${params.toString()}`, { method: 'GET' });
}

export async function createCalBooking(payload: {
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
