import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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

export default function StepsChallenge({ difficulty = 'Medium', onComplete, theme, onTick }) {
  const config = getStepsConfig(difficulty);
  const targetSteps = config.steps;

  const [steps, setSteps] = useState(0);
  const [sensorMode, setSensorMode] = useState('checking');
  const completedRef = useRef(false);
  const lastPeakRef = useRef(0);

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

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: 'rgba(18,24,40,0.72)',
          borderColor: 'rgba(20,184,166,0.42)',
        },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(20,184,166,0.22)', 'transparent', 'rgba(34,211,238,0.16)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
      />
      <View pointerEvents="none" style={styles.cardInnerBevel} />
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.cardSpecularTop}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', 'rgba(20,184,166,0.26)', 'transparent']}
        start={{ x: 0.05, y: 0.5 }}
        end={{ x: 0.95, y: 0.5 }}
        style={styles.cardSpecularBottom}
      />

      <View style={[styles.iconWrap, { backgroundColor: 'rgba(20,184,166,0.20)', borderColor: 'rgba(20,184,166,0.52)' }]}>
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.26)', 'transparent']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 18 }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(255,255,255,0.48)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.iconSpecularTop}
        />
        <Ionicons name="walk" size={28} color="#2DD4BF" />
      </View>

      <Text style={[styles.title, { color: theme?.text || '#FFFFFF' }]}>Walk to Dismiss</Text>
      <Text style={[styles.sub, { color: theme?.textSecondary || '#94A3B8' }]}>
        {remaining > 0
          ? `Take ${remaining} more ${remaining === 1 ? 'step' : 'steps'} out of bed`
          : 'Great job — you are up!'}
      </Text>

      <View style={styles.counterRow}>
        <Text style={[styles.bigCount, { color: '#2DD4BF' }]}>{steps}</Text>
        <Text style={[styles.totalCount, { color: theme?.textMuted || '#64748B' }]}>
          / {targetSteps}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <LinearGradient
          colors={['#14B8A6', '#22D3EE']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.progressFill, { width: `${pct}%` }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.22)', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <Text style={[styles.sensorHint, { color: theme?.textMuted || '#64748B' }]}>
        {sensorMode === 'pedometer'
          ? 'Tracking with motion pedometer'
          : sensorMode === 'accelerometer'
          ? 'Tracking steps with accelerometer'
          : 'Motion sensor unavailable — tap below for each step'}
      </Text>

      {sensorMode === 'manual' && (
        <Pressable
          onPress={registerStep}
          style={({ pressed }) => [
            styles.tapStepBtn,
            { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={['#14B8A6', '#0EA5E9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.tapStepGrad}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.28)', 'transparent']}
              start={{ x: 0.1, y: 0 }}
              end={{ x: 0.9, y: 0.9 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', 'rgba(255,255,255,0.62)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.btnSpecularTop}
            />
            <Ionicons name="footsteps" size={16} color="#FFFFFF" />
            <Text style={styles.tapStepText}>Count Step</Text>
          </LinearGradient>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    gap: 10,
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
    left: 20,
    right: 20,
    height: 1.2,
  },
  cardSpecularBottom: {
    position: 'absolute',
    bottom: 0,
    left: 24,
    right: 24,
    height: StyleSheet.hairlineWidth,
  },
  iconSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
  },
  sub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginVertical: 4,
  },
  bigCount: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 48,
    fontVariant: ['tabular-nums'],
  },
  totalCount: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    height: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  sensorHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
  },
  tapStepBtn: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
    marginTop: 4,
  },
  tapStepGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    position: 'relative',
  },
  tapStepText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    color: '#FFFFFF',
  },
});
