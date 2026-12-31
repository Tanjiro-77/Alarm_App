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
import Svg, { Circle, Defs, Line, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { getShakeConfig, SHAKE_DIFFICULTY } from '../../constants/challenges';

let Accelerometer = null;
try {
  Accelerometer = require('expo-sensors').Accelerometer;
} catch {
  Accelerometer = null;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const RING_SIZE = 216;
const RING_CENTER = RING_SIZE / 2;
const RING_STROKE = 10;
const RING_RADIUS = (RING_SIZE - 34) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TICK_COUNT = 24;
const ENERGY_BARS = 14;

const DIAL_TICKS = Array.from({ length: TICK_COUNT }).map((_, i) => {
  const angle = (i / TICK_COUNT) * Math.PI * 2 - Math.PI / 2;
  const isMajor = i % 6 === 0;
  const outerR = RING_SIZE / 2 - 2;
  const innerR = outerR - (isMajor ? 9 : 5);
  return {
    key: i,
    x1: RING_CENTER + Math.cos(angle) * innerR,
    y1: RING_CENTER + Math.sin(angle) * innerR,
    x2: RING_CENTER + Math.cos(angle) * outerR,
    y2: RING_CENTER + Math.sin(angle) * outerR,
    isMajor,
  };
});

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
  const successScale = useRef(new Animated.Value(0.85)).current;

  const isDark = theme?.isDark !== false;
  const cardBg = theme?.card || (isDark ? '#141417' : '#FFFFFF');
  const sunkenBg = theme?.surfaceSunken || (isDark ? '#0C0C0E' : '#EAE5DC');
  const borderCol = theme?.cardBorder || (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60, 60, 67, 0.10)');
  const textCol = theme?.text || (isDark ? '#F4F4F5' : '#000000');
  const textSecondary = theme?.textSecondary || (isDark ? '#A1A1AA' : '#52525B');
  const textMuted = theme?.textMuted || '#71717A';
  const textOnAccent = theme?.textOnAccent || '#FFFFFF';
  const accent = theme?.accent || '#F59E0B';
  const accentGradEnd = theme?.accentGradEnd || accent;
  const accentSoft = theme?.accentSoft || `${accent}1A`;
  const success = theme?.success || '#10B981';
  const warning = theme?.warning || '#F59E0B';
  const danger = theme?.danger || '#EF4444';

  const triggerShakeAnim = useCallback(() => {
    shakeAnim.setValue(0);
    tiltAnim.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 35, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 35, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: 5, duration: 30, useNativeDriver: USE_NATIVE_DRIVER }),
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
        friction: 6,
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
        Animated.timing(pulseAnim, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(pulseAnim, { toValue: 0.25, duration: 750, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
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
    outputRange: ['-16deg', '16deg'],
  });

  const activeColor = showSuccess ? success : isShaking ? danger : accent;
  const energyStatus = showSuccess
    ? 'MAX POWER!'
    : progress >= 0.75
    ? 'ALMOST THERE!'
    : isShaking
    ? 'KEEP SHAKING!'
    : 'READY TO SHAKE';
  const stateChip = showSuccess ? 'DONE' : isShaking ? 'ACTIVE' : sensorAvailable ? 'LIVE' : 'MANUAL';
  const pct = Math.round(progress * 100);

  return (
    <View style={styles.container}>
      {/* Main Telemetry Console Panel */}
      <View style={[styles.consoleCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <LinearGradient
          colors={showSuccess ? [success, success] : [accent, accentGradEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topRail}
        />

        {/* Console Header Strip */}
        <View style={[styles.headerRow, { borderBottomColor: borderCol }]}>
          <View style={styles.eyebrowGroup}>
            <Animated.View
              style={[
                styles.ledDot,
                {
                  backgroundColor: activeColor,
                  opacity: isShaking || showSuccess ? 1 : pulseAnim,
                },
              ]}
            />
            <Text style={[styles.eyebrowText, { color: textMuted }]}>
              SHAKE · {String(difficulty).toUpperCase()}
            </Text>
          </View>

          <View
            style={[
              styles.statusChip,
              {
                backgroundColor: showSuccess ? `${success}1C` : isShaking ? `${danger}1C` : sunkenBg,
                borderColor: showSuccess ? `${success}55` : isShaking ? `${danger}55` : borderCol,
              },
            ]}
          >
            <Text
              style={[
                styles.statusChipText,
                { color: showSuccess ? success : isShaking ? danger : textSecondary },
              ]}
            >
              {stateChip}
            </Text>
          </View>
        </View>

        {/* Dial Gauge Stage */}
        <View style={styles.dialSection}>
          <Animated.View
            style={[styles.dialWrap, { transform: [{ translateX: shakeAnim }] }]}
          >
            <Svg width={RING_SIZE} height={RING_SIZE}>
              <Defs>
                <SvgGradient id="shakeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor={showSuccess ? success : accent} />
                  <Stop offset="100%" stopColor={showSuccess ? success : isShaking ? danger : accentGradEnd} />
                </SvgGradient>
              </Defs>

              {/* Horology outer calibration ticks */}
              {DIAL_TICKS.map((tick) => (
                <Line
                  key={tick.key}
                  x1={tick.x1}
                  y1={tick.y1}
                  x2={tick.x2}
                  y2={tick.y2}
                  stroke={tick.isMajor ? textSecondary : borderCol}
                  strokeWidth={tick.isMajor ? 1.5 : 1}
                />
              ))}

              {/* Recessed track */}
              <Circle
                cx={RING_CENTER}
                cy={RING_CENTER}
                r={RING_RADIUS}
                stroke={sunkenBg}
                strokeWidth={RING_STROKE}
                fill="none"
              />
              {/* Crisp hairline track rim */}
              <Circle
                cx={RING_CENTER}
                cy={RING_CENTER}
                r={RING_RADIUS + RING_STROKE / 2}
                stroke={borderCol}
                strokeWidth={0.75}
                fill="none"
              />
              {/* Active kinetic progress arc */}
              <Circle
                cx={RING_CENTER}
                cy={RING_CENTER}
                r={RING_RADIUS}
                stroke="url(#shakeGrad)"
                strokeWidth={RING_STROKE}
                strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="butt"
                fill="none"
                transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
              />
            </Svg>

            <View style={styles.ringCenter}>
              <Animated.View style={{ transform: [{ rotate: phoneRotate }] }}>
                <View
                  style={[
                    styles.sensorBadge,
                    {
                      backgroundColor: isShaking ? `${danger}1C` : accentSoft,
                      borderColor: isShaking ? `${danger}66` : `${accent}55`,
                    },
                  ]}
                >
                  <Ionicons
                    name={showSuccess ? 'checkmark' : isShaking ? 'flash' : 'phone-portrait'}
                    size={18}
                    color={activeColor}
                  />
                </View>
              </Animated.View>

              <View style={styles.pctRow}>
                <Text style={[styles.progressNumber, { color: textCol }]}>
                  {pct}
                </Text>
                <Text style={[styles.pctUnit, { color: textMuted }]}>%</Text>
              </View>

              <Text style={[styles.ratioReadout, { color: textSecondary }]}>
                {shakeCount} / ~{estimatedShakes}
              </Text>
            </View>
          </Animated.View>
        </View>

        {/* Precision Segmented Energy Rack */}
        <View style={[styles.meterRack, { backgroundColor: sunkenBg, borderColor: borderCol }]}>
          <View style={styles.meterHeader}>
            <Text style={[styles.meterLabel, { color: textMuted }]}>KINETIC OUTPUT</Text>
            <Text style={[styles.energyTag, { color: activeColor }]}>
              {energyStatus}
            </Text>
          </View>

          <View style={styles.meterBars}>
            {Array.from({ length: ENERGY_BARS }).map((_, idx) => {
              const lit = idx < litBars;
              const ratio = idx / (ENERGY_BARS - 1);
              const barColor = showSuccess
                ? success
                : ratio < 0.45
                ? accent
                : ratio < 0.78
                ? warning
                : danger;
              return (
                <View
                  key={idx}
                  style={[
                    styles.meterBar,
                    {
                      height: 10 + Math.round(ratio * 14),
                      backgroundColor: lit ? barColor : borderCol,
                    },
                  ]}
                />
              );
            })}
          </View>

          <View style={[styles.meterScaleRow, { borderTopColor: borderCol }]}>
            <Text style={[styles.scaleText, { color: textMuted }]}>0%</Text>
            <Text style={[styles.meterHint, { color: textSecondary }]} numberOfLines={2}>
              Grip firmly and shake side to side for ~{Math.ceil(duration / 1000)}s
            </Text>
            <Text style={[styles.scaleText, { color: textMuted }]}>100%</Text>
          </View>
        </View>

        {/* Fallback Hardware Key when sensor unavailable */}
        {!sensorAvailable && (
          <View style={styles.fallbackZone}>
            <Pressable
              onPress={handleManualShake}
              accessibilityRole="button"
              accessibilityLabel="Simulate shake"
              style={({ pressed }) => [
                styles.manualBtnWrap,
                { transform: [{ scale: pressed ? 0.97 : 1 }], opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <LinearGradient
                colors={[accent, accentGradEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.manualBtnGrad}
              >
                <Ionicons name="hand-left" size={17} color={textOnAccent} />
                <Text style={[styles.manualBtnText, { color: textOnAccent }]}>
                  TAP TO SIMULATE SHAKE
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}
      </View>

      {/* Completion Confirmation Overlay */}
      {showSuccess && (
        <View
          style={[
            styles.successOverlay,
            {
              backgroundColor: isDark ? 'rgba(12,12,14,0.96)' : 'rgba(243,240,234,0.97)',
              borderColor: `${success}66`,
            },
          ]}
          accessibilityRole="alert"
        >
          <LinearGradient
            colors={[success, success]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topRail}
          />
          <Animated.View
            style={[
              styles.successBurst,
              {
                backgroundColor: `${success}18`,
                borderColor: success,
                transform: [{ scale: successScale }],
              },
            ]}
          >
            <Ionicons name="checkmark" size={44} color={success} />
          </Animated.View>
          <Text style={[styles.successEyebrow, { color: success }]}>
            MISSION · COMPLETE
          </Text>
          <Text style={[styles.successTitle, { color: textCol }]}>Energy Charged!</Text>
          <Text style={[styles.successSub, { color: textSecondary }]}>
            Shake mission complete · Alarm dismissed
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
    position: 'relative',
  },
  consoleCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  topRail: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  eyebrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ledDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  eyebrowText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
  },
  dialSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  dialWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  sensorBadge: {
    width: 36,
    height: 36,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  pctRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  progressNumber: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 48,
    letterSpacing: -2.2,
    fontVariant: ['tabular-nums'],
    lineHeight: 52,
  },
  pctUnit: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    letterSpacing: 0.4,
  },
  ratioReadout: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },
  meterRack: {
    marginHorizontal: 14,
    marginBottom: 14,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  meterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  meterLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  energyTag: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  meterBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
    height: 36,
    gap: 4,
  },
  meterBar: {
    flex: 1,
    borderRadius: 2,
  },
  meterScaleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  scaleText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  meterHint: {
    flex: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 16,
  },
  fallbackZone: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  manualBtnWrap: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  manualBtnGrad: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  manualBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 1.0,
  },
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 10,
    gap: 10,
    paddingHorizontal: 24,
  },
  successBurst: {
    width: 84,
    height: 84,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  successEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.8,
  },
  successTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 24,
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  successSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
});
