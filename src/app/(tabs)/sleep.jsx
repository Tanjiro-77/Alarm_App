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
import GlowSwitch from '../../components/GlowSwitch';
import NightstandModal from '../../components/NightstandModal';
import BreathingModal from '../../components/BreathingModal';
import WeatherCard from '../../components/WeatherCard';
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

const LiveNightstandModal = React.memo(function LiveNightstandModal(props) {
  const now = useClock();
  return <NightstandModal {...props} now={now} />;
});

export default function SleepTabScreen() {
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const now = useMinuteClock();
  const { alarms, settings, theme, haptic, addAlarm, updateSettings } = useAlarmStore();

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

  const totalRoutineMinutes = routineSteps.reduce((sum, s) => sum + s.duration, 0);

  const dockHeight = Math.max(insets.bottom, 10) + ui.dockHeight;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.accent}1B`, `${theme.secondary}0A`, 'transparent']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 240 }}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 14,
            paddingBottom: dockHeight + 28,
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
          <View>
            <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>Sleep</Text>
            <Text style={[styles.headerSub, { color: theme.textMuted }]}>
              Target {sleepDurationLabel} · {formatDisplayTime(bedParts)} → {formatDisplayTime(wakeParts)}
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
                  backgroundColor: `${theme.success}1C`,
                  borderColor: `${theme.success}44`,
                  opacity: pressed ? 0.6 : 1,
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
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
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
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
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
            styles.card,
            {
              backgroundColor: theme.card,
              borderColor: `${theme.accent}35`,
              overflow: 'hidden',
              position: 'relative',
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}2A`, 'transparent', `${theme.secondary}20`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}36`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{
              position: 'absolute',
              top: 0,
              left: 18,
              right: 18,
              height: 1,
            }}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -54,
              right: -44,
              width: 150,
              height: 150,
              borderRadius: 75,
              backgroundColor: theme.secondary,
              opacity: 0.14,
            }}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: -60,
              left: -50,
              width: 156,
              height: 156,
              borderRadius: 78,
              backgroundColor: theme.accent,
              opacity: 0.16,
            }}
          />

          {/* Nocturnal Twilight Horizon Arc */}
          <View style={{ alignItems: 'center', marginBottom: 4 }}>
            <Svg width="100%" height={70} viewBox="0 0 320 70">
              <SvgDefs>
                <SvgLinearGradient id="sleepArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <SvgStop offset="0%" stopColor={theme.accent} />
                  <SvgStop offset="50%" stopColor={theme.accentGradEnd || '#8B7EF8'} />
                  <SvgStop offset="100%" stopColor={theme.secondary} />
                </SvgLinearGradient>
              </SvgDefs>
              {/* Soft base arc */}
              <SvgPath
                d="M 28 58 Q 160 -18 292 58"
                stroke={theme.cardBorder}
                strokeWidth={5}
                strokeLinecap="round"
                fill="none"
              />
              {/* Halo arc */}
              <SvgPath
                d="M 28 58 Q 160 -18 292 58"
                stroke="url(#sleepArcGrad)"
                strokeOpacity={0.28}
                strokeWidth={11}
                strokeLinecap="round"
                fill="none"
              />
              {/* Main twilight arc */}
              <SvgPath
                d="M 28 58 Q 160 -18 292 58"
                stroke="url(#sleepArcGrad)"
                strokeWidth={4.5}
                strokeLinecap="round"
                fill="none"
              />
              {/* Bedtime moon node */}
              <SvgCircle cx={28} cy={58} r={9} fill={theme.accent} fillOpacity={0.28} />
              <SvgCircle cx={28} cy={58} r={4.5} fill={theme.accent} />
              {/* Wake sun node */}
              <SvgCircle cx={292} cy={58} r={9} fill={theme.secondary} fillOpacity={0.28} />
              <SvgCircle cx={292} cy={58} r={4.5} fill={theme.secondary} />
            </Svg>
            <View
              style={{
                position: 'absolute',
                bottom: 6,
                paddingHorizontal: 14,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: `${theme.accent}1F`,
                borderWidth: 1,
                borderColor: `${theme.accent}44`,
              }}
            >
              <Text
                style={{
                  fontFamily: 'Ubuntu_700Bold',
                  fontSize: 12,
                  letterSpacing: 0.6,
                  color: theme.text,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {sleepDurationLabel} SLEEP
              </Text>
            </View>
          </View>

          <View style={styles.scheduleTop}>
            <View style={styles.scheduleBlock}>
              <View style={styles.scheduleLabelRow}>
                <Ionicons name="bed-outline" size={14} color={theme.accent} />
                <Text style={[styles.scheduleLabel, { color: theme.textMuted }]}>BEDTIME</Text>
              </View>
              <Text style={[styles.scheduleTime, { color: theme.text }]}>
                {formatDisplayTime(bedParts)}
              </Text>
              <View style={styles.miniStepper}>
                <Pressable
                  onPress={() => stepBedtime(-15)}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.miniStepBtn,
                    { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                  ]}
                >
                  <Text style={[styles.miniStepText, { color: theme.textSecondary }]}>-15m</Text>
                </Pressable>
                <Pressable
                  onPress={() => stepBedtime(15)}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.miniStepBtn,
                    { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                  ]}
                >
                  <Text style={[styles.miniStepText, { color: theme.textSecondary }]}>+15m</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.durationPillWrap}>
              <Ionicons name="arrow-forward" size={16} color={theme.textMuted} />
            </View>

            <View style={[styles.scheduleBlock, { alignItems: 'flex-end' }]}>
              <View style={styles.scheduleLabelRow}>
                <Ionicons name="sunny-outline" size={14} color={theme.secondary} />
                <Text style={[styles.scheduleLabel, { color: theme.textMuted }]}>WAKE UP</Text>
              </View>
              <Text style={[styles.scheduleTime, { color: theme.text }]}>
                {formatDisplayTime(wakeParts)}
              </Text>
              <View style={styles.miniStepper}>
                <Pressable
                  onPress={() => stepWakeTarget(-15)}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.miniStepBtn,
                    { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                  ]}
                >
                  <Text style={[styles.miniStepText, { color: theme.textSecondary }]}>-15m</Text>
                </Pressable>
                <Pressable
                  onPress={() => stepWakeTarget(15)}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.miniStepBtn,
                    { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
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
            {
              borderRadius: 24,
              borderWidth: 1,
              borderColor: `${theme.success}44`,
              backgroundColor: theme.card,
              paddingHorizontal: 18,
              paddingVertical: 16,
              overflow: 'hidden',
              position: 'relative',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              transform: [{ scale: pressed ? 0.985 : 1 }],
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.success}28`, `${theme.accent}12`, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}32`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1 }}
          />
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.24)',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: theme.success,
              shadowOpacity: 0.45,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 6,
            }}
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
            <Text style={{ fontFamily: 'Ubuntu_700Bold', fontSize: 10, letterSpacing: 1.2, color: theme.success }}>
              WIND-DOWN STUDIO
            </Text>
            <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 16, color: theme.text, marginTop: 1 }}>
              Guided Breathing
            </Text>
            <Text style={{ fontFamily: 'Ubuntu_400Regular', fontSize: 12, color: theme.textSecondary, marginTop: 1 }}>
              4-7-8 Sleep · Box Calm · Energize
            </Text>
          </View>
          <View
            style={{
              paddingHorizontal: 11,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: `${theme.success}22`,
              borderWidth: 1,
              borderColor: `${theme.success}48`,
            }}
          >
            <Text style={{ fontFamily: 'Ubuntu_700Bold', fontSize: 10.5, color: theme.success, letterSpacing: 0.5 }}>
              START
            </Text>
          </View>
        </Pressable>

        {/* Quick Tools Group: Nightstand + Sleep Sounds */}
        <View
          style={[
            styles.groupCard,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
              overflow: 'hidden',
              position: 'relative',
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}2E`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1, zIndex: 2 }}
          />
          <Pressable
            onPress={() => {
              haptic('light');
              setNightstandOpen(true);
            }}
            style={({ pressed }) => [
              styles.groupRow,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={styles.leftRow}>
              <View style={[styles.rowIconBadge, { backgroundColor: `${theme.accent}1A` }]}>
                <Ionicons name="moon-outline" size={16} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Nightstand Clock</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Pure black bedside display
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.55 }} />
          </Pressable>

          <View style={[styles.groupRow, { borderBottomWidth: 0 }]}>
            <Pressable
              onPress={() => {
                haptic('light');
                setSoundSheetOpen(true);
              }}
              style={({ pressed }) => [styles.leftRow, { opacity: pressed ? 0.6 : 1 }]}
            >
              <View style={[styles.rowIconBadge, { backgroundColor: `${theme.secondary}1A` }]}>
                <Ionicons name="musical-notes-outline" size={16} color={theme.secondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Sleep Sounds</Text>
                <Text
                  style={[
                    styles.rowSub,
                    { color: soundPlaying ? theme.accent : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {getSleepSound(selectedSoundId).name}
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
                  { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                ]}
              >
                <Text style={[styles.stepText, { color: theme.textSecondary }]}>{soundMins}m</Text>
              </Pressable>

              <Pressable
                onPress={toggleSound}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.playCircle,
                  {
                    backgroundColor: soundPlaying ? theme.accent : 'transparent',
                    borderColor: soundPlaying ? theme.accent : theme.cardBorder,
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={soundPlaying ? 'pause' : 'play'}
                  size={14}
                  color={soundPlaying ? '#FFFFFF' : theme.text}
                />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Bedtime Routine Card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable
            onPress={() => {
              haptic('light');
              setRoutineOpen(true);
            }}
            style={({ pressed }) => [styles.rowBetween, { opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={styles.leftRow}>
              <View style={[styles.rowIconBadge, { backgroundColor: `${theme.success}1A` }]}>
                <Ionicons name="list-outline" size={16} color={theme.success} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Bedtime Routine</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  {routineSteps.length > 0
                    ? `${routineSteps.length} steps • ${totalRoutineMinutes}m wind-down`
                    : 'Build a wind-down checklist'}
                </Text>
              </View>
            </View>
            <Text style={[styles.actionLink, { color: theme.accent }]}>
              {routineSteps.length > 0 ? 'Edit' : 'Add'}
            </Text>
          </Pressable>

          {routineSteps.length > 0 && (
            <View style={styles.routinePreview}>
              {routineSteps.slice(0, 4).map((step) => (
                <View key={step.id} style={styles.routineStepPreview}>
                  <View style={[styles.stepDot, { backgroundColor: step.color }]} />
                  <Text
                    style={[styles.stepPreviewName, { color: theme.textSecondary }]}
                    numberOfLines={1}
                  >
                    {step.name}
                  </Text>
                  <Text style={[styles.stepPreviewDuration, { color: theme.textMuted }]}>
                    {step.duration}m
                  </Text>
                </View>
              ))}
              {routineSteps.length > 4 && (
                <Text style={[styles.stepPreviewMore, { color: theme.textMuted }]}>
                  +{routineSteps.length - 4} more steps
                </Text>
              )}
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
                backgroundColor: theme.bgSecondary,
                borderColor: theme.cardBorder,
                paddingBottom: sheetBottomPad,
              },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Sleep Cycles</Text>
              <Pressable
                onPress={() => setCyclesOpen(false)}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.65 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.sheetBody}>
              <View style={styles.rowBetween}>
                <Text style={[styles.rowSub, { color: theme.textMuted, fontSize: 13 }]}>
                  Wake Target
                </Text>
                <View style={styles.stepRow}>
                  <Pressable
                    onPress={() => stepWakeTarget(-15)}
                    hitSlop={10}
                    style={({ pressed }) => [styles.ghostStepBtn, { opacity: pressed ? 0.4 : 1 }]}
                  >
                    <Ionicons name="remove" size={16} color={theme.textSecondary} />
                  </Pressable>
                  <Text style={[styles.timeVal, { color: theme.accent }]}>
                    {formatDisplayTime(wakeParts)}
                  </Text>
                  <Pressable
                    onPress={() => stepWakeTarget(15)}
                    hitSlop={10}
                    style={({ pressed }) => [styles.ghostStepBtn, { opacity: pressed ? 0.4 : 1 }]}
                  >
                    <Ionicons name="add" size={16} color={theme.textSecondary} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.cyclesGrid}>
                {cycles.map((c) => (
                  <Pressable
                    key={c.cycles}
                    onPress={() => {
                      haptic('light');
                      updateSettings({
                        bedtimeHour: c.bedHour,
                        bedtimeMinute: c.bedMinute,
                        bedtimeReminderEnabled: true,
                      });
                      setCyclesOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.cycleChip,
                      {
                        backgroundColor: theme.card,
                        borderColor:
                          c.quality === 'Optimal' ? theme.success : theme.cardBorder,
                        opacity: pressed ? 0.6 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.cycleTime, { color: theme.text }]}>{c.label}</Text>
                    <Text
                      style={[
                        styles.cycleMeta,
                        { color: c.quality === 'Optimal' ? theme.success : theme.textMuted },
                      ]}
                    >
                      {c.cycles} cycles • {c.sleepHours}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={createWakeAlarm}
                style={({ pressed }) => [
                  styles.ctaBtn,
                  { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 },
                ]}
              >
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
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Bedtime Routine</Text>
              <Pressable
                onPress={() => setRoutineOpen(false)}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.65 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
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
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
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
                            backgroundColor: theme.card,
                            borderColor: isAdded ? theme.accent : theme.cardBorder,
                            opacity: isAdded ? 0.45 : pressed ? 0.6 : 1,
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
                        backgroundColor: theme.card,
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
                        backgroundColor: theme.accent,
                        opacity: !customStepName.trim() ? 0.4 : pressed ? 0.8 : 1,
                      },
                    ]}
                  >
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
                        style={({ pressed }) => [styles.ghostStepBtn, { opacity: pressed ? 0.4 : 1 }]}
                      >
                        <Text style={[styles.stepText, { color: theme.textMuted }]}>-15m</Text>
                      </Pressable>
                      <Text style={[styles.timeVal, { color: theme.text }]}>
                        {formatDisplayTime(routineReminderParts)}
                      </Text>
                      <Pressable
                        onPress={() => stepRoutineReminder(15)}
                        hitSlop={10}
                        style={({ pressed }) => [styles.ghostStepBtn, { opacity: pressed ? 0.4 : 1 }]}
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
                  { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 },
                ]}
              >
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
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Sleep Sounds</Text>
              <Pressable
                onPress={closeSoundSheet}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.65 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[styles.soundList, { paddingBottom: sheetBottomPad }]}
              showsVerticalScrollIndicator={false}
            >
              {SLEEP_SOUNDS.map((sound) => {
                const selected = selectedSoundId === sound.id;
                const isPreviewing = previewingId === sound.id;
                return (
                  <Pressable
                    key={sound.id}
                    onPress={async () => {
                      haptic('light');
                      setSelectedSoundId(sound.id);
                      if (soundPlaying) {
                        await audioEngine.startSleepAmbience(sound.id, 0.5, soundMins);
                      }
                    }}
                    style={({ pressed }) => [
                      styles.soundItem,
                      {
                        backgroundColor: selected ? theme.card : 'transparent',
                        borderColor: selected ? theme.cardBorder : 'transparent',
                        opacity: pressed ? 0.6 : 1,
                      },
                    ]}
                  >
                    <View style={styles.checkCol}>
                      {selected && (
                        <Ionicons name="checkmark" size={16} color={theme.accent} />
                      )}
                    </View>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text
                        style={[
                          styles.soundItemName,
                          { color: selected ? theme.text : theme.textSecondary },
                        ]}
                      >
                        {sound.name}
                      </Text>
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
                      style={({ pressed }) => [
                        styles.iconBtnSmall,
                        { opacity: pressed ? 0.4 : 1 },
                      ]}
                    >
                      <Ionicons
                        name={isPreviewing ? 'stop' : 'play-outline'}
                        size={16}
                        color={isPreviewing ? theme.accent : theme.textMuted}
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
  content: { paddingHorizontal: 18, gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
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
    opacity: 0.75,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnSmall: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  groupCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scheduleBlock: {
    flex: 1,
    gap: 4,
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
    opacity: 0.75,
  },
  scheduleTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  miniStepper: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  miniStepBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  miniStepText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  durationPillWrap: {
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  durationPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  durationPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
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
    fontSize: 14,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.75,
  },
  actionLink: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  routinePreview: {
    marginTop: 14,
    paddingLeft: 46,
    gap: 7,
  },
  routineStepPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  stepPreviewDuration: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.7,
    fontVariant: ['tabular-nums'],
  },
  stepPreviewMore: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.65,
    marginTop: 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ghostStepBtn: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  stepText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  timeVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  soundControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  durationChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  playCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
    opacity: 0.55,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  tallSheet: {
    height: '82%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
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
    fontSize: 17,
  },
  sheetBody: {
    paddingHorizontal: 20,
    paddingTop: 6,
    gap: 18,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    opacity: 0.7,
  },
  cyclesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cycleChip: {
    width: '48.5%',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cycleTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  cycleMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  ctaBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ctaText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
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
    opacity: 0.7,
    paddingVertical: 6,
  },
  routineListBox: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  routineStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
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
    borderWidth: StyleSheet.hairlineWidth,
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
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  customStepAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderBlock: {
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  soundList: {
    paddingHorizontal: 16,
    gap: 4,
  },
  soundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  checkCol: {
    width: 24,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  soundItemName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  soundItemMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.7,
  },
});