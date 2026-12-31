import React, { useState } from 'react';
import { renderHook, waitFor, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OnboardingProvider, useOnboarding } from './OnboardingContext';

jest.mock('./AuthContext', () => ({
  useAuth: jest.fn(),
}));

import { useAuth } from './AuthContext';

const mockedUseAuth = jest.mocked(useAuth);
const storage = AsyncStorage as typeof AsyncStorage & { __reset: () => void };

function wrapperWithUser(user: { id: string } | null) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <OnboardingProvider>{children}</OnboardingProvider>;
  };
}

describe('onboarding account isolation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    storage.__reset();
  });

  it('loads only the authenticated user copy, never the guest or another account copy', async () => {
    mockedUseAuth.mockReturnValue({ user: { id: 'user-a' } } as any);
    await storage.setItem('truediet.onboarding.v1', JSON.stringify({ goal: 'guest' }));
    await storage.setItem('truediet.onboarding.v1.user-b', JSON.stringify({ goal: 'other' }));
    await storage.setItem('truediet.onboarding.v1.user-a', JSON.stringify({ goal: 'user-a' }));

    const { result } = renderHook(() => useOnboarding(), { wrapper: wrapperWithUser({ id: 'user-a' }) });
    await waitFor(() => expect(result.current.hydrated).toBe(true));

    expect(result.current.data.goal).toBe('user-a');
    expect(storage.getItem).toHaveBeenCalledWith('truediet.onboarding.v1.user-a');
  });

  it('resets in-memory data while changing accounts before loading the new copy', async () => {
    const authState = { current: { user: { id: 'user-a' } as { id: string } | null } };
    mockedUseAuth.mockImplementation(() => authState.current as any);
    await storage.setItem('truediet.onboarding.v1.user-a', JSON.stringify({ goal: 'user-a' }));
    await storage.setItem('truediet.onboarding.v1.user-b', JSON.stringify({ goal: 'user-b' }));

    const { result, rerender } = renderHook(() => useOnboarding(), { wrapper: OnboardingProvider });
    await waitFor(() => expect(result.current.data.goal).toBe('user-a'));
    authState.current = { user: { id: 'user-b' } };
    rerender({});
    expect(result.current.data.goal).toBe('');
    await waitFor(() => expect(result.current.data.goal).toBe('user-b'));
  });
});
