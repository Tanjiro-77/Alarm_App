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

const MATH_ACCENT = '#5B8DEF';
const MATH_GRAD = ['#5B8DEF', '#8B7EF8'];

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
      ? theme.success || '#10B981'
      : feedbackState === 'wrong'
      ? theme.danger || '#EF4444'
      : MATH_ACCENT;

  return (
    <View style={styles.container}>
      {/* Top Mission Header */}
      <View style={styles.topBar}>
        <View style={[styles.missionBadge, { backgroundColor: `${MATH_ACCENT}24`, borderColor: `${MATH_ACCENT}55` }]}>
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.20)', 'transparent']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(255,255,255,0.46)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.pillSpecularTop}
          />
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
                    ? theme.success || '#10B981'
                    : active
                    ? MATH_ACCENT
                    : 'rgba(255,255,255,0.10)',
                  borderColor: done || active ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.12)',
                  flex: active ? 1.6 : 1,
                },
              ]}
            >
              {(done || active) && (
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.36)', 'transparent']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
              )}
            </View>
          );
        })}
      </View>

      {/* Hero Equation Card */}
      <Animated.View
        style={[
          styles.heroCard,
          {
            backgroundColor: 'rgba(18,24,40,0.72)',
            borderColor: `${accentColor}62`,
            transform: [{ translateX: shakeAnim }, { scale: cardPopAnim }],
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']}
          start={{ x: 0.08, y: 0 }}
          end={{ x: 0.92, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[`${accentColor}2E`, `${MATH_GRAD[1]}14`, 'transparent']}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
        />
        <View pointerEvents="none" style={styles.cardInnerBevel} />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(255,255,255,0.58)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.specularLine}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', `${accentColor}66`, 'transparent']}
          start={{ x: 0.05, y: 0.5 }}
          end={{ x: 0.95, y: 0.5 }}
          style={styles.specularBottom}
        />

        <View style={styles.cardHeaderRow}>
          <Text
            style={[
              styles.cardEyebrow,
              {
                color:
                  feedbackState === 'wrong'
                    ? theme.danger || '#EF4444'
                    : feedbackState === 'correct'
                    ? theme.success || '#10B981'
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
          <Text style={[styles.problemText, { color: theme.text }]}>
            {currentProblem?.question || '—'}
          </Text>
          <Text style={[styles.equalsText, { color: accentColor }]}>=</Text>
        </View>

        {/* Integrated Answer Slot */}
        <View
          style={[
            styles.answerSlot,
            {
              backgroundColor: 'rgba(6,10,20,0.46)',
              borderColor: inputValue ? `${accentColor}82` : 'rgba(255,255,255,0.16)',
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.08)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 16 }]}
          />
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
                      backgroundColor: isClear
                        ? 'rgba(245,158,11,0.16)'
                        : isBack
                        ? 'rgba(239,68,68,0.15)'
                        : 'rgba(255,255,255,0.08)',
                      borderColor: isClear
                        ? 'rgba(245,158,11,0.48)'
                        : isBack
                        ? 'rgba(239,68,68,0.45)'
                        : pressed
                        ? `${MATH_ACCENT}96`
                        : 'rgba(255,255,255,0.18)',
                      transform: [{ scale: pressed ? 0.92 : 1 }],
                    },
                  ]}
                  android_ripple={{ color: `${MATH_ACCENT}38` }}
                >
                  <LinearGradient
                    pointerEvents="none"
                    colors={
                      isClear
                        ? ['rgba(251,191,36,0.20)', 'rgba(255,255,255,0.02)']
                        : isBack
                        ? ['rgba(248,113,113,0.18)', 'rgba(255,255,255,0.02)']
                        : ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']
                    }
                    start={{ x: 0.1, y: 0 }}
                    end={{ x: 0.9, y: 1 }}
                    style={[StyleSheet.absoluteFill, { borderRadius: 18 }]}
                  />
                  <LinearGradient
                    pointerEvents="none"
                    colors={[
                      'transparent',
                      isClear
                        ? 'rgba(253,230,138,0.48)'
                        : isBack
                        ? 'rgba(254,202,202,0.44)'
                        : 'rgba(255,255,255,0.46)',
                      'transparent',
                    ]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.keySpecularTop}
                  />
                  {isBack ? (
                    <Ionicons
                      name="backspace"
                      size={22}
                      color="#F87171"
                    />
                  ) : (
                    <Text
                      style={[
                        styles.keyText,
                        {
                          color: isClear ? '#FBBF24' : theme.text,
                          fontSize: isAction ? 20 : 25,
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
            shadowOpacity: canSubmit ? 0.52 : 0,
            opacity: !canSubmit ? 0.38 : pressed ? 0.86 : 1,
            transform: [{ scale: pressed && canSubmit ? 0.97 : 1 }],
          },
        ]}
      >
        <LinearGradient
          colors={showSuccess ? [theme.success || '#10B981', '#059669'] : MATH_GRAD}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.submitGrad}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0.03)', 'transparent']}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 0.85 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(255,255,255,0.68)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.btnSpecularTop}
          />
          <Text style={styles.submitBtnText}>
            {isLastProblem ? 'Unlock & Dismiss' : 'Check Answer'}
          </Text>
          <Ionicons
            name={isLastProblem ? 'checkmark-circle' : 'arrow-forward'}
            size={19}
            color="#FFFFFF"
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
                backgroundColor: `${theme.success || '#10B981'}26`,
                borderColor: `${theme.success || '#10B981'}66`,
                transform: [{ scale: successScale }],
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={78} color={theme.success || '#10B981'} />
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
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  pillSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 1,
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
    height: 6,
    borderRadius: 3,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  heroCard: {
    borderRadius: 24,
    borderWidth: 1.2,
    paddingTop: 14,
    paddingBottom: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.34,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  cardInnerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 23,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  specularLine: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.2,
  },
  specularBottom: {
    position: 'absolute',
    bottom: 0,
    left: 28,
    right: 28,
    height: StyleSheet.hairlineWidth,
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
    overflow: 'hidden',
    position: 'relative',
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
    overflow: 'hidden',
    position: 'relative',
  },
  keySpecularTop: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.2,
  },
  keyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontVariant: ['tabular-nums'],
  },
  submitBtnWrap: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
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
    position: 'relative',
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
