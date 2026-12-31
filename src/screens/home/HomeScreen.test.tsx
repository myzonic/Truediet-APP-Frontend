import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import HomeScreen from './HomeScreen';
import { loadProfile } from '../../lib/profile';
import { loadTopics } from '../../lib/contentLibrary';

jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'SafeAreaView' }));
jest.mock('lucide-react-native', () => {
  const React = require('react');
  return new Proxy({}, { get: () => (props: any) => React.createElement('View', props) });
});
jest.mock('../../context/OnboardingContext', () => ({
  useOnboarding: () => ({ data: {}, updateData: jest.fn() }),
}));
jest.mock('../../lib/profile', () => ({ loadProfile: jest.fn() }));
jest.mock('../../lib/contentLibrary', () => ({ loadTopics: jest.fn() }));
jest.mock('../../lib/learnContent', () => ({
  findArticle: () => ({ topic: { title: 'Nutrition Basics' }, article: { id: 'fallback', title: 'Fallback', summary: 'Fallback summary', readTime: '3 min' } }),
}));

const mockedLoadProfile = jest.mocked(loadProfile);
const mockedLoadTopics = jest.mocked(loadTopics);

describe('Home data states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedLoadProfile.mockResolvedValue({ profile: { goal: 'Improve energy' } } as any);
    mockedLoadTopics.mockResolvedValue([{ title: 'Nutrition Basics', articles: [{ id: 'a1', title: 'Balanced meals', summary: 'Useful context', readTime: '4 min' }] }] as any);
  });

  it('renders the server profile focus and insight independently', async () => {
    const navigation = { getParent: () => ({ navigate: jest.fn() }), navigate: jest.fn(), replace: jest.fn() };
    const { getByText } = render(<HomeScreen navigation={navigation} />);
    await waitFor(() => expect(getByText('Improve energy')).toBeTruthy());
    expect(getByText('Balanced meals')).toBeTruthy();
  });

  it('keeps the insight available when profile loading fails', async () => {
    mockedLoadProfile.mockRejectedValueOnce(new Error('profile unavailable'));
    const navigation = { getParent: () => ({ navigate: jest.fn() }), navigate: jest.fn(), replace: jest.fn() };
    const { getByText } = render(<HomeScreen navigation={navigation} />);
    await waitFor(() => expect(getByText('Your nutrition focus could not be loaded.')).toBeTruthy());
    expect(getByText('Balanced meals')).toBeTruthy();
  });
});
