import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore, useMinuteClock } from '../context/AlarmContext';
import SlideToDismiss from '../components/SlideToDismiss';
import ChallengeScreen from '../components/challenges/ChallengeScreen';
import { audioEngine } from '../services/audioEngine';
import { getAlarmSound } from '../constants/sounds';
import { useCompactMetrics } from '../hooks/useResponsive';
import { useTranslation } from '../hooks/useTranslation';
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

const VOICE_ANNOUNCE_DELAY_MS = 1200;

let cachedSpeech;
function getSpeechModule() {
  if (cachedSpeech !== undefined) return cachedSpeech;
  try {
    // Optional: works automatically when expo-speech is installed.
    const mod = require('expo-speech');
    cachedSpeech = mod && typeof mod.speak === 'function' ? mod : null;
  } catch {
    cachedSpeech = null;
  }
  return cachedSpeech;
}

export default function AlarmRingingScreen() {
  const router = useRouter();
  const { activeRingingAlarm } = useAlarmStore();

  useEffect(() => {
    if (!activeRingingAlarm) {
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/alarms');
    }
  }, [activeRingingAlarm, router]);

  if (!activeRingingAlarm) {
    return null;
  }

  return <AlarmRingingContent alarm={activeRingingAlarm} />;
}

function AlarmRingingContent({ alarm }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { t } = useTranslation();
  const now = useMinuteClock();
  const {
    settings,
    theme,
    snoozeTracker,
    haptic,
    dismissActiveAlarm,
    snoozeActiveAlarm,
  } = useAlarmStore();

  const [sunriseProgress, setSunriseProgress] = useState(0);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [volumeBoosted, setVolumeBoosted] = useState(false);
  const [powerUpActive, setPowerUpActive] = useState(false);
  const [emergencyProgress, setEmergencyProgress] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const emergencyTimerRef = useRef(null);
  const voiceTimerRef = useRef(null);
  const hasAnnouncedRef = useRef(false);
  const isMountedRef = useRef(true);

  const actionLockRef = useRef(false);
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const wave3 = useRef(new Animated.Value(0)).current;

  const speechAvailable = Boolean(getSpeechModule());
  const trimmedLabel = typeof alarm.label === 'string' ? alarm.label.trim() : '';
  const spokenPhrase = trimmedLabel ? `Time to wake up. ${trimmedLabel}` : '';

  const usedSnoozes = snoozeTracker[alarm.id] || 0;
  const maxSnoozes = alarm.maxSnoozes ?? 5;
  const unlimitedSnooze = maxSnoozes === 99;
  const remainingSnoozes = unlimitedSnooze ? null : Math.max(0, maxSnoozes - usedSnoozes);
  const canSnooze = unlimitedSnooze || usedSnoozes < maxSnoozes;
  const snoozeMins = alarm.snoozeMinutes || 3;
  const snoozeOnStop = alarm.snoozeOnStop !== false;
  const hasChallenge =
    (Boolean(alarm.challengeId && alarm.challengeId !== 'none') ||
      (Array.isArray(alarm.comboMissions) && alarm.comboMissions.length > 0));
  const showChallenge = hasChallenge && !challengeCompleted;

  const exitScreen = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/alarms');
  }, [router]);

  // Block Android hardware back button while alarm is ringing
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  // Acoustic halo animation
  useEffect(() => {
    if (showChallenge) return;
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
        Animated.delay(750),
        Animated.timing(wave2, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    const loop3 = Animated.loop(
      Animated.sequence([
        Animated.delay(1500),
        Animated.timing(wave3, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop1.start();
    loop2.start();
    loop3.start();
    return () => {
      loop1.stop();
      loop2.stop();
      loop3.stop();
    };
  }, [showChallenge, wave1, wave2, wave3]);

  // Audio, keep-awake, and sunrise brightness ramp (with cleanup/restore)
  const alarmRef = useRef(alarm);
  alarmRef.current = alarm;
  useEffect(() => {
    const active = alarmRef.current;
    let cleanedUp = false;
    let originalBrightness = null;
    if (Platform.OS !== 'web') {
      KeepAwake?.activateKeepAwakeAsync?.('alarm_ringing').catch?.(() => {});
      if (active.sunriseGlow && Brightness?.getBrightnessAsync) {
        Brightness.getBrightnessAsync()
          .then((val) => {
            if (cleanedUp) {
              Brightness?.setBrightnessAsync?.(val).catch?.(() => {});
            } else {
              originalBrightness = val;
            }
          })
          .catch(() => {});
      }
    }

    audioEngine.startAlarmSound({
      soundId: active.soundId || 'morning_clock',
      volume: active.volume ?? 0.9,
      crescendo: active.crescendo ?? true,
      vibrate: active.vibrate ?? true,
      vibrationPattern: active.vibrationPattern || 'pulse',
      loop: true,
    });

    let sunriseTimer = null;
    let powerUpTimer = null;
    if (active.sunriseGlow) {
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

    if (active.soundPowerUp && active.soundId !== 'silent') {
      const waitMs = Math.max(15, Number(active.powerUpSeconds) || 35) * 1000;
      powerUpTimer = setTimeout(() => {
        if (cleanedUp) return;
        setPowerUpActive(true);
        setVolumeBoosted(true);
        audioEngine.startAlarmSound({
          soundId: 'alert_alarm',
          volume: 1,
          crescendo: false,
          vibrate: true,
          vibrationPattern: 'intense',
          loop: true,
        });
      }, waitMs);
    }

    return () => {
      cleanedUp = true;
      if (sunriseTimer) clearInterval(sunriseTimer);
      if (powerUpTimer) clearTimeout(powerUpTimer);
      if (emergencyTimerRef.current) clearInterval(emergencyTimerRef.current);
      audioEngine.stopAlarmSound();
      if (Platform.OS !== 'web') {
        KeepAwake?.deactivateKeepAwake?.('alarm_ringing').catch?.(() => {});
        if (originalBrightness !== null) {
          Brightness?.setBrightnessAsync?.(originalBrightness).catch?.(() => {});
        }
      }
    };
  }, [alarm.id]);

  const stopSpeech = useCallback(() => {
    if (voiceTimerRef.current) {
      clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    const speech = getSpeechModule();
    if (speech && typeof speech.stop === 'function') {
      try {
        speech.stop();
      } catch {
        // ignore speech stop errors
      }
    }
    if (isMountedRef.current) {
      setIsSpeaking(false);
    }
  }, []);

  const speakAlarmLabel = useCallback(
    (phrase) => {
      const speech = getSpeechModule();
      if (!speech || !phrase) return;
      if (voiceTimerRef.current) {
        clearTimeout(voiceTimerRef.current);
        voiceTimerRef.current = null;
      }
      try {
        speech.stop?.();
        if (isMountedRef.current) setIsSpeaking(true);
        const finishSpeaking = () => {
          if (isMountedRef.current) setIsSpeaking(false);
        };
        speech.speak(phrase, {
          rate: 0.95,
          pitch: 1.0,
          onDone: finishSpeaking,
          onStopped: finishSpeaking,
          onError: finishSpeaking,
        });
      } catch {
        if (isMountedRef.current) setIsSpeaking(false);
      }
    },
    []
  );

  // Voice Label Reader: announce once after a short delay when enabled
  useEffect(() => {
    isMountedRef.current = true;
    hasAnnouncedRef.current = false;

    const shouldAnnounce =
      alarm.voiceLabel !== false && Boolean(spokenPhrase) && Boolean(getSpeechModule());

    if (shouldAnnounce) {
      voiceTimerRef.current = setTimeout(() => {
        voiceTimerRef.current = null;
        if (!isMountedRef.current || hasAnnouncedRef.current || actionLockRef.current) return;
        hasAnnouncedRef.current = true;
        speakAlarmLabel(spokenPhrase);
      }, VOICE_ANNOUNCE_DELAY_MS);
    }

    return () => {
      isMountedRef.current = false;
      stopSpeech();
    };
  }, [alarm.id, alarm.voiceLabel, spokenPhrase, speakAlarmLabel, stopSpeech]);

  const handleToggleSpeakLabel = useCallback(() => {
    haptic('light');
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    hasAnnouncedRef.current = true;
    speakAlarmLabel(spokenPhrase);
  }, [haptic, isSpeaking, speakAlarmLabel, spokenPhrase, stopSpeech]);

  const handleTurnOffCompletely = useCallback(async () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    stopSpeech();
    haptic('success');
    await dismissActiveAlarm(alarm);
    exitScreen();
  }, [alarm, dismissActiveAlarm, exitScreen, haptic, stopSpeech]);

  const handleChallengeComplete = useCallback(async () => {
    setChallengeCompleted(true);
    await handleTurnOffCompletely();
  }, [handleTurnOffCompletely]);

  const handleSnooze = useCallback(async () => {
    if (actionLockRef.current || !canSnooze) return;
    actionLockRef.current = true;
    stopSpeech();
    haptic('medium');
    await snoozeActiveAlarm(alarm, snoozeMins);
    exitScreen();
  }, [alarm, canSnooze, exitScreen, haptic, snoozeActiveAlarm, snoozeMins, stopSpeech]);

  const handleStopWithSnooze = useCallback(async () => {
    if (showChallenge) {
      await handleSnooze();
      return;
    }
    if (snoozeOnStop && canSnooze) {
      await handleSnooze();
      return;
    }
    await handleTurnOffCompletely();
  }, [canSnooze, handleSnooze, handleTurnOffCompletely, showChallenge, snoozeOnStop]);

  // Flip-to-snooze (Accelerometer z is in G-forces: ~+1 face up, ~-1 face down)
  useEffect(() => {
    if (!alarm.flipToSnooze || !canSnooze || !Accelerometer) return;
    let sub = null;
    let faceUpSeen = false;
    let triggered = false;
    try {
      Accelerometer.setUpdateInterval(250);
      sub = Accelerometer.addListener(({ z }) => {
        if (triggered) return;
        if (z > 0.7) faceUpSeen = true;
        if (faceUpSeen && z < -0.7) {
          triggered = true;
          handleSnooze();
        }
      });
    } catch {
      // ignore sensor errors
    }
    return () => sub?.remove?.();
  }, [alarm.flipToSnooze, canSnooze, handleSnooze]);

  const timeParts = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const w1Scale = wave1.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.95] });
  const w1Op = wave1.interpolate({ inputRange: [0, 1], outputRange: [0.42, 0] });
  const w2Scale = wave2.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.95] });
  const w2Op = wave2.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0] });
  const w3Scale = wave3.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.95] });
  const w3Op = wave3.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0] });

  const soundName = getAlarmSound(alarm.soundId)?.name || 'Alarm Tone';
  const snoozeTarget = new Date(now.getTime() + snoozeMins * 60 * 1000);
  const snoozeTargetParts = formatTimeParts(
    snoozeTarget.getHours(),
    snoozeTarget.getMinutes(),
    settings.use24Hour
  );
  const snoozeUntilStr = `${snoozeTargetParts.time}${snoozeTargetParts.period ? ` ${snoozeTargetParts.period}` : ''}`;

  const startEmergencyHold = () => {
    if (emergencyTimerRef.current) clearInterval(emergencyTimerRef.current);
    const startedAt = Date.now();
    const holdMs = 3000;
    emergencyTimerRef.current = setInterval(() => {
      const pct = Math.min(1, (Date.now() - startedAt) / holdMs);
      setEmergencyProgress(pct);
      if (pct >= 1) {
        clearInterval(emergencyTimerRef.current);
        emergencyTimerRef.current = null;
        haptic('warning');
        handleTurnOffCompletely();
      }
    }, 60);
  };

  const cancelEmergencyHold = () => {
    if (emergencyTimerRef.current) {
      clearInterval(emergencyTimerRef.current);
      emergencyTimerRef.current = null;
    }
    setEmergencyProgress(0);
  };

  const statusLabel = powerUpActive
    ? `${t('ringing.alarmRinging')} · ${t('ringing.maxVol')}`
    : showChallenge
    ? t('ringing.completeMission')
    : snoozeOnStop && canSnooze
    ? `${t('ringing.stop')} · ${t('ringing.snooze')} ${snoozeMins}m`
    : t('ringing.alarmRinging');

  const snoozeSubLabel =
    remainingSnoozes !== null
      ? `Until ${snoozeUntilStr} · ${remainingSnoozes} left`
      : `Until ${snoozeUntilStr}`;

  const handleBoostVolume = () => {
    haptic('heavy');
    audioEngine.setAlarmVolume(1);
    setVolumeBoosted(true);
  };

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: theme.ringingBg || '#0A0A0C',
          paddingTop: Math.max(insets.top, 20) + 16,
          paddingBottom: Math.max(insets.bottom, 20) + 24,
        },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[
          powerUpActive ? 'rgba(239,68,68,0.34)' : `${theme.accent}4D`,
          `${theme.accentGradEnd || theme.secondary || theme.accent}24`,
          'rgba(255,255,255,0.03)',
          `${theme.accent}32`,
        ]}
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.88, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.06)', 'transparent', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />

      {alarm.sunriseGlow && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#F59E0B', opacity: sunriseProgress * 0.14 },
          ]}
        />
      )}

      {/* Status Pill + Sound Meta */}
      <View style={styles.topStatusWrap}>
        <View
          style={[
            styles.statusPill,
            powerUpActive && styles.statusPillPowerUp,
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={
              powerUpActive
                ? ['rgba(239,68,68,0.28)', 'rgba(245,158,11,0.08)', 'rgba(255,255,255,0.02)']
                : ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.01)']
            }
            start={{ x: 0.08, y: 0 }}
            end={{ x: 0.92, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.pillSpecularTop}
          />
          <View
            style={[
              styles.statusDot,
              { backgroundColor: powerUpActive ? '#EF4444' : theme.accent },
            ]}
          />
          <Text style={styles.statusText}>{statusLabel}</Text>
        </View>
        <View style={styles.soundMetaRow}>
          <View style={styles.soundBadge}>
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.13)', 'rgba(255,255,255,0.02)']}
              start={{ x: 0.1, y: 0 }}
              end={{ x: 0.9, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', 'rgba(255,255,255,0.34)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.soundBadgeSpecular}
            />
            <Ionicons
              name={alarm.soundId === 'silent' ? 'volume-mute-outline' : 'musical-notes-outline'}
              size={12}
              color="rgba(255,255,255,0.78)"
            />
            <Text style={styles.soundBadgeText} numberOfLines={1}>
              {soundName}
            </Text>
          </View>
          {alarm.soundId !== 'silent' && (alarm.volume ?? 0.9) < 0.99 && !volumeBoosted && (
            <Pressable
              onPress={handleBoostVolume}
              hitSlop={8}
              style={({ pressed }) => [
                styles.boostBadge,
                {
                  borderColor: `${theme.accent}78`,
                  backgroundColor: `${theme.accent}2C`,
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0.22)', 'transparent']}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', 'rgba(255,255,255,0.48)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.soundBadgeSpecular}
              />
              <Ionicons name="volume-high" size={12} color="#FFFFFF" />
              <Text style={styles.boostBadgeText}>{t('ringing.maxVol')}</Text>
            </Pressable>
          )}
          {speechAvailable && Boolean(spokenPhrase) && (
            <Pressable
              onPress={handleToggleSpeakLabel}
              testID="alarm-speak-label-button"
              accessibilityRole="button"
              accessibilityLabel={
                isSpeaking ? t('ringing.muteLabel') : t('ringing.speakLabel')
              }
              hitSlop={8}
              style={({ pressed }) => [
                styles.voiceBadge,
                isSpeaking && {
                  borderColor: `${theme.accent}78`,
                  backgroundColor: `${theme.accent}28`,
                },
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.03)']}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', 'rgba(255,255,255,0.40)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.soundBadgeSpecular}
              />
              <Ionicons
                name={isSpeaking ? 'volume-mute-outline' : 'volume-medium-outline'}
                size={12}
                color={isSpeaking ? '#FFFFFF' : 'rgba(255,255,255,0.86)'}
              />
              <Text style={styles.voiceBadgeText}>
                {isSpeaking ? t('ringing.muteLabel') : t('ringing.speakLabel')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Center Hero (Compact when Challenge is active) */}
      <View style={[styles.centerHero, showChallenge && styles.centerHeroCompact]}>
        {!showChallenge && (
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
                  borderColor: theme.accentGradEnd || theme.secondary,
                  transform: [{ scale: w2Scale }],
                  opacity: w2Op,
                },
              ]}
            />
            <Animated.View
              style={[
                styles.haloRing,
                {
                  borderColor: '#FFFFFF',
                  transform: [{ scale: w3Scale }],
                  opacity: w3Op,
                },
              ]}
            />
            <View
              style={[
                styles.bellCore,
                {
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.42)',
                  backgroundColor: theme.accent,
                  shadowColor: theme.accent,
                  shadowOpacity: 0.85,
                  shadowRadius: 28,
                  shadowOffset: { width: 0, height: 0 },
                  elevation: 16,
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, theme.accentGradEnd || theme.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0.42)', 'rgba(255,255,255,0.06)', 'transparent']}
                start={{ x: 0.25, y: 0 }}
                end={{ x: 0.75, y: 0.68 }}
                style={StyleSheet.absoluteFill}
              />
              <View pointerEvents="none" style={styles.bellInnerBevel} />
              <Ionicons name="alarm" size={32} color="#FFFFFF" />
            </View>
          </View>
        )}

        <Text style={styles.dateStr}>{dateStr}</Text>
        <View style={styles.timeRow}>
          <Text style={[styles.hugeTime, { fontSize: showChallenge ? 42 : ui.ringingClock }]}>
            {timeParts.time}
          </Text>
          {!!timeParts.period && <Text style={styles.period}>{timeParts.period}</Text>}
        </View>
        <Text style={styles.alarmLabel} numberOfLines={1}>
          {alarm.label || 'Alarm'}
        </Text>
      </View>

      {/* Wake-Up Challenge Container */}
      {showChallenge && (
        <ScrollView
          style={styles.challengeScroll}
          contentContainerStyle={styles.challengeScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ChallengeScreen
            challengeId={alarm.challengeId}
            difficulty={alarm.challengeDifficulty}
            comboMissions={alarm.comboMissions}
            onComplete={handleChallengeComplete}
            theme={theme}
            onTick={() => haptic('light')}
          />
        </ScrollView>
      )}

      {/* Bottom Controls */}
      <View style={styles.actions}>
        {showChallenge ? (
          <View style={{ width: '100%', gap: 10 }}>
            {canSnooze && (
              <Pressable
                onPress={handleSnooze}
                testID="alarm-snooze-button"
                accessibilityRole="button"
                accessibilityLabel={`Snooze for ${snoozeMins} minutes`}
                style={({ pressed }) => [
                  styles.snoozeOutlineBtn,
                  { opacity: pressed ? 0.72 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.01)']}
                  start={{ x: 0.08, y: 0 }}
                  end={{ x: 0.92, y: 1 }}
                  style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
                />
                <View pointerEvents="none" style={styles.pillInnerBevel} />
                <LinearGradient
                  pointerEvents="none"
                  colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.buttonSpecularTop}
                />
                <Ionicons name="bed-outline" size={17} color="#FFFFFF" />
                <Text style={styles.snoozeOutlineText}>
                  {t('ringing.snooze')} {snoozeMins}m
                  {remainingSnoozes !== null ? ` (${remainingSnoozes} left)` : ''}
                </Text>
              </Pressable>
            )}
            <Pressable
              onPressIn={startEmergencyHold}
              onPressOut={cancelEmergencyHold}
              accessibilityRole="button"
              accessibilityLabel={t('ringing.holdEmergency')}
              style={styles.emergencyBtn}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(239,68,68,0.14)', 'rgba(255,255,255,0.02)']}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', 'rgba(255,196,196,0.34)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.buttonSpecularTop}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(239,68,68,0.58)', 'rgba(249,115,22,0.45)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={[
                  styles.emergencyFill,
                  { width: `${Math.round(emergencyProgress * 100)}%` },
                ]}
              />
              <Ionicons name="shield-half-outline" size={13} color="rgba(255,255,255,0.78)" />
              <Text style={styles.emergencyText}>
                {emergencyProgress > 0
                  ? `${t('ringing.holdEmergency')}… ${Math.ceil((1 - emergencyProgress) * 3)}s`
                  : `${t('ringing.emergencyStop')} (3s)`}
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Pressable
              onPress={handleStopWithSnooze}
              testID="alarm-stop-button"
              accessibilityRole="button"
              accessibilityLabel={snoozeOnStop && canSnooze ? t('ringing.stop') : t('ringing.turnOff')}
              style={({ pressed }) => [
                styles.stopBtn,
                {
                  overflow: 'hidden',
                  paddingVertical: 0,
                  shadowColor: theme.accent,
                  shadowOpacity: 0.52,
                  shadowRadius: 20,
                  shadowOffset: { width: 0, height: 8 },
                  elevation: 10,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, theme.accentGradEnd || theme.secondary || theme.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.stopBtnGrad}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0.04)', 'transparent']}
                  start={{ x: 0.15, y: 0 }}
                  end={{ x: 0.85, y: 0.8 }}
                  style={StyleSheet.absoluteFill}
                />
                <View pointerEvents="none" style={styles.pillInnerBevel} />
                <LinearGradient
                  pointerEvents="none"
                  colors={['transparent', 'rgba(255,255,255,0.68)', 'transparent']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.buttonSpecularTop}
                />
                <Text style={styles.stopBtnText}>
                  {snoozeOnStop && canSnooze ? t('ringing.stop') : t('ringing.turnOff')}
                </Text>
                {snoozeOnStop && canSnooze && (
                  <Text style={styles.stopSubText}>{snoozeSubLabel}</Text>
                )}
              </LinearGradient>
            </Pressable>

            <SlideToDismiss
              onDismiss={handleTurnOffCompletely}
              accent={theme.accent}
              secondary={theme.accentGradEnd || theme.secondary}
              label={t('ringing.slideToDismiss')}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topStatusWrap: {
    alignItems: 'center',
    gap: 8,
  },
  soundMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  soundBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
    position: 'relative',
  },
  soundBadgeSpecular: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1,
  },
  soundBadgeText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    color: 'rgba(255,255,255,0.82)',
  },
  boostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  boostBadgeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    color: '#FFFFFF',
  },
  voiceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    position: 'relative',
  },
  voiceBadgeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    color: 'rgba(255,255,255,0.88)',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    overflow: 'hidden',
    position: 'relative',
  },
  statusPillPowerUp: {
    borderColor: 'rgba(239,68,68,0.48)',
    backgroundColor: 'rgba(239,68,68,0.14)',
  },
  pillSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1,
  },
  pillInnerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  buttonSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.2,
  },
  bellInnerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 32,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.2,
  },
  centerHero: {
    alignItems: 'center',
  },
  centerHeroCompact: {
    marginTop: 8,
    marginBottom: 8,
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
    fontSize: 13,
    color: 'rgba(255,255,255,0.48)',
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
  compactTime: {
    fontSize: 48,
    letterSpacing: -1.6,
  },
  period: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 18,
    color: 'rgba(255,255,255,0.48)',
  },
  alarmLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 16,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  challengeScroll: {
    width: '100%',
    flex: 1,
    marginVertical: 10,
  },
  challengeScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  actions: {
    width: '100%',
    gap: 14,
    alignItems: 'center',
  },
  stopBtn: {
    width: '100%',
    minHeight: 60,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopBtnGrad: {
    width: '100%',
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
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
    color: 'rgba(255,255,255,0.82)',
    marginTop: 1,
  },
  snoozeOutlineBtn: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  snoozeOutlineText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  emergencyBtn: {
    width: '100%',
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.40)',
    backgroundColor: 'rgba(239,68,68,0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  emergencyFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  emergencyText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.82)',
  },
});