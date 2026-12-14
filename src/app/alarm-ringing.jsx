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
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import WakeChallenges, { pickDynamicChallengeType } from '../components/WakeChallenges';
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

const CHALLENGE_LABELS = {
  math: 'Math Sprint',
  stroop: 'Color Match',
  order: '1 → 9 Order',
  memory: 'Memory Path',
  shake30: '30s Active Motion',
  reflex30: '30s Target Reflex',
  balance30: '30s Focus Balance',
  steps: 'Walk Steps',
  typing: 'Wake Code',
};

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
    label: 'Alarm',
    soundId: 'morning_clock',
    volume: 0.9,
    crescendo: true,
    vibrate: true,
    vibrationPattern: 'pulse',
    sunriseGlow: true,
    snoozeMinutes: 5,
    maxSnoozes: 3,
    flipToSnooze: true,
    challenge: { type: 'random', difficulty: 'medium' },
  };

  const configuredType = alarm.challenge?.type || 'random';
  const [stage, setStage] = useState('ringing'); // 'ringing' | 'challenge'
  const [activeChallengeType, setActiveChallengeType] = useState(null);
  const [sunriseProgress, setSunriseProgress] = useState(0);

  const usedSnoozes = snoozeTracker[alarm.id] || 0;
  const maxSnoozes = alarm.maxSnoozes ?? 3;
  const canSnooze = maxSnoozes === 99 || usedSnoozes < maxSnoozes;
  const snoozeMins = alarm.snoozeMinutes || 5;

  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 1900,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      KeepAwake?.activateKeepAwakeAsync?.('alarm_ringing').catch?.(() => {});
    }

    audioEngine.startAlarmSound({
      soundId: alarm.soundId || 'morning_clock',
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

  const handleFinalDismiss = useCallback(async () => {
    haptic('success');
    await dismissActiveAlarm(alarm);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/alarms');
  }, [alarm, dismissActiveAlarm, haptic, router]);

  const handlePressStop = useCallback(() => {
    haptic('heavy');
    if (configuredType === 'none') {
      handleFinalDismiss();
      return;
    }
    const picked = pickDynamicChallengeType(configuredType);
    setActiveChallengeType(picked);
    setStage('challenge');
    audioEngine.setAlarmVolume(0.35);
  }, [configuredType, handleFinalDismiss, haptic]);

  const handleSnooze = useCallback(async () => {
    if (!canSnooze) return;
    haptic('medium');
    await snoozeActiveAlarm(alarm);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/alarms');
  }, [alarm, canSnooze, haptic, router, snoozeActiveAlarm]);

  useEffect(() => {
    if (!alarm.flipToSnooze || !canSnooze || stage !== 'ringing' || !Accelerometer) return;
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
      // ignore
    }
    return () => sub?.remove?.();
  }, [alarm.flipToSnooze, canSnooze, handleSnooze, stage]);

  const timeParts = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);
  const ringScale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.5] });
  const ringOpacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] });

  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const statusText = useMemo(() => {
    if (stage === 'challenge' && activeChallengeType) {
      return `Complete ${CHALLENGE_LABELS[activeChallengeType] || 'Challenge'} to Silence`;
    }
    if (configuredType === 'none') return 'Alarm Ringing';
    return 'Press Stop for Wake-Up Mission';
  }, [activeChallengeType, configuredType, stage]);

  return (
    <View style={[styles.root, { backgroundColor: theme.ringingBg || '#14080D' }]}>
      {alarm.sunriseGlow && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#F59E0B', opacity: sunriseProgress * 0.16 },
          ]}
        />
      )}

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 20) + 20,
            paddingBottom: Math.max(insets.bottom, 20) + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.statusText}>{statusText}</Text>

        {stage === 'ringing' ? (
          <>
            <View style={styles.centerHero}>
              <View style={styles.haloWrap}>
                <Animated.View
                  style={[
                    styles.haloRing,
                    {
                      borderColor: theme.accent,
                      transform: [{ scale: ringScale }],
                      opacity: ringOpacity,
                    },
                  ]}
                />
                <View style={[styles.bellCore, { backgroundColor: theme.accent }]}>
                  <Ionicons name="alarm" size={44} color="#FFFFFF" />
                </View>
              </View>

              <Text style={styles.dateStr}>{dateStr}</Text>
              <View style={styles.timeRow}>
                <Text style={styles.hugeTime}>{timeParts.time}</Text>
                {!!timeParts.period && <Text style={styles.period}>{timeParts.period}</Text>}
              </View>
              <Text style={styles.alarmLabel}>{alarm.label || 'Alarm'}</Text>
            </View>

            <View style={styles.actions}>
              <Pressable
                onPress={handlePressStop}
                style={[styles.stopBtn, { backgroundColor: theme.accent }]}
              >
                <Text style={styles.stopBtnText}>
                  {configuredType === 'none' ? 'Stop Alarm' : 'Stop'}
                </Text>
              </Pressable>

              {canSnooze ? (
                <Pressable onPress={handleSnooze} style={styles.snoozeBtn}>
                  <Text style={styles.snoozeText}>
                    Snooze {snoozeMins} min
                    {maxSnoozes !== 99 ? ` (${maxSnoozes - usedSnoozes} left)` : ''}
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.noSnoozeText}>No snoozes remaining</Text>
              )}
            </View>
          </>
        ) : (
          <View style={styles.challengeWrap}>
            <View style={styles.miniHeader}>
              <Text style={styles.miniTime}>
                {timeParts.time} {timeParts.period}
              </Text>
              <Text style={styles.miniLabel}>{alarm.label || 'Alarm'}</Text>
            </View>

            <WakeChallenges
              resolvedType={activeChallengeType}
              difficulty={alarm.challenge?.difficulty || 'medium'}
              onComplete={handleFinalDismiss}
            />

            {canSnooze && (
              <Pressable onPress={handleSnooze} style={styles.snoozeBtn}>
                <Text style={styles.snoozeText}>Snooze {snoozeMins} min</Text>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#F8FAFC',
    opacity: 0.78,
    letterSpacing: 0.4,
  },
  centerHero: {
    alignItems: 'center',
    marginVertical: 16,
  },
  haloWrap: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  haloRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
  },
  bellCore: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateStr: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  hugeTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 68,
    color: '#FFFFFF',
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  period: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    color: '#CBD5E1',
  },
  alarmLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    color: '#F8FAFC',
    marginTop: 6,
  },
  actions: {
    width: '100%',
    gap: 12,
    alignItems: 'center',
  },
  stopBtn: {
    width: '100%',
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  snoozeBtn: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  snoozeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#F8FAFC',
  },
  noSnoozeText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: '#94A3B8',
  },
  challengeWrap: {
    width: '100%',
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 18,
    marginTop: 12,
  },
  miniHeader: {
    alignItems: 'center',
  },
  miniTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  miniLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
});
