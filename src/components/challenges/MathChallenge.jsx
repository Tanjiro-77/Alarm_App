import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { generateMathProblem } from '../../constants/challenges';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['C', '0', '⌫'],
];

export default function MathChallenge({
  difficulty = 'Medium',
  onComplete,
  theme,
  onTick,
}) {
  const [problems, setProblems] = useState(() => generateMathProblem(difficulty) || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const completeTimerRef = useRef(null);
  const isFirstRender = useRef(true);

  const currentProblem = problems[currentIndex];
  const isLastProblem = problems.length > 0 && currentIndex === problems.length - 1;
  const progress = problems.length > 0 ? (currentIndex + 1) / problems.length : 0;

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setProblems(generateMathProblem(difficulty) || []);
    setCurrentIndex(0);
    setInputValue('');
    setShowSuccess(false);
  }, [difficulty]);

  useEffect(() => {
    return () => {
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, []);

  const triggerShake = useCallback(() => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 45,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 45,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(shakeAnim, {
        toValue: 8,
        duration: 45,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(shakeAnim, {
        toValue: -8,
        duration: 45,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 45,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [shakeAnim]);

  const handleNumberPress = (num) => {
    if (showSuccess) return;
    onTick?.();
    if (inputValue.length < 6) {
      setInputValue((prev) => prev + num);
    }
  };

  const handleBackspace = () => {
    if (showSuccess || !inputValue) return;
    onTick?.();
    setInputValue((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (showSuccess || !inputValue) return;
    onTick?.();
    setInputValue('');
  };

  const handleSubmit = () => {
    if (showSuccess || !currentProblem || !inputValue) return;
    onTick?.();

    const expected = String(currentProblem.answer).trim();
    if (inputValue.trim() === expected) {
      if (isLastProblem) {
        setShowSuccess(true);
        completeTimerRef.current = setTimeout(() => {
          onComplete?.();
        }, 500);
      } else {
        setCurrentIndex((prev) => prev + 1);
        setInputValue('');
      }
    } else {
      triggerShake();
      setInputValue('');
      setProblems((prev) => {
        const updated = [...prev];
        const replacement = generateMathProblem(difficulty, 1)?.[0];
        if (replacement) {
          updated[currentIndex] = { ...replacement, id: currentProblem.id };
        }
        return updated;
      });
    }
  };

  const canSubmit = Boolean(inputValue) && !showSuccess;

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressTrack, { backgroundColor: theme.cardBorder }]}>
          <View
            style={[
              styles.progressBar,
              { backgroundColor: theme.accent, width: `${progress * 100}%` },
            ]}
          />
        </View>
        <Text style={[styles.progressText, { color: theme.textSecondary }]}>
          Problem {Math.min(currentIndex + 1, Math.max(1, problems.length))} of{' '}
          {Math.max(1, problems.length)}
        </Text>
      </View>

      {/* Problem Display */}
      <View
        style={[
          styles.problemCard,
          {
            backgroundColor: theme.card,
            borderColor: `${theme.accent}42`,
            borderWidth: 1,
            borderRadius: 24,
            overflow: 'hidden',
            position: 'relative',
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[`${theme.accent}20`, 'transparent']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Text style={[styles.problemLabel, { color: theme.accent, letterSpacing: 1.1, fontFamily: 'Ubuntu_700Bold', fontSize: 10 }]}>
          SOLVE TO DISMISS
        </Text>
        <Animated.View
          style={[styles.problemDisplay, { transform: [{ translateX: shakeAnim }] }]}
        >
          <Text style={[styles.problemText, { color: theme.text }]}>
            {currentProblem?.question || '—'}
          </Text>
          <Text style={[styles.equalsText, { color: theme.textSecondary }]}>=</Text>
        </Animated.View>
      </View>

      {/* Input Display */}
      <View style={styles.inputDisplay}>
        <Text
          style={[
            styles.inputText,
            { color: inputValue ? theme.text : theme.textMuted },
          ]}
        >
          {inputValue || '—'}
        </Text>
        <View style={[styles.cursor, { backgroundColor: theme.accent }]} />
      </View>

      {/* 3x4 Number Pad */}
      <View style={styles.keypad}>
        {KEYPAD_ROWS.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.keypadRow}>
            {row.map((key) => {
              const isAction = key === 'C' || key === '⌫';
              const keyId =
                key === 'C' ? 'clear' : key === '⌫' ? 'backspace' : key;
              const keyLabel =
                key === 'C' ? 'Clear' : key === '⌫' ? 'Backspace' : key;

              return (
                <Pressable
                  key={key}
                  testID={`math-key-${keyId}`}
                  accessibilityRole="button"
                  accessibilityLabel={keyLabel}
                  onPress={() => {
                    if (key === 'C') handleClear();
                    else if (key === '⌫') handleBackspace();
                    else handleNumberPress(key);
                  }}
                  style={({ pressed }) => [
                    styles.key,
                    {
                      backgroundColor: isAction
                        ? `${theme.accent}1A`
                        : theme.card,
                      borderColor: isAction ? `${theme.accent}40` : theme.cardBorder,
                      borderWidth: 1,
                      borderRadius: 16,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                  android_ripple={{ color: `${theme.accent}33` }}
                >
                  {key === '⌫' ? (
                    <Ionicons
                      name="backspace-outline"
                      size={22}
                      color={theme.textSecondary}
                    />
                  ) : (
                    <Text
                      style={[
                        styles.keyText,
                        { color: isAction ? theme.textSecondary : theme.text },
                      ]}
                    >
                      {key}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {/* Anchored Submit Button */}
      <Pressable
        onPress={handleSubmit}
        disabled={!canSubmit}
        testID="math-submit-button"
        accessibilityRole="button"
        accessibilityLabel={isLastProblem ? 'Complete challenge' : 'Next problem'}
        accessibilityState={{ disabled: !canSubmit }}
        style={({ pressed }) => [
          styles.submitBtn,
          {
            backgroundColor: showSuccess ? theme.success : theme.accent,
            opacity: !canSubmit ? 0.4 : pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text style={styles.submitBtnText}>
          {isLastProblem ? 'Complete' : 'Next'}
        </Text>
      </Pressable>

      {/* Success Overlay */}
      {showSuccess && (
        <View
          style={[styles.successOverlay, { backgroundColor: `${theme.bg}F2` }]}
          accessibilityRole="alert"
        >
          <Ionicons name="checkmark-circle" size={76} color={theme.success} />
          <Text style={[styles.successText, { color: theme.text }]}>
            Great job! Alarm dismissed.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  progressContainer: {
    marginBottom: 20,
    gap: 8,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  problemCard: {
    borderRadius: 18,
    paddingVertical: 22,
    paddingHorizontal: 20,
    marginBottom: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  problemLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    marginBottom: 10,
  },
  problemDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 14,
  },
  problemText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 44,
    letterSpacing: 1.5,
    fontVariant: ['tabular-nums'],
  },
  equalsText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 30,
  },
  inputDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 22,
    minHeight: 54,
  },
  inputText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 44,
    fontVariant: ['tabular-nums'],
  },
  cursor: {
    width: 3,
    height: 40,
    borderRadius: 1.5,
    opacity: 0.85,
  },
  keypad: {
    alignSelf: 'center',
    gap: 10,
    marginBottom: 20,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  key: {
    width: 72,
    height: 64,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 23,
    fontVariant: ['tabular-nums'],
  },
  submitBtn: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginHorizontal: 24,
  },
  submitBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  successText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginTop: 14,
    textAlign: 'center',
  },
});