import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { generateMathProblem } from '../../constants/challenges';

export default function MathChallenge({ 
  difficulty = 'Medium', 
  onComplete, 
  theme,
  onTick 
}) {
  const [problems, setProblems] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [inputValue, setInputValue] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [shakeAnim] = useState(new Animated.Value(0));

  const currentProblem = problems[currentIndex];
  const isLastProblem = currentIndex === problems.length - 1;
  const userAnswer = answers[currentProblem?.id] || '';
  const isCorrect = currentProblem && userAnswer === currentProblem.answer;

  useEffect(() => {
    const newProblems = generateMathProblem(difficulty);
    setProblems(newProblems);
    setCurrentIndex(0);
    setAnswers({});
    setInputValue('');
    setShowSuccess(false);
  }, [difficulty]);

  const triggerShake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
    ]).start();
  }, [shakeAnim]);

  const handleNumberPress = (num) => {
    onTick?.();
    if (inputValue.length < 4) {
      setInputValue((prev) => prev + num);
    }
  };

  const handleBackspace = () => {
    onTick?.();
    setInputValue((prev) => prev.slice(0, -1));
  };

  const handleSubmit = () => {
    onTick?.();
    if (!currentProblem) return;
    
    const newAnswers = { ...answers, [currentProblem.id]: inputValue };
    setAnswers(newAnswers);
    
    if (inputValue === currentProblem.answer) {
      // Correct answer
      if (isLastProblem) {
        setShowSuccess(true);
        setTimeout(() => onComplete?.(), 500);
      } else {
        setCurrentIndex((prev) => prev + 1);
        setInputValue('');
      }
    } else {
      // Wrong answer - shake and clear
      triggerShake();
      setInputValue('');
      // Regenerate this problem with new numbers
      setProblems((prev) => {
        const updated = [...prev];
        const newProb = generateMathProblem(difficulty)[0];
        updated[currentIndex] = { ...newProb, id: currentProblem.id };
        return updated;
      });
    }
  };

  const handleClear = () => {
    onTick?.();
    setInputValue('');
  };

  const progress = (currentIndex + 1) / problems.length;

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <Animated.View
          style={[
            styles.progressBar,
            { backgroundColor: theme.accent },
            { width: `${progress * 100}%` },
          ]}
        />
        <Text style={[styles.progressText, { color: theme.textSecondary }]}>
          Problem {currentIndex + 1} of {problems.length}
        </Text>
      </View>

      {/* Problem Display */}
      <View style={styles.problemCard}>
        <Text style={[styles.problemLabel, { color: theme.textSecondary }]}>Solve to dismiss</Text>
        <Animated.View
          style={[
            styles.problemDisplay,
            { transform: [{ translateX: shakeAnim }] },
          ]}
        >
          <Text style={[styles.problemText, { color: theme.text }]}>
            {currentProblem?.question || 'Loading...'}
          </Text>
          <Text style={[styles.equalsText, { color: theme.textSecondary }]}>=</Text>
        </Animated.View>
      </View>

      {/* Input Display */}
      <View style={styles.inputDisplay}>
        <Text style={[styles.inputText, { color: theme.text }]}>{inputValue || '—'}</Text>
        <View style={styles.cursor} />
      </View>

      {/* Number Pad */}
      <View style={styles.keypad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((key, idx) => (
          <Pressable
            key={key}
            testID={`math-key-${key === 'C' ? 'clear' : key === '⌫' ? 'backspace' : key}`}
            accessibilityRole="button"
            accessibilityLabel={key === 'C' ? 'Clear' : key === '⌫' ? 'Backspace' : key}
            onPress={() => {
              if (key === 'C') handleClear();
              else if (key === '⌫') handleBackspace();
              else handleNumberPress(key);
            }}
            style={[
              styles.key,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
              key === '⌫' && { backgroundColor: theme.cardElevated },
              key === 'C' && { backgroundColor: theme.cardElevated },
            ]}
            android_ripple={{ color: theme.accent }}
          >
            <Text
              style={[
                styles.keyText,
                { 
                  color: key === '⌫' || key === 'C' ? theme.textSecondary : theme.text 
                },
              ]}
            >
              {key === '⌫' ? <Ionicons name="backspace-outline" size={22} color={theme.textSecondary} /> : key}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Submit Button */}
      {inputValue && (
        <Pressable
          onPress={handleSubmit}
          testID="math-submit-button"
          accessibilityRole="button"
          accessibilityLabel={isLastProblem ? 'Complete challenge' : 'Next problem'}
          style={[
            styles.submitBtn,
            { backgroundColor: theme.accent },
            isCorrect && { backgroundColor: theme.success },
          ]}
          disabled={isCorrect}
        >
          <Text style={styles.submitBtnText}>
            {isLastProblem ? 'Complete' : 'Next'}
          </Text>
        </Pressable>
      )}

      {/* Success Animation */}
      {showSuccess && (
        <Animated.View style={styles.successOverlay}>
          <Ionicons name="checkmark-circle" size={80} color={theme.success} />
          <Text style={[styles.successText, { color: theme.text }]}>Great job! Alarm dismissed.</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  progressContainer: {
    marginBottom: 24,
    gap: 8,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#334155',
  },
  progressText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    textAlign: 'center',
  },
  problemCard: {
    backgroundColor: '#151924',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
  },
  problemLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginBottom: 12,
  },
  problemDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 16,
  },
  problemText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 48,
    letterSpacing: 2,
  },
  equalsText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
  },
  inputDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 32,
    minHeight: 60,
  },
  inputText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 48,
    fontVariant: ['tabular-nums'],
  },
  cursor: {
    width: 3,
    height: 48,
    backgroundColor: '#FF3B5C',
    opacity: 0.8,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 24,
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 24,
  },
  submitBtn: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 24,
  },
  submitBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9, 11, 16, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  successText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginTop: 16,
    textAlign: 'center',
  },
});