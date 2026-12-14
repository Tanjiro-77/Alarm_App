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
  math: 'Dynamic Math Sprint',
  shake30: '30s Active Motion',
  reflex30: '30s Target Reflex',
  balance30: '30s Focus Balance',
  memory: 'Ordered Memory Path',
  typing: 'Random Wake Code',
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
    label: 'Wake Up!',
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
    // Lower sound slightly while user completes the challenge, keep nagging until finished
    audioEngine.setAlarmVolume(0.38);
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
      // ignore if unsupported
    }
    return () => sub?.remove?.();
  }, [alarm.flipToSnooze, canSnooze, handleSnooze, stage]);

  const timeParts = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);

  const ring1Scale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.55] });
  const ring1Opacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });
  const bellRotate = bellShake.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const challengeHeadline = useMemo(() => {
    if (stage === 'challenge' && activeChallengeType) {
      return `Challenge: ${CHALLENGE_LABELS[activeChallengeType] || 'Wake Check'}`;
    }
    if (configuredType === 'none') return 'Instant Stop Enabled';
    if (configuredType === 'random') return 'Press Stop → Fresh Random Challenge';
    return 'Press Stop → Complete Challenge to Silence';
  }, [activeChallengeType, configuredType, stage]);

  return (
    <LinearGradient
      colors={theme.ringingGradient}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={styles.root}
    >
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
            paddingTop: Math.max(insets.top, 20) + 18,
            paddingBottom: Math.max(insets.bottom, 20) + 20,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topPill}>
          <Ionicons name="radio" size={14} color="#FDE68A" />
          <Text style={styles.topPillText}>{challengeHeadline}</Text>
        </View>

        {stage === 'ringing' ? (
          <>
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

            <View style={styles.timeBlock}>
              <View style={styles.timeRow}>
                <Text style={styles.hugeTime}>{timeParts.time}</Text>
                {!!timeParts.period && <Text style={styles.period}>{timeParts.period}</Text>}
              </View>
              <Text style={styles.alarmLabel}>{alarm.label || 'Wake Up!'}</Text>
            </View>

            <View style={styles.actionArea}>
              <Pressable onPress={handlePressStop} style={styles.stopButton}>
                <Ionicons name="stop-circle" size={26} color="#7F1D2E" />
                <Text style={styles.stopButtonText}>
                  {configuredType === 'none' ? 'Stop Alarm' : 'Stop Alarm (Start Challenge)'}
                </Text>
              </Pressable>

              <SlideToDismiss
                onDismiss={handlePressStop}
                label={configuredType === 'none' ? 'Or Slide to Stop' : 'Or Slide to Start Challenge'}
              />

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
                  Max snoozes reached — press Stop and complete challenge!
                </Text>
              )}

              {alarm.flipToSnooze && canSnooze && (
                <Text style={styles.tipText}>Tip: Flip phone face-down to snooze</Text>
              )}
            </View>
          </>
        ) : (
          <View style={styles.challengeStage}>
            <View style={styles.miniClockHeader}>
              <Text style={styles.miniTime}>
                {timeParts.time} {timeParts.period}
              </Text>
              <Text style={styles.miniLabel}>{alarm.label || 'Wake Up!'}</Text>
            </View>

            <WakeChallenges
              resolvedType={activeChallengeType}
              difficulty={alarm.challenge?.difficulty || 'medium'}
              onComplete={handleFinalDismiss}
            />

            {canSnooze && (
              <Pressable onPress={handleSnooze} style={styles.snoozeBtn}>
                <Ionicons name="bed-outline" size={18} color="#FDE68A" />
                <Text style={styles.snoozeText}>
                  Snooze {snoozeMins} min ({maxSnoozes === 99 ? '∞' : `${maxSnoozes - usedSnoozes} left`})
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>
    </LinearGradient>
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
  topPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  topPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    color: '#FDE68A',
  },
  bellStage: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  pulseRing: {
    position: 'absolute',
    width: 144,
    height: 144,
    borderRadius: 72,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.55)',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  innerCircle: {
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeBlock: {
    alignItems: 'center',
    marginBottom: 12,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  hugeTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 64,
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
    fontSize: 20,
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 4,
  },
  actionArea: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  stopButton: {
    width: '100%',
    height: 60,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  stopButtonText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#7F1D2E',
  },
  snoozeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.32)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  snoozeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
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
    color: 'rgba(255,255,255,0.65)',
  },
  challengeStage: {
    width: '100%',
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    marginTop: 18,
  },
  miniClockHeader: {
    alignItems: 'center',
  },
  miniTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 34,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  miniLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
});
