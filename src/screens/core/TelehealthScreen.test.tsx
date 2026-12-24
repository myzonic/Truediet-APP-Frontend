import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { TelehealthScreen } from './CoreFeatureScreens';
import { createCalBooking, getCalAvailableSlots, getCalConfig } from '../../lib/cal';
import { cancelAppointment, loadAppointment, saveAppointment } from '../../lib/appointments';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);

jest.mock('../../theme/responsive', () => ({
  useLayoutMetrics: () => ({
    contentWidth: 420,
    horizontalPadding: 24,
    isCompact: false,
    columnsFor: (count: number) => count,
    gridItemWidth: () => 160,
    gutter: 12,
  }),
}));

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const icon = (name: string) => (props: any) =>
    React.createElement(Text, { accessibilityLabel: name, ...props }, name);
  return {
    ArrowLeft: icon('ArrowLeft'),
    CalendarDays: icon('CalendarDays'),
    CheckCircle2: icon('CheckCircle2'),
    ChevronRight: icon('ChevronRight'),
    Clock3: icon('Clock3'),
    Heart: icon('Heart'),
    Mic: icon('Mic'),
    Pause: icon('Pause'),
    Phone: icon('Phone'),
    Play: icon('Play'),
    Plus: icon('Plus'),
    Send: icon('Send'),
    ShieldCheck: icon('ShieldCheck'),
    Square: icon('Square'),
    Trash2: icon('Trash2'),
    Video: icon('Video'),
    X: icon('X'),
  };
});

jest.mock('../../components/Pill', () => {
  const React = require('react');
  const { Text, View } = require('react-native');
  return {
    Pill: ({ children }: any) => React.createElement(Text, {}, children),
    PillGroup: ({ children }: any) => React.createElement(View, {}, children),
  };
});

jest.mock('../../lib/messages', () => ({ sendMessage: jest.fn() }));
jest.mock('../../lib/track', () => ({
  addMeal: jest.fn(),
  loadVoiceTranscriptions: jest.fn(async () => []),
  removeVoiceTranscription: jest.fn(),
  parseFoodTranscript: jest.fn(() => []),
}));
jest.mock('../../lib/recipeContent', () => ({ recipes: [] }));
jest.mock('../../lib/contentLibrary', () => ({
  loadRecipes: jest.fn(async () => []),
  loadRecipesWithStatus: jest.fn(async () => ({ items: [], source: 'local' })),
}));
jest.mock('../../lib/content', () => ({
  loadSavedContent: jest.fn(async () => []),
  saveContent: jest.fn(),
  unsaveContent: jest.fn(),
}));
jest.mock('../../lib/speech', () => ({
  isSpeechSupported: () => false,
  startSpeechRecording: jest.fn(),
  pauseSpeechRecording: jest.fn(),
  resumeSpeechRecording: jest.fn(),
  stopSpeechAndTranscribeFull: jest.fn(),
  cancelSpeech: jest.fn(),
}));

jest.mock('../../lib/cal', () => {
  const actual = jest.requireActual('../../lib/cal');
  return {
    ...actual,
    getCalConfig: jest.fn(),
    getCalAvailableSlots: jest.fn(),
    createCalBooking: jest.fn(),
  };
});

jest.mock('../../lib/appointments', () => ({
  loadAppointment: jest.fn(async () => null),
  saveAppointment: jest.fn(async (input: any) => ({ ...input, id: 'local-1', status: 'confirmed', savedAt: '' })),
  cancelAppointment: jest.fn(async () => undefined),
}));

const configMock = getCalConfig as jest.Mock;
const slotsMock = getCalAvailableSlots as jest.Mock;
const bookingMock = createCalBooking as jest.Mock;
const saveMock = saveAppointment as jest.Mock;

const testConfig = {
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
      phoneNumberRequired: true,
    },
  },
};

const testSlots = { slots: { '2026-12-20': [{ time: '2026-12-20T15:00:00.000Z' }] } };
const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Chicago';

function renderScreen(navigation: any = { navigate: jest.fn(), goBack: jest.fn() }) {
  return { navigation, ...render(<TelehealthScreen navigation={navigation} />) };
}

async function waitForSlots() {
  await waitFor(() => expect(screen.getByLabelText(/ at /)).toBeTruthy());
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  configMock.mockResolvedValue(testConfig);
  slotsMock.mockResolvedValue(testSlots);
  bookingMock.mockResolvedValue({ id: 'booking-1', status: 'accepted', startTime: '2026-12-20T15:00:00.000Z' });
  saveMock.mockImplementation(async (input: any) => ({ ...input, id: 'local-1', status: 'confirmed', savedAt: '' }));
  (loadAppointment as jest.Mock).mockResolvedValue(null);
  (cancelAppointment as jest.Mock).mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('phone selection fetches phone availability and requires a valid number', async () => {
  renderScreen();
  await waitForSlots();
  expect(slotsMock).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.any(String),
    7621486,
    deviceTimeZone
  );

  fireEvent.press(screen.getByLabelText('Phone Call: direct voice consultation to your phone'));
  await waitFor(() =>
    expect(slotsMock).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.any(String),
      7735026,
      deviceTimeZone
    )
  );
  await waitFor(() => expect(screen.getByLabelText(/ at /)).toBeTruthy());
  fireEvent.press(screen.getByLabelText(/ at /));

  const input = screen.getByLabelText('Phone number with country code');
  const confirm = screen.getByLabelText('Confirm Appointment');
  expect(confirm.props.accessibilityState.disabled).toBe(true);

  fireEvent.changeText(input, '12345');
  expect(confirm.props.accessibilityState.disabled).toBe(true);

  fireEvent.changeText(input, '+1 (555) 123-4567');
  await waitFor(() =>
    expect(screen.getByLabelText('Confirm Appointment').props.accessibilityState.disabled).toBe(false)
  );
});

test('phone confirmation books the phone event and never keeps a video join URL', async () => {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };
  bookingMock.mockResolvedValueOnce({
    id: 'phone-booking',
    status: 'accepted',
    meetingUrl: 'https://cal.video/must-not-be-shown',
  });
  renderScreen(navigation);
  await waitForSlots();

  fireEvent.press(screen.getByLabelText('Phone Call: direct voice consultation to your phone'));
  await waitFor(() => expect(screen.getByLabelText(/ at /)).toBeTruthy());
  fireEvent.changeText(screen.getByLabelText('Phone number with country code'), '+1(555)123-4567');
  fireEvent.press(screen.getByLabelText(/ at /));
  fireEvent.press(screen.getByLabelText('Confirm Appointment'));

  await waitFor(() =>
    expect(bookingMock).toHaveBeenCalledWith(
      expect.objectContaining({
        visitType: 'phone',
        eventTypeId: 7735026,
        phoneNumber: '+15551234567',
      })
    )
  );
  expect(saveMock).toHaveBeenCalledWith(
    expect.objectContaining({ visitType: 'phone', phoneNumber: '+15551234567', meetingUrl: null })
  );
  const navCall = navigation.navigate.mock.calls.find((call: any[]) => call[0] === 'AppointmentDetail');
  expect(navCall?.[1]).toEqual(
    expect.objectContaining({ visitType: 'phone', phoneNumber: '+15551234567' })
  );
  expect(navCall?.[1].meetingUrl).not.toBe('https://cal.video/must-not-be-shown');
});

test('video confirmation books the video event and preserves the real meeting URL', async () => {
  const meetingUrl = 'https://cal.video/real-room';
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };
  bookingMock.mockResolvedValueOnce({ id: 'video-booking', status: 'accepted', meetingUrl });
  renderScreen(navigation);
  await waitForSlots();

  fireEvent.press(screen.getByLabelText(/ at /));
  fireEvent.press(screen.getByLabelText('Confirm Appointment'));

  await waitFor(() =>
    expect(bookingMock).toHaveBeenCalledWith(
      expect.objectContaining({ visitType: 'video', eventTypeId: 7621486 })
    )
  );
  expect(bookingMock.mock.calls[0][0]).not.toHaveProperty('phoneNumber', expect.anything());
  expect(saveMock).toHaveBeenCalledWith(expect.objectContaining({ meetingUrl }));
  const navCall = navigation.navigate.mock.calls.find((call: any[]) => call[0] === 'AppointmentDetail');
  expect(navCall?.[1]).toEqual(expect.objectContaining({ visitType: 'video', meetingUrl }));
});

test('availability errors are shown and retry reloads configuration', async () => {
  slotsMock.mockRejectedValueOnce(new Error('offline'));
  renderScreen();

  await waitFor(() => expect(screen.getByText(/Could not load availability/)).toBeTruthy());
  const retry = screen.getByLabelText('Try loading available times again');
  slotsMock.mockResolvedValue(testSlots);
  fireEvent.press(retry);
  await waitFor(() => expect(slotsMock.mock.calls.length).toBeGreaterThan(1));
});

test('booking failures surface an alert without inventing a meeting link', async () => {
  bookingMock.mockRejectedValueOnce(new Error('Calendar busy'));
  renderScreen();
  await waitForSlots();

  fireEvent.press(screen.getByLabelText(/ at /));
  fireEvent.press(screen.getByLabelText('Confirm Appointment'));

  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Booking Notice', 'Calendar busy'));
  expect(saveMock).toHaveBeenCalledWith(expect.objectContaining({ meetingUrl: null }));
});

test('cross-wired phone configuration is rejected before any booking call', async () => {
  configMock.mockResolvedValue({
    ...testConfig,
    consultations: {
      ...testConfig.consultations,
      phone: {
        ...testConfig.consultations.phone,
        eventTypeId: 7621486,
      },
    },
  });
  renderScreen();
  await waitForSlots();

  fireEvent.press(screen.getByLabelText('Phone Call: direct voice consultation to your phone'));

  await waitFor(() =>
    expect(screen.getByText(/Phone consultations are not configured yet/)).toBeTruthy()
  );
  expect(slotsMock).toHaveBeenCalledTimes(1);
  expect(slotsMock).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.any(String),
    7621486,
    deviceTimeZone
  );
  expect(bookingMock).not.toHaveBeenCalled();
});
