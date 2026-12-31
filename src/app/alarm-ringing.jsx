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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAlarmStore, useMinuteClock } from '../context/AlarmContext';
import SlideToDismiss from '../components/SlideToDismiss';
import ChallengeScreen from '../components/challenges/ChallengeScreen';
import MorningBriefingModal from '../components/MorningBriefingModal';
import MorningRoutineModal from '../components/MorningRoutineModal';
import { LiquidBackdrop, withAlpha } from '../components/LiquidGlass';
import { getAnalyticsSummary } from '../utils/wakeAnalytics';
import { audioEngine } from '../services/audioEngine';
import { stopNativeAlarm } from '../services/alarmScheduler';
import { getAlarmSound } from '../constants/sounds';
import { useCompactMetrics } from '../hooks/useResponsive';
import { useTranslation } from '../hooks/useTranslation';
import { formatTimeParts } from '../utils/time';
import { getShrunkSnoozeMinutes } from '../utils/quickAlarmParser';

let CameraView = null;
let CameraAPI = null;
try {
  const cam = require('expo-camera');
  CameraView = cam.CameraView;
  CameraAPI = cam.Camera;
} catch {
  CameraView = null;
  CameraAPI = null;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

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
  const ui = useCompactMetrics();
  const { t } = useTranslation();
  const now = useMinuteClock();
  const {
    settings,
    history,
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
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [routineOpen, setRoutineOpen] = useState(false);
  const [selectedMood, setSelectedMood] = useState(null);
  const [torchAllowed, setTorchAllowed] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const emergencyTimerRef = useRef(null);
  const voiceTimerRef = useRef(null);
  const hasAnnouncedRef = useRef(false);
  const isMountedRef = useRef(true);

  const actionLockRef = useRef(false);
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const wave3 = useRef(new Animated.Value(0)).current;
  const ledPulse = useRef(new Animated.Value(1)).current;

  const speechAvailable = Boolean(getSpeechModule());
  const trimmedLabel = typeof alarm.label === 'string' ? alarm.label.trim() : '';
  const spokenPhrase = trimmedLabel ? `Time to wake up. ${trimmedLabel}` : '';

  const usedSnoozes = snoozeTracker[alarm.id] || 0;
  const maxSnoozes = alarm.maxSnoozes ?? 5;
  const unlimitedSnooze = maxSnoozes === 99;
  const remainingSnoozes = unlimitedSnooze ? null : Math.max(0, maxSnoozes - usedSnoozes);
  const canSnooze = unlimitedSnooze || usedSnoozes < maxSnoozes;
  const snoozeMins = getShrunkSnoozeMinutes(
    alarm.snoozeMinutes || settings.defaultSnooze || 3,
    usedSnoozes,
    settings.smartSnoozeShrink !== false
  );
  const snoozeOnStop = alarm.snoozeOnStop !== false;
  const hasChallenge =
    Boolean(alarm.challengeId && alarm.challengeId !== 'none') ||
    (Array.isArray(alarm.comboMissions) && alarm.comboMissions.length > 0);
  const showChallenge = hasChallenge && !challengeCompleted;

  const dangerColor = theme.danger || '#FF453A';
  const signalColor = powerUpActive ? dangerColor : theme.accent;
  const signalEnd = powerUpActive
    ? '#FF7B3B'
    : theme.accentGradEnd || theme.secondary || theme.accent;
  const signalTextColor = powerUpActive ? '#FFFFFF' : theme.textOnAccent || '#FFFFFF';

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

  // Armed LED pulse indicator
  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ledPulse, {
          toValue: 0.25,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(ledPulse, {
          toValue: 1,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [ledPulse]);

  // Crisp concentric radar / signal ring animation
  useEffect(() => {
    if (showChallenge) return;
    const loop1 = Animated.loop(
      Animated.timing(wave1, {
        toValue: 1,
        duration: 2100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );
    const loop2 = Animated.loop(
      Animated.sequence([
        Animated.delay(700),
        Animated.timing(wave2, {
          toValue: 1,
          duration: 2100,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    const loop3 = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(wave3, {
          toValue: 1,
          duration: 2100,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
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
  const multiStageRef = useRef(Boolean(settings.multiStageAudio));
  multiStageRef.current = Boolean(settings.multiStageAudio);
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

    // Hand off seamlessly from any background native alarm service to the in-app
    // looping player (no echo, loops continuously until user snoozes or stops).
    stopNativeAlarm();
    const useMultiStage = multiStageRef.current && active.soundId !== 'silent';
    audioEngine.startAlarmSound({
      soundId: useMultiStage ? 'zen' : active.soundId || 'morning_clock',
      volume: useMultiStage ? 0.45 : active.volume ?? 0.9,
      crescendo: active.crescendo ?? true,
      vibrate: active.vibrate ?? true,
      vibrationPattern: active.vibrationPattern || 'pulse',
      loop: true,
    });

    let stage2Timer = null;
    if (useMultiStage) {
      stage2Timer = setTimeout(() => {
        if (cleanedUp) return;
        audioEngine.startAlarmSound({
          soundId: active.soundId || 'morning_clock',
          volume: active.volume ?? 0.9,
          crescendo: false,
          vibrate: true,
          vibrationPattern: active.vibrationPattern || 'pulse',
          loop: true,
        });
      }, 25000);
    }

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
      if (stage2Timer) clearTimeout(stage2Timer);
      if (sunriseTimer) clearInterval(sunriseTimer);
      if (powerUpTimer) clearTimeout(powerUpTimer);
      if (emergencyTimerRef.current) clearInterval(emergencyTimerRef.current);
      setTorchOn(false);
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

  const speakAlarmLabel = useCallback((phrase) => {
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
  }, []);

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

  // Optional smart flashlight pulse for deep sleepers (Android camera torch)
  useEffect(() => {
    if (!alarm.torchPulse || Platform.OS === 'web' || !CameraView) return;
    let active = true;
    let pulseTimer = null;
    (async () => {
      try {
        const perm = await CameraAPI?.getCameraPermissionsAsync?.();
        if (!perm?.granted || !active) return;
        setTorchAllowed(true);
        pulseTimer = setInterval(() => {
          setTorchOn((prev) => !prev);
        }, 700);
      } catch {
        // Torch optional
      }
    })();
    return () => {
      active = false;
      if (pulseTimer) clearInterval(pulseTimer);
      setTorchOn(false);
    };
  }, [alarm.torchPulse]);

  const handleTurnOffCompletely = useCallback(async () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    stopSpeech();
    setTorchOn(false);
    haptic('success');
    if (settings.morningBriefingEnabled !== false) {
      stopNativeAlarm();
      await audioEngine.stopAlarmSound();
      setBriefingOpen(true);
      return;
    }
    if (settings.morningRoutineAutoStart) {
      stopNativeAlarm();
      await audioEngine.stopAlarmSound();
      setRoutineOpen(true);
      return;
    }
    await dismissActiveAlarm(alarm);
    exitScreen();
  }, [
    alarm,
    dismissActiveAlarm,
    exitScreen,
    haptic,
    settings.morningBriefingEnabled,
    settings.morningRoutineAutoStart,
    stopSpeech,
  ]);

  const handleFinishBriefing = useCallback(async (mood = null) => {
    setSelectedMood(mood || null);
    setBriefingOpen(false);
    if (settings.morningRoutineAutoStart) {
      setRoutineOpen(true);
      return;
    }
    await dismissActiveAlarm(alarm, mood || null);
    exitScreen();
  }, [alarm, dismissActiveAlarm, exitScreen, settings.morningRoutineAutoStart]);

  const handleFinishRoutine = useCallback(async () => {
    setRoutineOpen(false);
    await dismissActiveAlarm(alarm, selectedMood);
    exitScreen();
  }, [alarm, dismissActiveAlarm, exitScreen, selectedMood]);

  const briefingStats = React.useMemo(() => {
    try {
      const s = getAnalyticsSummary(Array.isArray(history) ? history : [], { range: 'week' }).stats;
      return {
        streak: (Number(s?.currentStreak) || 0) + 1,
        onTimeRate: Number(s?.onTimeRate) || 100,
      };
    } catch {
      return { streak: 1, onTimeRate: 100 };
    }
  }, [history]);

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
  const flipEnabled =
    alarm.flipToSnooze !== undefined
      ? Boolean(alarm.flipToSnooze)
      : settings.flipToSnoozeGlobal !== false;
  useEffect(() => {
    if (!flipEnabled || !canSnooze || !Accelerometer) return;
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
  }, [flipEnabled, canSnooze, handleSnooze]);

  const timeParts = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);
  const dateStr = now
    .toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    })
    .toUpperCase();

  const w1Scale = wave1.interpolate({ inputRange: [0, 1], outputRange: [0.84, 1.96] });
  const w1Op = wave1.interpolate({ inputRange: [0, 1], outputRange: [0.62, 0] });
  const w2Scale = wave2.interpolate({ inputRange: [0, 1], outputRange: [0.84, 1.96] });
  const w2Op = wave2.interpolate({ inputRange: [0, 1], outputRange: [0.44, 0] });
  const w3Scale = wave3.interpolate({ inputRange: [0, 1], outputRange: [0.84, 1.96] });
  const w3Op = wave3.interpolate({ inputRange: [0, 1], outputRange: [0.28, 0] });

  const soundName = getAlarmSound(alarm.soundId)?.name || 'Alarm Tone';
  const snoozeTarget = new Date(now.getTime() + snoozeMins * 60 * 1000);
  const snoozeTargetParts = formatTimeParts(
    snoozeTarget.getHours(),
    snoozeTarget.getMinutes(),
    settings.use24Hour
  );
  const snoozeUntilStr = `${snoozeTargetParts.time}${
    snoozeTargetParts.period ? ` ${snoozeTargetParts.period}` : ''
  }`;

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

  const heroFontSize = showChallenge
    ? 44
    : ui.isTiny
    ? 60
    : ui.isSmall
    ? 70
    : Math.max(ui.ringingClock, 80);

  const showFeatureStrip =
    !showChallenge && (Boolean(alarm.sunriseGlow) || (Boolean(alarm.flipToSnooze) && canSnooze) || powerUpActive);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[
        styles.root,
        {
          backgroundColor: theme.ringingBg || '#000000',
          paddingTop: 12,
          paddingBottom: 14,
        },
      ]}
    >
      {/* Authentic Apple iOS 26 Liquid Glass breathing aurora backdrop */}
      <LiquidBackdrop theme={theme} secondaryColor={signalColor} intensity={1.5} />
      <LinearGradient
        pointerEvents="none"
        colors={[
          withAlpha(signalColor, powerUpActive ? 0.28 : 0.16),
          'transparent',
          withAlpha(signalEnd, 0.14),
        ]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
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

      {/* Top Armed Eyebrow + Sound Telemetry Chips */}
      <View style={styles.topStatusWrap}>
        <View
          style={[
            styles.statusTag,
            {
              borderColor: withAlpha(signalColor, powerUpActive ? 0.6 : 0.36),
              backgroundColor: withAlpha(signalColor, powerUpActive ? 0.18 : 0.1),
            },
          ]}
        >
          <Animated.View
            style={[
              styles.statusLed,
              {
                backgroundColor: signalColor,
                opacity: ledPulse,
              },
            ]}
          />
          <Text style={styles.statusText} numberOfLines={1}>
            {statusLabel}
          </Text>
        </View>

        <View style={styles.soundMetaRow}>
          <View style={styles.metaChip}>
            <Ionicons
              name={alarm.soundId === 'silent' ? 'volume-mute-outline' : 'musical-notes-outline'}
              size={11}
              color="rgba(255,255,255,0.68)"
            />
            <Text style={styles.metaChipText} numberOfLines={1}>
              {soundName}
            </Text>
          </View>

          {alarm.soundId !== 'silent' && (alarm.volume ?? 0.9) < 0.99 && !volumeBoosted && (
            <Pressable
              onPress={handleBoostVolume}
              hitSlop={8}
              style={({ pressed }) => [
                styles.boostChip,
                {
                  borderColor: withAlpha(signalColor, 0.62),
                  backgroundColor: withAlpha(signalColor, 0.22),
                  opacity: pressed ? 0.72 : 1,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                },
              ]}
            >
              <Ionicons name="volume-high" size={11} color="#FFFFFF" />
              <Text style={styles.boostChipText}>{t('ringing.maxVol')}</Text>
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
                styles.voiceChip,
                isSpeaking && {
                  borderColor: withAlpha(signalColor, 0.62),
                  backgroundColor: withAlpha(signalColor, 0.2),
                },
                {
                  opacity: pressed ? 0.72 : 1,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                },
              ]}
            >
              <Ionicons
                name={isSpeaking ? 'volume-mute-outline' : 'volume-medium-outline'}
                size={11}
                color={isSpeaking ? '#FFFFFF' : 'rgba(255,255,255,0.84)'}
              />
              <Text style={styles.voiceChipText}>
                {isSpeaking ? t('ringing.muteLabel') : t('ringing.speakLabel')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Center Hero Console (Compact when Challenge is active) */}
      <View style={[styles.centerHero, showChallenge && styles.centerHeroCompact]}>
        {!showChallenge && (
          <View style={styles.radarWrap}>
            {/* Crisp static reticle axes & base calibration circle */}
            <View
              pointerEvents="none"
              style={[
                styles.reticleRing,
                { borderColor: withAlpha(signalColor, 0.16) },
              ]}
            />
            <View
              pointerEvents="none"
              style={[styles.axisTickH, styles.axisLeft, { backgroundColor: withAlpha(signalColor, 0.28) }]}
            />
            <View
              pointerEvents="none"
              style={[styles.axisTickH, styles.axisRight, { backgroundColor: withAlpha(signalColor, 0.28) }]}
            />
            <View
              pointerEvents="none"
              style={[styles.axisTickV, styles.axisTop, { backgroundColor: withAlpha(signalColor, 0.28) }]}
            />
            <View
              pointerEvents="none"
              style={[styles.axisTickV, styles.axisBottom, { backgroundColor: withAlpha(signalColor, 0.28) }]}
            />

            {/* Sharp pulsing concentric signal rings */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.radarRing,
                {
                  borderColor: signalColor,
                  transform: [{ scale: w1Scale }],
                  opacity: w1Op,
                },
              ]}
            />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.radarRing,
                {
                  borderColor: signalEnd,
                  transform: [{ scale: w2Scale }],
                  opacity: w2Op,
                },
              ]}
            />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.radarRing,
                {
                  borderColor: 'rgba(255,255,255,0.6)',
                  transform: [{ scale: w3Scale }],
                  opacity: w3Op,
                },
              ]}
            />

            {/* Machined signal core */}
            <View style={styles.signalCore}>
              <LinearGradient
                colors={[signalColor, signalEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View pointerEvents="none" style={styles.coreInnerRim} />
              <Ionicons name="alarm" size={28} color={signalTextColor} />
            </View>
          </View>
        )}

        <Text style={styles.dateStr}>{dateStr}</Text>

        <View style={styles.timeRow}>
          <Text
            style={[
              styles.hugeTime,
              {
                fontSize: heroFontSize,
                lineHeight: Math.round(heroFontSize * 1.04),
              },
            ]}
          >
            {timeParts.time}
          </Text>
          {!!timeParts.period && (
            <Text style={[styles.period, { color: withAlpha(signalColor, 0.92) }]}>
              {timeParts.period}
            </Text>
          )}
        </View>

        {/* Alarm Label Nameplate Tag */}
        <View style={styles.labelTag}>
          <View style={[styles.labelLedRail, { backgroundColor: signalColor }]} />
          <Text style={styles.alarmLabel} numberOfLines={1}>
            {alarm.label || 'Alarm'}
          </Text>
        </View>

        {/* Active Wake Telemetry Strip (real alarm flags only) */}
        {showFeatureStrip && (
          <View style={styles.telemetryStrip}>
            {alarm.sunriseGlow && (
              <View style={styles.telemetryItem}>
                <Ionicons name="sunny-outline" size={11} color="#F5B041" />
                <Text style={styles.telemetryText}>
                  SUNRISE {Math.round(sunriseProgress * 100)}%
                </Text>
              </View>
            )}
            {alarm.sunriseGlow && (alarm.flipToSnooze && canSnooze) && (
              <View style={styles.telemetrySep} />
            )}
            {alarm.flipToSnooze && canSnooze && (
              <View style={styles.telemetryItem}>
                <Ionicons name="phone-portrait-outline" size={11} color="rgba(255,255,255,0.68)" />
                <Text style={styles.telemetryText}>FLIP TO SNOOZE</Text>
              </View>
            )}
            {powerUpActive && (alarm.sunriseGlow || (alarm.flipToSnooze && canSnooze)) && (
              <View style={styles.telemetrySep} />
            )}
            {powerUpActive && (
              <View style={styles.telemetryItem}>
                <Ionicons name="warning-outline" size={11} color={dangerColor} />
                <Text style={[styles.telemetryText, { color: dangerColor }]}>
                  BOOSTED
                </Text>
              </View>
            )}
          </View>
        )}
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

      {/* Bottom Hardware Wake Console */}
      <View style={styles.actions}>
        {showChallenge ? (
          <View style={styles.challengeActionsWrap}>
            {canSnooze && (
              <Pressable
                onPress={handleSnooze}
                testID="alarm-snooze-button"
                accessibilityRole="button"
                accessibilityLabel={`Snooze for ${snoozeMins} minutes`}
                style={({ pressed }) => [
                  styles.snoozeConsoleKey,
                  {
                    borderColor: withAlpha(signalColor, 0.36),
                    opacity: pressed ? 0.8 : 1,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                  },
                ]}
              >
                <View style={styles.snoozeKeyLeft}>
                  <View
                    style={[
                      styles.snoozeIconBox,
                      {
                        backgroundColor: withAlpha(signalColor, 0.16),
                        borderColor: withAlpha(signalColor, 0.34),
                      },
                    ]}
                  >
                    <Ionicons name="bed-outline" size={17} color={signalColor} />
                  </View>
                  <Text style={styles.snoozeConsoleText}>
                    {t('ringing.snooze')} {snoozeMins}m
                  </Text>
                </View>
                {remainingSnoozes !== null && (
                  <View style={styles.countChip}>
                    <Text style={styles.countChipText}>
                      {remainingSnoozes} left
                    </Text>
                  </View>
                )}
              </Pressable>
            )}

            <Pressable
              onPressIn={startEmergencyHold}
              onPressOut={cancelEmergencyHold}
              accessibilityRole="button"
              accessibilityLabel={t('ringing.holdEmergency')}
              style={[
                styles.emergencyBtn,
                { borderColor: withAlpha(dangerColor, 0.45) },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[withAlpha(dangerColor, 0.62), 'rgba(255,123,59,0.52)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={[
                  styles.emergencyFill,
                  { width: `${Math.round(emergencyProgress * 100)}%` },
                ]}
              />
              <Ionicons name="shield-half-outline" size={13} color="rgba(255,255,255,0.82)" />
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
              accessibilityLabel={
                snoozeOnStop && canSnooze ? t('ringing.stop') : t('ringing.turnOff')
              }
              style={({ pressed }) => [
                styles.stopKey,
                {
                  borderColor: withAlpha(signalColor, 0.5),
                  opacity: pressed ? 0.85 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <View
                style={[
                  styles.stopKeyRail,
                  { backgroundColor: signalColor },
                ]}
              />
              <View
                style={[
                  styles.stopIconWell,
                  {
                    backgroundColor: withAlpha(signalColor, 0.16),
                    borderColor: withAlpha(signalColor, 0.36),
                  },
                ]}
              >
                <Ionicons
                  name={snoozeOnStop && canSnooze ? 'bed-outline' : 'power-outline'}
                  size={20}
                  color={signalColor}
                />
              </View>
              <View style={styles.stopTextCol}>
                <Text style={styles.stopKeyText}>
                  {snoozeOnStop && canSnooze ? t('ringing.stop') : t('ringing.turnOff')}
                </Text>
                {snoozeOnStop && canSnooze && (
                  <Text style={styles.stopSubText}>{snoozeSubLabel}</Text>
                )}
              </View>
              {snoozeOnStop && canSnooze && (
                <View
                  style={[
                    styles.snoozeMinBadge,
                    {
                      backgroundColor: withAlpha(signalColor, 0.16),
                      borderColor: withAlpha(signalColor, 0.38),
                    },
                  ]}
                >
                  <Text style={[styles.snoozeMinBadgeText, { color: signalColor }]}>
                    +{snoozeMins}M
                  </Text>
                </View>
              )}
            </Pressable>

            <SlideToDismiss
              onDismiss={handleTurnOffCompletely}
              accent={signalColor}
              secondary={signalEnd}
              textOnAccent={signalTextColor}
              label={t('ringing.slideToDismiss')}
            />
          </>
        )}
      </View>

      {torchAllowed && CameraView && (
        <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}>
          <CameraView facing="back" enableTorch={torchOn} style={{ width: 1, height: 1 }} />
        </View>
      )}

      {briefingOpen && (
        <MorningBriefingModal
          visible={briefingOpen}
          onClose={handleFinishBriefing}
          onStartRoutine={(mood) => {
            setSelectedMood(mood || null);
            setBriefingOpen(false);
            setRoutineOpen(true);
          }}
          theme={theme}
          streak={briefingStats.streak}
          onTimeRate={briefingStats.onTimeRate}
          use24Hour={settings.use24Hour}
          alarmLabel={alarm.label || ''}
        />
      )}

      {routineOpen && (
        <MorningRoutineModal
          visible={routineOpen}
          onClose={handleFinishRoutine}
          theme={theme}
          steps={settings.morningRoutineSteps}
          haptic={haptic}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
  },
  topArmedEdge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  cornerBracket: {
    position: 'absolute',
    width: 14,
    height: 14,
  },
  cornerTL: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  cornerTR: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  cornerBL: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  cornerBR: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  topStatusWrap: {
    alignItems: 'center',
    gap: 10,
    maxWidth: '100%',
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusLed: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  soundMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  metaChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    color: 'rgba(255,255,255,0.78)',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  boostChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  boostChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    color: '#FFFFFF',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  voiceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  voiceChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    color: 'rgba(255,255,255,0.88)',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  centerHero: {
    alignItems: 'center',
    width: '100%',
  },
  centerHeroCompact: {
    marginTop: 6,
    marginBottom: 8,
  },
  radarWrap: {
    width: 152,
    height: 152,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  reticleRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: StyleSheet.hairlineWidth,
  },
  axisTickH: {
    position: 'absolute',
    width: 10,
    height: 1,
  },
  axisLeft: {
    left: 10,
  },
  axisRight: {
    right: 10,
  },
  axisTickV: {
    position: 'absolute',
    width: 1,
    height: 10,
  },
  axisTop: {
    top: 10,
  },
  axisBottom: {
    bottom: 10,
  },
  radarRing: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1.2,
  },
  signalCore: {
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.34)',
  },
  coreInnerRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 29,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  dateStr: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    color: 'rgba(255,255,255,0.48)',
    marginBottom: 4,
    letterSpacing: 1.8,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  hugeTime: {
    fontFamily: 'Ubuntu_700Bold',
    color: '#FFFFFF',
    letterSpacing: -3.2,
    fontVariant: ['tabular-nums'],
  },
  period: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    letterSpacing: 1.2,
  },
  labelTag: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 7,
    paddingLeft: 14,
    paddingRight: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    maxWidth: '88%',
    overflow: 'hidden',
    position: 'relative',
  },
  labelLedRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  alarmLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14,
    color: 'rgba(255,255,255,0.92)',
    letterSpacing: 0.4,
  },
  telemetryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  telemetryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  telemetrySep: {
    width: 1,
    height: 11,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  telemetryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.0,
    color: 'rgba(255,255,255,0.68)',
    fontVariant: ['tabular-nums'],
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
    gap: 12,
    alignItems: 'center',
  },
  challengeActionsWrap: {
    width: '100%',
    gap: 10,
  },
  stopKey: {
    width: '100%',
    minHeight: 66,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  stopKeyRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  stopIconWell: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  stopKeyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  stopSubText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.62)',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  snoozeMinBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  snoozeMinBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  snoozeConsoleKey: {
    width: '100%',
    height: 54,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  snoozeKeyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  snoozeIconBox: {
    width: 32,
    height: 32,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snoozeConsoleText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  countChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  countChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    color: 'rgba(255,255,255,0.78)',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontVariant: ['tabular-nums'],
  },
  emergencyBtn: {
    width: '100%',
    height: 44,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,59,92,0.09)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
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
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.88)',
  },
});
