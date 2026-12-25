import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import WelcomeScreen from './WelcomeScreen';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);
jest.mock('../../assets/welcome-screen-1.svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { __esModule: true, default: () => React.createElement(View) };
});

test('renders the Welcome logo within its original artboard slot and navigates to Goal', () => {
  const navigation = { navigate: jest.fn() };
  render(<WelcomeScreen navigation={navigation} />);

  fireEvent(screen.getByTestId('welcome-layout-stage'), 'layout', {
    nativeEvent: { layout: { width: 412, height: 915 } },
  });

  const logo = screen.getByTestId('welcome-brand-logo');
  expect(logo).toBeTruthy();
  expect(StyleSheet.flatten(logo.props.style)).toMatchObject({
    left: 157.955,
    top: 168.688,
    width: 96.09,
    height: 64,
  });
  expect(logo.props.resizeMode).toBe('contain');

  fireEvent.press(screen.getByLabelText('Get Started'));
  expect(navigation.navigate).toHaveBeenCalledWith('Goal');
});

test('scales the logo slot proportionally on a smaller supported viewport', () => {
  const navigation = { navigate: jest.fn() };
  render(<WelcomeScreen navigation={navigation} />);

  fireEvent(screen.getByTestId('welcome-layout-stage'), 'layout', {
    nativeEvent: { layout: { width: 375, height: 812 } },
  });

  const scale = Math.min(375 / 412, 812 / 915);
  const style = StyleSheet.flatten(screen.getByTestId('welcome-brand-logo').props.style);
  expect(style.left).toBeCloseTo(157.955 * scale, 2);
  expect(style.top).toBeCloseTo(168.688 * scale, 2);
  expect(style.width).toBeCloseTo(96.09 * scale, 2);
  expect(style.height).toBeCloseTo(64 * scale, 2);
});
