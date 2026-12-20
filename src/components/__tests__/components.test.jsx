import React from 'react';
import { Text } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import EmptyState from '../EmptyState';
import GlassCard from '../GlassCard';
import ChallengeSelector from '../challenges/ChallengeSelector';
import { AccessibleSlider } from '../AccessibleComponents';

const mockHaptic = jest.fn();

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
  danger: '#EF4444',
  switchOff: '#2A3142',
};

jest.mock('../../context/AlarmContext', () => ({
  useAlarmStore: () => ({
    theme: {
      accent: '#FF3B5C',
      card: '#151924',
      cardBorder: 'rgba(255,255,255,0.08)',
      danger: '#EF4444',
      text: '#F8FAFC',
      textSecondary: '#CBD5E1',
      textMuted: '#94A3B8',
      switchOff: '#2A3142',
    },
    haptic: mockHaptic,
  }),
}));

jest.mock('../../hooks/useAccessibility', () => ({
  useScreenReader: () => false,
  A11Y_CONFIGS: {
    button: () => ({}),
    switch: () => ({}),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('EmptyState', () => {
  test('renders title, description and fires action', async () => {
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

    const actionBtn = getByTestId('empty-action');
    expect(actionBtn.props.accessibilityRole).toBe('button');
    await fireEvent.press(actionBtn);
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  test('renders without action or theme in compact mode', async () => {
    const { queryByTestId, getByText } = await render(
      <EmptyState title="Nothing" description="Empty" compact testID="empty-min" />
    );

    expect(getByText('Nothing')).toBeTruthy();
    expect(getByText('Empty')).toBeTruthy();
    expect(queryByTestId('empty-min-action')).toBeNull();
  });

  test('omits action button when actionLabel is provided without onAction', async () => {
    const { queryByText } = await render(
      <EmptyState title="Nothing" actionLabel="Add alarm" theme={theme} />
    );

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

  test('renders with fallback theme, no accent, and zero padding', async () => {
    const { getByTestId, getByText } = await render(
      <GlassCard testID="glass-fallback" accent={false} padding={0} elevated>
        <Text>Fallback content</Text>
      </GlassCard>
    );

    expect(getByTestId('glass-fallback')).toBeTruthy();
    expect(getByText('Fallback content')).toBeTruthy();
  });
});

describe('ChallengeSelector', () => {
  test('shows current selection and difficulty', async () => {
    const { getByText } = await render(
      <ChallengeSelector
        challengeId="math"
        difficulty="Medium"
        onChange={jest.fn()}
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

  test('opens modal and selects a challenge and difficulty', async () => {
    const onChange = jest.fn();
    const onDifficultyChange = jest.fn();
    function Harness() {
      const [challengeId, setChallengeId] = React.useState('none');
      return (
        <ChallengeSelector
          challengeId={challengeId}
          difficulty="Medium"
          onChange={(id) => {
            onChange(id);
            setChallengeId(id);
          }}
          onDifficultyChange={onDifficultyChange}
          theme={theme}
        />
      );
    }

    const { getByTestId, getByText, queryByTestId } = await render(<Harness />);
    expect(queryByTestId('challenge-difficulty-Hard')).toBeNull();

    await fireEvent.press(getByTestId('challenge-selector-card'));
    expect(getByText('Math Problems')).toBeTruthy();

    await fireEvent.press(getByTestId('challenge-option-math'));
    expect(onChange).toHaveBeenCalledWith('math');

    await fireEvent.press(getByTestId('challenge-difficulty-Hard'));
    expect(onDifficultyChange).toHaveBeenCalledWith('Hard');

    await fireEvent.press(getByTestId('challenge-modal-close'));
  });
});

describe('AccessibleSlider', () => {
  test('adjusts value via accessibility increment/decrement actions', async () => {
    const onValueChange = jest.fn();
    const onSlidingComplete = jest.fn();
    const { getByTestId, getByText } = await render(
      <AccessibleSlider
        value={0.5}
        onValueChange={onValueChange}
        onSlidingComplete={onSlidingComplete}
        step={0.1}
        minimumValue={0}
        maximumValue={1}
        accessibilityLabel="Volume"
        showValue
        testID="volume-slider"
      />
    );

    const track = getByTestId('volume-slider-track');
    expect(getByText('50%')).toBeTruthy();
    expect(track.props.accessibilityRole).toBe('adjustable');

    await fireEvent(track, 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onValueChange).toHaveBeenLastCalledWith(0.6);
    expect(onSlidingComplete).toHaveBeenLastCalledWith(0.6);

    await fireEvent(track, 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(onValueChange).toHaveBeenLastCalledWith(0.4);
  });

  test('clamps increment and decrement at min/max bounds', async () => {
    const onValueChange = jest.fn();
    const { getByTestId, rerender } = await render(
      <AccessibleSlider
        value={1}
        onValueChange={onValueChange}
        step={0.1}
        minimumValue={0}
        maximumValue={1}
        testID="bound-slider"
      />
    );

    await fireEvent(getByTestId('bound-slider-track'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onValueChange).toHaveBeenLastCalledWith(1);

    await rerender(
      <AccessibleSlider
        value={0}
        onValueChange={onValueChange}
        step={0.1}
        minimumValue={0}
        maximumValue={1}
        testID="bound-slider"
      />
    );

    await fireEvent(getByTestId('bound-slider-track'), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  test('respects disabled state and custom formatter', async () => {
    const onValueChange = jest.fn();
    const { getByTestId, getByText } = await render(
      <AccessibleSlider
        value={20}
        onValueChange={onValueChange}
        minimumValue={0}
        maximumValue={100}
        step={10}
        disabled
        formatValue={(v) => `${v} min`}
        showValue
        testID="disabled-slider"
      />
    );

    expect(getByText('20 min')).toBeTruthy();
    await fireEvent(getByTestId('disabled-slider-track'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
