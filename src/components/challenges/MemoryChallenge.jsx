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
import { generateMemorySequence, MEMORY_COLORS } from '../../constants/challenges';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const MEMORY_ACCENT = '#8B5CF6';

const PHASES = {
  SHOWING: 'showing',
  INPUT: 'input',
  SUCCESS: 'success',
};

export default function MemoryChallenge({
  difficulty = 'Medium',
  onComplete,
  theme,
  onTick,
}) {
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
  const compactDots = sequence.length > 6;

  const statusColor = mistakeBanner
    ? theme.danger || '#EF4444'
    : phase === PHASES.INPUT
    ? theme.success || '#10B981'
    : phase === PHASES.SUCCESS
    ? theme.success || '#10B981'
    : MEMORY_ACCENT;

  const statusLabel = mistakeBanner
    ? 'WRONG TILE · NEW PATTERN'
    : phase === PHASES.SHOWING
    ? 'WATCH THE PATTERN'
    : phase === PHASES.INPUT
    ? 'YOUR TURN — REPEAT IT'
    : 'PERFECT SEQUENCE!';

  return (
    <View style={styles.container}>
      {/* Top Mission Header */}
      <View style={styles.topBar}>
        <View
          style={[
            styles.missionBadge,
            { backgroundColor: `${MEMORY_ACCENT}26`, borderColor: `${MEMORY_ACCENT}55` },
          ]}
        >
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
          <Ionicons name="grid" size={13} color={MEMORY_ACCENT} />
          <Text style={[styles.missionBadgeText, { color: MEMORY_ACCENT }]}>
            MEMORY · {String(difficulty).toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.progressText, { color: theme.textSecondary }]}>
          {phase === PHASES.INPUT
            ? `${Math.min(currentStep + 1, totalSteps)} / ${totalSteps}`
            : phase === PHASES.SUCCESS
            ? `${totalSteps} / ${totalSteps}`
            : `${sequence.length} tiles`}
        </Text>
      </View>

      {/* Sequence Board */}
      <View
        style={[
          styles.sequenceCard,
          { backgroundColor: 'rgba(18,24,40,0.72)', borderColor: `${statusColor}5C` },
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
          colors={[`${statusColor}28`, `${MEMORY_ACCENT}10`, 'transparent']}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
        />
        <View pointerEvents="none" style={styles.cardInnerBevel} />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(255,255,255,0.54)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.cardSpecularTop}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', `${statusColor}55`, 'transparent']}
          start={{ x: 0.05, y: 0.5 }}
          end={{ x: 0.95, y: 0.5 }}
          style={styles.cardSpecularBottom}
        />

        <View
          style={[
            styles.statusPill,
            { backgroundColor: `${statusColor}22`, borderColor: `${statusColor}58` },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(255,255,255,0.40)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.pillSpecularTop}
          />
          <Animated.View
            style={[
              styles.statusDot,
              {
                backgroundColor: statusColor,
                opacity: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
              },
            ]}
          />
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>

        <Animated.View
          style={[styles.sequenceRow, { transform: [{ translateX: shakeAnim }] }]}
        >
          {sequence.map((colorId, idx) => {
            const colorDef = getColorById(colorId);
            const isPlaying = phase === PHASES.SHOWING && idx === showingIndex;
            const isRevealed = phase === PHASES.SHOWING && idx <= showingIndex;
            const isCurrent = phase === PHASES.INPUT && idx === currentStep;
            const isCompleted = phase === PHASES.INPUT && idx < currentStep;

            let bgColor = 'rgba(255,255,255,0.05)';
            let borderColor = theme.cardBorder;
            let borderWidth = 1.5;

            if (isPlaying) {
              bgColor = colorDef.color;
              borderColor = '#FFFFFF';
              borderWidth = 2.5;
            } else if (isRevealed) {
              bgColor = `${colorDef.color}66`;
              borderColor = colorDef.color;
            } else if (phase === PHASES.INPUT) {
              if (isCompleted) {
                bgColor = colorDef.color;
                borderColor = colorDef.color;
              } else if (isCurrent) {
                bgColor = 'rgba(255,255,255,0.09)';
                borderColor = theme.accent;
                borderWidth = 2.5;
              }
            } else if (phase === PHASES.SUCCESS) {
              bgColor = colorDef.color;
              borderColor = '#FFFFFF';
            }

            return (
              <View
                key={`${idx}-${colorId}`}
                style={[
                  styles.sequenceDot,
                  compactDots && styles.sequenceDotCompact,
                  {
                    backgroundColor: bgColor,
                    borderColor,
                    borderWidth,
                    transform: [{ scale: isPlaying ? 1.2 : isCurrent ? 1.1 : 1 }],
                    shadowColor: isPlaying || isCompleted ? colorDef.color : 'transparent',
                    shadowOpacity: isPlaying ? 0.9 : 0.4,
                    shadowRadius: isPlaying ? 12 : 4,
                    shadowOffset: { width: 0, height: 0 },
                  },
                ]}
              >
                {isCompleted || phase === PHASES.SUCCESS ? (
                  <Ionicons name="checkmark" size={compactDots ? 14 : 18} color="#FFFFFF" />
                ) : isCurrent ? (
                  <Text style={styles.stepNumText}>{idx + 1}</Text>
                ) : null}
              </View>
            );
          })}
        </Animated.View>
      </View>

      {/* Large Arcade Color Pads */}
      <View style={styles.colorGrid}>
        {MEMORY_COLORS.slice(0, colorCount).map((colorDef) => {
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
                    : `${colorDef.color}28`,
                  borderColor: isLit
                    ? '#FFFFFF'
                    : pressed
                    ? colorDef.color
                    : `${colorDef.color}88`,
                  opacity: isDisabled && !isLit ? 0.55 : 1,
                  transform: [{ scale: isLit ? 1.04 : pressed ? 0.93 : 1 }],
                  shadowColor: colorDef.color,
                  shadowOpacity: isLit || pressed ? 0.75 : 0.2,
                  shadowRadius: isLit ? 18 : 6,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: isLit ? 10 : 3,
                },
              ]}
              android_ripple={{ color: `${colorDef.color}66` }}
            >
              <LinearGradient
                pointerEvents="none"
                colors={
                  isLit
                    ? ['rgba(255,255,255,0.48)', 'rgba(255,255,255,0.08)', 'transparent']
                    : [`${colorDef.color}42`, 'rgba(255,255,255,0.06)', 'transparent']
                }
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 0.9 }}
                style={StyleSheet.absoluteFill}
              />
              <View pointerEvents="none" style={styles.padInnerBevel} />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', isLit ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,0.42)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.padSpecularTop}
              />
              <View
                style={[
                  styles.colorOrb,
                  {
                    backgroundColor: isLit ? '#FFFFFF' : colorDef.color,
                  },
                ]}
              />
              <Text
                style={[
                  styles.colorName,
                  { color: isLit ? '#FFFFFF' : theme.text },
                ]}
              >
                {colorDef.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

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
          <Text style={styles.successTitle}>Sharp Memory!</Text>
          <Text style={styles.successSub}>Sequence mastered · Alarm dismissed</Text>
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
    gap: 16,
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
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  sequenceCard: {
    borderRadius: 24,
    borderWidth: 1.2,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 18,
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
  cardSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.2,
  },
  cardSpecularBottom: {
    position: 'absolute',
    bottom: 0,
    left: 28,
    right: 28,
    height: StyleSheet.hairlineWidth,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1,
  },
  sequenceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  sequenceDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sequenceDotCompact: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  stepNumText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  colorPad: {
    width: '48%',
    height: 82,
    borderRadius: 22,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  padInnerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  padSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  colorOrb: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  colorName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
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
    color: '#FFFFFF',
    marginTop: 4,
  },
  successSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.68)',
  },
});
