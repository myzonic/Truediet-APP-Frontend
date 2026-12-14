import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ErrorBoundary } from './ErrorBoundary';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);

function Boom({ fail }: { fail: boolean }) {
  if (fail) throw new Error('secret-token-abc123 must never be logged');
  return <Text>Recovered content</Text>;
}

test('renders children when nothing fails', () => {
  render(
    <ErrorBoundary>
      <Text>All good</Text>
    </ErrorBoundary>
  );
  expect(screen.getByText('All good')).toBeTruthy();
});

test('shows the branded fallback and logs safely when a child throws', () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <ErrorBoundary>
      <Boom fail />
    </ErrorBoundary>
  );
  expect(screen.getByText('Something went wrong.')).toBeTruthy();
  expect(screen.getByText(/Your account and saved data are safe/)).toBeTruthy();

  const logged = spy.mock.calls.flat().join(' ');
  // Error name only - never the message content.
  expect(logged).toContain('Error');
  expect(logged).not.toContain('secret-token-abc123');
  spy.mockRestore();
});

test('Try again resets the failed tree and recovers', () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  let fail = true;
  function Flaky() {
    if (fail) throw new Error('boom');
    return <Text>Recovered content</Text>;
  }
  render(
    <ErrorBoundary>
      <Flaky />
    </ErrorBoundary>
  );
  expect(screen.getByText('Something went wrong.')).toBeTruthy();

  fail = false;
  fireEvent.press(screen.getByText('Try again'));
  expect(screen.getByText('Recovered content')).toBeTruthy();
  spy.mockRestore();
});

test('a repeated failure is caught again after retry', () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <ErrorBoundary>
      <Boom fail />
    </ErrorBoundary>
  );
  expect(screen.getByText('Something went wrong.')).toBeTruthy();

  fireEvent.press(screen.getByText('Try again'));
  expect(screen.getByText('Something went wrong.')).toBeTruthy();
  spy.mockRestore();
});
