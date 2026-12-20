import React from 'react';
import { Text } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import EmptyState from '../EmptyState';
import GlassCard from '../GlassCard';
import ChallengeSelector from '../challenges/ChallengeSelector';

const theme = {
  bg: '#090B10',
  bgSecondary: '#10131C',
  card: '#151924',
  cardElevated: '#1B2130',
  cardBorder: 'rgba(255,255,255,0.08)',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  accent: '#FF3B5C',
};

describe('EmptyState', () => {
  test('renders title, description and action', async () => {
    const onAction = jest.fn();
    const { getByText, getByTestId } = await render(
      <EmptyState
        icon="alarm-outline"
        title="No alarms"
        description="Create your first alarm"
        actionLabel="Add alarm"
        onAction={onAction}
        theme={theme}
        testID="empty"
      />
    );
    expect(getByText('No alarms')).toBeTruthy();
    expect(getByText('Create your first alarm')).toBeTruthy();
    await fireEvent.press(getByTestId('empty-action'));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  test('renders without action or theme', async () => {
    const { queryByText, getByText } = await render(
      <EmptyState title="Nothing" description="Empty" compact />
    );
    expect(getByText('Nothing')).toBeTruthy();
    expect(queryByText('Add alarm')).toBeNull();
  });
});

describe('GlassCard', () => {
  test('renders children and forwards testID', async () => {
    const { getByTestId, getByText } = await render(
      <GlassCard theme={theme} testID="glass" padding={20}>
        <Text>Inner content</Text>
      </GlassCard>
    );
    expect(getByTestId('glass')).toBeTruthy();
    expect(getByText('Inner content')).toBeTruthy();
  });
});

describe('ChallengeSelector', () => {
  test('shows current selection and lists challenge types', async () => {
    const onChange = jest.fn();
    const { getByText } = await render(
      <ChallengeSelector
        challengeId="math"
        difficulty="Medium"
        onChange={onChange}
        onDifficultyChange={jest.fn()}
        theme={theme}
      />
    );
    expect(getByText('Math Problems')).toBeTruthy();
    expect(getByText('Medium')).toBeTruthy();
  });

  test('falls back to first challenge for unknown id', async () => {
    const { getByText } = await render(
      <ChallengeSelector
        challengeId="unknown"
        difficulty={null}
        onChange={jest.fn()}
        onDifficultyChange={jest.fn()}
        theme={theme}
      />
    );
    expect(getByText('None')).toBeTruthy();
  });
});
