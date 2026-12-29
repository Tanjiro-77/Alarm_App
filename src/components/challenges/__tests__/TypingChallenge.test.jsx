import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import TypingChallenge from '../TypingChallenge';
import { generateTypingPrompt, TYPING_PROMPTS, getChallengeType } from '../../../constants/challenges';

const theme = {
  card: '#141A29',
  text: '#F1F5FC',
  textSecondary: '#9FB0CC',
  success: '#4CC39B',
  danger: '#F06A7E',
};

describe('TypingChallenge & helpers', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('typing challenge is registered in CHALLENGE_TYPES', () => {
    const def = getChallengeType('typing');
    expect(def.id).toBe('typing');
    expect(def.difficulty).toEqual(['Easy', 'Medium', 'Hard']);
  });

  test('generateTypingPrompt returns a phrase from the chosen difficulty and respects exclude', () => {
    const first = generateTypingPrompt('Easy');
    expect(TYPING_PROMPTS.Easy).toContain(first);
    const second = generateTypingPrompt('Easy', first);
    expect(TYPING_PROMPTS.Easy).toContain(second);
    expect(second).not.toBe(first);
  });

  test('completes alarm when the exact target phrase is typed', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const onComplete = jest.fn();
    const expected = TYPING_PROMPTS.Easy[0];

    const { getByTestId, getByText } = await render(
      <TypingChallenge difficulty="Easy" onComplete={onComplete} theme={theme} />
    );

    const input = getByTestId('typing-challenge-input');
    await fireEvent.changeText(input, expected);

    expect(getByText('Perfect! Turning off alarm…')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    Math.random.mockRestore();
  });
});
