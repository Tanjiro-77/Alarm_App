import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getStepsConfig } from '../../constants/challenges';

let Pedometer = null;
try {
  Pedometer = require('expo-sensors').Pedometer;
} catch {
  Pedometer = null;
}

let Accelerometer = null;
try {
  Accelerometer = require('expo-sensors').Accelerometer;
} catch {
  Accelerometer = null;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const METER_SEGMENTS = 20;

export default function StepsChallenge({ difficulty = 'Medium', onComplete, theme, onTick }) {
  const config = getStepsConfig(difficulty);
  const targetSteps = config.steps;

  const [steps, setSteps] = useState(0);
  const [sensorMode, setSensorMode] = useState('checking');
  const completedRef = useRef(false);
  const lastPeakRef = useRef(0);
  const pulseAnim = useRef(new Animated.Value(0.35)).current;

  const isDark = theme?.isDark !== false;
  const cardBg = theme?.card || (isDark ? '#141417' : '#FFFFFF');
  const sunkenBg = theme?.surfaceSunken || (isDark ? '#0C0C0E' : '#EAE5DC');
  const borderCol = theme?.cardBorder || (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60, 60, 67, 0.10)');
  const textCol = theme?.text || (isDark ? '#F4F4F5' : '#000000');
  const textSecondary = theme?.textSecondary || (isDark ? '#A1A1AA' : '#52525B');
  const textMuted = theme?.textMuted || '#71717A';
  const textOnAccent = theme?.textOnAccent || '#FFFFFF';
  const accent = theme?.accent || '#14B8A6';
  const accentGradEnd = theme?.accentGradEnd || accent;
  const accentSoft = theme?.accentSoft || `${accent}1A`;
  const success = theme?.success || '#10B981';

  const registerStep = () => {
    setSteps((prev) => {
      const next = Math.min(targetSteps, prev + 1);
      onTick?.();
      if (next >= targetSteps && !completedRef.current) {
        completedRef.current = true;
        setTimeout(() => onComplete?.(), 220);
      }
      return next;
    });
  };

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      setSensorMode('manual');
      return;
    }

    let pedSub = null;
    let accSub = null;
    let cancelled = false;

    async function startTracking() {
      if (Pedometer?.isAvailableAsync) {
        try {
          const available = await Pedometer.isAvailableAsync();
          if (available && !cancelled) {
            if (Pedometer.requestPermissionsAsync) {
              await Pedometer.requestPermissionsAsync().catch(() => {});
            }
            let lastPedometerSteps = 0;
            pedSub = Pedometer.watchStepCount((res) => {
              const current = Number(res?.steps) || 0;
              if (current > lastPedometerSteps) {
                const delta = current - lastPedometerSteps;
                lastPedometerSteps = current;
                for (let i = 0; i < delta; i += 1) {
                  registerStep();
                }
              }
            });
            setSensorMode('pedometer');
            return;
          }
        } catch {
          // fall through to accelerometer fallback
        }
      }

      if (Accelerometer && !cancelled) {
        try {
          Accelerometer.setUpdateInterval(120);
          accSub = Accelerometer.addListener(({ x, y, z }) => {
            const mag = Math.sqrt(x * x + y * y + z * z);
            const now = Date.now();
            if (mag > 1.32 && now - lastPeakRef.current > 360) {
              lastPeakRef.current = now;
              registerStep();
            }
          });
          setSensorMode('accelerometer');
          return;
        } catch {
          // fall through
        }
      }

      if (!cancelled) setSensorMode('manual');
    }

    startTracking();

    return () => {
      cancelled = true;
      pedSub?.remove?.();
      accSub?.remove?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetSteps]);

  const pct = Math.min(100, Math.round((steps / targetSteps) * 100));
  const remaining = Math.max(0, targetSteps - steps);
  const isDone = remaining === 0;
  const activeColor = isDone ? success : accent;
  const litSegments = Math.round((pct / 100) * METER_SEGMENTS);

  const modeChipLabel = isDone
    ? 'DONE'
    : sensorMode === 'pedometer'
    ? 'PEDOMETER'
    : sensorMode === 'accelerometer'
    ? 'ACCEL'
    : sensorMode === 'checking'
    ? 'SYNCING'
    : 'MANUAL';

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
      <LinearGradient
        colors={isDone ? [success, success] : [accent, accentGradEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topRail}
      />

      {/* Header Telemetry Strip */}
      <View style={[styles.headerRow, { borderBottomColor: borderCol }]}>
        <View style={styles.eyebrowGroup}>
          <Animated.View
            style={[
              styles.ledDot,
              {
                backgroundColor: activeColor,
                opacity: isDone ? 1 : pulseAnim,
              },
            ]}
          />
          <Text style={[styles.eyebrowText, { color: textMuted }]}>
            STRIDE · {String(difficulty).toUpperCase()}
          </Text>
        </View>

        <View
          style={[
            styles.modeChip,
            {
              backgroundColor: isDone ? `${success}1C` : sunkenBg,
              borderColor: isDone ? `${success}55` : borderCol,
            },
          ]}
        >
          <Text
            style={[
              styles.modeChipText,
              { color: isDone ? success : textSecondary },
            ]}
          >
            {modeChipLabel}
          </Text>
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View
            style={[
              styles.iconWrap,
              {
                backgroundColor: isDone ? `${success}1A` : accentSoft,
                borderColor: isDone ? `${success}55` : `${accent}44`,
              },
            ]}
          >
            <Ionicons name={isDone ? 'checkmark' : 'walk'} size={20} color={activeColor} />
          </View>
          <View style={styles.titleCol}>
            <Text style={[styles.title, { color: textCol }]}>Walk to Dismiss</Text>
            <Text style={[styles.sub, { color: textSecondary }]}>
              {remaining > 0
                ? `Take ${remaining} more ${remaining === 1 ? 'step' : 'steps'} out of bed`
                : 'Great job — you are up!'}
            </Text>
          </View>
        </View>

        {/* Monumental Tabular Readout Plate */}
        <View style={[styles.readoutPlate, { backgroundColor: sunkenBg, borderColor: borderCol }]}>
          <View style={styles.readoutMeta}>
            <Text style={[styles.readoutEyebrow, { color: textMuted }]}>STEP COUNT</Text>
            <Text style={[styles.readoutPct, { color: activeColor }]}>{pct}%</Text>
          </View>

          <View style={styles.counterRow}>
            <Text style={[styles.bigCount, { color: textCol }]}>{steps}</Text>
            <Text style={[styles.totalCount, { color: textMuted }]}>/ {targetSteps}</Text>
          </View>

          {/* Segmented Precision Linear Meter */}
          <View style={styles.segmentedTrack}>
            {Array.from({ length: METER_SEGMENTS }).map((_, idx) => {
              const lit = idx < litSegments;
              return (
                <View
                  key={idx}
                  style={[
                    styles.segment,
                    { backgroundColor: lit ? activeColor : borderCol },
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.scaleRow}>
            <Text style={[styles.scaleTick, { color: textMuted }]}>0</Text>
            <Text style={[styles.scaleTick, { color: textMuted }]}>25%</Text>
            <Text style={[styles.scaleTick, { color: textMuted }]}>50%</Text>
            <Text style={[styles.scaleTick, { color: textMuted }]}>75%</Text>
            <Text style={[styles.scaleTick, { color: textMuted }]}>{targetSteps}</Text>
          </View>
        </View>

        {sensorMode === 'manual' && (
          <Pressable
            onPress={registerStep}
            accessibilityRole="button"
            accessibilityLabel="Count step"
            style={({ pressed }) => [
              styles.tapStepBtn,
              { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
          >
            <LinearGradient
              colors={[accent, accentGradEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.tapStepGrad}
            >
              <Ionicons name="footsteps" size={17} color={textOnAccent} />
              <Text style={[styles.tapStepText, { color: textOnAccent }]}>COUNT STEP</Text>
            </LinearGradient>
          </Pressable>
        )}
      </View>

      {/* Footer Sensor Telemetry Row */}
      <View style={[styles.footerRow, { borderTopColor: borderCol }]}>
        <Ionicons
          name={sensorMode === 'manual' ? 'hand-left-outline' : 'pulse-outline'}
          size={14}
          color={textMuted}
        />
        <Text style={[styles.sensorHint, { color: textMuted }]}>
          {sensorMode === 'pedometer'
            ? 'Tracking with motion pedometer'
            : sensorMode === 'accelerometer'
            ? 'Tracking steps with accelerometer'
            : 'Motion sensor unavailable — tap below for each step'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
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
  modeChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modeChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
  },
  body: {
    padding: 16,
    gap: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.6,
  },
  sub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    lineHeight: 17,
  },
  readoutPlate: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  readoutMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  readoutEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  readoutPct: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  bigCount: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 58,
    lineHeight: 62,
    letterSpacing: -2.6,
    fontVariant: ['tabular-nums'],
  },
  totalCount: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  segmentedTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    width: '100%',
  },
  segment: {
    flex: 1,
    height: 12,
    borderRadius: 2,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scaleTick: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  tapStepBtn: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  tapStepGrad: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tapStepText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 1.0,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderTopWidth: 1,
  },
  sensorHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    textAlign: 'center',
    flexShrink: 1,
  },
});
