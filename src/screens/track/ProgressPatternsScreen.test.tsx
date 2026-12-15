import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import ProgressPatternsScreen from './ProgressPatternsScreen';
import { loadCheckins, loadProgress, loadWeights } from '../../lib/track';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: (effect: () => unknown) => React.useEffect(effect, [effect]),
  };
});

jest.mock('../../theme/responsive', () => ({
  useLayoutMetrics: () => ({
    contentWidth: 400,
    horizontalPadding: 24,
    columnsFor: (count: number) => count,
    gridItemWidth: () => 110,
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
    Plus: icon('Plus'),
    Trash2: icon('Trash2'),
    TrendingUp: icon('TrendingUp'),
  };
});

jest.mock('../../lib/track', () => ({
  loadProgress: jest.fn(),
  loadCheckins: jest.fn(),
  loadWeights: jest.fn(),
  addWeight: jest.fn(),
  removeWeight: jest.fn(),
}));

const progressMock = loadProgress as jest.Mock;
const checkinsMock = loadCheckins as jest.Mock;
const weightsMock = loadWeights as jest.Mock;

function week(counts: number[]) {
  const dates = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15'];
  return {
    today: { date: '2026-12-15', meals: counts[6] ?? 0, checkins: 0 },
    week: {
      meals: counts.reduce((sum, value) => sum + value, 0),
      checkins: 1,
      days: dates.map((date, index) => ({ date, count: counts[index] ?? 0 })),
    },
  };
}

function setData(progress: unknown, checkins: unknown = [], weights: unknown = []) {
  progressMock.mockResolvedValue(progress);
  checkinsMock.mockResolvedValue(checkins);
  weightsMock.mockResolvedValue(weights);
}

function renderScreen() {
  return render(<ProgressPatternsScreen navigation={{ goBack: jest.fn() }} />);
}

beforeEach(() => {
  jest.clearAllMocks();
  setData(week([0, 0, 0, 0, 0, 0, 0]));
});

test('renders statistics, chart and all content below it for a normal week', async () => {
  setData(
    week([1, 2, 0, 1, 3, 0, 5]),
    [{ id: 'c1', createdAt: '2026-12-15T10:00:00Z', hungerBefore: 3, fullnessAfter: 4, mealLogId: null, note: null, userId: 'u1' }],
    [{ id: 'w1', recordedAt: '2026-12-14T08:00:00Z', weight: '72 kg', createdAt: '2026-12-14T08:00:00Z', userId: 'u1' }]
  );

  renderScreen();

  await waitFor(() => expect(screen.getByText('12')).toBeTruthy());
  expect(screen.getByText('Meals logged')).toBeTruthy();
  expect(screen.getByText('Check-ins')).toBeTruthy();
  expect(screen.getByText('Active days')).toBeTruthy();
  expect(screen.getByText('This Week')).toBeTruthy();
  expect(screen.getByTestId('weekly-activity-chart')).toBeTruthy();
  expect(screen.getByText('A PATTERN TO NOTICE')).toBeTruthy();
  expect(screen.getByText('Weight')).toBeTruthy();
  expect(screen.getAllByText('72 kg').length).toBeGreaterThan(0);
});

test('keeps an explicit chart height so the chart cannot grow into the ScrollView viewport', async () => {
  setData(week([1, 0, 0, 0, 0, 0, 0]));
  renderScreen();
  await waitFor(() => expect(screen.getByTestId('weekly-activity-chart')).toBeTruthy());
  const chart = screen.getByTestId('weekly-activity-chart');
  expect(chart.props.style.height).toBe(190);
  expect(chart.props.style.minHeight).toBeUndefined();
});

test('renders the empty-week message and the sections below the chart', async () => {
  setData(week([0, 0, 0, 0, 0, 0, 0]), [], []);

  renderScreen();

  await waitFor(() => expect(screen.getByText('No entries yet')).toBeTruthy());
  expect(screen.getByText('A PATTERN TO NOTICE')).toBeTruthy();
  expect(screen.getByText('Weight')).toBeTruthy();
  expect(screen.getByText('Log your weigh-ins to see the trend over time.')).toBeTruthy();
});

test('renders partial data and missing optional fields without crashing', async () => {
  const partial = {
    today: { date: '2026-12-15', meals: 2, checkins: 0 },
    week: {
      meals: 2,
      checkins: 1,
      days: [{ date: '2026-12-15', count: 2 }],
    },
  };
  setData(
    partial,
    [{ id: 'c2', createdAt: '2026-12-15T10:00:00Z', hungerBefore: null, fullnessAfter: null, mealLogId: null, note: null, userId: 'u1' }],
    []
  );

  renderScreen();

  await waitFor(() => expect(screen.getByText('Hunger — → Fullness —')).toBeTruthy());
  expect(screen.getByTestId('weekly-activity-chart')).toBeTruthy();
  expect(screen.getByText('Weight')).toBeTruthy();
});

test('shows the existing error state while keeping the content below the chart reachable', async () => {
  progressMock.mockRejectedValue(new Error('offline'));
  checkinsMock.mockRejectedValue(new Error('offline'));
  weightsMock.mockRejectedValue(new Error('offline'));

  renderScreen();

  await waitFor(() => expect(screen.getByText('Could not load your progress right now. Please try again.')).toBeTruthy());
  expect(screen.getByText('Try again')).toBeTruthy();
  expect(screen.getByText('Weight')).toBeTruthy();
});

test('shows the loading state before any response arrives', async () => {
  let resolveProgress!: (value: unknown) => void;
  progressMock.mockReturnValue(new Promise((resolve) => { resolveProgress = resolve; }));
  checkinsMock.mockReturnValue(new Promise(() => {}));
  weightsMock.mockReturnValue(new Promise(() => {}));

  renderScreen();

  expect(screen.getByText('Loading your progress…')).toBeTruthy();
  expect(screen.getByText('Meals logged')).toBeTruthy();
  expect(screen.getByText('Weight')).toBeTruthy();

  await waitFor(() => resolveProgress(week([1, 0, 0, 0, 0, 0, 0])));
});

test('invalid chart values are normalized instead of producing invalid heights', async () => {
  const malformed = {
    today: { date: '2026-12-15', meals: 0, checkins: 0 },
    week: {
      meals: 3,
      checkins: undefined,
      days: [
        { date: '2026-12-13', count: Number.NaN },
        { date: '2026-12-14', count: -5 },
        { date: '2026-12-15', count: 3 },
        { date: '', count: 3 },
      ],
    },
  };
  setData(malformed, [], []);

  renderScreen();

  await waitFor(() => expect(screen.getByText('This Week')).toBeTruthy());
  expect(screen.getByText('3')).toBeTruthy();
  expect(screen.getByTestId('weekly-activity-chart')).toBeTruthy();
  expect(screen.getByText('Weight')).toBeTruthy();
});
