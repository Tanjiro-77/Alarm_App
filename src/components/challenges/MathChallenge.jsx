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
import { useCompactMetrics } from '../../hooks/useResponsive';
import { generateMathProblem } from '../../constants/challenges';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['C', '0', '⌫'],
];

const MATH_ACCENT = '#7DA4E8';
const MATH_GRAD = ['#7DA4E8', '#949AE0'];

export default function MathChallenge({
  difficulty = 'Medium',
  onComplete,
  theme,
  onTick,
}) {
  const ui = useCompactMetrics();
  const [problems, setProblems] = useState(() => generateMathProblem(difficulty) || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [feedbackState, setFeedbackState] = useState('idle'); // 'idle' | 'correct' | 'wrong'

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const cursorAnim = useRef(new Animated.Value(1)).current;
  const cardPopAnim = useRef(new Animated.Value(1)).current;
  const successScale = useRef(new Animated.Value(0.6)).current;
  const completeTimerRef = useRef(null);
  const feedbackTimerRef = useRef(null);
  const isFirstRender = useRef(true);

  const currentProblem = problems[currentIndex];
  const isLastProblem = problems.length > 0 && currentIndex === problems.length - 1;
  const totalCount = Math.max(1, problems.length);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setProblems(generateMathProblem(difficulty) || []);
    setCurrentIndex(0);
    setInputValue('');
    setShowSuccess(false);
    setFeedbackState('idle');
  }, [difficulty]);

  useEffect(() => {
    const blink = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorAnim, {
          toValue: 0.15,
          duration: 520,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cursorAnim, {
          toValue: 1,
          duration: 520,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    blink.start();
    return () => {
      blink.stop();
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, [cursorAnim]);

  const triggerShake = useCallback(() => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 12, duration: 42, easing: Easing.out(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(shakeAnim, { toValue: -12, duration: 42, easing: Easing.out(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(shakeAnim, { toValue: 9, duration: 42, easing: Easing.out(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(shakeAnim, { toValue: -9, duration: 42, easing: Easing.out(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 42, easing: Easing.out(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
    ]).start();
  }, [shakeAnim]);

  const triggerPop = useCallback(() => {
    cardPopAnim.setValue(0.95);
    Animated.spring(cardPopAnim, {
      toValue: 1,
      friction: 6,
      tension: 160,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [cardPopAnim]);

  const showFeedback = useCallback((state) => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setFeedbackState(state);
    feedbackTimerRef.current = setTimeout(() => setFeedbackState('idle'), 750);
  }, []);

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
        setFeedbackState('correct');
        setShowSuccess(true);
        Animated.spring(successScale, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
        completeTimerRef.current = setTimeout(() => {
          onComplete?.();
        }, 550);
      } else {
        showFeedback('correct');
        triggerPop();
        setCurrentIndex((prev) => prev + 1);
        setInputValue('');
      }
    } else {
      showFeedback('wrong');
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
  const accentColor =
    feedbackState === 'correct'
      ? theme.success || '#82B3A8'
      : feedbackState === 'wrong'
      ? theme.danger || '#D4848B'
      : MATH_ACCENT;

  return (
    <View style={styles.container}>
      {/* Top Mission Header */}
      <View style={styles.topBar}>
        <View style={[styles.missionBadge, { backgroundColor: `${MATH_ACCENT}24`, borderColor: `${MATH_ACCENT}55` }]}>
          <Ionicons name="calculator" size={13} color={MATH_ACCENT} />
          <Text style={[styles.missionBadgeText, { color: MATH_ACCENT }]}>
            MATH · {String(difficulty).toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.progressText, { color: theme.textSecondary }]}>
          Problem {Math.min(currentIndex + 1, totalCount)} of {totalCount}
        </Text>
      </View>

      {/* Segmented Step Progress */}
      <View style={styles.stepRow}>
        {Array.from({ length: totalCount }).map((_, idx) => {
          const done = idx < currentIndex || showSuccess;
          const active = idx === currentIndex && !showSuccess;
          return (
            <View
              key={idx}
              style={[
                styles.stepSegment,
                {
                  backgroundColor: done
                    ? theme.success || '#82B3A8'
                    : active
                    ? MATH_ACCENT
                    : 'rgba(148,163,184,0.2)',
                  flex: active ? 1.6 : 1,
                },
              ]}
            />
          );
        })}
      </View>

      {/* Hero Equation Card */}
      <Animated.View
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.card,
            borderColor: `${accentColor}66`,
            transform: [{ translateX: shakeAnim }, { scale: cardPopAnim }],
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[`${accentColor}30`, `${MATH_GRAD[1]}14`, 'transparent']}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.specularLine, { backgroundColor: `${accentColor}88` }]} />

        <View style={styles.cardHeaderRow}>
          <Text
            style={[
              styles.cardEyebrow,
              {
                color:
                  feedbackState === 'wrong'
                    ? theme.danger || '#D4848B'
                    : feedbackState === 'correct'
                    ? theme.success || '#82B3A8'
                    : theme.textMuted,
              },
            ]}
          >
            {feedbackState === 'wrong'
              ? 'WRONG — TRY THIS ONE'
              : feedbackState === 'correct'
              ? 'NICE! KEEP GOING'
              : isLastProblem
              ? 'FINAL EQUATION'
              : 'SOLVE TO DISMISS'}
          </Text>
        </View>

        <View style={styles.problemDisplay}>
          <Text style={[styles.problemText, { color: theme.text, fontSize: ui.isSmall ? 34 : 42 }]}>
            {currentProblem?.question || '—'}
          </Text>
          <Text style={[styles.equalsText, { color: accentColor, fontSize: ui.isSmall ? 26 : 30 }]}>=</Text>
        </View>

        {/* Integrated Answer Slot */}
        <View
          style={[
            styles.answerSlot,
            {
              backgroundColor: 'rgba(0,0,0,0.28)',
              borderColor: inputValue ? `${accentColor}77` : theme.cardBorder,
            },
          ]}
        >
          <Text
            style={[
              styles.inputText,
              { color: inputValue ? theme.text : theme.textMuted },
            ]}
            numberOfLines={1}
          >
            {inputValue || '?'}
          </Text>
          <Animated.View
            style={[
              styles.cursor,
              { backgroundColor: accentColor, opacity: cursorAnim },
            ]}
          />
        </View>
      </Animated.View>

      {/* Tactile 3x4 Number Pad */}
      <View style={styles.keypad}>
        {KEYPAD_ROWS.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.keypadRow}>
            {row.map((key) => {
              const isClear = key === 'C';
              const isBack = key === '⌫';
              const isAction = isClear || isBack;
              const keyId = isClear ? 'clear' : isBack ? 'backspace' : key;
              const keyLabel = isClear ? 'Clear' : isBack ? 'Backspace' : key;

              return (
                <Pressable
                  key={key}
                  testID={`math-key-${keyId}`}
                  accessibilityRole="button"
                  accessibilityLabel={keyLabel}
                  onPress={() => {
                    if (isClear) handleClear();
                    else if (isBack) handleBackspace();
                    else handleNumberPress(key);
                  }}
                  style={({ pressed }) => [
                    styles.key,
                    {
                      height: ui.keypadHeight,
                      borderRadius: ui.isSmall ? 14 : 17,
                      backgroundColor: isClear
                        ? 'rgba(217,178,138,0.14)'
                        : isBack
                        ? 'rgba(212,132,139,0.14)'
                        : theme.card,
                      borderColor: isClear
                        ? 'rgba(217,178,138,0.36)'
                        : isBack
                        ? 'rgba(212,132,139,0.36)'
                        : pressed
                        ? `${MATH_ACCENT}77`
                        : theme.cardBorder,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}
                  android_ripple={{ color: `${MATH_ACCENT}30` }}
                >
                  {isBack ? (
                    <Ionicons
                      name="backspace"
                      size={ui.isSmall ? 19 : 21}
                      color="#D4848B"
                    />
                  ) : (
                    <Text
                      style={[
                        styles.keyText,
                        {
                          color: isClear ? '#D9B28A' : theme.text,
                          fontSize: isAction ? (ui.isSmall ? 17 : 19) : (ui.isSmall ? 21 : 24),
                        },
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

      {/* Gradient Submit CTA */}
      <Pressable
        onPress={handleSubmit}
        disabled={!canSubmit}
        testID="math-submit-button"
        accessibilityRole="button"
        accessibilityLabel={isLastProblem ? 'Complete challenge' : 'Next problem'}
        accessibilityState={{ disabled: !canSubmit }}
        style={({ pressed }) => [
          styles.submitBtnWrap,
          {
            shadowColor: MATH_ACCENT,
            shadowOpacity: canSubmit ? 0.5 : 0,
            opacity: !canSubmit ? 0.38 : pressed ? 0.86 : 1,
            transform: [{ scale: pressed && canSubmit ? 0.97 : 1 }],
          },
        ]}
      >
        <LinearGradient
          colors={showSuccess ? [theme.success || '#82B3A8', theme.success || '#82B3A8'] : MATH_GRAD}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.submitGrad, { height: ui.isSmall ? 46 : 52 }]}
        >
          <Text style={[styles.submitBtnText, { color: '#0F1420', fontSize: ui.isSmall ? 14 : 15 }]}>
            {isLastProblem ? 'Unlock & Dismiss' : 'Check Answer'}
          </Text>
          <Ionicons
            name={isLastProblem ? 'checkmark-circle' : 'arrow-forward'}
            size={18}
            color="#0F1420"
          />
        </LinearGradient>
      </Pressable>

      {/* Celebratory Success Overlay */}
      {showSuccess && (
        <View
          style={[styles.successOverlay, { backgroundColor: 'rgba(9,11,16,0.92)' }]}
          accessibilityRole="alert"
        >
          <Animated.View
            style={[
              styles.successBurst,
              {
                backgroundColor: `${theme.success || '#82B3A8'}26`,
                borderColor: `${theme.success || '#82B3A8'}66`,
                transform: [{ scale: successScale }],
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={78} color={theme.success || '#82B3A8'} />
          </Animated.View>
          <Text style={[styles.successTitle, { color: '#FFFFFF' }]}>
            Brain Online!
          </Text>
          <Text style={[styles.successSub, { color: 'rgba(255,255,255,0.68)' }]}>
            All {totalCount} equations solved · Alarm dismissed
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
    paddingHorizontal: 4,
    justifyContent: 'center',
    gap: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  missionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  missionBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  progressText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  stepRow: {
    flexDirection: 'row',
    gap: 5,
    marginBottom: 2,
  },
  stepSegment: {
    height: 5,
    borderRadius: 3,
  },
  heroCard: {
    borderRadius: 24,
    borderWidth: 1.5,
    paddingTop: 14,
    paddingBottom: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  specularLine: {
    position: 'absolute',
    top: 0,
    left: 36,
    right: 36,
    height: 1.5,
    borderRadius: 1,
    opacity: 0.85,
  },
  cardHeaderRow: {
    marginBottom: 6,
  },
  cardEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  problemDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    marginBottom: 12,
  },
  problemText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 44,
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },
  equalsText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 32,
  },
  answerSlot: {
    minWidth: 168,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  inputText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 32,
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  cursor: {
    width: 3,
    height: 28,
    borderRadius: 1.5,
  },
  keypad: {
    gap: 9,
    marginTop: 2,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 9,
  },
  key: {
    flex: 1,
    height: 58,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontVariant: ['tabular-nums'],
  },
  submitBtnWrap: {
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  submitGrad: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  submitBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15.5,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    gap: 10,
  },
  successBurst: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    marginTop: 4,
  },
  successSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
});
