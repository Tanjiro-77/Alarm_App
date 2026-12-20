import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import MathChallenge from '../MathChallenge';
import { generateMathProblem } from '../../../constants/challenges';

jest.mock('../../../constants/challenges', () => ({
  generateMathProblem: jest.fn(),
}));

const theme = {
  bg: '#090B10',
  card: '#151924',
  cardBorder: 'rgba(255,255,255,0.08)',
  cardElevated: '#1B2130',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  accent: '#FF3B5C',
  success: '#10B981',
  danger: '#EF4444',
};

const twoProblems = [
  { id: 'p1', question: '2 + 2', answer: '4' },
  { id: 'p2', question: '3 + 3', answer: '6' },
];

describe('MathChallenge', () => {
  beforeEach(() => {
    generateMathProblem.mockReset();
    generateMathProblem.mockReturnValue(twoProblems);
  });

  test('accepts keypad input, clears it and calls onTick', async () => {
    const onTick = jest.fn();
    const { getByTestId, getByText, getAllByText } = await render(
      <MathChallenge difficulty="Easy" theme={theme} onTick={onTick} />
    );

    expect(getByText('Problem 1 of 2')).toBeTruthy();
    expect(getByText('2 + 2')).toBeTruthy();
    expect(getByTestId('math-submit-button').props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(getByTestId('math-key-4'));
    expect(getAllByText('4').length).toBeGreaterThanOrEqual(2);
    expect(getByTestId('math-submit-button').props.accessibilityState.disabled).toBe(false);

    await fireEvent.press(getByTestId('math-key-clear'));
    expect(getByTestId('math-submit-button').props.accessibilityState.disabled).toBe(true);
    expect(onTick).toHaveBeenCalled();
  });

  test('advances on a correct answer and regenerates on a wrong one', async () => {
    const onTick = jest.fn();
    const { getByTestId, getByText } = await render(
      <MathChallenge difficulty="Easy" theme={theme} onTick={onTick} />
    );

    await fireEvent.press(getByTestId('math-key-4'));
    await fireEvent.press(getByTestId('math-submit-button'));

    expect(getByText('Problem 2 of 2')).toBeTruthy();
    expect(getByText('3 + 3')).toBeTruthy();

    // Wrong answer on the last problem regenerates it instead of advancing.
    generateMathProblem.mockReturnValue([{ id: 'new', question: '4 + 4', answer: '8' }]);
    await fireEvent.press(getByTestId('math-key-9'));
    await fireEvent.press(getByTestId('math-submit-button'));

    expect(getByText('Problem 2 of 2')).toBeTruthy();
    expect(generateMathProblem).toHaveBeenCalled();
  });
});
