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
import { generateMemorySequence, MEMORY_COLORS } from '../../constants/challenges';
import { isLightSurface, withAlpha } from '../LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const PHASES = {
  SHOWING: 'showing',
  INPUT: 'input',
  SUCCESS: 'success',
};

function resolvePalette(theme) {
  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.card || theme?.bg);
  const accent = theme?.accent || '#FF5A1F';
  return {
    isLight,
    accent,
    accentSoft: theme?.accentSoft || withAlpha(accent, isLight ? 0.1 : 0.15),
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
    danger: theme?.danger || '#EF4444',
  };
}

export default function MemoryChallenge({
  difficulty = 'Medium',
  onComplete,
  theme,
  onTick,
}) {
  const palette = resolvePalette(theme);

  const [phase, setPhase] = useState(PHASES.SHOWING);
  const [sequence, setSequence] = useState([]);
  const [colorCount, setColorCount] = useState(4);
  const [showingIndex, setShowingIndex] = useState(-1);
  const [currentStep, setCurrentStep] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [mistakeBanner, setMistakeBanner] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0.6)).current;
  const playbackTimersRef = useRef([]);
  const completeTimerRef = useRef(null);
  const mistakeTimerRef = useRef(null);

  const clearPlaybackTimers = useCallback(() => {
    playbackTimersRef.current.forEach((id) => clearTimeout(id));
    playbackTimersRef.current = [];
  }, []);

  const startRound = useCallback(
    (diff) => {
      clearPlaybackTimers();
      if (completeTimerRef.current) {
        clearTimeout(completeTimerRef.current);
        completeTimerRef.current = null;
      }

      const { sequence: newSeq = [], config = {} } = generateMemorySequence(diff) || {};
      const displayTime = Math.max(380, config.displayTime || 750);

      setSequence(newSeq);
      setColorCount(config.colors || 4);
      setCurrentStep(0);
      setShowSuccess(false);
      setPhase(PHASES.SHOWING);
      setShowingIndex(-1);

      newSeq.forEach((_, idx) => {
        const startAt = 400 + idx * displayTime;
        const onTimer = setTimeout(() => {
          setShowingIndex(idx);
          onTick?.();
        }, startAt);
        const offTimer = setTimeout(() => {
          setShowingIndex(-1);
        }, startAt + Math.max(240, displayTime - 130));
        playbackTimersRef.current.push(onTimer, offTimer);
      });

      const endTimerId = setTimeout(() => {
        setShowingIndex(-1);
        setPhase(PHASES.INPUT);
      }, 400 + newSeq.length * displayTime + 260);
      playbackTimersRef.current.push(endTimerId);
    },
    [clearPlaybackTimers, onTick]
  );

  useEffect(() => {
    startRound(difficulty);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
      clearPlaybackTimers();
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
      if (mistakeTimerRef.current) clearTimeout(mistakeTimerRef.current);
    };
  }, [difficulty, startRound, clearPlaybackTimers, pulseAnim]);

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

  const handleColorPress = (colorId) => {
    if (phase !== PHASES.INPUT || showSuccess) return;
    onTick?.();

    const expectedColor = sequence[currentStep];
    if (colorId === expectedColor) {
      if (currentStep === sequence.length - 1) {
        setPhase(PHASES.SUCCESS);
        setShowSuccess(true);
        Animated.spring(successScale, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
        completeTimerRef.current = setTimeout(() => {
          onComplete?.();
        }, 580);
      } else {
        setCurrentStep((prev) => prev + 1);
      }
    } else {
      triggerShake();
      setMistakeBanner(true);
      if (mistakeTimerRef.current) clearTimeout(mistakeTimerRef.current);
      mistakeTimerRef.current = setTimeout(() => setMistakeBanner(false), 1100);
      startRound(difficulty);
    }
  };

  const getColorById = (id) =>
    MEMORY_COLORS.find((c) => c.id === id) || MEMORY_COLORS[0];

  const totalSteps = Math.max(1, sequence.length);
  const activePlaybackColorId =
    phase === PHASES.SHOWING && showingIndex >= 0 ? sequence[showingIndex] : null;
  const compactCells = sequence.length > 6;

  const statusColor = mistakeBanner
    ? palette.danger
    : phase === PHASES.INPUT || phase === PHASES.SUCCESS
    ? palette.success
    : palette.accent;

  const statusLabel = mistakeBanner
    ? 'WRONG TILE · NEW PATTERN'
    : phase === PHASES.SHOWING
    ? 'WATCH THE PATTERN'
    : phase === PHASES.INPUT
    ? 'YOUR TURN — REPEAT IT'
    : 'PERFECT SEQUENCE!';

  const scoreReadout =
    phase === PHASES.INPUT
      ? `${Math.min(currentStep + 1, totalSteps)} / ${totalSteps}`
      : phase === PHASES.SUCCESS
      ? `${totalSteps} / ${totalSteps}`
      : `${sequence.length} STEPS`;

  return (
    <View style={styles.container}>
      {/* Telemetry Header */}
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
          <View style={[styles.ledDot, { backgroundColor: statusColor }]} />
          <Ionicons name="grid-outline" size={12} color={palette.accent} />
          <Text style={[styles.modeChipText, { color: palette.accent }]}>
            SEQ · {String(difficulty).toUpperCase()}
          </Text>
        </View>
        <View
          style={[
            styles.scoreChip,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
            },
          ]}
        >
          <Text style={[styles.scoreLabel, { color: palette.textMuted }]}>STEP</Text>
          <Text style={[styles.scoreValue, { color: palette.text }]}>
            {scoreReadout}
          </Text>
        </View>
      </View>

      {/* Sequencer Readout Board */}
      <View
        style={[
          styles.sequencePanel,
          {
            backgroundColor: palette.cardBg,
            borderColor: mistakeBanner ? withAlpha(palette.danger, 0.6) : palette.border,
          },
        ]}
      >
        <View style={[styles.topAccentBar, { backgroundColor: statusColor }]} />

        <View style={styles.statusRow}>
          <View style={styles.statusLeft}>
            <Animated.View
              style={[
                styles.statusLed,
                {
                  backgroundColor: statusColor,
                  opacity: pulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.38, 1],
                  }),
                },
              ]}
            />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {statusLabel}
            </Text>
          </View>
          <Text style={[styles.modeTag, { color: palette.textMuted }]}>
            {colorCount} CH
          </Text>
        </View>

        <View style={[styles.panelDivider, { backgroundColor: palette.divider }]} />

        <Animated.View
          style={[
            styles.sequenceWell,
            {
              backgroundColor: palette.surfaceSunken,
              borderColor: palette.border,
              transform: [{ translateX: shakeAnim }],
            },
          ]}
        >
          {sequence.map((colorId, idx) => {
            const colorDef = getColorById(colorId);
            const isPlaying = phase === PHASES.SHOWING && idx === showingIndex;
            const isRevealed = phase === PHASES.SHOWING && idx <= showingIndex;
            const isCurrent = phase === PHASES.INPUT && idx === currentStep;
            const isCompleted = phase === PHASES.INPUT && idx < currentStep;

            let bgColor = palette.cardBg;
            let borderColor = palette.border;
            let borderWidth = 1;

            if (isPlaying) {
              bgColor = colorDef.color;
              borderColor = '#FFFFFF';
              borderWidth = 1.5;
            } else if (isRevealed) {
              bgColor = withAlpha(colorDef.color, palette.isLight ? 0.25 : 0.35);
              borderColor = colorDef.color;
            } else if (phase === PHASES.INPUT) {
              if (isCompleted) {
                bgColor = colorDef.color;
                borderColor = colorDef.color;
              } else if (isCurrent) {
                bgColor = withAlpha(palette.accent, palette.isLight ? 0.14 : 0.18);
                borderColor = palette.accent;
                borderWidth = 1.5;
              }
            } else if (phase === PHASES.SUCCESS) {
              bgColor = colorDef.color;
              borderColor = palette.success;
            }

            return (
              <View
                key={`${idx}-${colorId}`}
                style={[
                  styles.sequenceCell,
                  compactCells && styles.sequenceCellCompact,
                  {
                    backgroundColor: bgColor,
                    borderColor,
                    borderWidth,
                    transform: [{ scale: isPlaying ? 1.08 : 1 }],
                  },
                ]}
              >
                {isCompleted || phase === PHASES.SUCCESS ? (
                  <Ionicons
                    name="checkmark-sharp"
                    size={compactCells ? 13 : 16}
                    color="#FFFFFF"
                  />
                ) : isCurrent ? (
                  <Text style={[styles.stepNumText, { color: palette.accent }]}>
                    {String(idx + 1).padStart(2, '0')}
                  </Text>
                ) : (
                  <Text
                    style={[
                      styles.stepNumMuted,
                      {
                        color: isPlaying ? '#FFFFFF' : palette.textMuted,
                      },
                    ]}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </Text>
                )}
              </View>
            );
          })}
        </Animated.View>
      </View>

      {/* Precision LED Matrix Grid */}
      <View style={styles.colorGrid}>
        {MEMORY_COLORS.slice(0, colorCount).map((colorDef, index) => {
          const isLit = activePlaybackColorId === colorDef.id;
          const isDisabled = phase !== PHASES.INPUT;

          return (
            <Pressable
              key={colorDef.id}
              onPress={() => handleColorPress(colorDef.id)}
              disabled={isDisabled}
              testID={`memory-color-${colorDef.id}`}
              accessibilityRole="button"
              accessibilityLabel={colorDef.name || colorDef.id}
              accessibilityState={{ disabled: isDisabled }}
              style={({ pressed }) => [
                styles.colorPad,
                {
                  backgroundColor: isLit
                    ? colorDef.color
                    : palette.cardElevated,
                  borderColor: isLit
                    ? '#FFFFFF'
                    : pressed
                    ? colorDef.color
                    : withAlpha(colorDef.color, palette.isLight ? 0.42 : 0.55),
                  borderBottomColor: isLit
                    ? colorDef.color
                    : pressed
                    ? colorDef.color
                    : withAlpha(colorDef.color, palette.isLight ? 0.65 : 0.8),
                  borderBottomWidth: pressed ? 1.5 : 3,
                  opacity: isDisabled && !isLit ? 0.62 : 1,
                  transform: [{ scale: isLit ? 1.02 : pressed ? 0.96 : 1 }],
                },
              ]}
              android_ripple={{ color: withAlpha(colorDef.color, 0.35) }}
            >
              {/* Subtle top LED edge bar inside pad */}
              <View
                style={[
                  styles.padTopHeader,
                ]}
              >
                <Text
                  style={[
                    styles.padChannel,
                    { color: isLit ? 'rgba(255,255,255,0.85)' : palette.textMuted },
                  ]}
                >
                  {String(index + 1).padStart(2, '0')}
                </Text>
                <View
                  style={[
                    styles.ledBar,
                    {
                      backgroundColor: isLit ? '#FFFFFF' : colorDef.color,
                      opacity: isLit ? 1 : 0.72,
                    },
                  ]}
                />
              </View>

              {/* Bottom Pad Identity */}
              <View style={styles.padBottomRow}>
                <View
                  style={[
                    styles.padIndicatorDot,
                    {
                      backgroundColor: isLit
                        ? '#FFFFFF'
                        : withAlpha(colorDef.color, palette.isLight ? 0.22 : 0.26),
                      borderColor: isLit ? '#FFFFFF' : colorDef.color,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.colorName,
                    { color: isLit ? '#FFFFFF' : palette.text },
                  ]}
                >
                  {colorDef.name}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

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
            SEQUENCE VERIFIED
          </Text>
          <Text style={[styles.successTitle, { color: palette.text }]}>
            Sharp Memory!
          </Text>
          <Text style={[styles.successSub, { color: palette.textSecondary }]}>
            Sequence mastered · Alarm dismissed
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
    gap: 14,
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
  scoreChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  scoreLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.1,
  },
  scoreValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  sequencePanel: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    paddingBottom: 14,
    paddingHorizontal: 14,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  topAccentBar: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  statusLed: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  statusText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
  modeTag: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  panelDivider: {
    height: StyleSheet.hairlineWidth,
  },
  sequenceWell: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  sequenceCell: {
    width: 38,
    height: 36,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sequenceCellCompact: {
    width: 30,
    height: 30,
    borderRadius: 5,
  },
  stepNumText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  stepNumMuted: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  colorPad: {
    width: '48%',
    height: 92,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 13,
    paddingVertical: 12,
    justifyContent: 'space-between',
  },
  padTopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  padChannel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  ledBar: {
    width: 22,
    height: 6,
    borderRadius: 3,
  },
  padBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  padIndicatorDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
    borderWidth: StyleSheet.hairlineWidth,
  },
  colorName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    letterSpacing: -0.2,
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
