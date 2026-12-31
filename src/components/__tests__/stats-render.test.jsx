import React from 'react';
import { render } from '@testing-library/react-native';

const mockHistory = [
  { id: '1', alarmId: 'a1', label: 'Morning', dismissedAt: Date.now() - 86400000, snoozeCount: 0, onTime: true },
  { id: '2', alarmId: 'a1', label: 'Morning', dismissedAt: Date.now() - 3600000, snoozeCount: 1, onTime: false },
];
const mockAlarms = [{ id: 'a1', label: 'Morning', hour: 7, minute: 0, enabled: true, repeatDays: [1, 2, 3] }];
let mockCurrentHistory = [];

jest.mock('../../context/AlarmContext', () => ({
  useAlarmStore: () => ({
    history: mockCurrentHistory,
    alarms: mockAlarms,
    theme: {
      isDark: true,
      bg: '#090B10',
      card: '#151924',
      cardBorder: 'rgba(255,255,255,0.08)',
      text: '#F8FAFC',
      textSecondary: '#94A3B8',
      textMuted: '#5C677D',
      accent: '#FF3B5C',
      secondary: '#F59E0B',
      success: '#10B981',
      danger: '#EF4444',
    },
    haptic: jest.fn(),
  }),
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }) => React.createElement(View, props, children),
    useSafeAreaInsets: () => ({ top: 24, bottom: 16, left: 0, right: 0 }),
  };
});

// eslint-disable-next-line import/first
import StatsTabScreen from '../../app/(tabs)/stats';

describe('StatsTabScreen render check', () => {
  test('renders empty state cleanly', async () => {
    mockCurrentHistory = [];
    const { getByTestId } = await render(<StatsTabScreen />);
    expect(getByTestId('stats-empty-state')).toBeTruthy();
  });

  test('renders populated stats cleanly', async () => {
    mockCurrentHistory = mockHistory;
    const { getByText } = await render(<StatsTabScreen />);
    expect(getByText('WAKE-UP SCORE')).toBeTruthy();
  });

  test('handles malformed history entries cleanly', async () => {
    mockCurrentHistory = [null, { bad: true }, { id: 'x', dismissedAt: Date.now(), snoozeCount: 'abc' }];
    const { getByText } = await render(<StatsTabScreen />);
    expect(getByText('WAKE-UP SCORE')).toBeTruthy();
  });
});
