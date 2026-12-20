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
import Svg, { Circle } from 'react-native-svg';
import { getShakeConfig, SHAKE_DIFFICULTY } from '../../constants/challenges';

let Accelerometer = null;
try {
  Accelerometer = require('expo-sensors').Accelerometer;
} catch {
  Accelerometer = null;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const RING_SIZE = 196;
const RING_STROKE = 11;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function ShakeChallenge({
  difficulty = 'Medium',
  onComplete,
  theme,
  onTick,
}) {
  const [progress, setProgress] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [sensorAvailable, setSensorAvailable] = useState(
    Platform.OS !== 'web' && Boolean(Accelerometer)
  );

  const configRef = useRef(getShakeConfig(difficulty) || SHAKE_DIFFICULTY.Medium);
  const subscriptionRef = useRef(null);
  const lastShakeRef = useRef(0);
  const shakeCountRef = useRef(0);
  const completedRef = useRef(false);
  const shakingTimeoutRef = useRef(null);
  const completeTimerRef = useRef(null);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;

  const triggerShakeAnim = useCallback(() => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 35,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 35,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 35,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [shakeAnim]);

  const registerShake = useCallback(() => {
    if (completedRef.current) return;

    onTick?.();
    shakeCountRef.current += 1;
    const next = shakeCountRef.current;
    setShakeCount(next);
    setIsShaking(true);

    if (shakingTimeoutRef.current) clearTimeout(shakingTimeoutRef.current);
    shakingTimeoutRef.current = setTimeout(() => setIsShaking(false), 180);

    const targetShakes = Math.max(
      1,
      Math.ceil((configRef.current?.duration || 5000) / 200)
    );
    const newProgress = Math.min(1, next / targetShakes);
    setProgress(newProgress);

    if (newProgress >= 1) {
      completedRef.current = true;
      setShowSuccess(true);
      completeTimerRef.current = setTimeout(() => {
        onComplete?.();
      }, 500);
    }
  }, [onComplete, onTick]);

  const handleAccelerometer = useCallback(
    ({ x = 0, y = 0, z = 0 }) => {
      if (completedRef.current) return;

      const now = Date.now();
      if (now - lastShakeRef.current < 180) return;

      // expo-sensors reports acceleration in Gs (~1.0g at rest)
      const magnitudeG = Math.sqrt(x * x + y * y + z * z);
      const linearG = Math.abs(magnitudeG - 1);

      const rawThreshold = configRef.current?.threshold ?? 1.2;
      const shakeValue = rawThreshold > 4 ? linearG * 9.81 : linearG;

      if (shakeValue > rawThreshold) {
        lastShakeRef.current = now;
        triggerShakeAnim();
        registerShake();
      }
    },
    [registerShake, triggerShakeAnim]
  );

  useEffect(() => {
    configRef.current = getShakeConfig(difficulty) || SHAKE_DIFFICULTY.Medium;
    shakeCountRef.current = 0;
    completedRef.current = false;
    setProgress(0);
    setShakeCount(0);
    setIsShaking(false);
    setShowSuccess(false);

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();

    let active = true;
    const startSensor = async () => {
      if (Platform.OS === 'web' || !Accelerometer) {
        setSensorAvailable(false);
        return;
      }
      try {
        const available = Accelerometer.isAvailableAsync
          ? await Accelerometer.isAvailableAsync()
          : true;
        if (!active) return;
        setSensorAvailable(available);
        if (!available) return;

        Accelerometer.setUpdateInterval(100);
        subscriptionRef.current = Accelerometer.addListener(handleAccelerometer);
      } catch {
        if (active) setSensorAvailable(false);
      }
    };

    startSensor();

    return () => {
      active = false;
      loop.stop();
      subscriptionRef.current?.remove?.();
      subscriptionRef.current = null;
      if (shakingTimeoutRef.current) clearTimeout(shakingTimeoutRef.current);
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, [difficulty, handleAccelerometer, pulseAnim]);

  const handleManualShake = () => {
    triggerShakeAnim();
    registerShake();
  };

  const { duration = 5000 } = configRef.current || SHAKE_DIFFICULTY.Medium;
  const intensityLabel =
    difficulty === 'Light'
      ? 'Gentle'
      : difficulty === 'Medium'
      ? 'Moderate'
      : 'Vigorous';
  const estimatedShakes = Math.max(1, Math.ceil(duration / 200));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* SVG Progress Ring */}
      <View style={styles.progressRingContainer}>
        <Animated.View
          style={[styles.progressRing, { transform: [{ translateX: shakeAnim }] }]}
        >
          <Svg width={RING_SIZE} height={RING_SIZE}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              stroke={theme.cardBorder}
              strokeWidth={RING_STROKE}
              fill="none"
            />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              stroke={showSuccess ? theme.success : theme.accent}
              strokeWidth={RING_STROKE}
              strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="none"
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
            />
          </Svg>

          <View style={styles.ringCenter}>
            <Text style={[styles.progressNumber, { color: theme.text }]}>
              {Math.round(progress * 100)}%
            </Text>
            <Text style={[styles.shakeCount, { color: theme.textSecondary }]}>
              {shakeCount} / ~{estimatedShakes} shakes
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* Instructions Card */}
      <View
        style={[
          styles.instructionsCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <Animated.View
          style={[
            styles.iconWrapper,
            {
              backgroundColor: `${theme.accent}1A`,
              transform: [
                {
                  scale: pulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.08],
                  }),
                },
              ],
            },
          ]}
        >
          <Ionicons
            name={isShaking ? 'flash' : 'phone-portrait-outline'}
            size={30}
            color={theme.accent}
          />
        </Animated.View>
        <Text style={[styles.instructionTitle, { color: theme.text }]}>
          Shake to Wake Up
        </Text>
        <Text style={[styles.instructionSub, { color: theme.textSecondary }]}>
          {intensityLabel} shaking for ~{Math.ceil(duration / 1000)} seconds
        </Text>
        <Text style={[styles.instructionHint, { color: theme.textMuted }]}>
          Hold phone firmly and shake side to side
        </Text>
      </View>

      {/* Linear Progress Feedback */}
      <View
        style={[
          styles.feedbackContainer,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <View
          style={[
            styles.feedbackBar,
            {
              backgroundColor: showSuccess ? theme.success : theme.accent,
              width: `${progress * 100}%`,
            },
          ]}
        />
      </View>

      {/* Fallback button for Web / devices without accelerometer */}
      {!sensorAvailable && (
        <Pressable
          onPress={handleManualShake}
          accessibilityRole="button"
          accessibilityLabel="Simulate shake"
          style={({ pressed }) => [
            styles.manualBtn,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Ionicons name="hand-left-outline" size={18} color={theme.accent} />
          <Text style={[styles.manualBtnText, { color: theme.text }]}>
            Tap to Simulate Shake
          </Text>
        </Pressable>
      )}

      {/* Success Overlay */}
      {showSuccess && (
        <View
          style={[styles.successOverlay, { backgroundColor: `${theme.bg}F2` }]}
          accessibilityRole="alert"
        >
          <Ionicons name="checkmark-circle" size={76} color={theme.success} />
          <Text style={[styles.successText, { color: theme.text }]}>
            Shake complete! Alarm dismissed.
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
    gap: 20,
  },
  progressRingContainer: {
    alignItems: 'center',
  },
  progressRing: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  progressNumber: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 40,
    fontVariant: ['tabular-nums'],
  },
  shakeCount: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  instructionsCard: {
    borderRadius: 18,
    paddingVertical: 22,
    paddingHorizontal: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: 8,
  },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  instructionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
    textAlign: 'center',
  },
  instructionSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    textAlign: 'center',
  },
  instructionHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.8,
  },
  feedbackContainer: {
    height: 10,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  feedbackBar: {
    height: '100%',
    borderRadius: 5,
  },
  manualBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    paddingVertical: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  manualBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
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