import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import SlideToDismiss from '../components/SlideToDismiss';
import WakeChallenges from '../components/WakeChallenges';
import { audioEngine } from '../services/audioEngine';
import { formatTimeParts } from '../utils/time';

let KeepAwake = null;
try {
  KeepAwake = require('expo-keep-awake');
} catch {
  KeepAwake = null;
}

let Brightness = null;
try {
  Brightness = require('expo-brightness');
} catch {
  Brightness = null;
}

let Accelerometer = null;
try {
  Accelerometer = require('expo-sensors').Accelerometer;
} catch {
  Accelerometer = null;
}

const QUOTES = [
  'Win the morning, win the day.',
  'Discipline today creates freedom tomorrow.',
  'Your future self is already awake and cheering.',
  'Stand up, hydrate, and own the next hour.',
];

export default function AlarmRingingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    now,
    alarms,
    settings,
    theme,
    activeRingingAlarm,
    snoozeTracker,
    haptic,
    dismissActiveAlarm,
    snoozeActiveAlarm,
  } = useAlarmStore();

  const alarm = activeRingingAlarm || alarms[0] || {
    id: 'demo_ring',
    hour: now.getHours(),
    minute: now.getMinutes(),
    label: 'Wake Up!',
    soundId: 'radar',
    volume: 0.9,
    crescendo: true,
    vibrate: true,
    vibrationPattern: 'pulse',
    sunriseGlow: true,
    snoozeMinutes: 5,
    maxSnoozes: 3,
    flipToSnooze: true,
    challenge: { type: 'none', difficulty: 'easy' },
  };

  const hasChallenge = alarm.challenge?.type && alarm.challenge.type !== 'none';
  const [challengeSolved, setChallengeSolved] = useState(!hasChallenge);
  const [sunriseProgress, setSunriseProgress] = useState(0);

  const usedSnoozes = snoozeTracker[alarm.id] || 0;
  const maxSnoozes = alarm.maxSnoozes ?? 3;
  const canSnooze = maxSnoozes === 99 || usedSnoozes < maxSnoozes;
  const snoozeMins = alarm.snoozeMinutes || 5;

  const quote = useMemo(
    () => QUOTES[Math.floor(Math.random() * QUOTES.length)],
    []
  );

  // Animations for radar rings + shaking bell
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const bellShake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      })
    );
    const bellLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bellShake, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(bellShake, { toValue: -1, duration: 90, useNativeDriver: true }),
        Animated.timing(bellShake, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(bellShake, { toValue: 0, duration: 350, useNativeDriver: true }),
      ])
    );
    pulseLoop.start();
    bellLoop.start();
    return () => {
      pulseLoop.stop();
      bellLoop.stop();
    };
  }, [bellShake, pulseAnim]);

  // Audio + Vibration + KeepAwake + Sunrise Screen Progression
  useEffect(() => {
    if (Platform.OS !== 'web') {
      KeepAwake?.activateKeepAwakeAsync?.('alarm_ringing').catch?.(() => {});
    }

    audioEngine.startAlarmSound({
      soundId: alarm.soundId || 'radar',
      volume: alarm.volume ?? 0.9,
      crescendo: alarm.crescendo ?? true,
      vibrate: alarm.vibrate ?? true,
      vibrationPattern: alarm.vibrationPattern || 'pulse',
      loop: true,
    });

    let sunriseTimer = null;
    if (alarm.sunriseGlow) {
      let step = 0;
      sunriseTimer = setInterval(() => {
        step += 1;
        const pct = Math.min(1, step / 20);
        setSunriseProgress(pct);
        if (Platform.OS !== 'web') {
          Brightness?.setBrightnessAsync?.(0.25 + pct * 0.75).catch?.(() => {});
        }
        if (step >= 20) clearInterval(sunriseTimer);
      }, 800);
    }

    return () => {
      if (sunriseTimer) clearInterval(sunriseTimer);
      audioEngine.stopAlarmSound();
      if (Platform.OS !== 'web') {
        KeepAwake?.deactivateKeepAwake?.('alarm_ringing').catch?.(() => {});
      }
    };
  }, [alarm]);

  const handleDismiss = useCallback(async () => {
    haptic('success');
    await dismissActiveAlarm(alarm);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/alarms');
  }, [alarm, dismissActiveAlarm, haptic, router]);

  const handleSnooze = useCallback(async () => {
    if (!canSnooze) return;
    haptic('medium');
    await snoozeActiveAlarm(alarm);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/alarms');
  }, [alarm, canSnooze, haptic, router, snoozeActiveAlarm]);

  // Flip-phone-face-down to Snooze via Accelerometer
  useEffect(() => {
    if (!alarm.flipToSnooze || !canSnooze || !Accelerometer) return;
    let sub = null;
    let faceUpSeen = false;
    try {
      Accelerometer.setUpdateInterval(250);
      sub = Accelerometer.addListener(({ z }) => {
        if (z > 0.6) faceUpSeen = true;
        if (faceUpSeen && z < -0.82) {
          handleSnooze();
        }
      });
    } catch {
      // ignore if unsupported
    }
    return () => sub?.remove?.();
  }, [alarm.flipToSnooze, canSnooze, handleSnooze]);

  const timeParts = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);

  const ring1Scale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.55] });
  const ring1Opacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });
  const bellRotate = bellShake.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  return (
    <LinearGradient
      colors={theme.ringingGradient}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={styles.root}
    >
      {/* Sunrise warm dawn glow overlay */}
      {alarm.sunriseGlow && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: '#F59E0B',
              opacity: sunriseProgress * 0.26,
            },
          ]}
        />
      )}

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 20) + 22,
            paddingBottom: Math.max(insets.bottom, 20) + 20,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Tag */}
        <View style={styles.topPill}>
          <Ionicons name="radio" size={14} color="#FDE68A" />
          <Text style={styles.topPillText}>
            {alarm.crescendo ? 'Crescendo Audio Active' : 'Alarm Ringing'}
          </Text>
        </View>

        {/* Pulsing Concentric Bell */}
        <View style={styles.bellStage}>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                transform: [{ scale: ring1Scale }],
                opacity: ring1Opacity,
              },
            ]}
          />
          <View style={styles.innerCircle}>
            <Animated.View style={{ transform: [{ rotate: bellRotate }] }}>
              <Ionicons name="notifications" size={56} color="#FFFFFF" />
            </Animated.View>
          </View>
        </View>

        {/* Current Time + Alarm Label */}
        <View style={styles.timeBlock}>
          <View style={styles.timeRow}>
            <Text style={styles.hugeTime}>{timeParts.time}</Text>
            {!!timeParts.period && <Text style={styles.period}>{timeParts.period}</Text>}
          </View>
          <Text style={styles.alarmLabel}>{alarm.label || 'Wake Up!'}</Text>
          <Text style={styles.quote}>{quote}</Text>
        </View>

        {/* Mission Gate OR Slide To Dismiss */}
        <View style={styles.actionArea}>
          {!challengeSolved ? (
            <WakeChallenges
              challenge={alarm.challenge}
              onComplete={() => {
                haptic('success');
                setChallengeSolved(true);
              }}
            />
          ) : (
            <SlideToDismiss onDismiss={handleDismiss} label="Slide to Wake Up" />
          )}

          {canSnooze ? (
            <Pressable onPress={handleSnooze} style={styles.snoozeBtn}>
              <Ionicons name="bed-outline" size={18} color="#FDE68A" />
              <Text style={styles.snoozeText}>
                Snooze {snoozeMins} min
                {maxSnoozes !== 99 ? ` (${maxSnoozes - usedSnoozes} left)` : ''}
              </Text>
            </Pressable>
          ) : (
            <Text style={styles.noSnoozeText}>
              Max snoozes reached — complete wake-up to dismiss!
            </Text>
          )}

          {alarm.flipToSnooze && canSnooze && (
            <Text style={styles.tipText}>Tip: Flip phone face-down to snooze</Text>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  topPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    color: '#FDE68A',
  },
  bellStage: {
    width: 190,
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
  },
  pulseRing: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.55)',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  innerCircle: {
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeBlock: {
    alignItems: 'center',
    marginBottom: 16,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  hugeTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 66,
    color: '#FFFFFF',
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  period: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    color: 'rgba(255,255,255,0.85)',
  },
  alarmLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 21,
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 4,
  },
  quote: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.72)',
    textAlign: 'center',
    marginTop: 6,
  },
  actionArea: {
    width: '100%',
    alignItems: 'center',
    gap: 14,
  },
  snoozeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  snoozeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  noSnoozeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    color: '#FDE68A',
    textAlign: 'center',
  },
  tipText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
});
