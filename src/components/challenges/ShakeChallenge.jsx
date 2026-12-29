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
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { getShakeConfig, SHAKE_DIFFICULTY } from '../../constants/challenges';

let Accelerometer = null;
try {
  Accelerometer = require('expo-sensors').Accelerometer;
} catch {
  Accelerometer = null;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const RING_SIZE = 216;
const RING_STROKE = 14;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const ENERGY_BARS = 14;
const SHAKE_ACCENT = '#F59E0B';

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
  const tiltAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0.6)).current;

  const triggerShakeAnim = useCallback(() => {
    shakeAnim.setValue(0);
    tiltAnim.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 12, duration: 35, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: -12, duration: 35, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: 6, duration: 30, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 30, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
      Animated.sequence([
        Animated.timing(tiltAnim, { toValue: 1, duration: 40, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(tiltAnim, { toValue: -1, duration: 40, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(tiltAnim, { toValue: 0, duration: 40, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    ]).start();
  }, [shakeAnim, tiltAnim]);

  const registerShake = useCallback(() => {
    if (completedRef.current) return;

    onTick?.();
    shakeCountRef.current += 1;
    const next = shakeCountRef.current;
    setShakeCount(next);
    setIsShaking(true);

    if (shakingTimeoutRef.current) clearTimeout(shakingTimeoutRef.current);
    shakingTimeoutRef.current = setTimeout(() => setIsShaking(false), 200);

    const targetShakes = Math.max(
      1,
      Math.ceil((configRef.current?.duration || 5000) / 200)
    );
    const newProgress = Math.min(1, next / targetShakes);
    setProgress(newProgress);

    if (newProgress >= 1) {
      completedRef.current = true;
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
    }
  }, [onComplete, onTick, successScale]);

  const handleAccelerometer = useCallback(
    ({ x = 0, y = 0, z = 0 }) => {
      if (completedRef.current) return;

      const now = Date.now();
      if (now - lastShakeRef.current < 180) return;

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
        Animated.timing(pulseAnim, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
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
  const estimatedShakes = Math.max(1, Math.ceil(duration / 200));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
  const litBars = Math.round(progress * ENERGY_BARS);
  const phoneRotate = tiltAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-18deg', '18deg'],
  });

  const energyStatus = showSuccess
    ? 'MAX POWER!'
    : progress >= 0.75
    ? 'ALMOST THERE!'
    : isShaking
    ? 'KEEP SHAKING!'
    : 'READY TO SHAKE';

  return (
    <View style={styles.container}>
      {/* Top Mission Header */}
      <View style={styles.topBar}>
        <View
          style={[
            styles.missionBadge,
            { backgroundColor: `${SHAKE_ACCENT}24`, borderColor: `${SHAKE_ACCENT}55` },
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
          <Ionicons name="flame" size={13} color={SHAKE_ACCENT} />
          <Text style={[styles.missionBadgeText, { color: SHAKE_ACCENT }]}>
            SHAKE · {String(difficulty).toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.progressMeta, { color: theme.textSecondary }]}>
          {shakeCount} / ~{estimatedShakes} shakes
        </Text>
      </View>

      {/* Kinetic Energy Ring */}
      <View style={styles.ringStage}>
        <Animated.View
          style={[
            styles.ambientGlow,
            {
              backgroundColor: showSuccess ? '#10B981' : isShaking ? '#EF4444' : SHAKE_ACCENT,
              opacity: pulseAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [isShaking ? 0.24 : 0.1, isShaking ? 0.36 : 0.18],
              }),
              transform: [
                {
                  scale: pulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.96, 1.08],
                  }),
                },
              ],
            },
          ]}
        />

        <Animated.View
          style={[styles.progressRing, { transform: [{ translateX: shakeAnim }] }]}
        >
          <View pointerEvents="none" style={styles.ringGlassDisc}>
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.03)', 'transparent']}
              start={{ x: 0.15, y: 0 }}
              end={{ x: 0.85, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
            />
          </View>
          <Svg width={RING_SIZE} height={RING_SIZE}>
            <Defs>
              <SvgGradient id="shakeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={showSuccess ? '#10B981' : '#FBBF24'} />
                <Stop offset="55%" stopColor={showSuccess ? '#06B6D4' : '#F97316'} />
                <Stop offset="100%" stopColor={showSuccess ? '#10B981' : '#EF4444'} />
              </SvgGradient>
            </Defs>
            {/* Outer subtle dashed track */}
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS + 10}
              stroke="rgba(245,158,11,0.18)"
              strokeWidth={1.5}
              strokeDasharray="4 8"
              fill="none"
            />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={RING_STROKE}
              fill="none"
            />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              stroke="url(#shakeGrad)"
              strokeWidth={RING_STROKE}
              strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="none"
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
            />
          </Svg>

          <View style={styles.ringCenter}>
            <Animated.View style={{ transform: [{ rotate: phoneRotate }] }}>
              <View
                style={[
                  styles.phoneBadge,
                  {
                    backgroundColor: isShaking ? 'rgba(239,68,68,0.22)' : 'rgba(245,158,11,0.18)',
                    borderColor: isShaking ? '#EF4444' : `${SHAKE_ACCENT}72`,
                  },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.24)', 'transparent']}
                  start={{ x: 0.1, y: 0 }}
                  end={{ x: 0.9, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: 15 }]}
                />
                <Ionicons
                  name={isShaking ? 'flash' : 'phone-portrait'}
                  size={22}
                  color={isShaking ? '#FB7185' : '#FBBF24'}
                />
              </View>
            </Animated.View>
            <Text style={[styles.progressNumber, { color: theme.text }]}>
              {Math.round(progress * 100)}%
            </Text>
            <Text style={[styles.energyTag, { color: isShaking ? '#FB7185' : SHAKE_ACCENT }]}>
              {energyStatus}
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* Segmented Neon Energy Meter */}
      <View
        style={[
          styles.meterCard,
          { backgroundColor: 'rgba(18,24,40,0.72)', borderColor: 'rgba(245,158,11,0.34)' },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.03)', 'transparent']}
          start={{ x: 0.08, y: 0 }}
          end={{ x: 0.92, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 20 }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(245,158,11,0.16)', 'transparent', 'rgba(239,68,68,0.10)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 20 }]}
        />
        <View pointerEvents="none" style={styles.cardInnerBevel} />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(255,255,255,0.48)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.cardSpecularTop}
        />
        <View style={styles.meterBars}>
          {Array.from({ length: ENERGY_BARS }).map((_, idx) => {
            const lit = idx < litBars;
            const ratio = idx / (ENERGY_BARS - 1);
            const barColor = showSuccess
              ? '#10B981'
              : ratio < 0.4
              ? '#FBBF24'
              : ratio < 0.75
              ? '#F97316'
              : '#EF4444';
            return (
              <View
                key={idx}
                style={[
                  styles.meterBar,
                  {
                    height: 10 + (idx % 3 === 0 ? 10 : idx % 2 === 0 ? 6 : 3),
                    backgroundColor: lit ? barColor : 'rgba(255,255,255,0.12)',
                    opacity: lit ? 1 : 0.72,
                  },
                ]}
              />
            );
          })}
        </View>
        <Text style={[styles.meterHint, { color: theme.textSecondary }]}>
          Grip firmly and shake side to side for ~{Math.ceil(duration / 1000)}s
        </Text>
      </View>

      {/* Fallback Simulation Button for Web / No Accelerometer */}
      {!sensorAvailable && (
        <Pressable
          onPress={handleManualShake}
          accessibilityRole="button"
          accessibilityLabel="Simulate shake"
          style={({ pressed }) => [
            styles.manualBtnWrap,
            { transform: [{ scale: pressed ? 0.96 : 1 }], opacity: pressed ? 0.88 : 1 },
          ]}
        >
          <LinearGradient
            colors={['#F59E0B', '#EF4444']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.manualBtnGrad}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.28)', 'transparent']}
              start={{ x: 0.15, y: 0 }}
              end={{ x: 0.85, y: 0.85 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', 'rgba(255,255,255,0.64)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.btnSpecularTop}
            />
            <Ionicons name="hand-left" size={18} color="#FFFFFF" />
            <Text style={styles.manualBtnText}>Tap to Simulate Shake</Text>
          </LinearGradient>
        </Pressable>
      )}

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
                backgroundColor: 'rgba(16,185,129,0.18)',
                borderColor: 'rgba(16,185,129,0.55)',
                transform: [{ scale: successScale }],
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={78} color="#10B981" />
          </Animated.View>
          <Text style={styles.successTitle}>Energy Charged!</Text>
          <Text style={styles.successSub}>Shake mission complete · Alarm dismissed</Text>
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
    gap: 18,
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
  ringGlassDisc: {
    position: 'absolute',
    width: RING_SIZE - 34,
    height: RING_SIZE - 34,
    borderRadius: (RING_SIZE - 34) / 2,
    backgroundColor: 'rgba(18,24,40,0.60)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  cardInnerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  cardSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1.2,
  },
  missionBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  progressMeta: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  ringStage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  ambientGlow: {
    position: 'absolute',
    width: RING_SIZE + 20,
    height: RING_SIZE + 20,
    borderRadius: (RING_SIZE + 20) / 2,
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
  phoneBadge: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  progressNumber: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 44,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  energyTag: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  meterCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  meterBars: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 24,
  },
  meterBar: {
    width: 11,
    borderRadius: 4,
  },
  meterHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    textAlign: 'center',
  },
  manualBtnWrap: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  manualBtnGrad: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    position: 'relative',
  },
  manualBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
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
