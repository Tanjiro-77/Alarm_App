import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle as SvgCircle,
  Defs as SvgDefs,
  LinearGradient as SvgLinearGradient,
  Path as SvgPath,
  Stop as SvgStop,
} from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore, useClock, useMinuteClock } from '../../context/AlarmContext';
import { showToast } from '../../components/Toast';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import GlowSwitch from '../../components/GlowSwitch';
import NightstandModal from '../../components/NightstandModal';
import BreathingModal from '../../components/BreathingModal';
import WeatherCard from '../../components/WeatherCard';
import { QuickNapBar } from '../../components/QuickNapBar';
import { audioEngine } from '../../services/audioEngine';
import { SLEEP_SOUNDS, getSleepSound } from '../../constants/sounds';
import {
  computeSleepCycles,
  formatTimeParts,
  getNextEnabledAlarm,
} from '../../utils/time';
import { loadSettings } from '../../services/storage';

const ROUTINE_STEPS = [
  { id: 'dim_lights', name: 'Dim Lights', icon: 'sunny-outline', defaultDuration: 5, color: '#F59E0B' },
  { id: 'no_screens', name: 'No Screens', icon: 'phone-portrait-outline', defaultDuration: 30, color: '#EF4444' },
  { id: 'stretch', name: 'Light Stretch', icon: 'body-outline', defaultDuration: 10, color: '#10B981' },
  { id: 'breathing', name: 'Breathing', icon: 'medkit-outline', defaultDuration: 5, color: '#3B82F6' },
  { id: 'reading', name: 'Read a Book', icon: 'book-outline', defaultDuration: 20, color: '#8B5CF6' },
  { id: 'journal', name: 'Journaling', icon: 'create-outline', defaultDuration: 10, color: '#EC4899' },
  { id: 'meditation', name: 'Meditation', icon: 'sparkles-outline', defaultDuration: 10, color: '#06B6D4' },
  { id: 'skincare', name: 'Skincare', icon: 'water-outline', defaultDuration: 10, color: '#F97316' },
];

const SOUND_VISUALS = {
  sleep_rain: { icon: 'rainy-outline', color: '#60A5FA', short: 'Rain' },
  white_noise: { icon: 'radio-outline', color: '#94A3B8', short: 'White Noise' },
  brown_noise: { icon: 'earth-outline', color: '#D97706', short: 'Brown Noise' },
  pink_noise: { icon: 'pulse-outline', color: '#F472B6', short: 'Pink Noise' },
  ocean_waves: { icon: 'water-outline', color: '#22D3EE', short: 'Ocean' },
  forest_ambience: { icon: 'leaf-outline', color: '#34D399', short: 'Forest' },
  fireplace: { icon: 'flame-outline', color: '#FB923C', short: 'Fireplace' },
  wind_chimes: { icon: 'sparkles-outline', color: '#A78BFA', short: 'Chimes' },
  train_rhythm: { icon: 'train-outline', color: '#818CF8', short: 'Night Train' },
  heartbeat: { icon: 'heart-outline', color: '#FB7185', short: 'Heartbeat' },
};

const getSoundVisual = (soundId) =>
  SOUND_VISUALS[soundId] || { icon: 'musical-notes-outline', color: '#8B7EF8', short: 'Ambience' };

const SOUND_DURATIONS = [15, 30, 45, 60];

const getSleepDurationLabel = (bedH, bedM, wakeH, wakeM) => {
  const bedTotal = bedH * 60 + bedM;
  const wakeTotal = wakeH * 60 + wakeM;
  const diff = (wakeTotal - bedTotal + 1440) % 1440 || 1440;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

const formatDisplayTime = (parts) =>
  `${parts.time}${parts.period ? ` ${parts.period}` : ''}`;

// Lightweight Apple Liquid Glass surface helpers (no nested BlurViews)
const getGlassBg = (theme, elevated = false) => {
  if (!theme.isDark) {
    return elevated ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.82)';
  }
  return elevated ? `${theme.cardElevated}EB` : `${theme.card}DC`;
};

const getSheetBg = (theme) =>
  theme.isDark ? `${theme.bgSecondary}F5` : 'rgba(250,251,254,0.96)';

const getRimColor = (theme) =>
  theme.rim || (theme.isDark ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.95)');

const getCycleTone = (quality, theme) => {
  if (quality === 'Optimal') return theme.success;
  if (quality === 'Good') return theme.accent;
  return theme.secondary;
};

function GlassTopRim({ theme, inset = 20, opacity = 1 }) {
  const rim = getRimColor(theme);
  return (
    <LinearGradient
      pointerEvents="none"
      colors={['transparent', rim, 'transparent']}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={[styles.specularRim, { left: inset, right: inset, opacity }]}
    />
  );
}

function GlassFrostSheen({ theme }) {
  const colors = theme.isDark
    ? ['rgba(255,255,255,0.07)', 'rgba(255,255,255,0.015)', 'transparent']
    : ['rgba(255,255,255,0.88)', 'rgba(255,255,255,0.32)', 'transparent'];
  return (
    <LinearGradient
      pointerEvents="none"
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.85, y: 0.9 }}
      style={StyleSheet.absoluteFill}
    />
  );
}

const LiveNightstandModal = React.memo(function LiveNightstandModal(props) {
  const now = useClock();
  return <NightstandModal {...props} now={now} />;
});

export default function SleepTabScreen() {
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const now = useMinuteClock();
  const { alarms, settings, theme, haptic, addAlarm, createQuickNap, updateSettings } = useAlarmStore();
  const { t } = useTranslation();

  const [nightstandOpen, setNightstandOpen] = useState(false);
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [cyclesOpen, setCyclesOpen] = useState(false);
  const [routineOpen, setRoutineOpen] = useState(false);
  const [soundSheetOpen, setSoundSheetOpen] = useState(false);

  const [soundPlaying, setSoundPlaying] = useState(false);
  const [selectedSoundId, setSelectedSoundId] = useState('sleep_rain');
  const [soundMins, setSoundMins] = useState(30);
  const [previewingId, setPreviewingId] = useState(null);
  const previewTimerRef = useRef(null);

  const [routineSteps, setRoutineSteps] = useState([]);
  const [routineReminderEnabled, setRoutineReminderEnabled] = useState(false);
  const [routineReminderTime, setRoutineReminderTime] = useState({ hour: 21, minute: 30 });
  const [customStepName, setCustomStepName] = useState('');

  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;
  const glassBg = getGlassBg(theme);
  const sunkenBg = theme.surfaceSunken || (theme.isDark ? 'rgba(4,6,14,0.46)' : 'rgba(15,23,42,0.04)');
  const rimColor = getRimColor(theme);

  // Load saved routine on mount
  useEffect(() => {
    let mounted = true;
    const loadRoutine = async () => {
      const stored = await loadSettings();
      if (mounted && stored?.bedtimeRoutine) {
        setRoutineSteps(stored.bedtimeRoutine.steps || []);
        setRoutineReminderEnabled(Boolean(stored.bedtimeRoutine.reminderEnabled));
        setRoutineReminderTime(
          stored.bedtimeRoutine.reminderTime || { hour: 21, minute: 30 }
        );
      }
    };
    loadRoutine();
    return () => {
      mounted = false;
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    };
  }, []);

  const persistRoutine = async (
    nextSteps = routineSteps,
    nextEnabled = routineReminderEnabled,
    nextTime = routineReminderTime
  ) => {
    // Go through the shared context so the routine is kept in sync with the
    // rest of settings (and never clobbered by other settings updates).
    await updateSettings({
      bedtimeRoutine: {
        steps: nextSteps,
        reminderEnabled: nextEnabled,
        reminderTime: nextTime,
      },
    });
  };

  const nextAlarmInfo = useMemo(() => getNextEnabledAlarm(alarms, now), [alarms, now]);
  const wakeParts = formatTimeParts(
    settings.wakeTargetHour,
    settings.wakeTargetMinute,
    settings.use24Hour
  );
  const bedParts = formatTimeParts(
    settings.bedtimeHour,
    settings.bedtimeMinute,
    settings.use24Hour
  );
  const sleepDurationLabel = useMemo(
    () =>
      getSleepDurationLabel(
        settings.bedtimeHour,
        settings.bedtimeMinute,
        settings.wakeTargetHour,
        settings.wakeTargetMinute
      ),
    [
      settings.bedtimeHour,
      settings.bedtimeMinute,
      settings.wakeTargetHour,
      settings.wakeTargetMinute,
    ]
  );

  const targetHoursValue = useMemo(() => {
    const bedTotal = settings.bedtimeHour * 60 + settings.bedtimeMinute;
    const wakeTotal = settings.wakeTargetHour * 60 + settings.wakeTargetMinute;
    const diff = (wakeTotal - bedTotal + 1440) % 1440 || 1440;
    return Number.isInteger(diff / 60) ? String(diff / 60) : (diff / 60).toFixed(1);
  }, [
    settings.bedtimeHour,
    settings.bedtimeMinute,
    settings.wakeTargetHour,
    settings.wakeTargetMinute,
  ]);

  const getCycleQualityLabel = (quality) => {
    if (quality === 'Optimal') return t('sleep.quality.optimal', 'Optimal');
    if (quality === 'Good') return t('sleep.quality.good', 'Good');
    if (quality === 'Power') return t('sleep.quality.power', 'Power');
    return quality;
  };

  const cycles = useMemo(
    () =>
      computeSleepCycles(
        settings.wakeTargetHour,
        settings.wakeTargetMinute,
        settings.use24Hour
      ),
    [settings.use24Hour, settings.wakeTargetHour, settings.wakeTargetMinute]
  );

  const stepWakeTarget = (deltaMins) => {
    haptic('light');
    let total = settings.wakeTargetHour * 60 + settings.wakeTargetMinute + deltaMins;
    total = ((total % 1440) + 1440) % 1440;
    updateSettings({
      wakeTargetHour: Math.floor(total / 60),
      wakeTargetMinute: total % 60,
    });
  };

  const stepBedtime = (deltaMins) => {
    haptic('light');
    let total = settings.bedtimeHour * 60 + settings.bedtimeMinute + deltaMins;
    total = ((total % 1440) + 1440) % 1440;
    updateSettings({
      bedtimeHour: Math.floor(total / 60),
      bedtimeMinute: total % 60,
    });
  };

  const stopPreview = async () => {
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    if (previewingId) {
      setPreviewingId(null);
      if (!soundPlaying) {
        await audioEngine.stopSleepAmbience();
      } else {
        await audioEngine.startSleepAmbience(selectedSoundId, 0.5, soundMins);
      }
    }
  };

  const handlePreviewSound = async (soundId) => {
    haptic('light');
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }

    if (previewingId === soundId) {
      await stopPreview();
      return;
    }

    setPreviewingId(soundId);
    await audioEngine.startSleepAmbience(soundId, 0.5, 1);
    previewTimerRef.current = setTimeout(async () => {
      setPreviewingId(null);
      if (!soundPlaying) {
        await audioEngine.stopSleepAmbience();
      } else {
        await audioEngine.startSleepAmbience(selectedSoundId, 0.5, soundMins);
      }
    }, 3500);
  };

  const closeSoundSheet = async () => {
    await stopPreview();
    setSoundSheetOpen(false);
  };

  const selectSound = async (soundId) => {
    haptic('light');
    setSelectedSoundId(soundId);
    if (soundPlaying) {
      await audioEngine.startSleepAmbience(soundId, 0.5, soundMins);
    }
  };

  const toggleSound = async () => {
    haptic('medium');
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
      setPreviewingId(null);
    }

    if (soundPlaying) {
      await audioEngine.stopSleepAmbience();
      setSoundPlaying(false);
    } else {
      await audioEngine.startSleepAmbience(selectedSoundId, 0.5, soundMins);
      setSoundPlaying(true);
    }
  };

  const cycleSoundDuration = async () => {
    haptic('light');
    const idx = SOUND_DURATIONS.indexOf(soundMins);
    const nextMins = SOUND_DURATIONS[(idx + 1) % SOUND_DURATIONS.length];
    setSoundMins(nextMins);
    if (soundPlaying) {
      await audioEngine.startSleepAmbience(selectedSoundId, 0.5, nextMins);
    }
  };

  const handleStartNap = async (minutes) => {
    if (typeof createQuickNap === 'function') {
      return createQuickNap(minutes);
    }
    const target = new Date(Date.now() + minutes * 60 * 1000);
    return addAlarm({
      hour: target.getHours(),
      minute: target.getMinutes(),
      label: `${minutes}m Power Nap`,
      category: 'Nap',
      enabled: true,
      repeatDays: [],
      soundId: 'sunrise',
      crescendo: true,
      sunriseGlow: true,
      snoozeMinutes: 3,
      snoozeOnStop: true,
      challengeId: 'none',
      challengeDifficulty: null,
    });
  };

  const createWakeAlarm = async () => {
    setCyclesOpen(false);
    haptic('success');
    await addAlarm({
      hour: settings.wakeTargetHour,
      minute: settings.wakeTargetMinute,
      label: 'Morning Wake',
      repeatDays: [1, 2, 3, 4, 5],
      soundId: 'sunrise',
      crescendo: true,
      sunriseGlow: true,
      snoozeMinutes: 3,
      snoozeOnStop: true,
    });
    showToast(`Alarm set for ${formatDisplayTime(wakeParts)}`, 'success', 2400);
  };

  const routineReminderParts = formatTimeParts(
    routineReminderTime.hour,
    routineReminderTime.minute,
    settings.use24Hour
  );

  const addRoutineStep = (stepId) => {
    const stepDef = ROUTINE_STEPS.find((s) => s.id === stepId);
    if (!stepDef || routineSteps.some((s) => s.id === stepId)) return;

    haptic('light');
    setRoutineSteps((prev) => [
      ...prev,
      {
        id: stepDef.id,
        name: stepDef.name,
        icon: stepDef.icon,
        duration: stepDef.defaultDuration,
        color: stepDef.color,
      },
    ]);
  };

  const addCustomRoutineStep = () => {
    const trimmed = customStepName.trim();
    if (!trimmed) return;
    haptic('light');
    setRoutineSteps((prev) => [
      ...prev,
      {
        id: `custom_${Date.now()}`,
        name: trimmed,
        icon: 'sparkles-outline',
        duration: 10,
        color: '#64748B',
        custom: true,
      },
    ]);
    setCustomStepName('');
  };

  const removeRoutineStep = (id) => {
    haptic('light');
    setRoutineSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const updateStepDuration = (id, duration) => {
    haptic('light');
    setRoutineSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, duration: Math.max(1, Math.min(120, duration)) } : s))
    );
  };

  const moveStep = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= routineSteps.length) return;
    haptic('light');
    setRoutineSteps((prev) => {
      const next = [...prev];
      const [removed] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, removed);
      return next;
    });
  };

  const stepRoutineReminder = (deltaMins) => {
    haptic('light');
    const total = routineReminderTime.hour * 60 + routineReminderTime.minute + deltaMins;
    const normalized = ((total % 1440) + 1440) % 1440;
    const nextTime = { hour: Math.floor(normalized / 60), minute: normalized % 60 };
    setRoutineReminderTime(nextTime);
    const savedSteps = settings.bedtimeRoutine?.steps || [];
    persistRoutine(savedSteps, routineReminderEnabled, nextTime);
  };

  const applyCycleBedtime = (c, closeSheet = false) => {
    haptic('light');
    updateSettings({
      bedtimeHour: c.bedHour,
      bedtimeMinute: c.bedMinute,
      bedtimeReminderEnabled: true,
    });
    if (closeSheet) {
      setCyclesOpen(false);
    } else {
      showToast(`Bedtime set to ${c.label} (${c.cycles} cycles)`, 'success', 2000);
    }
  };

  const totalRoutineMinutes = routineSteps.reduce((sum, s) => sum + s.duration, 0);
  const selectedSound = getSleepSound(selectedSoundId);
  const selectedSoundVisual = getSoundVisual(selectedSoundId);
  const featuredSounds = useMemo(() => SLEEP_SOUNDS.slice(0, 6), []);

  const dockHeight = Math.max(insets.bottom, 10) + ui.dockHeight;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Calm ambient nocturnal wash */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          `${theme.accent}${theme.isDark ? '24' : '16'}`,
          `${theme.accentGradEnd || theme.secondary}${theme.isDark ? '12' : '0A'}`,
          'transparent',
        ]}
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={styles.topAura}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.secondary}${theme.isDark ? '14' : '0E'}`, 'transparent']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.3, y: 0.9 }}
        style={styles.cornerAura}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 14,
            paddingBottom: 28,
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>
              {t('sleep.header', 'Sleep')}
            </Text>
            <Text style={[styles.headerSub, { color: theme.textMuted }]}>
              {t('sleep.targetHours', { hours: targetHoursValue })} · {formatDisplayTime(bedParts)} → {formatDisplayTime(wakeParts)}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptic('light');
                setBreathingOpen(true);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Open guided breathing studio"
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: `${theme.success}${theme.isDark ? '22' : '18'}`,
                  borderColor: `${theme.success}4A`,
                  borderTopColor: rimColor,
                  transform: [{ scale: pressed ? 0.93 : 1 }],
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Ionicons name="leaf-outline" size={18} color={theme.success} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setCyclesOpen(true);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Sleep cycle calculator"
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: glassBg,
                  borderColor: theme.cardBorder,
                  borderTopColor: rimColor,
                  transform: [{ scale: pressed ? 0.93 : 1 }],
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Ionicons name="analytics-outline" size={18} color={theme.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setRoutineOpen(true);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Bedtime routine"
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: glassBg,
                  borderColor: theme.cardBorder,
                  borderTopColor: rimColor,
                  transform: [{ scale: pressed ? 0.93 : 1 }],
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Ionicons name="list-outline" size={18} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Sleep Schedule Hero Card */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: glassBg,
              borderColor: `${theme.accent}3A`,
            },
          ]}
        >
          <GlassFrostSheen theme={theme} />
          <LinearGradient
            pointerEvents="none"
            colors={[
              `${theme.accent}${theme.isDark ? '2C' : '16'}`,
              'transparent',
              `${theme.secondary}${theme.isDark ? '22' : '14'}`,
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <GlassTopRim theme={theme} inset={24} />
          <View
            pointerEvents="none"
            style={[
              styles.auraOrbTopRight,
              { backgroundColor: theme.secondary, opacity: theme.isDark ? 0.14 : 0.08 },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.auraOrbBottomLeft,
              { backgroundColor: theme.accent, opacity: theme.isDark ? 0.16 : 0.09 },
            ]}
          />

          {/* Nocturnal Twilight Horizon Arc */}
          <View style={styles.arcWrap}>
            <Svg width="100%" height={78} viewBox="0 0 320 78">
              <SvgDefs>
                <SvgLinearGradient id="sleepArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <SvgStop offset="0%" stopColor={theme.accent} />
                  <SvgStop offset="50%" stopColor={theme.accentGradEnd || '#8B7EF8'} />
                  <SvgStop offset="100%" stopColor={theme.secondary} />
                </SvgLinearGradient>
              </SvgDefs>
              {/* Soft base arc */}
              <SvgPath
                d="M 28 62 Q 160 -20 292 62"
                stroke={theme.cardBorder}
                strokeWidth={5}
                strokeLinecap="round"
                fill="none"
              />
              {/* Halo arc */}
              <SvgPath
                d="M 28 62 Q 160 -20 292 62"
                stroke="url(#sleepArcGrad)"
                strokeOpacity={theme.isDark ? 0.3 : 0.2}
                strokeWidth={12}
                strokeLinecap="round"
                fill="none"
              />
              {/* Main twilight arc */}
              <SvgPath
                d="M 28 62 Q 160 -20 292 62"
                stroke="url(#sleepArcGrad)"
                strokeWidth={4.5}
                strokeLinecap="round"
                fill="none"
              />
              {/* Delicate cycle zenith markers */}
              <SvgCircle cx={94} cy={32} r={2} fill={theme.text} fillOpacity={0.35} />
              <SvgCircle cx={160} cy={21} r={2.5} fill={theme.text} fillOpacity={0.5} />
              <SvgCircle cx={226} cy={32} r={2} fill={theme.text} fillOpacity={0.35} />
              {/* Bedtime moon node */}
              <SvgCircle cx={28} cy={62} r={10} fill={theme.accent} fillOpacity={0.26} />
              <SvgCircle cx={28} cy={62} r={4.5} fill={theme.accent} />
              {/* Wake sun node */}
              <SvgCircle cx={292} cy={62} r={10} fill={theme.secondary} fillOpacity={0.26} />
              <SvgCircle cx={292} cy={62} r={4.5} fill={theme.secondary} />
            </Svg>
            <View
              style={[
                styles.durationPill,
                {
                  backgroundColor: theme.isDark
                    ? `${theme.accent}24`
                    : 'rgba(255,255,255,0.88)',
                  borderColor: `${theme.accent}48`,
                  borderTopColor: rimColor,
                },
              ]}
            >
              <Text style={[styles.durationPillText, { color: theme.text }]}>
                {sleepDurationLabel} {t('sleep.header', 'Sleep').toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.scheduleTop}>
            <View
              style={[
                styles.scheduleWell,
                {
                  backgroundColor: sunkenBg,
                  borderColor: theme.cardBorder,
                  borderTopColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.9)',
                },
              ]}
            >
              <View style={styles.scheduleLabelRow}>
                <Ionicons name="bed-outline" size={13} color={theme.accent} />
                <Text style={[styles.scheduleLabel, { color: theme.textMuted }]}>
                  {t('sleep.bedtime', 'Bedtime').toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.scheduleTime, { color: theme.text }]}>
                {formatDisplayTime(bedParts)}
              </Text>
              <View style={styles.miniStepper}>
                <Pressable
                  onPress={() => stepBedtime(-15)}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.miniStepBtn,
                    {
                      backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.75)',
                      borderColor: theme.cardBorder,
                      opacity: pressed ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.miniStepText, { color: theme.textSecondary }]}>-15m</Text>
                </Pressable>
                <Pressable
                  onPress={() => stepBedtime(15)}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.miniStepBtn,
                    {
                      backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.75)',
                      borderColor: theme.cardBorder,
                      opacity: pressed ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.miniStepText, { color: theme.textSecondary }]}>+15m</Text>
                </Pressable>
              </View>
            </View>

            <View
              style={[
                styles.arrowBridge,
                {
                  backgroundColor: sunkenBg,
                  borderColor: theme.cardBorder,
                },
              ]}
            >
              <Ionicons name="arrow-forward" size={13} color={theme.textMuted} />
            </View>

            <View
              style={[
                styles.scheduleWell,
                {
                  backgroundColor: sunkenBg,
                  borderColor: theme.cardBorder,
                  borderTopColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.9)',
                  alignItems: 'flex-end',
                },
              ]}
            >
              <View style={styles.scheduleLabelRow}>
                <Ionicons name="sunny-outline" size={13} color={theme.secondary} />
                <Text style={[styles.scheduleLabel, { color: theme.textMuted }]}>
                  {t('sleep.wakeUp', 'Wake Up').toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.scheduleTime, { color: theme.text }]}>
                {formatDisplayTime(wakeParts)}
              </Text>
              <View style={styles.miniStepper}>
                <Pressable
                  onPress={() => stepWakeTarget(-15)}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.miniStepBtn,
                    {
                      backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.75)',
                      borderColor: theme.cardBorder,
                      opacity: pressed ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.miniStepText, { color: theme.textSecondary }]}>-15m</Text>
                </Pressable>
                <Pressable
                  onPress={() => stepWakeTarget(15)}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.miniStepBtn,
                    {
                      backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.75)',
                      borderColor: theme.cardBorder,
                      opacity: pressed ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.miniStepText, { color: theme.textSecondary }]}>+15m</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <View style={[styles.cardDivider, { backgroundColor: theme.cardBorder }]} />

          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Bedtime Reminder</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Daily nudge at {formatDisplayTime(bedParts)}
              </Text>
            </View>
            <GlowSwitch
              value={settings.bedtimeReminderEnabled}
              onValueChange={() => {
                haptic('medium');
                updateSettings({ bedtimeReminderEnabled: !settings.bedtimeReminderEnabled });
              }}
              theme={theme}
            />
          </View>
        </View>

        {/* Quick Power Nap Launcher */}
        <QuickNapBar
          onStartNap={handleStartNap}
          theme={theme}
          haptic={haptic}
          now={now}
          use24Hour={settings.use24Hour}
          skipSuccessHaptic={typeof createQuickNap === 'function'}
        />

        {/* Sleep Cycle Horizon Cards */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: glassBg,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          <GlassFrostSheen theme={theme} />
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}${theme.isDark ? '18' : '0E'}`, 'transparent', `${theme.success}${theme.isDark ? '14' : '0A'}`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <GlassTopRim theme={theme} inset={22} />

          <View style={[styles.rowBetween, { marginBottom: 12 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.cardEyebrow, { color: theme.accent }]}>
                {t('sleep.scheduleHero', 'Sleep Schedule').toUpperCase()}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textMuted, marginTop: 2 }]}>
                Optimal bedtimes for a {formatDisplayTime(wakeParts)} wake
              </Text>
            </View>
            <Pressable
              onPress={() => {
                haptic('light');
                setCyclesOpen(true);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Open sleep cycle calculator"
              style={({ pressed }) => [
                styles.glassPillLink,
                {
                  backgroundColor: sunkenBg,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <Text style={[styles.glassPillLinkText, { color: theme.textSecondary }]}>
                Calculator
              </Text>
              <Ionicons name="chevron-forward" size={12} color={theme.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizonScroll}
          >
            {cycles.map((c) => {
              const isSelected =
                settings.bedtimeHour === c.bedHour && settings.bedtimeMinute === c.bedMinute;
              const tone = getCycleTone(c.quality, theme);
              const fillPct = Math.min(100, Math.round((c.cycles / 6) * 100));
              return (
                <Pressable
                  key={c.cycles}
                  onPress={() => applyCycleBedtime(c, false)}
                  accessibilityRole="button"
                  accessibilityLabel={`Set bedtime to ${c.label}, ${c.cycles} cycles, ${c.sleepHours}`}
                  style={({ pressed }) => [
                    styles.horizonCard,
                    {
                      backgroundColor: isSelected
                        ? `${tone}${theme.isDark ? '24' : '16'}`
                        : sunkenBg,
                      borderColor: isSelected ? `${tone}68` : theme.cardBorder,
                      borderTopColor: isSelected ? rimColor : theme.cardBorder,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                >
                  <LinearGradient
                    pointerEvents="none"
                    colors={[`${tone}${isSelected ? '30' : '18'}`, 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.rowBetween}>
                    <View
                      style={[
                        styles.qualityDotBadge,
                        { backgroundColor: `${tone}22`, borderColor: `${tone}48` },
                      ]}
                    >
                      <View style={[styles.miniDot, { backgroundColor: tone }]} />
                      <Text style={[styles.qualityText, { color: tone }]}>
                        {getCycleQualityLabel(c.quality)}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={14} color={tone} />
                    )}
                  </View>
                  <Text style={[styles.horizonTime, { color: theme.text }]}>{c.label}</Text>
                  <Text style={[styles.horizonMeta, { color: theme.textMuted }]}>
                    {t('sleep.cyclesCount', { count: c.cycles })} · {c.sleepHours}
                  </Text>
                  <View style={[styles.horizonTrack, { backgroundColor: theme.cardBorder }]}>
                    <LinearGradient
                      colors={[tone, theme.accentGradEnd || tone]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.horizonFill, { width: `${fillPct}%` }]}
                    />
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Weather */}
        <WeatherCard
          location={{ autoLocation: true }}
          theme={theme}
          compact={false}
          showDetails={true}
        />

        {/* Guided Breathing Studio Hero Card */}
        <Pressable
          onPress={() => {
            haptic('medium');
            setBreathingOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Open guided breathing studio"
          style={({ pressed }) => [
            styles.breathingCard,
            {
              backgroundColor: glassBg,
              borderColor: `${theme.success}46`,
              transform: [{ scale: pressed ? 0.985 : 1 }],
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          <GlassFrostSheen theme={theme} />
          <LinearGradient
            pointerEvents="none"
            colors={[
              `${theme.success}${theme.isDark ? '28' : '18'}`,
              `${theme.accent}${theme.isDark ? '12' : '0A'}`,
              'transparent',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <GlassTopRim theme={theme} inset={22} />
          <View
            style={[
              styles.breathingIconWell,
              {
                borderColor: 'rgba(255,255,255,0.28)',
                shadowColor: theme.success,
              },
            ]}
          >
            <LinearGradient
              colors={[theme.success, '#38BDF8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Ionicons name="leaf" size={22} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardEyebrow, { color: theme.success }]}>
              WIND-DOWN STUDIO
            </Text>
            <Text style={[styles.breathingTitle, { color: theme.text }]}>
              Guided Breathing
            </Text>
            <Text style={[styles.breathingSub, { color: theme.textSecondary }]}>
              4-7-8 Sleep · Box Calm · Energize
            </Text>
          </View>
          <View
            style={[
              styles.startPill,
              {
                backgroundColor: `${theme.success}22`,
                borderColor: `${theme.success}4E`,
                borderTopColor: rimColor,
              },
            ]}
          >
            <Text style={[styles.startPillText, { color: theme.success }]}>START</Text>
          </View>
        </Pressable>

        {/* Sleep Sounds Glass Tile Deck */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: glassBg,
              borderColor: soundPlaying ? `${selectedSoundVisual.color}55` : theme.cardBorder,
            },
          ]}
        >
          <GlassFrostSheen theme={theme} />
          <LinearGradient
            pointerEvents="none"
            colors={[
              `${selectedSoundVisual.color}${theme.isDark ? (soundPlaying ? '2A' : '18') : '12'}`,
              'transparent',
              `${theme.secondary}${theme.isDark ? '12' : '08'}`,
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <GlassTopRim theme={theme} inset={22} />

          <View style={styles.rowBetween}>
            <Pressable
              onPress={() => {
                haptic('light');
                setSoundSheetOpen(true);
              }}
              style={({ pressed }) => [styles.leftRow, { opacity: pressed ? 0.65 : 1 }]}
            >
              <View
                style={[
                  styles.rowIconBadge,
                  {
                    backgroundColor: `${selectedSoundVisual.color}22`,
                    borderColor: `${selectedSoundVisual.color}48`,
                  },
                ]}
              >
                <Ionicons
                  name={selectedSoundVisual.icon}
                  size={17}
                  color={selectedSoundVisual.color}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {t('sleep.soundsSection', 'Sleep Sounds')}
                </Text>
                <Text
                  style={[
                    styles.rowSub,
                    { color: soundPlaying ? selectedSoundVisual.color : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {selectedSound.name}
                  {soundPlaying ? ` • Playing (${soundMins}m)` : ''}
                </Text>
              </View>
            </Pressable>

            <View style={styles.soundControls}>
              <Pressable
                onPress={cycleSoundDuration}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.durationChip,
                  {
                    backgroundColor: sunkenBg,
                    borderColor: theme.cardBorder,
                    opacity: pressed ? 0.5 : 1,
                  },
                ]}
              >
                <Text style={[styles.stepText, { color: theme.textSecondary }]}>{soundMins}m</Text>
              </Pressable>

              <Pressable
                onPress={toggleSound}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={soundPlaying ? 'Pause sleep sound' : 'Play sleep sound'}
                style={({ pressed }) => [
                  styles.playCircle,
                  {
                    overflow: 'hidden',
                    backgroundColor: soundPlaying ? selectedSoundVisual.color : sunkenBg,
                    borderColor: soundPlaying
                      ? 'rgba(255,255,255,0.28)'
                      : theme.cardBorder,
                    shadowColor: soundPlaying ? selectedSoundVisual.color : 'transparent',
                    shadowOpacity: soundPlaying ? 0.45 : 0,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 3 },
                    elevation: soundPlaying ? 5 : 0,
                    transform: [{ scale: pressed ? 0.92 : 1 }],
                  },
                ]}
              >
                {soundPlaying && (
                  <LinearGradient
                    colors={[selectedSoundVisual.color, theme.accentGradEnd || selectedSoundVisual.color]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}
                <Ionicons
                  name={soundPlaying ? 'pause' : 'play'}
                  size={15}
                  color={soundPlaying ? '#FFFFFF' : theme.text}
                />
              </Pressable>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.soundTilesScroll}
          >
            {featuredSounds.map((sound) => {
              const visual = getSoundVisual(sound.id);
              const active = selectedSoundId === sound.id;
              return (
                <Pressable
                  key={sound.id}
                  onPress={() => selectSound(sound.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${sound.name}`}
                  style={({ pressed }) => [
                    styles.soundTile,
                    {
                      backgroundColor: active
                        ? `${visual.color}${theme.isDark ? '24' : '18'}`
                        : sunkenBg,
                      borderColor: active ? `${visual.color}65` : theme.cardBorder,
                      borderTopColor: active ? rimColor : theme.cardBorder,
                      transform: [{ scale: pressed ? 0.95 : 1 }],
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.soundTileIcon,
                      {
                        backgroundColor: active
                          ? `${visual.color}2E`
                          : theme.isDark
                          ? 'rgba(255,255,255,0.06)'
                          : 'rgba(255,255,255,0.8)',
                        borderColor: `${visual.color}${active ? '58' : '30'}`,
                      },
                    ]}
                  >
                    <Ionicons name={visual.icon} size={17} color={visual.color} />
                  </View>
                  <Text
                    style={[
                      styles.soundTileLabel,
                      { color: active ? theme.text : theme.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {visual.short}
                  </Text>
                  <Text style={[styles.soundTileCat, { color: theme.textMuted }]} numberOfLines={1}>
                    {active && soundPlaying ? 'Playing' : sound.category}
                  </Text>
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => {
                haptic('light');
                setSoundSheetOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Browse all sleep sounds"
              style={({ pressed }) => [
                styles.soundTile,
                styles.soundTileMore,
                {
                  backgroundColor: sunkenBg,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.soundTileIcon,
                  {
                    backgroundColor: theme.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.7)',
                    borderColor: theme.cardBorder,
                  },
                ]}
              >
                <Ionicons name="grid-outline" size={16} color={theme.textSecondary} />
              </View>
              <Text style={[styles.soundTileLabel, { color: theme.textSecondary }]}>
                All {SLEEP_SOUNDS.length}
              </Text>
              <Text style={[styles.soundTileCat, { color: theme.textMuted }]}>Library</Text>
            </Pressable>
          </ScrollView>
        </View>

        {/* Bedside Nightstand Clock Card */}
        <Pressable
          onPress={() => {
            haptic('light');
            setNightstandOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Open nightstand clock"
          style={({ pressed }) => [
            styles.nightstandCard,
            {
              backgroundColor: glassBg,
              borderColor: theme.cardBorder,
              transform: [{ scale: pressed ? 0.985 : 1 }],
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          <GlassFrostSheen theme={theme} />
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}${theme.isDark ? '18' : '0E'}`, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0.8 }}
            style={StyleSheet.absoluteFill}
          />
          <GlassTopRim theme={theme} inset={22} />
          <View style={styles.leftRow}>
            <View
              style={[
                styles.rowIconBadge,
                {
                  backgroundColor: `${theme.accent}1E`,
                  borderColor: `${theme.accent}42`,
                },
              ]}
            >
              <Ionicons name="moon-outline" size={16} color={theme.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('sleep.nightstandLink', 'Nightstand Mode')}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                {t('sleep.nightstandSub', 'Dim bedside clock with weather & next alarm')}
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.chevronCircle,
              { backgroundColor: sunkenBg, borderColor: theme.cardBorder },
            ]}
          >
            <Ionicons name="chevron-forward" size={14} color={theme.textSecondary} />
          </View>
        </Pressable>

        {/* Bedtime Routine Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: glassBg,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          <GlassFrostSheen theme={theme} />
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.success}${theme.isDark ? '16' : '0D'}`, 'transparent', `${theme.accent}${theme.isDark ? '12' : '08'}`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <GlassTopRim theme={theme} inset={22} />

          <Pressable
            onPress={() => {
              haptic('light');
              setRoutineOpen(true);
            }}
            style={({ pressed }) => [styles.rowBetween, { opacity: pressed ? 0.65 : 1 }]}
          >
            <View style={styles.leftRow}>
              <View
                style={[
                  styles.rowIconBadge,
                  {
                    backgroundColor: `${theme.success}1E`,
                    borderColor: `${theme.success}44`,
                  },
                ]}
              >
                <Ionicons name="list-outline" size={16} color={theme.success} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {t('sleep.routineSection', 'Bedtime Routine')}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  {routineSteps.length > 0
                    ? `${routineSteps.length} steps • ${totalRoutineMinutes}m wind-down`
                    : t('sleep.routineSubtitle', 'Wind down with simple nightly habits')}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.glassPillLink,
                {
                  backgroundColor: `${theme.accent}1A`,
                  borderColor: `${theme.accent}42`,
                },
              ]}
            >
              <Text style={[styles.actionLink, { color: theme.accent }]}>
                {routineSteps.length > 0 ? 'Edit' : 'Add'}
              </Text>
            </View>
          </Pressable>

          {routineSteps.length > 0 ? (
            <View style={styles.routinePreview}>
              {/* Segmented wind-down timeline bar */}
              <View style={[styles.routineBarTrack, { backgroundColor: sunkenBg }]}>
                {routineSteps.map((step) => (
                  <View
                    key={`bar_${step.id}`}
                    style={[
                      styles.routineBarSeg,
                      {
                        flex: Math.max(1, step.duration),
                        backgroundColor: step.color,
                      },
                    ]}
                  />
                ))}
              </View>

              <View style={styles.routineStepTiles}>
                {routineSteps.slice(0, 4).map((step) => (
                  <View
                    key={step.id}
                    style={[
                      styles.routineStepTile,
                      {
                        backgroundColor: sunkenBg,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.routineStepIconWrap,
                        { backgroundColor: `${step.color}20`, borderColor: `${step.color}42` },
                      ]}
                    >
                      <Ionicons
                        name={step.icon || 'sparkles-outline'}
                        size={13}
                        color={step.color}
                      />
                    </View>
                    <Text
                      style={[styles.stepPreviewName, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {step.name}
                    </Text>
                    <View
                      style={[
                        styles.durationMicroPill,
                        {
                          backgroundColor: `${step.color}18`,
                          borderColor: `${step.color}36`,
                        },
                      ]}
                    >
                      <Text style={[styles.stepPreviewDuration, { color: step.color }]}>
                        {step.duration}m
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
              {routineSteps.length > 4 && (
                <Text style={[styles.stepPreviewMore, { color: theme.textMuted }]}>
                  +{routineSteps.length - 4} more steps scheduled
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.emptyRoutineHints}>
              {['Dim Lights', 'No Screens', 'Read a Book'].map((hint) => (
                <Pressable
                  key={hint}
                  onPress={() => {
                    haptic('light');
                    setRoutineOpen(true);
                  }}
                  style={({ pressed }) => [
                    styles.hintPill,
                    {
                      backgroundColor: sunkenBg,
                      borderColor: theme.cardBorder,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Ionicons name="add" size={12} color={theme.textMuted} />
                  <Text style={[styles.hintPillText, { color: theme.textSecondary }]}>{hint}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sleep Cycle Calculator Modal Sheet */}
      {cyclesOpen && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={() => setCyclesOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setCyclesOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              {
                backgroundColor: getSheetBg(theme),
                borderColor: theme.cardBorder,
                borderTopColor: rimColor,
                paddingBottom: sheetBottomPad,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[`${theme.accent}${theme.isDark ? '1E' : '10'}`, 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.sheetTopAura}
            />
            <View style={[styles.dragHandle, { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.18)' }]} />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                {t('sleep.cycles', 'Cycles')}
              </Text>
              <Pressable
                onPress={() => setCyclesOpen(false)}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.sheetCloseBtn,
                  { backgroundColor: sunkenBg, borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                ]}
              >
                <Ionicons name="close" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.sheetBody}>
              <View
                style={[
                  styles.targetStrip,
                  { backgroundColor: sunkenBg, borderColor: theme.cardBorder },
                ]}
              >
                <Text style={[styles.rowSub, { color: theme.textMuted, fontSize: 13, marginTop: 0 }]}>
                  {t('sleep.wakeUp', 'Wake Up')}
                </Text>
                <View style={styles.stepRow}>
                  <Pressable
                    onPress={() => stepWakeTarget(-15)}
                    hitSlop={10}
                    style={({ pressed }) => [
                      styles.ghostStepBtn,
                      {
                        backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.8)',
                        borderColor: theme.cardBorder,
                        opacity: pressed ? 0.5 : 1,
                      },
                    ]}
                  >
                    <Ionicons name="remove" size={15} color={theme.textSecondary} />
                  </Pressable>
                  <Text style={[styles.timeVal, { color: theme.accent }]}>
                    {formatDisplayTime(wakeParts)}
                  </Text>
                  <Pressable
                    onPress={() => stepWakeTarget(15)}
                    hitSlop={10}
                    style={({ pressed }) => [
                      styles.ghostStepBtn,
                      {
                        backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.8)',
                        borderColor: theme.cardBorder,
                        opacity: pressed ? 0.5 : 1,
                      },
                    ]}
                  >
                    <Ionicons name="add" size={15} color={theme.textSecondary} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.cyclesGrid}>
                {cycles.map((c) => {
                  const tone = getCycleTone(c.quality, theme);
                  const isOptimal = c.quality === 'Optimal';
                  return (
                    <Pressable
                      key={c.cycles}
                      onPress={() => applyCycleBedtime(c, true)}
                      style={({ pressed }) => [
                        styles.cycleChip,
                        {
                          backgroundColor: isOptimal
                            ? `${tone}${theme.isDark ? '1E' : '12'}`
                            : glassBg,
                          borderColor: isOptimal ? `${tone}5C` : theme.cardBorder,
                          borderTopColor: isOptimal ? rimColor : theme.cardBorder,
                          transform: [{ scale: pressed ? 0.96 : 1 }],
                        },
                      ]}
                    >
                      <LinearGradient
                        pointerEvents="none"
                        colors={[`${tone}20`, 'transparent']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                      <View style={styles.rowBetween}>
                        <Text style={[styles.cycleTime, { color: theme.text }]}>{c.label}</Text>
                        <View style={[styles.miniDot, { backgroundColor: tone }]} />
                      </View>
                      <Text style={[styles.cycleMeta, { color: isOptimal ? tone : theme.textMuted }]}>
                        {t('sleep.cyclesCount', { count: c.cycles })} • {c.sleepHours} · {getCycleQualityLabel(c.quality)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                onPress={createWakeAlarm}
                style={({ pressed }) => [
                  styles.ctaBtn,
                  {
                    borderColor: 'rgba(255,255,255,0.24)',
                    shadowColor: theme.accent,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <LinearGradient
                  colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.ctaText}>
                  Set {formatDisplayTime(wakeParts)} Alarm
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Bedtime Routine Builder Modal */}
      {routineOpen && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={() => setRoutineOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setRoutineOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.tallSheet,
              {
                backgroundColor: getSheetBg(theme),
                borderColor: theme.cardBorder,
                borderTopColor: rimColor,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[`${theme.success}${theme.isDark ? '18' : '0E'}`, 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.sheetTopAura}
            />
            <View style={[styles.dragHandle, { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.18)' }]} />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                {t('sleep.routineSection', 'Bedtime Routine')}
              </Text>
              <Pressable
                onPress={() => setRoutineOpen(false)}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.sheetCloseBtn,
                  { backgroundColor: sunkenBg, borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                ]}
              >
                <Ionicons name="close" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[styles.sheetBody, { paddingBottom: sheetBottomPad }]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Current Routine */}
              <View style={styles.routineSection}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>YOUR STEPS</Text>
                  {routineSteps.length > 0 && (
                    <Text style={[styles.routineTotal, { color: theme.accent }]}>
                      {totalRoutineMinutes}m total
                    </Text>
                  )}
                </View>

                {routineSteps.length === 0 ? (
                  <Text style={[styles.routineEmptyText, { color: theme.textMuted }]}>
                    Tap an activity below or add a custom one
                  </Text>
                ) : (
                  <View
                    style={[
                      styles.routineListBox,
                      { backgroundColor: glassBg, borderColor: theme.cardBorder },
                    ]}
                  >
                    {routineSteps.map((step, idx) => (
                      <View
                        key={step.id}
                        style={[
                          styles.routineStepRow,
                          idx < routineSteps.length - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: theme.cardBorder,
                          },
                        ]}
                      >
                        <View style={styles.reorderCol}>
                          <Pressable
                            onPress={() => moveStep(idx, idx - 1)}
                            disabled={idx === 0}
                            hitSlop={6}
                            style={{ opacity: idx === 0 ? 0.2 : 0.7 }}
                          >
                            <Ionicons name="chevron-up" size={14} color={theme.textMuted} />
                          </Pressable>
                          <Pressable
                            onPress={() => moveStep(idx, idx + 1)}
                            disabled={idx === routineSteps.length - 1}
                            hitSlop={6}
                            style={{ opacity: idx === routineSteps.length - 1 ? 0.2 : 0.7 }}
                          >
                            <Ionicons name="chevron-down" size={14} color={theme.textMuted} />
                          </Pressable>
                        </View>

                        <View style={[styles.stepDot, { backgroundColor: step.color }]} />
                        <Text style={[styles.stepName, { color: theme.text }]} numberOfLines={1}>
                          {step.name}
                        </Text>

                        <View style={styles.stepDurationControl}>
                          <Pressable
                            onPress={() => updateStepDuration(step.id, step.duration - 1)}
                            hitSlop={8}
                            style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.75 })}
                          >
                            <Ionicons name="remove" size={15} color={theme.textSecondary} />
                          </Pressable>
                          <Text style={[styles.durationValue, { color: theme.text }]}>
                            {step.duration}m
                          </Text>
                          <Pressable
                            onPress={() => updateStepDuration(step.id, step.duration + 1)}
                            hitSlop={8}
                            style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.75 })}
                          >
                            <Ionicons name="add" size={15} color={theme.textSecondary} />
                          </Pressable>
                        </View>

                        <Pressable
                          onPress={() => removeRoutineStep(step.id)}
                          hitSlop={8}
                          style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.7 })}
                        >
                          <Ionicons name="close" size={16} color={theme.danger} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Activity Library */}
              <View style={styles.routineSection}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>ACTIVITIES</Text>
                <View style={styles.activityGrid}>
                  {ROUTINE_STEPS.map((activity) => {
                    const isAdded = routineSteps.some((s) => s.id === activity.id);
                    return (
                      <Pressable
                        key={activity.id}
                        onPress={() => !isAdded && addRoutineStep(activity.id)}
                        disabled={isAdded}
                        style={({ pressed }) => [
                          styles.activityChip,
                          {
                            backgroundColor: isAdded
                              ? `${theme.accent}1A`
                              : sunkenBg,
                            borderColor: isAdded ? `${theme.accent}55` : theme.cardBorder,
                            opacity: isAdded ? 0.55 : pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Ionicons
                          name={isAdded ? 'checkmark' : activity.icon}
                          size={14}
                          color={isAdded ? theme.accent : activity.color}
                        />
                        <Text style={[styles.activityName, { color: theme.text }]}>
                          {activity.name}
                        </Text>
                        <Text style={[styles.activityDuration, { color: theme.textMuted }]}>
                          {activity.defaultDuration}m
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Custom Activity Input */}
                <View style={styles.customStepRow}>
                  <TextInput
                    value={customStepName}
                    onChangeText={setCustomStepName}
                    placeholder="Add custom activity (e.g. Herbal tea)"
                    placeholderTextColor={theme.textMuted}
                    returnKeyType="done"
                    onSubmitEditing={addCustomRoutineStep}
                    style={[
                      styles.customStepInput,
                      {
                        backgroundColor: sunkenBg,
                        borderColor: theme.cardBorder,
                        color: theme.text,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={addCustomRoutineStep}
                    disabled={!customStepName.trim()}
                    style={({ pressed }) => [
                      styles.customStepAddBtn,
                      {
                        overflow: 'hidden',
                        backgroundColor: theme.accent,
                        opacity: !customStepName.trim() ? 0.4 : pressed ? 0.82 : 1,
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <Ionicons name="add" size={18} color="#FFFFFF" />
                  </Pressable>
                </View>
              </View>

              {/* Routine Reminder */}
              <View style={[styles.reminderBlock, { borderTopColor: theme.cardBorder }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>Routine Reminder</Text>
                  <GlowSwitch
                    value={routineReminderEnabled}
                    onValueChange={() => {
                      haptic('medium');
                      const nextEnabled = !routineReminderEnabled;
                      setRoutineReminderEnabled(nextEnabled);
                      const savedSteps = settings.bedtimeRoutine?.steps || [];
                      persistRoutine(savedSteps, nextEnabled, routineReminderTime);
                    }}
                    theme={theme}
                  />
                </View>

                {routineReminderEnabled && (
                  <View style={[styles.rowBetween, { marginTop: 14 }]}>
                    <Text style={[styles.rowSub, { color: theme.textMuted, fontSize: 13 }]}>
                      Reminder Time
                    </Text>
                    <View style={styles.stepRow}>
                      <Pressable
                        onPress={() => stepRoutineReminder(-15)}
                        hitSlop={10}
                        style={({ pressed }) => [
                          styles.ghostStepBtn,
                          {
                            backgroundColor: sunkenBg,
                            borderColor: theme.cardBorder,
                            opacity: pressed ? 0.4 : 1,
                          },
                        ]}
                      >
                        <Text style={[styles.stepText, { color: theme.textMuted }]}>-15m</Text>
                      </Pressable>
                      <Text style={[styles.timeVal, { color: theme.text }]}>
                        {formatDisplayTime(routineReminderParts)}
                      </Text>
                      <Pressable
                        onPress={() => stepRoutineReminder(15)}
                        hitSlop={10}
                        style={({ pressed }) => [
                          styles.ghostStepBtn,
                          {
                            backgroundColor: sunkenBg,
                            borderColor: theme.cardBorder,
                            opacity: pressed ? 0.4 : 1,
                          },
                        ]}
                      >
                        <Text style={[styles.stepText, { color: theme.textMuted }]}>+15m</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>

              <Pressable
                onPress={async () => {
                  await persistRoutine();
                  setRoutineOpen(false);
                  haptic('success');
                  showToast('Bedtime routine saved', 'success', 2000);
                }}
                style={({ pressed }) => [
                  styles.ctaBtn,
                  {
                    borderColor: 'rgba(255,255,255,0.24)',
                    shadowColor: theme.accent,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <LinearGradient
                  colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.ctaText}>Save Routine</Text>
              </Pressable>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Sleep Sound Selector Modal */}
      {soundSheetOpen && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={closeSoundSheet}
      >
        <Pressable style={styles.backdrop} onPress={closeSoundSheet}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.tallSheet,
              {
                backgroundColor: getSheetBg(theme),
                borderColor: theme.cardBorder,
                borderTopColor: rimColor,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[`${selectedSoundVisual.color}${theme.isDark ? '1C' : '10'}`, 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.sheetTopAura}
            />
            <View style={[styles.dragHandle, { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.18)' }]} />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                {t('sleep.soundsSection', 'Sleep Sounds')}
              </Text>
              <Pressable
                onPress={closeSoundSheet}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.sheetCloseBtn,
                  { backgroundColor: sunkenBg, borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                ]}
              >
                <Ionicons name="close" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[styles.soundList, { paddingBottom: sheetBottomPad }]}
              showsVerticalScrollIndicator={false}
            >
              {SLEEP_SOUNDS.map((sound) => {
                const visual = getSoundVisual(sound.id);
                const selected = selectedSoundId === sound.id;
                const isPreviewing = previewingId === sound.id;
                return (
                  <Pressable
                    key={sound.id}
                    onPress={() => selectSound(sound.id)}
                    style={({ pressed }) => [
                      styles.soundItem,
                      {
                        backgroundColor: selected
                          ? `${visual.color}${theme.isDark ? '20' : '14'}`
                          : sunkenBg,
                        borderColor: selected ? `${visual.color}62` : theme.cardBorder,
                        borderTopColor: selected ? rimColor : theme.cardBorder,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.soundItemIconWrap,
                        {
                          backgroundColor: `${visual.color}20`,
                          borderColor: `${visual.color}48`,
                        },
                      ]}
                    >
                      <Ionicons name={visual.icon} size={17} color={visual.color} />
                    </View>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <View style={styles.soundNameRow}>
                        <Text
                          style={[
                            styles.soundItemName,
                            { color: selected ? theme.text : theme.textSecondary },
                          ]}
                        >
                          {sound.name}
                        </Text>
                        {selected && (
                          <Ionicons name="checkmark-circle" size={14} color={visual.color} />
                        )}
                      </View>
                      <Text
                        style={[styles.soundItemMeta, { color: theme.textMuted }]}
                        numberOfLines={1}
                      >
                        {sound.category} • {sound.description}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handlePreviewSound(sound.id)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={isPreviewing ? `Stop previewing ${sound.name}` : `Preview ${sound.name}`}
                      style={({ pressed }) => [
                        styles.previewPillBtn,
                        {
                          backgroundColor: isPreviewing ? `${visual.color}26` : 'transparent',
                          borderColor: isPreviewing ? `${visual.color}58` : theme.cardBorder,
                          opacity: pressed ? 0.5 : 1,
                        },
                      ]}
                    >
                      <Ionicons
                        name={isPreviewing ? 'stop' : 'play'}
                        size={13}
                        color={isPreviewing ? visual.color : theme.textSecondary}
                      />
                    </Pressable>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {nightstandOpen && (
        <LiveNightstandModal
          visible={nightstandOpen}
          onClose={() => setNightstandOpen(false)}
          use24Hour={settings.use24Hour}
          nextAlarmInfo={nextAlarmInfo}
          theme={theme}
        />
      )}

      {breathingOpen && (
        <BreathingModal
          visible={breathingOpen}
          onClose={() => setBreathingOpen(false)}
          theme={theme}
          haptic={haptic}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topAura: { position: 'absolute', top: 0, left: 0, right: 0, height: 280 },
  cornerAura: { position: 'absolute', top: 0, right: 0, width: 240, height: 220 },
  specularRim: { position: 'absolute', top: 0, height: 1, zIndex: 2 },
  content: { paddingHorizontal: 18, gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
    letterSpacing: -0.8,
  },
  headerSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.78,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 39,
    height: 39,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  nightstandCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  auraOrbTopRight: {
    position: 'absolute',
    top: -58,
    right: -44,
    width: 156,
    height: 156,
    borderRadius: 78,
  },
  auraOrbBottomLeft: {
    position: 'absolute',
    bottom: -62,
    left: -48,
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  arcWrap: {
    alignItems: 'center',
    marginBottom: 10,
  },
  durationPill: {
    position: 'absolute',
    bottom: 6,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  durationPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  scheduleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scheduleWell: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 3,
  },
  scheduleLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  scheduleLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
    letterSpacing: 0.7,
    opacity: 0.8,
  },
  scheduleTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 19,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  miniStepper: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 5,
  },
  miniStepBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  miniStepText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  arrowBridge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
  },
  cardEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.15,
  },
  glassPillLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  glassPillLinkText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  horizonScroll: {
    gap: 10,
    paddingRight: 4,
  },
  horizonCard: {
    width: 136,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 5,
    overflow: 'hidden',
    position: 'relative',
  },
  qualityDotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  miniDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  qualityText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.3,
  },
  horizonTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16.5,
    letterSpacing: -0.3,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  horizonMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  horizonTrack: {
    height: 4,
    borderRadius: 2,
    marginTop: 4,
    overflow: 'hidden',
  },
  horizonFill: {
    height: '100%',
    borderRadius: 2,
  },
  breathingCard: {
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    overflow: 'hidden',
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  breathingIconWell: {
    width: 48,
    height: 48,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  breathingTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    marginTop: 1,
  },
  breathingSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  startPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  startPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.6,
  },
  rowIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.78,
  },
  actionLink: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  soundControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  durationChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  playCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundTilesScroll: {
    gap: 9,
    marginTop: 14,
    paddingRight: 4,
  },
  soundTile: {
    width: 96,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 9,
    alignItems: 'center',
    gap: 5,
  },
  soundTileMore: {
    borderStyle: 'dashed',
  },
  soundTileIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1,
  },
  soundTileLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    textAlign: 'center',
  },
  soundTileCat: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    opacity: 0.75,
  },
  routinePreview: {
    marginTop: 14,
    gap: 10,
  },
  routineBarTrack: {
    flexDirection: 'row',
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    gap: 2,
  },
  routineBarSeg: {
    height: '100%',
    borderRadius: 3,
  },
  routineStepTiles: {
    gap: 7,
  },
  routineStepTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  routineStepIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
  stepPreviewName: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    flex: 1,
  },
  durationMicroPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepPreviewDuration: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  stepPreviewMore: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.7,
    marginLeft: 4,
  },
  emptyRoutineHints: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 13,
  },
  hintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  hintPillText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ghostStepBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  timeVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,4,12,0.52)',
    justifyContent: 'flex-end',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  tallSheet: {
    height: '82%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  sheetTopAura: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 110,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    letterSpacing: -0.3,
  },
  sheetCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 16,
  },
  targetStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1,
    opacity: 0.72,
  },
  cyclesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cycleChip: {
    width: '48.2%',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  cycleTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  cycleMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 3,
  },
  ctaBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  ctaText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  routineSection: {
    gap: 10,
  },
  routineTotal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  routineEmptyText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.72,
    paddingVertical: 6,
  },
  routineListBox: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  routineStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
  },
  reorderCol: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  stepName: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    flex: 1,
  },
  stepDurationControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 4,
  },
  durationValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    minWidth: 28,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  activityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  activityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  activityName: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  activityDuration: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.65,
    fontVariant: ['tabular-nums'],
  },
  customStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  customStepInput: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  customStepAddBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderBlock: {
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  soundList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  soundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: 1,
  },
  soundItemIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  soundItemName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    flexShrink: 1,
  },
  soundItemMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.72,
  },
  previewPillBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
