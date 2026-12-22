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

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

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

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const playbackTimersRef = useRef([]);
  const completeTimerRef = useRef(null);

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
      const displayTime = Math.max(350, config.displayTime || 750);

      setSequence(newSeq);
      setColorCount(config.colors || 4);
      setCurrentStep(0);
      setShowSuccess(false);
      setPhase(PHASES.SHOWING);
      setShowingIndex(-1);

      // Step through each color in the sequence one by one (with a brief off-gap so
      // consecutive identical colors flash distinctly)
      newSeq.forEach((_, idx) => {
        const startAt = 350 + idx * displayTime;
        const onTimer = setTimeout(() => {
          setShowingIndex(idx);
        }, startAt);
        const offTimer = setTimeout(() => {
          setShowingIndex(-1);
        }, startAt + Math.max(220, displayTime - 130));
        playbackTimersRef.current.push(onTimer, offTimer);
      });

      // Transition to input phase after the final color finishes displaying
      const endTimerId = setTimeout(() => {
        setShowingIndex(-1);
        setPhase(PHASES.INPUT);
      }, 350 + newSeq.length * displayTime + 250);
      playbackTimersRef.current.push(endTimerId);
    },
    [clearPlaybackTimers]
  );

  useEffect(() => {
    startRound(difficulty);
    return () => {
      clearPlaybackTimers();
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, [difficulty, startRound, clearPlaybackTimers]);

  const triggerShake = useCallback(() => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 12,
        duration: 45,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(shakeAnim, {
        toValue: -12,
        duration: 45,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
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
        toValue: 0,
        duration: 45,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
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
        completeTimerRef.current = setTimeout(() => {
          onComplete?.();
        }, 550);
      } else {
        setCurrentStep((prev) => prev + 1);
      }
    } else {
      triggerShake();
      startRound(difficulty);
    }
  };

  const getColorById = (id) =>
    MEMORY_COLORS.find((c) => c.id === id) || MEMORY_COLORS[0];

  const totalSteps = Math.max(1, sequence.length);
  const progress =
    phase === PHASES.SUCCESS
      ? 1
      : phase === PHASES.INPUT
      ? currentStep / totalSteps
      : Math.max(0, (showingIndex + 1) / totalSteps);

  const activePlaybackColorId =
    phase === PHASES.SHOWING && showingIndex >= 0 ? sequence[showingIndex] : null;
  const compactDots = sequence.length > 5;

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressTrack, { backgroundColor: theme.cardBorder }]}>
          <View
            style={[
              styles.progressBar,
              {
                backgroundColor: phase === PHASES.SUCCESS ? theme.success : theme.accent,
                width: `${progress * 100}%`,
              },
            ]}
          />
        </View>
        <Text style={[styles.progressText, { color: theme.textSecondary }]}>
          {phase === PHASES.SHOWING
            ? 'Watch the pattern...'
            : phase === PHASES.INPUT
            ? `Step ${Math.min(currentStep + 1, totalSteps)} of ${totalSteps}`
            : 'Pattern complete!'}
        </Text>
      </View>

      {/* Sequence Display */}
      <View
        style={[
          styles.sequenceCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <Text
          style={[
            styles.phaseLabel,
            { color: phase === PHASES.SUCCESS ? theme.success : theme.textMuted },
          ]}
        >
          {phase === PHASES.SHOWING
            ? 'Memorize this sequence'
            : phase === PHASES.INPUT
            ? 'Tap the colors in order'
            : 'Perfect! Well done!'}
        </Text>

        <Animated.View
          style={[styles.sequenceRow, { transform: [{ translateX: shakeAnim }] }]}
        >
          {sequence.map((colorId, idx) => {
            const colorDef = getColorById(colorId);
            const isPlaying = phase === PHASES.SHOWING && idx === showingIndex;
            const isRevealed = phase === PHASES.SHOWING && idx <= showingIndex;
            const isCurrent = phase === PHASES.INPUT && idx === currentStep;
            const isCompleted = phase === PHASES.INPUT && idx < currentStep;

            let bgColor = 'transparent';
            let borderColor = theme.cardBorder;
            let borderWidth = StyleSheet.hairlineWidth * 2;
            let showGlow = false;

            if (isRevealed) {
              bgColor = isPlaying ? colorDef.color : `${colorDef.color}55`;
              borderColor = colorDef.color;
              showGlow = isPlaying;
            } else if (phase === PHASES.INPUT) {
              if (isCompleted) {
                bgColor = `${colorDef.color}AA`;
                borderColor = colorDef.color;
                showGlow = true;
              } else if (isCurrent) {
                borderColor = theme.accent;
                borderWidth = 2.5;
              }
            } else if (phase === PHASES.SUCCESS) {
              bgColor = colorDef.color;
              borderColor = colorDef.color;
              showGlow = true;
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
                    transform: [{ scale: isPlaying || isCurrent ? 1.12 : 1 }],
                  },
                ]}
              >
                {showGlow && (
                  <View
                    style={[styles.dotGlow, compactDots && styles.dotGlowCompact]}
                  />
                )}
              </View>
            );
          })}
        </Animated.View>
      </View>

      {/* Color Pad (kept mounted to prevent layout jump) */}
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
                styles.colorBtn,
                {
                  backgroundColor: isLit
                    ? `${colorDef.color}40`
                    : `${colorDef.color}1C`,
                  borderColor: isLit ? colorDef.color : `${colorDef.color}66`,
                  opacity: isDisabled ? (isLit ? 1 : 0.45) : pressed ? 0.7 : 1,
                  transform: [{ scale: isLit || pressed ? 1.04 : 1 }],
                },
              ]}
              android_ripple={{ color: `${colorDef.color}44` }}
            >
              <View
                style={[styles.colorCircle, { backgroundColor: colorDef.color }]}
              />
            </Pressable>
          );
        })}
      </View>

      {/* Success Overlay */}
      {showSuccess && (
        <View
          style={[styles.successOverlay, { backgroundColor: `${theme.bg}F2` }]}
          accessibilityRole="alert"
        >
          <Ionicons name="checkmark-circle" size={76} color={theme.success} />
          <Text style={[styles.successText, { color: theme.text }]}>
            Sequence mastered! Alarm dismissed.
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
    marginBottom: 22,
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
    fontSize: 12.5,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  sequenceCard: {
    borderRadius: 18,
    paddingVertical: 22,
    paddingHorizontal: 18,
    marginBottom: 24,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  phaseLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    marginBottom: 18,
    textAlign: 'center',
  },
  sequenceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  sequenceDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sequenceDotCompact: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  dotGlow: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  dotGlowCompact: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
  },
  colorBtn: {
    width: 76,
    height: 76,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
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