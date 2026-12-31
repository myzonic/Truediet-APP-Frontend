import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import TrackScreen from './TrackScreen';
import { loadMeals, loadProgress } from '../../lib/track';

jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'SafeAreaView' }));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => unknown) => {
    const React = require('react');
    React.useEffect(() => effect(), [effect]);
  },
}));
jest.mock('lucide-react-native', () => {
  const React = require('react');
  return new Proxy({}, { get: () => (props: any) => React.createElement('View', props) });
});
jest.mock('../../lib/track', () => ({
  loadMeals: jest.fn(), loadProgress: jest.fn(), removeMeal: jest.fn(),
}));

const mockedLoadMeals = jest.mocked(loadMeals);
const mockedLoadProgress = jest.mocked(loadProgress);

describe('Track data loading', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedLoadProgress.mockResolvedValue({ today: { date: '2027-01-01', meals: 1, checkins: 0 }, week: { meals: 1, checkins: 0, days: [] } } as any);
    mockedLoadMeals.mockResolvedValue([]);
  });

  it('shows progress even when meals fail, and exposes a retry message', async () => {
    mockedLoadMeals.mockRejectedValueOnce(new Error('meals unavailable'));
    const { getByText } = render(<TrackScreen navigation={{ getParent: () => ({ navigate: jest.fn() }) }} />);
    await waitFor(() => expect(getByText('Meals could not be loaded.')).toBeTruthy());
    expect(getByText('Meals')).toBeTruthy();
    expect(getByText('Try again')).toBeTruthy();
  });
});
