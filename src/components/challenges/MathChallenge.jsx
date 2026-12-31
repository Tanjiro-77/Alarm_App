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
import { isLightSurface, withAlpha } from '../LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['C', '0', '⌫'],
];

function resolvePalette(theme) {
  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.card || theme?.bg);
  const accent = theme?.accent || '#FF5A1F';
  return {
    isLight,
    accent,
    accentGradEnd: theme?.accentGradEnd || accent,
    accentSoft: theme?.accentSoft || withAlpha(accent, isLight ? 0.1 : 0.15),
    textOnAccent: theme?.textOnAccent || '#FFFFFF',
    cardBg: theme?.card || (isLight ? '#FFFFFF' : '#1C1C1E'),
    cardElevated: theme?.cardElevated || (isLight ? '#FAF9F6' : '#1A1A22'),
    surfaceSunken: theme?.surfaceSunken || (isLight ? '#EBE7DF' : '#0A0A0E'),
    border:
      theme?.cardBorder ||
      (isLight ? 'rgba(60, 60, 67, 0.10)' : 'rgba(255,255,255,0.10)'),
    keyEdge: isLight ? 'rgba(60, 60, 67, 0.18)' : 'rgba(255,255,255,0.18)',
    divider: isLight ? 'rgba(60, 60, 67, 0.08)' : 'rgba(255,255,255,0.08)',
    text: theme?.text || (isLight ? '#000000' : '#F6F4EF'),
    textSecondary: theme?.textSecondary || (isLight ? '#52525B' : '#A1A1AA'),
    textMuted: theme?.textMuted || '#71717A',
    success: theme?.success || '#10B981',
    warning: theme?.warning || '#F59E0B',
    danger: theme?.danger || '#EF4444',
  };
}

export default function MathChallenge({
  difficulty = 'Medium',
  onComplete,
  theme,
  onTick,
}) {
  const ui = useCompactMetrics();
  const palette = resolvePalette(theme);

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
          toValue: 0.12,
          duration: 500,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cursorAnim, {
          toValue: 1,
          duration: 500,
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
    cardPopAnim.setValue(0.96);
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
  const activeColor =
    feedbackState === 'correct'
      ? palette.success
      : feedbackState === 'wrong'
      ? palette.danger
      : palette.accent;
  const topGradColors =
    feedbackState === 'idle'
      ? [palette.accent, palette.accentGradEnd]
      : [activeColor, activeColor];
  const keyHeight = Math.max(52, ui.keypadHeight || 58);

  return (
    <View style={styles.container}>
      {/* Top Progress Header */}
      <View style={styles.topBar}>
        <View
          style={[
            styles.modeChip,
            {
              backgroundColor: palette.accentSoft,
              borderColor: withAlpha(palette.accent, 0.36),
            },
          ]}
        >
          <View style={[styles.ledDot, { backgroundColor: activeColor }]} />
          <Ionicons name="calculator-outline" size={12} color={palette.accent} />
          <Text style={[styles.modeChipText, { color: palette.accent }]}>
            CALC · {String(difficulty).toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.progressText, { color: palette.textSecondary }]}>
          Problem {Math.min(currentIndex + 1, totalCount)} of {totalCount}
        </Text>
      </View>

      {/* Crisp Segmented Progress Rail */}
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
                  flex: active ? 1.6 : 1,
                  backgroundColor: done
                    ? palette.success
                    : active
                    ? activeColor
                    : palette.surfaceSunken,
                  borderColor:
                    done || active ? 'transparent' : palette.border,
                },
              ]}
            />
          );
        })}
      </View>

      {/* Equation Readout Panel */}
      <Animated.View
        style={[
          styles.readoutPanel,
          {
            backgroundColor: palette.cardBg,
            borderColor:
              feedbackState === 'idle'
                ? palette.border
                : withAlpha(activeColor, 0.65),
            transform: [{ translateX: shakeAnim }, { scale: cardPopAnim }],
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={topGradColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topAccentBar}
        />

        <View style={styles.readoutMetaRow}>
          <Text
            style={[
              styles.cardEyebrow,
              {
                color:
                  feedbackState === 'wrong'
                    ? palette.danger
                    : feedbackState === 'correct'
                    ? palette.success
                    : palette.textMuted,
              },
            ]}
          >
            {feedbackState === 'wrong'
              ? 'WRONG — TRY THIS ONE'
              : feedbackState === 'correct'
              ? 'CORRECT · ADVANCING'
              : isLastProblem
              ? 'FINAL EQUATION'
              : 'SOLVE TO DISMISS'}
          </Text>
          <Text style={[styles.indexReadout, { color: palette.textMuted }]}>
            EQ-{String(Math.min(currentIndex + 1, totalCount)).padStart(2, '0')}
          </Text>
        </View>

        <View style={styles.problemDisplay}>
          <Text style={[styles.problemText, { color: palette.text }]}>
            {currentProblem?.question || '—'}
          </Text>
          <Text style={[styles.equalsText, { color: activeColor }]}>=</Text>
        </View>

        {/* Calibration Hairline Rule */}
        <View style={styles.calibrationRow}>
          <View style={[styles.calibrationLine, { backgroundColor: palette.divider }]} />
          {[0, 1, 2, 3, 4].map((tick) => (
            <View
              key={tick}
              style={[
                styles.calibrationTick,
                {
                  backgroundColor: tick === 2 ? activeColor : palette.divider,
                  height: tick === 2 ? 7 : 4,
                },
              ]}
            />
          ))}
          <View style={[styles.calibrationLine, { backgroundColor: palette.divider }]} />
        </View>

        {/* Recessed Answer Display Well */}
        <View
          style={[
            styles.answerWell,
            {
              backgroundColor: palette.surfaceSunken,
              borderColor: inputValue
                ? withAlpha(activeColor, 0.7)
                : palette.border,
            },
          ]}
        >
          <Text style={[styles.answerWellLabel, { color: palette.textMuted }]}>
            ANS
          </Text>
          <View style={styles.answerValueRow}>
            <Text
              style={[
                styles.inputText,
                { color: inputValue ? palette.text : palette.textMuted },
              ]}
              numberOfLines={1}
            >
              {inputValue || '?'}
            </Text>
            <Animated.View
              style={[
                styles.cursor,
                { backgroundColor: activeColor, opacity: cursorAnim },
              ]}
            />
          </View>
        </View>
      </Animated.View>

      {/* Tactile Rectangular Hardware Keypad */}
      <View style={styles.keypad}>
        {KEYPAD_ROWS.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.keypadRow}>
            {row.map((key) => {
              const isClear = key === 'C';
              const isBack = key === '⌫';
              const isAction = isClear || isBack;
              const keyId = isClear ? 'clear' : isBack ? 'backspace' : key;
              const keyLabel = isClear ? 'Clear' : isBack ? 'Backspace' : key;

              const keyBg = isClear
                ? withAlpha(palette.warning, palette.isLight ? 0.14 : 0.16)
                : isBack
                ? withAlpha(palette.danger, palette.isLight ? 0.12 : 0.15)
                : palette.cardElevated;
              const keyBorder = isClear
                ? withAlpha(palette.warning, 0.45)
                : isBack
                ? withAlpha(palette.danger, 0.45)
                : palette.border;
              const keyBottom = isClear
                ? withAlpha(palette.warning, 0.65)
                : isBack
                ? withAlpha(palette.danger, 0.65)
                : palette.keyEdge;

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
                      height: keyHeight,
                      backgroundColor: keyBg,
                      borderColor: pressed ? palette.accent : keyBorder,
                      borderBottomColor: pressed ? palette.accent : keyBottom,
                      borderBottomWidth: pressed ? 1 : 2.5,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                  android_ripple={{ color: withAlpha(palette.accent, 0.22) }}
                >
                  {isBack ? (
                    <Ionicons
                      name="backspace-outline"
                      size={23}
                      color={palette.danger}
                    />
                  ) : (
                    <Text
                      style={[
                        styles.keyText,
                        {
                          color: isClear ? palette.warning : palette.text,
                          fontSize: isAction ? 21 : 26,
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

      {/* Bold Gradient Submit Key */}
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
            borderColor: showSuccess
              ? palette.success
              : withAlpha(palette.accent, canSubmit ? 0.65 : 0.25),
            opacity: !canSubmit ? 0.42 : 1,
            transform: [{ scale: pressed && canSubmit ? 0.97 : 1 }],
          },
        ]}
      >
        <LinearGradient
          colors={
            showSuccess
              ? [palette.success, palette.success]
              : [palette.accent, palette.accentGradEnd]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.submitGrad}
        >
          <Text style={[styles.submitBtnText, { color: palette.textOnAccent }]}>
            {isLastProblem ? 'Unlock & Dismiss' : 'Check Answer'}
          </Text>
          <Ionicons
            name={isLastProblem ? 'checkmark-circle-outline' : 'arrow-forward'}
            size={18}
            color={palette.textOnAccent}
          />
        </LinearGradient>
      </Pressable>

      {/* Success Overlay */}
      {showSuccess && (
        <View
          style={[
            styles.successOverlay,
            {
              backgroundColor: palette.isLight
                ? 'rgba(243,240,234,0.96)'
                : 'rgba(9,9,12,0.95)',
              borderColor: withAlpha(palette.success, 0.5),
            },
          ]}
          accessibilityRole="alert"
        >
          <View style={[styles.topAccentBar, { backgroundColor: palette.success }]} />
          <Animated.View
            style={[
              styles.successBadge,
              {
                backgroundColor: withAlpha(palette.success, palette.isLight ? 0.14 : 0.18),
                borderColor: palette.success,
                transform: [{ scale: successScale }],
              },
            ]}
          >
            <Ionicons name="checkmark-sharp" size={44} color={palette.success} />
          </Animated.View>
          <Text style={[styles.successEyebrow, { color: palette.success }]}>
            MISSION COMPLETE
          </Text>
          <Text style={[styles.successTitle, { color: palette.text }]}>
            Brain Online!
          </Text>
          <Text style={[styles.successSub, { color: palette.textSecondary }]}>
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
    justifyContent: 'center',
    gap: 11,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ledDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  modeChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  progressText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.1,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 4,
  },
  stepSegment: {
    height: 5,
    borderRadius: 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  readoutPanel: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingTop: 15,
    paddingBottom: 14,
    paddingHorizontal: 16,
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  topAccentBar: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  readoutMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  indexReadout: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  problemDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 2,
  },
  problemText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 44,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  equalsText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 32,
  },
  calibrationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  calibrationLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  calibrationTick: {
    width: 1.5,
    borderRadius: 1,
  },
  answerWell: {
    width: '100%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  answerWellLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  answerValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  inputText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 32,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.6,
  },
  cursor: {
    width: 2.5,
    height: 26,
    borderRadius: 1,
  },
  keypad: {
    gap: 8,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  key: {
    flex: 1,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontVariant: ['tabular-nums'],
  },
  submitBtnWrap: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginTop: 2,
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
    fontSize: 14.5,
    letterSpacing: 0.6,
  },
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    gap: 8,
    overflow: 'hidden',
    paddingHorizontal: 24,
  },
  successBadge: {
    width: 82,
    height: 82,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  successEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.6,
  },
  successTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 24,
    letterSpacing: -0.6,
  },
  successSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
});
