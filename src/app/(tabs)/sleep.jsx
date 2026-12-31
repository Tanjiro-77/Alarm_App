import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore, useClock, useMinuteClock } from '../../context/AlarmContext';
import { showToast } from '../../components/Toast';
import { useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import GlowSwitch from '../../components/GlowSwitch';
import NightstandModal from '../../components/NightstandModal';
import BreathingModal from '../../components/BreathingModal';
import WeatherCard from '../../components/WeatherCard';
import SoundMixerSheet from '../../components/SoundMixerSheet';
import { QuickNapBar } from '../../components/QuickNapBar';
import {
  AppleLargeHeader,
  GlassButton,
  GlassIconButton,
  GlassListRow,
  GlassPress,
  GlassScrollTabStrip,
  GlassSegmentedControl,
  GlassSeparator,
  GlassSheet,
  GlassStagger,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from '../../components/LiquidGlass';
import { audioEngine } from '../../services/audioEngine';
import { SLEEP_SOUNDS, getSleepSound } from '../../constants/sounds';
import {
  computeSleepCycles,
  formatTimeParts,
  getNextEnabledAlarm,
} from '../../utils/time';
import { loadSettings } from '../../services/storage';

const ROUTINE_STEPS = [
  { id: 'dim_lights', name: 'Dim Lights', icon: 'sunny-outline', defaultDuration: 5, color: '#FF9F0A' },
  { id: 'no_screens', name: 'No Screens', icon: 'phone-portrait-outline', defaultDuration: 30, color: '#FF453A' },
  { id: 'stretch', name: 'Light Stretch', icon: 'body-outline', defaultDuration: 10, color: '#30D158' },
  { id: 'breathing', name: 'Breathing', icon: 'leaf-outline', defaultDuration: 5, color: '#32ADE6' },
  { id: 'reading', name: 'Read a Book', icon: 'book-outline', defaultDuration: 20, color: '#64D2FF' },
  { id: 'journal', name: 'Journaling', icon: 'create-outline', defaultDuration: 10, color: '#FF375F' },
  { id: 'meditation', name: 'Meditation', icon: 'sparkles-outline', defaultDuration: 10, color: '#BF5AF2' },
  { id: 'skincare', name: 'Skincare', icon: 'water-outline', defaultDuration: 10, color: '#5E5CE6' },
];

const SOUND_VISUALS = {
  sleep_rain: { icon: 'rainy-outline', color: '#32ADE6', short: 'Rain' },
  white_noise: { icon: 'radio-outline', color: '#8E8E93', short: 'White' },
  brown_noise: { icon: 'earth-outline', color: '#FF9F0A', short: 'Brown' },
  pink_noise: { icon: 'pulse-outline', color: '#FF375F', short: 'Pink' },
  ocean_waves: { icon: 'water-outline', color: '#64D2FF', short: 'Ocean' },
  forest_ambience: { icon: 'leaf-outline', color: '#30D158', short: 'Forest' },
  fireplace: { icon: 'flame-outline', color: '#FF9F0A', short: 'Fire' },
  wind_chimes: { icon: 'sparkles-outline', color: '#BF5AF2', short: 'Chimes' },
  train_rhythm: { icon: 'train-outline', color: '#5E5CE6', short: 'Train' },
  heartbeat: { icon: 'heart-outline', color: '#FF453A', short: 'Heart' },
};

const getSoundVisual = (soundId, fallbackAccent) =>
  SOUND_VISUALS[soundId] || {
    icon: 'musical-notes-outline',
    color: fallbackAccent || '#0A84FF',
    short: 'Sound',
  };

const SOUND_DURATIONS = [15, 30, 45, 60];

const getSleepDurationLabel = (bedH, bedM, wakeH, wakeM) => {
  const diff = ((wakeH * 60 + wakeM) - (bedH * 60 + bedM) + 1440) % 1440 || 1440;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

const formatDisplayTime = (parts) =>
  `${parts.time}${parts.period ? ` ${parts.period}` : ''}`;

const getCycleTone = (quality, theme) => {
  if (quality === 'Optimal') return theme.success;
  if (quality === 'Good') return theme.accent;
  return theme.secondary;
};

const LiveNightstandModal = React.memo(function LiveNightstandModal(props) {
  const now = useClock();
  return <NightstandModal {...props} now={now} />;
});

export default function SleepTabScreen() {
  const insets = useSafeAreaInsets();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const now = useMinuteClock();
  const { alarms, settings, theme, haptic, addAlarm, createQuickNap, updateSettings } = useAlarmStore();
  const { t } = useTranslation();

  const [nightstandOpen, setNightstandOpen] = useState(false);
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [cyclesOpen, setCyclesOpen] = useState(false);
  const [routineOpen, setRoutineOpen] = useState(false);
  const [soundSheetOpen, setSoundSheetOpen] = useState(false);
  const [mixerOpen, setMixerOpen] = useState(false);

  const [soundPlaying, setSoundPlaying] = useState(false);
  const [selectedSoundId, setSelectedSoundId] = useState('sleep_rain');
  const [soundMins, setSoundMins] = useState(30);
  const [previewingId, setPreviewingId] = useState(null);
  const previewTimerRef = useRef(null);

  const [routineSteps, setRoutineSteps] = useState([]);
  const [routineReminderEnabled, setRoutineReminderEnabled] = useState(false);
  const [routineReminderTime, setRoutineReminderTime] = useState({ hour: 21, minute: 30 });
  const [customStepName, setCustomStepName] = useState('');

  const isDark = theme.isDark !== false;
  const accentEnd = theme.accentGradEnd || theme.accent;
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';
  const floatingBottomPad = Math.max(insets.bottom, 12) + 104;

  useEffect(() => {
    let mounted = true;
    const loadRoutine = async () => {
      const stored = await loadSettings();
      if (mounted && stored?.bedtimeRoutine) {
        setRoutineSteps(stored.bedtimeRoutine.steps || []);
        setRoutineReminderEnabled(Boolean(stored.bedtimeRoutine.reminderEnabled));
        setRoutineReminderTime(stored.bedtimeRoutine.reminderTime || { hour: 21, minute: 30 });
      }
    };
    loadRoutine();
    return () => {
      mounted = false;
      if (previewTimerRef.current) {
        clearTimeout(previewTimerRef.current);
        previewTimerRef.current = null;
        audioEngine.stopSleepAmbience();
      }
    };
  }, []);

  const persistRoutine = async (
    nextSteps = routineSteps,
    nextEnabled = routineReminderEnabled,
    nextTime = routineReminderTime
  ) => {
    await updateSettings({
      bedtimeRoutine: {
        steps: nextSteps,
        reminderEnabled: nextEnabled,
        reminderTime: nextTime,
      },
    });
  };

  const nextAlarmInfo = useMemo(() => getNextEnabledAlarm(alarms, now), [alarms, now]);
  const wakeParts = formatTimeParts(settings.wakeTargetHour, settings.wakeTargetMinute, settings.use24Hour);
  const bedParts = formatTimeParts(settings.bedtimeHour, settings.bedtimeMinute, settings.use24Hour);
  const sleepDurationLabel = useMemo(
    () =>
      getSleepDurationLabel(
        settings.bedtimeHour,
        settings.bedtimeMinute,
        settings.wakeTargetHour,
        settings.wakeTargetMinute
      ),
    [settings.bedtimeHour, settings.bedtimeMinute, settings.wakeTargetHour, settings.wakeTargetMinute]
  );

  const cycles = useMemo(
    () => computeSleepCycles(settings.wakeTargetHour, settings.wakeTargetMinute, settings.use24Hour),
    [settings.use24Hour, settings.wakeTargetHour, settings.wakeTargetMinute]
  );

  const stepWakeTarget = (deltaMins) => {
    haptic('light');
    const total = ((settings.wakeTargetHour * 60 + settings.wakeTargetMinute + deltaMins) % 1440 + 1440) % 1440;
    updateSettings({ wakeTargetHour: Math.floor(total / 60), wakeTargetMinute: total % 60 });
  };

  const stepBedtime = (deltaMins) => {
    haptic('light');
    const total = ((settings.bedtimeHour * 60 + settings.bedtimeMinute + deltaMins) % 1440 + 1440) % 1440;
    updateSettings({ bedtimeHour: Math.floor(total / 60), bedtimeMinute: total % 60 });
  };

  const stopPreview = async () => {
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    if (previewingId) {
      setPreviewingId(null);
      if (!soundPlaying) await audioEngine.stopSleepAmbience();
      else await audioEngine.startSleepAmbience(selectedSoundId, 0.5, soundMins);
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
      if (!soundPlaying) await audioEngine.stopSleepAmbience();
      else await audioEngine.startSleepAmbience(selectedSoundId, 0.5, soundMins);
    }, 3500);
  };

  const closeSoundSheet = async () => {
    await stopPreview();
    setSoundSheetOpen(false);
  };

  const selectSound = async (soundId) => {
    haptic('light');
    setSelectedSoundId(soundId);
    if (soundPlaying) await audioEngine.startSleepAmbience(soundId, 0.5, soundMins);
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

  const selectSoundDuration = async (nextMins) => {
    haptic('light');
    setSoundMins(nextMins);
    if (soundPlaying) await audioEngine.startSleepAmbience(selectedSoundId, 0.5, nextMins);
  };

  const handleStartNap = async (minutes) => {
    if (typeof createQuickNap === 'function') return createQuickNap(minutes);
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

  const addRoutineStep = (stepId) => {
    const stepDef = ROUTINE_STEPS.find((s) => s.id === stepId);
    if (!stepDef || routineSteps.some((s) => s.id === stepId)) return;
    haptic('light');
    const next = [...routineSteps, { id: stepDef.id, name: stepDef.name, icon: stepDef.icon, duration: stepDef.defaultDuration, color: stepDef.color }];
    setRoutineSteps(next);
    persistRoutine(next, routineReminderEnabled, routineReminderTime);
  };

  const addCustomRoutineStep = () => {
    const trimmed = customStepName.trim();
    if (!trimmed) return;
    haptic('light');
    const next = [...routineSteps, { id: `custom_${Date.now()}`, name: trimmed, icon: 'sparkles-outline', duration: 10, color: '#5E5CE6', custom: true }];
    setRoutineSteps(next);
    setCustomStepName('');
    persistRoutine(next, routineReminderEnabled, routineReminderTime);
  };

  const removeRoutineStep = (id) => {
    haptic('light');
    const next = routineSteps.filter((s) => s.id !== id);
    setRoutineSteps(next);
    persistRoutine(next, routineReminderEnabled, routineReminderTime);
  };

  const updateStepDuration = (id, duration) => {
    haptic('light');
    const next = routineSteps.map((s) =>
      s.id === id ? { ...s, duration: Math.max(1, Math.min(120, duration)) } : s
    );
    setRoutineSteps(next);
    persistRoutine(next, routineReminderEnabled, routineReminderTime);
  };

  const applyCycleBedtime = (c, closeSheet = false) => {
    haptic('light');
    updateSettings({
      bedtimeHour: c.bedHour,
      bedtimeMinute: c.bedMinute,
      bedtimeReminderEnabled: true,
    });
    if (closeSheet) setCyclesOpen(false);
    else showToast(`Bedtime set to ${c.label} (${c.cycles} cycles)`, 'success', 2000);
  };

  const totalRoutineMinutes = routineSteps.reduce((sum, s) => sum + s.duration, 0);
  const selectedSound = getSleepSound(selectedSoundId);
  const selectedSoundVisual = getSoundVisual(selectedSoundId, theme.accent);
  const featuredSounds = useMemo(() => SLEEP_SOUNDS.slice(0, 6), []);
  const routineReminderParts = formatTimeParts(routineReminderTime.hour, routineReminderTime.minute, settings.use24Hour);

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} secondaryColor={soundPlaying ? theme.success : theme.info} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: 4,
            paddingBottom: floatingBottomPad,
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <AppleLargeHeader
          title={t('sleep.header', 'Sleep')}
          subtitle={`${sleepDurationLabel} sleep window`}
          theme={theme}
          trailing={
            <>
              <GlassIconButton
                icon="leaf-outline"
                size={19}
                diameter={40}
                theme={theme}
                color={theme.success}
                onPress={() => {
                  haptic('light');
                  setBreathingOpen(true);
                }}
                accessibilityLabel="Breathing exercise"
              />
              <GlassIconButton
                icon="moon-outline"
                size={19}
                diameter={40}
                theme={theme}
                color={theme.accent}
                onPress={() => {
                  haptic('light');
                  setNightstandOpen(true);
                }}
                accessibilityLabel="Nightstand clock"
              />
            </>
          }
        />

        {/* Hero Sleep Schedule Liquid Glass Card */}
        <GlassStagger index={0}>
          <LiquidGlass
            tint={isDark ? theme.card : '#FFFFFF'}
            intensity="elevated"
            radius={30}
            accentColor={theme.accent}
            useBlur
          >
            <View style={styles.heroInner}>
              <LinearGradient
                pointerEvents="none"
                colors={[
                  withAlpha(theme.accent, isDark ? 0.22 : 0.10),
                  withAlpha(accentEnd, isDark ? 0.06 : 0.03),
                  'transparent',
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              <View style={styles.durationBadge}>
                <Ionicons name="bed-outline" size={14} color={theme.accent} />
                <Text style={[styles.durationText, { color: theme.accent }]}>
                  {sleepDurationLabel} rest
                </Text>
              </View>

              <View style={styles.timesRow}>
                {/* Bedtime */}
                <View style={styles.timeCol}>
                  <Text style={[styles.timeCaption, { color: theme.textMuted }]}>Bedtime</Text>
                  <Text style={[styles.bigTime, { color: theme.text }]}>
                    {formatDisplayTime(bedParts)}
                  </Text>
                  <View style={styles.stepperPair}>
                    <GlassIconButton
                      icon="remove"
                      size={16}
                      diameter={34}
                      theme={theme}
                      color={theme.text}
                      onPress={() => stepBedtime(-15)}
                      accessibilityLabel="Earlier bedtime"
                    />
                    <GlassIconButton
                      icon="add"
                      size={16}
                      diameter={34}
                      theme={theme}
                      color={theme.text}
                      onPress={() => stepBedtime(15)}
                      accessibilityLabel="Later bedtime"
                    />
                  </View>
                </View>

                <View style={[styles.timeDivider, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.10)' }]} />

                {/* Wake Target */}
                <View style={styles.timeCol}>
                  <Text style={[styles.timeCaption, { color: theme.textMuted }]}>Wake Up</Text>
                  <Text style={[styles.bigTime, { color: theme.text }]}>
                    {formatDisplayTime(wakeParts)}
                  </Text>
                  <View style={styles.stepperPair}>
                    <GlassIconButton
                      icon="remove"
                      size={16}
                      diameter={34}
                      theme={theme}
                      color={theme.text}
                      onPress={() => stepWakeTarget(-15)}
                      accessibilityLabel="Earlier wake time"
                    />
                    <GlassIconButton
                      icon="add"
                      size={16}
                      diameter={34}
                      theme={theme}
                      color={theme.text}
                      onPress={() => stepWakeTarget(15)}
                      accessibilityLabel="Later wake time"
                    />
                  </View>
                </View>
              </View>

              <GlassSeparator theme={theme} />

              <View style={styles.reminderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.reminderTitle, { color: theme.text }]}>
                    Bedtime Reminder
                  </Text>
                  <Text style={[styles.reminderSub, { color: theme.textMuted }]}>
                    Gentle alert before {formatDisplayTime(bedParts)}
                  </Text>
                </View>
                <GlowSwitch
                  value={Boolean(settings.bedtimeReminderEnabled)}
                  onValueChange={(val) => {
                    haptic('light');
                    updateSettings({ bedtimeReminderEnabled: val });
                  }}
                  theme={theme}
                />
              </View>
            </View>
          </LiquidGlass>
        </GlassStagger>

        {/* Quick Power Nap Capsule Bar */}
        <GlassStagger index={1}>
          <QuickNapBar
            onStartNap={handleStartNap}
            theme={theme}
            haptic={haptic}
            now={now}
            use24Hour={settings.use24Hour}
          />
        </GlassStagger>

        {/* Ambient Sleep Sounds */}
        <GlassStagger index={2}>
          <LiquidGlass
            tint={isDark ? theme.card : '#FFFFFF'}
            intensity="regular"
            radius={28}
            accentColor={soundPlaying ? theme.success : selectedSoundVisual.color}
          >
            <View style={styles.soundInner}>
              <View style={styles.soundHeader}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>Sleep Sounds</Text>
                  <Text style={[styles.cardSub, { color: theme.textMuted }]} numberOfLines={1}>
                    {soundPlaying ? `Playing ${selectedSound.name}` : selectedSound.name}
                  </Text>
                </View>
                <GlassPress
                  activeScale={0.92}
                  onPress={toggleSound}
                  style={[
                    styles.playPill,
                    {
                      backgroundColor: soundPlaying ? theme.success : theme.accent,
                    },
                  ]}
                >
                  <Ionicons name={soundPlaying ? 'stop' : 'play'} size={15} color="#FFFFFF" />
                  <Text style={styles.playPillText}>{soundPlaying ? 'Stop' : 'Play'}</Text>
                </GlassPress>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.soundsRow}
              >
                <GlassScrollTabStrip
                  theme={theme}
                  accentColor={selectedSoundVisual.color}
                  value={selectedSoundId}
                  options={[
                    ...featuredSounds.map((sound) => {
                      const vis = getSoundVisual(sound.id, theme.accent);
                      return {
                        key: sound.id,
                        label: vis.short,
                        icon: vis.icon,
                        color: vis.color,
                      };
                    }),
                    { key: '__mixer__', label: 'Mixer', icon: 'options-outline', color: theme.secondary || theme.accent },
                    { key: '__all__', label: 'All', icon: 'apps-outline', color: theme.accent },
                  ]}
                  onChange={(id) => {
                    if (id === '__mixer__') setMixerOpen(true);
                    else if (id === '__all__') setSoundSheetOpen(true);
                    else selectSound(id);
                  }}
                />
              </ScrollView>

              <GlassSegmentedControl
                options={SOUND_DURATIONS.map((mins) => ({ key: mins, label: `${mins}m` }))}
                value={soundMins}
                onChange={(mins) => selectSoundDuration(mins)}
                theme={theme}
                height={38}
                accentTint
              />
            </View>
          </LiquidGlass>
        </GlassStagger>

        {/* Inset Grouped Tools */}
        <GlassStagger index={3}>
          <LiquidGlass
            tint={isDark ? theme.card : '#FFFFFF'}
            intensity="regular"
            radius={26}
            borderColor={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(60,60,67,0.07)'}
          >
            <GlassListRow
              icon="repeat"
              iconBg="#5E5CE6"
              title="Sleep Cycles"
              subtitle="Best bedtimes for waking refreshed"
              value={`${cycles.length} options`}
              showChevron
              showSeparator
              theme={theme}
              onPress={() => {
                haptic('light');
                setCyclesOpen(true);
              }}
            />
            <GlassListRow
              icon="sparkles"
              iconBg="#BF5AF2"
              title="Wind-Down Routine"
              subtitle={routineSteps.length > 0 ? `${routineSteps.length} steps · ${totalRoutineMinutes} min` : 'Build your evening checklist'}
              showChevron
              showSeparator
              theme={theme}
              onPress={() => {
                haptic('light');
                setRoutineOpen(true);
              }}
            />
            <GlassListRow
              icon="leaf"
              iconBg="#30D158"
              title="Breathing Exercise"
              subtitle="Calm your heart rate before bed"
              showChevron
              theme={theme}
              onPress={() => {
                haptic('light');
                setBreathingOpen(true);
              }}
            />
          </LiquidGlass>
        </GlassStagger>

        <GlassStagger index={4}>
          <WeatherCard
            location={{ autoLocation: true }}
            theme={theme}
            compact={false}
            showDetails
          />
        </GlassStagger>
      </ScrollView>

      {/* Sleep Cycles Sheet */}
      <GlassSheet
        visible={cyclesOpen}
        onClose={() => setCyclesOpen(false)}
        title="Sleep Cycles"
        subtitle={`Ideal bedtimes for waking at ${formatDisplayTime(wakeParts)}`}
        theme={theme}
        bottomInset={insets.bottom}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <LiquidGlass tint={isDark ? theme.card : '#FFFFFF'} intensity="subtle" radius={24}>
            {cycles.map((c, idx) => {
              const tone = getCycleTone(c.quality, theme);
              return (
                <View key={c.cycles}>
                  <Pressable
                    onPress={() => applyCycleBedtime(c, true)}
                    style={({ pressed }) => [styles.cycleRow, { opacity: pressed ? 0.68 : 1 }]}
                  >
                    <View>
                      <Text style={[styles.cycleTime, { color: theme.text }]}>{c.label}</Text>
                      <Text style={[styles.cycleMeta, { color: theme.textMuted }]}>
                        {c.cycles} cycles · {c.hours}h sleep
                      </Text>
                    </View>
                    <View style={[styles.cycleTag, { backgroundColor: withAlpha(tone, 0.18) }]}>
                      <Text style={[styles.cycleTagText, { color: tone }]}>{c.quality}</Text>
                    </View>
                  </Pressable>
                  {idx < cycles.length - 1 && <GlassSeparator insetLeft={16} theme={theme} />}
                </View>
              );
            })}
          </LiquidGlass>
          <GlassButton
            label={`Set ${formatDisplayTime(wakeParts)} Alarm`}
            icon="alarm-outline"
            theme={theme}
            size="lg"
            fullWidth
            onPress={createWakeAlarm}
            style={{ marginTop: 16 }}
          />
        </ScrollView>
      </GlassSheet>

      {/* All Sleep Sounds Sheet */}
      <GlassSheet
        visible={soundSheetOpen}
        onClose={closeSoundSheet}
        title="All Sleep Sounds"
        subtitle="Tap to select, speaker to preview"
        theme={theme}
        bottomInset={insets.bottom}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <LiquidGlass tint={isDark ? theme.card : '#FFFFFF'} intensity="subtle" radius={24}>
            {SLEEP_SOUNDS.map((sound, idx) => {
              const vis = getSoundVisual(sound.id, theme.accent);
              const selected = selectedSoundId === sound.id;
              const previewing = previewingId === sound.id;
              return (
                <View key={sound.id}>
                  <Pressable
                    onPress={() => selectSound(sound.id)}
                    style={({ pressed }) => [styles.soundSheetRow, { opacity: pressed ? 0.68 : 1 }]}
                  >
                    <View style={[styles.soundIconTile, { backgroundColor: withAlpha(vis.color, 0.18) }]}>
                      <Ionicons name={vis.icon} size={18} color={vis.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.soundRowName, { color: theme.text }]}>{sound.name}</Text>
                    </View>
                    <GlassIconButton
                      icon={previewing ? 'stop' : 'volume-medium-outline'}
                      size={16}
                      diameter={34}
                      theme={theme}
                      active={previewing}
                      color={theme.textSecondary}
                      onPress={() => handlePreviewSound(sound.id)}
                      accessibilityLabel={`Preview ${sound.name}`}
                    />
                    {selected && <Ionicons name="checkmark-circle" size={22} color={theme.accent} />}
                  </Pressable>
                  {idx < SLEEP_SOUNDS.length - 1 && <GlassSeparator insetLeft={64} theme={theme} />}
                </View>
              );
            })}
          </LiquidGlass>
        </ScrollView>
      </GlassSheet>

      {/* Wind-Down Routine Sheet */}
      <GlassSheet
        visible={routineOpen}
        onClose={() => setRoutineOpen(false)}
        title="Wind-Down Routine"
        subtitle={`${totalRoutineMinutes} min · Remind at ${formatDisplayTime(routineReminderParts)}`}
        theme={theme}
        bottomInset={insets.bottom}
        keyboardAware
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <LiquidGlass tint={isDark ? theme.card : '#FFFFFF'} intensity="subtle" radius={22} style={{ marginBottom: 14 }}>
            <View style={styles.routineReminderRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.reminderTitle, { color: theme.text }]}>Daily Reminder</Text>
                <Text style={[styles.reminderSub, { color: theme.textMuted }]}>
                  Notify at {formatDisplayTime(routineReminderParts)}
                </Text>
              </View>
              <GlassIconButton
                icon="remove"
                size={15}
                diameter={32}
                theme={theme}
                color={theme.text}
                onPress={() => {
                  const total = ((routineReminderTime.hour * 60 + routineReminderTime.minute - 15) % 1440 + 1440) % 1440;
                  const nextTime = { hour: Math.floor(total / 60), minute: total % 60 };
                  setRoutineReminderTime(nextTime);
                  persistRoutine(routineSteps, routineReminderEnabled, nextTime);
                }}
                accessibilityLabel="Earlier reminder"
              />
              <GlassIconButton
                icon="add"
                size={15}
                diameter={32}
                theme={theme}
                color={theme.text}
                onPress={() => {
                  const total = ((routineReminderTime.hour * 60 + routineReminderTime.minute + 15) % 1440 + 1440) % 1440;
                  const nextTime = { hour: Math.floor(total / 60), minute: total % 60 };
                  setRoutineReminderTime(nextTime);
                  persistRoutine(routineSteps, routineReminderEnabled, nextTime);
                }}
                accessibilityLabel="Later reminder"
              />
              <GlowSwitch
                value={routineReminderEnabled}
                onValueChange={(val) => {
                  haptic('light');
                  setRoutineReminderEnabled(val);
                  persistRoutine(routineSteps, val, routineReminderTime);
                }}
                theme={theme}
              />
            </View>
          </LiquidGlass>

          {routineSteps.length > 0 && (
            <LiquidGlass tint={isDark ? theme.card : '#FFFFFF'} intensity="subtle" radius={22} style={{ marginBottom: 14 }}>
              {routineSteps.map((step, idx) => (
                <View key={step.id}>
                  <View style={styles.routineRow}>
                    <Ionicons name={step.icon} size={18} color={step.color} />
                    <Text style={[styles.routineName, { color: theme.text }]} numberOfLines={1}>
                      {step.name}
                    </Text>
                    <Pressable onPress={() => updateStepDuration(step.id, step.duration - 5)} hitSlop={8}>
                      <Ionicons name="remove-circle-outline" size={20} color={theme.textMuted} />
                    </Pressable>
                    <Text style={[styles.routineMin, { color: theme.accent }]}>{step.duration}m</Text>
                    <Pressable onPress={() => updateStepDuration(step.id, step.duration + 5)} hitSlop={8}>
                      <Ionicons name="add-circle-outline" size={20} color={theme.textMuted} />
                    </Pressable>
                    <Pressable onPress={() => removeRoutineStep(step.id)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={18} color={theme.danger} />
                    </Pressable>
                  </View>
                  {idx < routineSteps.length - 1 && <GlassSeparator insetLeft={44} theme={theme} />}
                </View>
              ))}
            </LiquidGlass>
          )}

          <Text style={[styles.addHeader, { color: theme.textMuted }]}>Add Steps</Text>
          <View style={styles.stepChipGrid}>
            {ROUTINE_STEPS.filter((s) => !routineSteps.some((r) => r.id === s.id)).map((s) => (
              <GlassPress
                key={s.id}
                activeScale={0.92}
                onPress={() => addRoutineStep(s.id)}
                style={[styles.stepChip, { backgroundColor: pillSurface }]}
              >
                <Ionicons name={s.icon} size={14} color={s.color} />
                <Text style={[styles.stepChipText, { color: theme.text }]}>{s.name}</Text>
              </GlassPress>
            ))}
          </View>

          <View style={styles.customStepRow}>
            <TextInput
              value={customStepName}
              onChangeText={setCustomStepName}
              placeholder="Custom step..."
              placeholderTextColor={theme.textMuted}
              style={[styles.customInput, { backgroundColor: pillSurface, color: theme.text }]}
            />
            <GlassIconButton
              icon="add"
              size={22}
              diameter={44}
              theme={theme}
              active
              onPress={addCustomRoutineStep}
              accessibilityLabel="Add custom step"
            />
          </View>
        </ScrollView>
      </GlassSheet>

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

      <SoundMixerSheet
        visible={mixerOpen}
        onClose={() => setMixerOpen(false)}
        theme={theme}
        volumes={settings.mixerVolumes}
        onVolumesChange={(vols) => updateSettings({ mixerVolumes: vols })}
        haptic={haptic}
        bottomInset={insets.bottom}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { gap: 15 },
  heroInner: {
    padding: 20,
    gap: 16,
    overflow: 'hidden',
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  durationText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
  timesRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  timeDivider: {
    width: StyleSheet.hairlineWidth,
    height: 82,
    marginHorizontal: 8,
  },
  timeCaption: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
  },
  bigTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 28,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  stepperPair: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reminderTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
  },
  reminderSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    marginTop: 2,
  },
  soundInner: {
    padding: 18,
    gap: 14,
  },
  soundHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.3,
  },
  cardSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 2,
  },
  playPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  playPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  soundsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  soundChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  soundChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  durationRow: {
    flexDirection: 'row',
    gap: 8,
  },
  durPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  durPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  sheetScroll: {
    paddingHorizontal: 20,
    maxHeight: 420,
  },
  cycleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cycleTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  cycleMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    marginTop: 2,
  },
  cycleTag: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  cycleTagText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
  },
  soundSheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  soundIconTile: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundRowName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  routineReminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  routineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  routineName: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
  },
  routineMin: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
    minWidth: 32,
    textAlign: 'center',
  },
  addHeader: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  stepChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  stepChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
  },
  stepChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  customStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  customInput: {
    flex: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
});
