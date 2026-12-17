import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { CheckoutScreen, FreePremiumScreen } from './UtilityScreens';
import { loadPlans, startCheckout } from '../../lib/subscription';

var mockUser: any = { id: 'user-1', name: 'Test Member', email: 'member@example.com' };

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
  loadPlans: jest.fn(),
  loadSubscription: jest.fn(async () => ({ subscription: { status: 'free' }, entitlements: [] })),
  startCheckout: jest.fn(async () => ({})),
}));
jest.mock('../../lib/notificationInbox', () => ({
  loadNotifications: jest.fn(async () => []),
  markNotificationRead: jest.fn(),
  markAllNotificationsRead: jest.fn(),
}));
jest.mock('../../lib/notificationTarget', () => ({ parseNotificationDeeplink: jest.fn(() => null) }));
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../../lib/appointments', () => ({
  cancelAppointment: jest.fn(),
  clearAppointment: jest.fn(),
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

const monthly = {
  id: 'uuid-monthly', packageId: 'premium', code: 'premium', name: 'True Diet Premium — Monthly',
  label: 'Monthly', interval: 'month', durationMonths: 1, priceCents: 900, currency: 'USD', features: ['Everything in Free'],
};
const sixMonths = {
  id: 'uuid-6', packageId: 'premium-6-months', code: 'premium-6-months', name: 'True Diet Premium — 6 Months',
  label: '6 Months', interval: '6 months', durationMonths: 6, priceCents: 4500, currency: 'USD', features: ['Everything in Free'],
};
const twelveMonths = {
  id: 'uuid-12', packageId: 'premium-12-months', code: 'premium-12-months', name: 'True Diet Premium — 12 Months',
  label: '12 Months', interval: '12 months', durationMonths: 12, priceCents: 8000, currency: 'USD', features: ['Everything in Free'],
};

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = { id: 'user-1', name: 'Test Member', email: 'member@example.com' };
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  // Deliberately unsorted: the screen must order the packages itself.
  (loadPlans as jest.Mock).mockResolvedValue({
    plans: [twelveMonths, monthly, sixMonths],
    paymentsConfigured: false,
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

function renderPremium() {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };
  render(<FreePremiumScreen navigation={navigation} />);
  return navigation;
}

test('all three packages render separately with their own price and duration', async () => {
  renderPremium();

  await waitFor(() => expect(screen.getByText('$9 USD')).toBeTruthy());
  expect(screen.getByText('$45 USD')).toBeTruthy();
  expect(screen.getByText('$80 USD')).toBeTruthy();
  expect(screen.getByText('Monthly')).toBeTruthy();
  expect(screen.getByText('6 Months')).toBeTruthy();
  expect(screen.getByText('12 Months')).toBeTruthy();
  expect(screen.getByText('Billed every month')).toBeTruthy();
  expect(screen.getByText('One payment covering 6 months')).toBeTruthy();
  expect(screen.getByText('One payment covering 12 months')).toBeTruthy();

  // Exactly one package is selected initially: the monthly one.
  const radios = screen.getAllByRole('radio');
  expect(radios).toHaveLength(3);
  const selected = radios.filter((radio) => radio.props.accessibilityState?.selected);
  expect(selected).toHaveLength(1);
  expect(selected[0].props.accessibilityLabel).toContain('$9 USD');
});

test('selecting 6 months sends the 6-month package to checkout', async () => {
  const navigation = renderPremium();
  await waitFor(() => expect(screen.getByText('$45 USD')).toBeTruthy());

  fireEvent.press(screen.getByText('6 Months'));
  const selected = screen
    .getAllByRole('radio')
    .filter((radio) => radio.props.accessibilityState?.selected);
  expect(selected).toHaveLength(1);
  expect(selected[0].props.accessibilityLabel).toContain('$45 USD');

  fireEvent.press(screen.getByText('Explore Membership'));
  expect(navigation.navigate).toHaveBeenCalledWith('Checkout', { plan: sixMonths });
});

test('switching to 12 months replaces the previous selection completely', async () => {
  const navigation = renderPremium();
  await waitFor(() => expect(screen.getByText('$80 USD')).toBeTruthy());

  fireEvent.press(screen.getByText('6 Months'));
  fireEvent.press(screen.getByText('12 Months'));
  const selected = screen
    .getAllByRole('radio')
    .filter((radio) => radio.props.accessibilityState?.selected);
  expect(selected).toHaveLength(1);
  expect(selected[0].props.accessibilityLabel).toContain('$80 USD');

  fireEvent.press(screen.getByText('Explore Membership'));
  expect(navigation.navigate).toHaveBeenCalledWith('Checkout', { plan: twelveMonths });
  expect(navigation.navigate).not.toHaveBeenCalledWith('Checkout', { plan: sixMonths });
});

test('a failed catalogue load shows an error and retry recovers', async () => {
  (loadPlans as jest.Mock).mockRejectedValueOnce(new Error('network down'));
  renderPremium();

  await waitFor(() => expect(screen.getByText("We couldn't load membership options.")).toBeTruthy());
  fireEvent.press(screen.getByText('Try again'));
  await waitFor(() => expect(screen.getByText('$9 USD')).toBeTruthy());
});

test('checkout displays the selected package and sends only its stable ID', async () => {
  render(<CheckoutScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} route={{ params: { plan: sixMonths } }} />);

  expect(screen.getByText('True Diet Premium - 6 Months')).toBeTruthy();
  expect(screen.getByText('$45 USD')).toBeTruthy();
  expect(screen.getByText('One payment covering 6 months')).toBeTruthy();

  fireEvent.press(screen.getByText('Continue to Secure Checkout'));
  await waitFor(() => expect(startCheckout).toHaveBeenCalledWith('premium-6-months'));
});

test('monthly checkout never sends another package ID', async () => {
  render(<CheckoutScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} route={{ params: { plan: monthly } }} />);

  expect(screen.getByText('$9 USD')).toBeTruthy();
  fireEvent.press(screen.getByText('Continue to Secure Checkout'));
  await waitFor(() => expect(startCheckout).toHaveBeenCalledWith('premium'));
  expect(startCheckout).not.toHaveBeenCalledWith('premium-6-months');
});

test('checkout without a package cannot start a checkout call', () => {
  render(<CheckoutScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} route={{ params: {} }} />);

  expect(screen.getByText('No package selected')).toBeTruthy();
  fireEvent.press(screen.getByText('Continue to Secure Checkout'));
  expect(startCheckout).not.toHaveBeenCalled();
});
