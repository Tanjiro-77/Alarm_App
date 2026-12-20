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
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import SlideToDismiss from '../components/SlideToDismiss';
import ChallengeScreen from '../components/challenges/ChallengeScreen';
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

export default function AlarmRingingScreen() {
  const { activeRingingAlarm } = useAlarmStore();

  // Must have an active ringing alarm - if not, render nothing.
  if (!activeRingingAlarm) {
    return null;
  }

  return <AlarmRingingContent alarm={activeRingingAlarm} />;
}

function AlarmRingingContent({ alarm }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    now,
    settings,
    theme,
    snoozeTracker,
    haptic,
    dismissActiveAlarm,
    snoozeActiveAlarm,
  } = useAlarmStore();

  const [sunriseProgress, setSunriseProgress] = useState(0);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const usedSnoozes = snoozeTracker[alarm.id] || 0;
  const maxSnoozes = alarm.maxSnoozes ?? 5;
  const canSnooze = maxSnoozes === 99 || usedSnoozes < maxSnoozes;
  const snoozeMins = alarm.snoozeMinutes || 3;
  const snoozeOnStop = alarm.snoozeOnStop !== false;
  const hasChallenge = alarm.challengeId && alarm.challengeId !== 'none';

  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop1 = Animated.loop(
      Animated.timing(wave1, {
        toValue: 1,
        duration: 2200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      })
    );
    const loop2 = Animated.loop(
      Animated.sequence([
        Animated.delay(900),
        Animated.timing(wave2, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop1.start();
    loop2.start();
    return () => {
      loop1.stop();
      loop2.stop();
    };
  }, [wave1, wave2]);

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

  const handleChallengeComplete = useCallback(async () => {
    haptic('success');
    setChallengeCompleted(true);
    await dismissActiveAlarm(alarm);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/alarms');
  }, [alarm, dismissActiveAlarm, haptic, router]);

  const handleTurnOffCompletely = useCallback(async () => {
    haptic('success');
    await dismissActiveAlarm(alarm);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/alarms');
  }, [alarm, dismissActiveAlarm, haptic, router]);

  const handleStopWithSnooze = useCallback(async () => {
    haptic('medium');
    if (snoozeOnStop && canSnooze) {
      await snoozeActiveAlarm(alarm, snoozeMins);
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/alarms');
      return;
    }
    await handleTurnOffCompletely();
  }, [alarm, canSnooze, handleTurnOffCompletely, haptic, router, snoozeActiveAlarm, snoozeMins, snoozeOnStop]);

  useEffect(() => {
    if (!alarm.flipToSnooze || !canSnooze || !Accelerometer) return;
    let sub = null;
    let faceUpSeen = false;
    try {
      Accelerometer.setUpdateInterval(250);
      sub = Accelerometer.addListener(({ z }) => {
        if (z > 7) faceUpSeen = true;
        if (faceUpSeen && z < -7) {
          snoozeActiveAlarm(alarm, snoozeMins).then(() => {
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/alarms');
          });
        }
      });
    } catch {
      // ignore
    }
    return () => sub?.remove?.();
  }, [alarm, canSnooze, router, snoozeActiveAlarm, snoozeMins]);

  const timeParts = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const w1Scale = wave1.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.85] });
  const w1Op = wave1.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] });
  const w2Scale = wave2.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.85] });
  const w2Op = wave2.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0] });

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: theme.ringingBg || '#0A0A0C',
          paddingTop: Math.max(insets.top, 20) + 20,
          paddingBottom: Math.max(insets.bottom, 20) + 28,
        },
      ]}
    >
      {alarm.sunriseGlow && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#F59E0B', opacity: sunriseProgress * 0.14 },
          ]}
        />
      )}

      {/* Quiet Borderless Status Line */}
      <View style={styles.statusRow}>
        <View style={[styles.statusDot, { backgroundColor: theme.accent }]} />
        <Text style={styles.statusText}>
          {hasChallenge && !challengeCompleted
            ? 'Complete challenge to dismiss'
            : snoozeOnStop && canSnooze
            ? `Stop sets ${snoozeMins}m safety snooze`
            : 'Alarm Ringing'}
        </Text>
      </View>

      {/* Center Clock + Subtle Acoustic Waves */}
      <View style={styles.centerHero}>
        <View style={styles.haloWrap}>
          <Animated.View
            style={[
              styles.haloRing,
              {
                borderColor: theme.accent,
                transform: [{ scale: w1Scale }],
                opacity: w1Op,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.haloRing,
              {
                borderColor: theme.accent,
                transform: [{ scale: w2Scale }],
                opacity: w2Op,
              },
            ]}
          />
          <View style={[styles.bellCore, { backgroundColor: theme.accent }]}>
            <Ionicons name="alarm-outline" size={30} color="#FFFFFF" />
          </View>
        </View>

        <Text style={styles.dateStr}>{dateStr}</Text>
        <View style={styles.timeRow}>
          <Text style={styles.hugeTime}>{timeParts.time}</Text>
          {!!timeParts.period && <Text style={styles.period}>{timeParts.period}</Text>}
        </View>
        <Text style={styles.alarmLabel}>{alarm.label || 'Alarm'}</Text>
      </View>

      {/* Challenge Screen (if configured and not completed) */}
      {hasChallenge && !challengeCompleted && (
        <ChallengeScreen
          challengeId={alarm.challengeId}
          difficulty={alarm.challengeDifficulty}
          onComplete={handleChallengeComplete}
          theme={theme}
          onTick={() => haptic('light')}
        />
      )}

      {/* Bottom Controls: Stop (3m Snooze) + Slide to Turn Off Completely */}
      <View style={styles.actions}>
        <Pressable
          onPress={handleStopWithSnooze}
          testID="alarm-stop-button"
          accessibilityRole="button"
          accessibilityLabel="Stop alarm"
          style={({ pressed }) => [
            styles.stopBtn,
            { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={styles.stopBtnText}>Stop</Text>
          {snoozeOnStop && canSnooze && (
            <Text style={styles.stopSubText}>Snoozes for {snoozeMins} min</Text>
          )}
        </Pressable>

        {!hasChallenge && (
          <SlideToDismiss
            onDismiss={handleTurnOffCompletely}
            label="Slide to Turn Off"
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 26,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.55)',
    letterSpacing: 0.2,
  },
  centerHero: {
    alignItems: 'center',
  },
  haloWrap: {
    width: 136,
    height: 136,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  haloRing: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 1,
  },
  bellCore: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateStr: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 2,
    letterSpacing: 0.2,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  hugeTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 80,
    color: '#FFFFFF',
    letterSpacing: -2.6,
    fontVariant: ['tabular-nums'],
  },
  period: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 18,
    color: 'rgba(255,255,255,0.45)',
  },
  alarmLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 17,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  actions: {
    width: '100%',
    gap: 14,
    alignItems: 'center',
  },
  stopBtn: {
    width: '100%',
    height: 58,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  stopSubText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 1,
  },
});