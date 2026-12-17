import React from 'react';
import { Alert, Linking } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppointmentDetailScreen } from './UtilityScreens';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);

jest.mock('../../theme/responsive', () => ({
  useLayoutMetrics: () => ({
    contentWidth: 420,
    horizontalPadding: 24,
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
  const names = [
    'ArrowLeft', 'Bell', 'CalendarDays', 'CheckCircle2', 'ChevronDown', 'ChevronUp',
    'CircleHelp', 'Clock3', 'CreditCard', 'LockKeyhole', 'MessageSquare', 'Phone',
    'ShieldCheck', 'Sparkles', 'Star', 'Video',
  ];
  return Object.fromEntries(names.map((name) => [name, icon(name)]));
});

jest.mock('../../lib/subscription', () => ({
  loadPlans: jest.fn(async () => []),
  loadSubscription: jest.fn(async () => null),
  startCheckout: jest.fn(),
}));
jest.mock('../../lib/planPricing', () => ({
  formatPlanPrice: jest.fn(() => ''),
  planIntervalLabel: jest.fn(() => ''),
  isMembershipPlan: jest.fn(() => false),
  describeCurrentTier: jest.fn(() => ''),
  packageKey: jest.fn(() => ''),
  packageLabel: jest.fn(() => ''),
  sortPackages: jest.fn((plans: any[]) => plans),
  reconcilePackageSelection: jest.fn(() => ''),
}));
jest.mock('../../lib/notificationInbox', () => ({
  loadNotifications: jest.fn(async () => []),
  markNotificationRead: jest.fn(),
  markAllNotificationsRead: jest.fn(),
}));
jest.mock('../../lib/notificationTarget', () => ({ parseNotificationDeeplink: jest.fn(() => null) }));
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('../../lib/appointments', () => ({
  cancelAppointment: jest.fn(async () => undefined),
  clearAppointment: jest.fn(async () => undefined),
  listAppointments: jest.fn(async () => []),
  loadAppointment: jest.fn(async () => null),
}));
jest.mock('../../lib/notifications', () => ({
  disablePushNotifications: jest.fn(),
  getPermissionState: jest.fn(() => 'default'),
  isPushSupported: jest.fn(() => false),
  readStoredPushToken: jest.fn(async () => null),
  requestPushPermissionAndRegister: jest.fn(),
}));
jest.mock('../../lib/api-client', () => ({ apiFetch: jest.fn(async () => ({})) }));

function renderDetail(params: any) {
  return render(
    <AppointmentDetailScreen
      navigation={{ goBack: jest.fn(), navigate: jest.fn() }}
      route={{ params }}
    />
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('phone confirmation shows the booking type and entered number, with no video link', async () => {
  const meetingUrl = 'https://cal.video/must-not-be-shown';
  renderDetail({
    slot: 'Sun 3:00 PM',
    visitType: 'phone',
    bookingId: 'phone-booking',
    phoneNumber: '+15551234567',
    meetingUrl,
  });

  await waitFor(() => expect(screen.getByText('Phone Call')).toBeTruthy());
  expect(screen.getByText('+15551234567')).toBeTruthy();
  expect(screen.queryByText('Open calendar meeting link →')).toBeNull();

  fireEvent.press(screen.getByText('Phone Call Instructions'));
  const alertArgs = (Alert.alert as jest.Mock).mock.calls[0];
  expect(alertArgs[0]).toBe('Phone Consultation');
  expect(alertArgs[1]).toContain('+15551234567');
  expect(alertArgs[1]).not.toContain(meetingUrl);
  expect(Linking.openURL).not.toHaveBeenCalled();
});

test('video confirmation keeps the real meeting URL and opens it', async () => {
  const meetingUrl = 'https://cal.video/real-room';
  renderDetail({ slot: 'Sun 3:00 PM', visitType: 'video', bookingId: 'video-booking', meetingUrl });

  await waitFor(() => expect(screen.getByText('Video Visit')).toBeTruthy());
  expect(screen.getByText('Open calendar meeting link →')).toBeTruthy();

  fireEvent.press(screen.getByText('Join Video Consultation'));
  expect(Linking.openURL).toHaveBeenCalledWith(meetingUrl);
});
