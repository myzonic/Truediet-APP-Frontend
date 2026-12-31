import React from 'react';
import { Alert } from 'react-native';
import { render, waitFor } from '@testing-library/react-native';
import ProgressPatternsScreen from './ProgressPatternsScreen';
import { loadCheckins, loadProgress, loadWeights } from '../../lib/track';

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
  addWeight: jest.fn(), loadCheckins: jest.fn(), loadProgress: jest.fn(), loadWeights: jest.fn(), removeWeight: jest.fn(),
}));

const mockedLoadCheckins = jest.mocked(loadCheckins);
const mockedLoadProgress = jest.mocked(loadProgress);
const mockedLoadWeights = jest.mocked(loadWeights);

describe('Progress and patterns states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    mockedLoadProgress.mockResolvedValue({ today: { date: '2027-01-01', meals: 0, checkins: 0 }, week: { meals: 0, checkins: 0, days: [] } } as any);
    mockedLoadCheckins.mockResolvedValue([]);
    mockedLoadWeights.mockResolvedValue([]);
  });

  afterEach(() => jest.restoreAllMocks());

  it('renders the empty progress state when there are no entries', async () => {
    const { getByText } = render(<ProgressPatternsScreen navigation={{ goBack: jest.fn() }} />);
    await waitFor(() => expect(getByText('No entries yet')).toBeTruthy());
    expect(getByText("You haven't logged any check-ins yet this week.")).toBeTruthy();
  });

  it('keeps available progress visible when a secondary request fails', async () => {
    mockedLoadCheckins.mockRejectedValueOnce(new Error('check-ins unavailable'));
    mockedLoadProgress.mockResolvedValueOnce({ today: { date: '2027-01-01', meals: 2, checkins: 1 }, week: { meals: 2, checkins: 1, days: [{ date: '2027-01-01', count: 2 }] } } as any);
    const { getByText } = render(<ProgressPatternsScreen navigation={{ goBack: jest.fn() }} />);
    await waitFor(() => {
      const alertMock = Alert.alert as jest.Mock;
      expect(alertMock).toHaveBeenCalled();
      expect(alertMock.mock.calls[0][0]).toBe('Some data could not be loaded');
      expect(alertMock.mock.calls[0][1]).toContain('check-ins');
    });
    expect(getByText('2')).toBeTruthy();
  });
});
