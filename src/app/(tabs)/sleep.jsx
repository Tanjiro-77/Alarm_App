import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useResponsiveLayout } from '../../hooks/useResponsive';
import GlowSwitch from '../../components/GlowSwitch';
import NightstandModal from '../../components/NightstandModal';
import WeatherCard from '../../components/WeatherCard';
import { audioEngine } from '../../services/audioEngine';
import { SLEEP_SOUNDS, getSleepSound } from '../../constants/sounds';
import {
  computeSleepCycles,
  formatTimeParts,
  getNextEnabledAlarm,
} from '../../utils/time';
import { loadSettings, saveSettings } from '../../services/storage';
import { useScreenReader, useReduceMotion, getAccessibilityProps, A11Y_CONFIGS } from '../../hooks/useAccessibility';

const ROUTINE_STEPS = [
  { id: 'dim_lights', name: 'Dim Lights', icon: 'sunny-outline', defaultDuration: 5, color: '#F59E0B' },
  { id: 'no_screens', name: 'No Screens', icon: 'phone-portrait-outline', defaultDuration: 30, color: '#EF4444' },
  { id: 'stretch', name: 'Light Stretch', icon: 'body-outline', defaultDuration: 10, color: '#10B981' },
  { id: 'breathing', name: 'Breathing Exercise', icon: 'medkit-outline', defaultDuration: 5, color: '#3B82F6' },
  { id: 'reading', name: 'Read a Book', icon: 'book-outline', defaultDuration: 20, color: '#8B5CF6' },
  { id: 'journal', name: 'Journaling', icon: 'create-outline', defaultDuration: 10, color: '#EC4899' },
  { id: 'meditation', name: 'Meditation', icon: 'sparkles-outline', defaultDuration: 10, color: '#06B6D4' },
  { id: 'skincare', name: 'Skincare Routine', icon: 'sparkles', defaultDuration: 10, color: '#F97316' },
  { id: 'custom', name: 'Custom Activity', icon: 'add-circle-outline', defaultDuration: 15, color: '#64748B' },
];

export default function SleepTabScreen() {
  const insets = useSafeAreaInsets();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const { now, alarms, settings, theme, haptic, addAlarm, updateSettings } = useAlarmStore();

  const [nightstandOpen, setNightstandOpen] = useState(false);
  const [cyclesOpen, setCyclesOpen] = useState(false);
  const [routineOpen, setRoutineOpen] = useState(false);
  const [soundPlaying, setSoundPlaying] = useState(false);
  const [selectedSoundId, setSelectedSoundId] = useState('sleep_rain');
  const [soundMins, setSoundMins] = useState(30);
  const [soundSheetOpen, setSoundSheetOpen] = useState(false);
  const [routineSteps, setRoutineSteps] = useState([]);
  const [routineReminderEnabled, setRoutineReminderEnabled] = useState(false);
  const [routineReminderTime, setRoutineReminderTime] = useState({ hour: 21, minute: 30 });

  // Load routine from settings on mount
  React.useEffect(() => {
    const loadRoutine = async () => {
      const stored = await loadSettings();
      if (stored.bedtimeRoutine) {
        setRoutineSteps(stored.bedtimeRoutine.steps || []);
        setRoutineReminderEnabled(stored.bedtimeRoutine.reminderEnabled || false);
        setRoutineReminderTime(stored.bedtimeRoutine.reminderTime || { hour: 21, minute: 30 });
      }
    };
    loadRoutine();
  }, []);

  const saveRoutine = async () => {
    await saveSettings({
      ...settings,
      bedtimeRoutine: {
        steps: routineSteps,
        reminderEnabled: routineReminderEnabled,
        reminderTime: routineReminderTime,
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

  const toggleSound = async () => {
    haptic('medium');
    if (soundPlaying) {
      await audioEngine.stopSleepAmbience();
      setSoundPlaying(false);
    } else {
      await audioEngine.startSleepAmbience(selectedSoundId, 0.5, soundMins);
      setSoundPlaying(true);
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
    Alert.alert('Alarm Created', `Scheduled for ${wakeParts.time} ${wakeParts.period}`.trim());
  };

  const routineReminderParts = formatTimeParts(
    routineReminderTime.hour,
    routineReminderTime.minute,
    settings.use24Hour
  );

  const addRoutineStep = (stepId) => {
    const stepDef = ROUTINE_STEPS.find((s) => s.id === stepId);
    if (!stepDef) return;
    
    const exists = routineSteps.find((s) => s.id === stepId);
    if (exists && stepId !== 'custom') return;
    
    haptic('light');
    setRoutineSteps((prev) => [
      ...prev,
      {
        id: stepId === 'custom' ? `custom_${Date.now()}` : stepId,
        name: stepDef.name,
        icon: stepDef.icon,
        duration: stepDef.defaultDuration,
        color: stepDef.color,
        custom: stepId === 'custom',
      },
    ]);
  };

  const removeRoutineStep = (id) => {
    haptic('light');
    setRoutineSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const updateStepDuration = (id, duration) => {
    setRoutineSteps((prev) => prev.map((s) => s.id === id ? { ...s, duration: Math.max(1, duration) } : s));
  };

  const moveStep = (fromIndex, toIndex) => {
    setRoutineSteps((prev) => {
      const newSteps = [...prev];
      const [removed] = newSteps.splice(fromIndex, 1);
      newSteps.splice(toIndex, 0, removed);
      return newSteps;
    });
  };

  const totalRoutineMinutes = routineSteps.reduce((sum, s) => sum + s.duration, 0);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 18,
            paddingBottom: 40,
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Ultra-Minimal Floating Header */}
        <View style={styles.header}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Sleep</Text>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptic('light');
                setCyclesOpen(true);
              }}
              hitSlop={10}
              style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.4 : 1 }]}
            >
              <Ionicons name="analytics-outline" size={20} color={theme.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setRoutineOpen(true);
              }}
              hitSlop={10}
              style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.4 : 1 }]}
            >
              <Ionicons name="list-outline" size={20} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Flat Bedside Trigger Row */}
        <Pressable
          onPress={() => setNightstandOpen(true)}
          style={({ pressed }) => [
            styles.flatRow,
            { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.55 : 1 },
          ]}
        >
          <View style={styles.leftRow}>
            <Ionicons name="moon-outline" size={18} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Nightstand Clock</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Pure black bedside display
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.5 }} />
        </Pressable>

        {/* Weather */}
        <View style={styles.weatherWrap}>
          <WeatherCard
            location={{ city: 'Current Location' }}
            theme={theme}
            compact={false}
            showDetails={true}
          />
        </View>

        {/* Bedtime Routine Section (Flat Hairline) */}
        <View style={[styles.sectionBlock, { borderBottomColor: theme.cardBorder }]}>
          <Pressable
            onPress={() => setRoutineOpen(true)}
            style={({ pressed }) => [styles.sectionTopRow, { opacity: pressed ? 0.55 : 1 }]}
          >
            <View style={styles.leftRow}>
              <Ionicons name="list-outline" size={18} color={theme.textSecondary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Bedtime Routine</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  {routineSteps.length > 0
                    ? `${routineSteps.length} steps • ${totalRoutineMinutes}m`
                    : 'Not configured'}
                </Text>
              </View>
            </View>
            <Text style={[styles.actionLink, { color: theme.accent }]}>
              {routineSteps.length > 0 ? 'Edit' : 'Add'}
            </Text>
          </Pressable>

          {routineSteps.length > 0 && (
            <View style={styles.routinePreview}>
              {routineSteps.slice(0, 3).map((step) => (
                <View key={step.id} style={styles.routineStepPreview}>
                  <View style={[styles.stepDot, { backgroundColor: step.color }]} />
                  <Text style={[styles.stepPreviewName, { color: theme.textSecondary }]} numberOfLines={1}>
                    {step.name}
                  </Text>
                  <Text style={[styles.stepPreviewDuration, { color: theme.textMuted }]}>
                    {step.duration}m
                  </Text>
                </View>
              ))}
              {routineSteps.length > 3 && (
                <Text style={[styles.stepPreviewMore, { color: theme.textMuted }]}>
                  +{routineSteps.length - 3} more
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Bedtime Reminder */}
        <View style={[styles.flatRow, { borderBottomColor: theme.cardBorder }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Bedtime Reminder</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              Daily at {bedParts.time} {bedParts.period}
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

        {/* Bedtime Adjust */}
        <View style={[styles.flatRow, { borderBottomColor: theme.cardBorder }]}>
          <Text style={[styles.rowTitle, { color: theme.textSecondary }]}>Bedtime</Text>
          <View style={styles.stepRow}>
            <Pressable
              onPress={() => stepBedtime(-15)}
              hitSlop={10}
              style={({ pressed }) => [styles.ghostStepBtn, { opacity: pressed ? 0.4 : 1 }]}
            >
              <Text style={[styles.stepText, { color: theme.textMuted }]}>-15m</Text>
            </Pressable>
            <Text style={[styles.timeVal, { color: theme.text }]}>
              {bedParts.time} {bedParts.period}
            </Text>
            <Pressable
              onPress={() => stepBedtime(15)}
              hitSlop={10}
              style={({ pressed }) => [styles.ghostStepBtn, { opacity: pressed ? 0.4 : 1 }]}
            >
              <Text style={[styles.stepText, { color: theme.textMuted }]}>+15m</Text>
            </Pressable>
          </View>
        </View>

        {/* Sleep Sounds */}
        <View style={[styles.flatRow, { borderBottomWidth: 0 }]}>
          <Pressable
            onPress={() => setSoundSheetOpen(true)}
            style={({ pressed }) => [{ flex: 1, paddingRight: 12, opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Sleep Sounds</Text>
            <Text style={[styles.rowSub, { color: soundPlaying ? theme.accent : theme.textMuted }]} numberOfLines={1}>
              {getSleepSound(selectedSoundId).name}
              {soundPlaying ? ` • ${soundMins}m` : ''}
            </Text>
          </Pressable>

          <View style={styles.soundControls}>
            <Pressable
              onPress={() => setSoundMins((m) => (m === 30 ? 45 : m === 45 ? 60 : 30))}
              hitSlop={10}
              style={({ pressed }) => [styles.ghostStepBtn, { opacity: pressed ? 0.4 : 1 }]}
            >
              <Text style={[styles.stepText, { color: theme.textMuted }]}>{soundMins}m</Text>
            </Pressable>

            <Pressable
              onPress={() => setSoundSheetOpen(true)}
              hitSlop={10}
              style={({ pressed }) => [styles.iconBtnSmall, { opacity: pressed ? 0.4 : 1 }]}
            >
              <Ionicons name="musical-notes-outline" size={17} color={theme.textSecondary} />
            </Pressable>

            <Pressable
              onPress={toggleSound}
              hitSlop={10}
              style={({ pressed }) => [
                styles.playCircle,
                {
                  backgroundColor: soundPlaying ? theme.accent : 'transparent',
                  borderColor: soundPlaying ? theme.accent : theme.cardBorder,
                  opacity: pressed ? 0.6 : 1,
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
      </ScrollView>

      {/* Sleep Cycle Calculator Modal Sheet */}
      <Modal
        visible={cyclesOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCyclesOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setCyclesOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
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
                    {wakeParts.time} {wakeParts.period}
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
                        borderColor: theme.cardBorder,
                        opacity: pressed ? 0.55 : 1,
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
                  Set {wakeParts.time} {wakeParts.period} Alarm
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Bedtime Routine Builder Modal */}
      <Modal
        visible={routineOpen}
        transparent
        animationType="fade"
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

            <ScrollView contentContainerStyle={styles.sheetBody} showsVerticalScrollIndicator={false}>
              {/* Current Routine */}
              <View style={styles.routineSection}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>STEPS</Text>
                  {routineSteps.length > 0 && (
                    <Text style={[styles.routineTotal, { color: theme.accent }]}>
                      {totalRoutineMinutes}m
                    </Text>
                  )}
                </View>

                {routineSteps.length === 0 ? (
                  <Text style={[styles.routineEmptyText, { color: theme.textMuted }]}>
                    Tap an activity below to add it
                  </Text>
                ) : (
                  <View>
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
                        <Pressable
                          onPress={() => moveStep(idx, idx - 1)}
                          disabled={idx === 0}
                          hitSlop={8}
                          style={{ opacity: idx === 0 ? 0.2 : 0.5 }}
                        >
                          <Ionicons name="reorder-two" size={17} color={theme.textMuted} />
                        </Pressable>
                        <View style={[styles.stepDot, { backgroundColor: step.color }]} />
                        <Text style={[styles.stepName, { color: theme.text }]} numberOfLines={1}>
                          {step.name}
                        </Text>
                        <View style={styles.stepDurationControl}>
                          <Pressable
                            onPress={() => updateStepDuration(step.id, step.duration - 1)}
                            hitSlop={8}
                            style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.7 })}
                          >
                            <Ionicons name="remove" size={15} color={theme.textSecondary} />
                          </Pressable>
                          <Text style={[styles.durationValue, { color: theme.text }]}>
                            {step.duration}m
                          </Text>
                          <Pressable
                            onPress={() => updateStepDuration(step.id, step.duration + 1)}
                            hitSlop={8}
                            style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.7 })}
                          >
                            <Ionicons name="add" size={15} color={theme.textSecondary} />
                          </Pressable>
                        </View>
                        <Pressable
                          onPress={() => removeRoutineStep(step.id)}
                          hitSlop={8}
                          style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.65 })}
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
                    const isAdded = routineSteps.some(
                      (s) => s.id === activity.id || (activity.id === 'custom' && s.custom)
                    );
                    return (
                      <Pressable
                        key={activity.id}
                        onPress={() => !isAdded && addRoutineStep(activity.id)}
                        disabled={isAdded}
                        style={({ pressed }) => [
                          styles.activityChip,
                          {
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
              </View>

              {/* Routine Reminder */}
              <View style={[styles.reminderBlock, { borderTopColor: theme.cardBorder }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>Routine Reminder</Text>
                  <GlowSwitch
                    value={routineReminderEnabled}
                    onValueChange={() => {
                      haptic('medium');
                      setRoutineReminderEnabled(!routineReminderEnabled);
                      saveRoutine();
                    }}
                    theme={theme}
                  />
                </View>

                {routineReminderEnabled && (
                  <View style={[styles.rowBetween, { marginTop: 14 }]}>
                    <Text style={[styles.rowSub, { color: theme.textMuted, fontSize: 13 }]}>Time</Text>
                    <View style={styles.stepRow}>
                      <Pressable
                        onPress={() =>
                          setRoutineReminderTime((t) => {
                            const total = t.hour * 60 + t.minute - 15;
                            const newTotal = ((total % 1440) + 1440) % 1440;
                            saveRoutine();
                            return { hour: Math.floor(newTotal / 60), minute: newTotal % 60 };
                          })
                        }
                        hitSlop={10}
                        style={({ pressed }) => [styles.ghostStepBtn, { opacity: pressed ? 0.4 : 1 }]}
                      >
                        <Text style={[styles.stepText, { color: theme.textMuted }]}>-15m</Text>
                      </Pressable>
                      <Text style={[styles.timeVal, { color: theme.text }]}>
                        {routineReminderParts.time} {routineReminderParts.period}
                      </Text>
                      <Pressable
                        onPress={() =>
                          setRoutineReminderTime((t) => {
                            const total = t.hour * 60 + t.minute + 15;
                            const newTotal = ((total % 1440) + 1440) % 1440;
                            saveRoutine();
                            return { hour: Math.floor(newTotal / 60), minute: newTotal % 60 };
                          })
                        }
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
                onPress={() => {
                  saveRoutine();
                  setRoutineOpen(false);
                  haptic('success');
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

      {/* Sleep Sound Selector Modal */}
      <Modal
        visible={soundSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSoundSheetOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSoundSheetOpen(false)}>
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
                onPress={() => setSoundSheetOpen(false)}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.4 : 0.65 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.soundList}
              showsVerticalScrollIndicator={false}
            >
              {SLEEP_SOUNDS.map((sound, idx) => {
                const selected = selectedSoundId === sound.id;
                const isPlaying = soundPlaying && selected;
                return (
                  <Pressable
                    key={sound.id}
                    onPress={() => {
                      haptic('light');
                      setSelectedSoundId(sound.id);
                      if (soundPlaying) {
                        audioEngine.startSleepAmbience(sound.id, 0.5, soundMins);
                      }
                    }}
                    style={({ pressed }) => [
                      styles.soundItem,
                      idx < SLEEP_SOUNDS.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.cardBorder,
                      },
                      { opacity: pressed ? 0.55 : 1 },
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
                      onPress={() => {
                        haptic('light');
                        audioEngine.startSleepAmbience(sound.id, 0.5, soundMins);
                        setTimeout(() => audioEngine.stopSleepAmbience(), 3000);
                      }}
                      hitSlop={10}
                      style={({ pressed }) => [
                        styles.iconBtnSmall,
                        { opacity: pressed ? 0.4 : 1 },
                      ]}
                    >
                      <Ionicons
                        name={isPlaying ? 'stop' : 'play-outline'}
                        size={16}
                        color={isPlaying ? theme.accent : theme.textMuted}
                      />
                    </Pressable>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <NightstandModal
        visible={nightstandOpen}
        onClose={() => setNightstandOpen(false)}
        now={now}
        use24Hour={settings.use24Hour}
        nextAlarmInfo={nextAlarmInfo}
        theme={theme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
    letterSpacing: -0.9,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnSmall: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  weatherWrap: {
    marginVertical: 14,
  },
  sectionBlock: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.7,
  },
  actionLink: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  routinePreview: {
    marginTop: 12,
    paddingLeft: 30,
    gap: 7,
  },
  routineStepPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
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
    opacity: 0.6,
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
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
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
  playCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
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
    width: 34,
    height: 3.5,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
    opacity: 0.5,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 34,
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
    paddingHorizontal: 22,
    paddingBottom: 12,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  sheetBody: {
    paddingHorizontal: 22,
    paddingTop: 6,
    paddingBottom: 34,
    gap: 20,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    opacity: 0.65,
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
    borderRadius: 12,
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
    opacity: 0.65,
    paddingVertical: 6,
  },
  routineStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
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
  reminderBlock: {
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  soundList: {
    paddingHorizontal: 22,
    paddingBottom: 32,
  },
  soundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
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