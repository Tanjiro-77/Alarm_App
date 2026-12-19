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
          { paddingTop: Math.max(insets.top, 12) + 12, paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Clean Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Sleep</Text>
            <Text style={[styles.pageSub, { color: theme.textSecondary }]}>
              Bedside clock & wind-down
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptic('light');
                setCyclesOpen(true);
              }}
              style={[styles.pillBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            >
              <Ionicons name="analytics-outline" size={16} color={theme.accent} />
              <Text style={[styles.pillBtnText, { color: theme.text }]}>Sleep Cycles</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setRoutineOpen(true);
              }}
              style={[styles.pillBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            >
              <Ionicons name="list-outline" size={16} color={theme.secondary} />
              <Text style={[styles.pillBtnText, { color: theme.text }]}>Routine</Text>
            </Pressable>
          </View>
        </View>

        {/* Primary Card 1: OLED Nightstand Mode */}
        <Pressable
          onPress={() => setNightstandOpen(true)}
          style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.leftRow}>
              <View style={[styles.iconCircle, { backgroundColor: theme.accentSoft }]}>
                <Ionicons name="moon" size={22} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Nightstand Clock</Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                  Pure black dimmable bedside display
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </View>
        </Pressable>

        {/* Weather Card */}
        <WeatherCard
          location={{ city: 'Current Location' }}
          theme={theme}
          compact={false}
          showDetails={true}
        />

        {/* Primary Card 2: Bedtime Routine Builder */}
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.groupRow, { borderBottomColor: theme.cardBorder }]}>
            <View style={styles.leftRow}>
              <View style={[styles.iconCircle, { backgroundColor: theme.secondarySoft }]}>
                <Ionicons name="list-outline" size={22} color={theme.secondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Bedtime Routine</Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                  {routineSteps.length > 0 
                    ? `${routineSteps.length} steps • ${totalRoutineMinutes} min total`
                    : 'Create a wind-down routine'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </View>

          {routineSteps.length > 0 && (
            <View style={styles.routinePreview}>
              {routineSteps.slice(0, 3).map((step, idx) => (
                <View key={step.id} style={styles.routineStepPreview}>
                  <View style={[
                    styles.stepPreviewDot,
                    { backgroundColor: step.color },
                  ]} />
                  <Text style={[styles.stepPreviewName, { color: theme.text }]}>{step.name}</Text>
                  <Text style={[styles.stepPreviewDuration, { color: theme.textSecondary }]}>{step.duration}m</Text>
                </View>
              ))}
              {routineSteps.length > 3 && (
                <Text style={[styles.stepPreviewMore, { color: theme.textMuted }]}>
                  +{routineSteps.length - 3} more steps
                </Text>
              )}
            </View>
          )}

          <Pressable
            onPress={() => setRoutineOpen(true)}
            style={[
              styles.routineActionBtn,
              { backgroundColor: routineSteps.length > 0 ? theme.secondarySoft : theme.cardElevated },
            ]}
          >
            <Text style={[styles.routineActionText, { color: routineSteps.length > 0 ? theme.secondary : theme.text }]}>
              {routineSteps.length > 0 ? 'Edit Routine' : 'Create Routine'}
            </Text>
          </Pressable>
        </View>

        {/* Primary Card 3: Bedtime Schedule & Rain Ambience */}
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.groupRow, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Bedtime Reminder</Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                Daily wind-down alert at {bedParts.time} {bedParts.period}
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

          <View style={[styles.groupRow, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>Adjust Bedtime</Text>
            <View style={styles.stepRow}>
              <Pressable
                onPress={() => stepBedtime(-15)}
                style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.stepText, { color: theme.text }]}>-15m</Text>
              </Pressable>
              <Text style={[styles.timeVal, { color: theme.text }]}>
                {bedParts.time} {bedParts.period}
              </Text>
              <Pressable
                onPress={() => stepBedtime(15)}
                style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.stepText, { color: theme.text }]}>+15m</Text>
              </Pressable>
            </View>
          </View>

          <View style={[styles.groupRow, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Sleep Sounds</Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                {soundPlaying 
                  ? `Playing ${getSleepSound(selectedSoundId).name} (${soundMins}m timer)`
                  : `${SLEEP_SOUNDS.length} sounds available`}
              </Text>
            </View>

            <View style={styles.rainControls}>
              <Pressable
                onPress={() => setSoundMins((m) => (m === 30 ? 45 : m === 45 ? 60 : 30))}
                style={[styles.minTag, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.minTagText, { color: theme.textSecondary }]}>{soundMins}m</Text>
              </Pressable>
              <Pressable
                onPress={() => setSoundSheetOpen(true)}
                style={[
                  styles.playCircle,
                  { backgroundColor: theme.cardElevated },
                ]}
              >
                <Ionicons name="musical-notes" size={18} color={theme.text} />
              </Pressable>
              <Pressable
                onPress={toggleSound}
                style={[
                  styles.playCircle,
                  { backgroundColor: soundPlaying ? theme.accent : theme.cardElevated },
                ]}
              >
                <Ionicons
                  name={soundPlaying ? 'pause' : 'play'}
                  size={18}
                  color={soundPlaying ? '#FFFFFF' : theme.text}
                />
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sleep Cycle Calculator Modal Sheet */}
      <Modal
        visible={cyclesOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCyclesOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: theme.bgSecondary }]}>
            <View style={[styles.sheetHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>90-Min Cycle Calculator</Text>
              <Pressable onPress={() => setCyclesOpen(false)}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>

            <View style={styles.sheetBody}>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>Wake Target</Text>
                <View style={styles.stepRow}>
                  <Pressable
                    onPress={() => stepWakeTarget(-15)}
                    style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
                  >
                    <Ionicons name="remove" size={16} color={theme.text} />
                  </Pressable>
                  <Text style={[styles.timeVal, { color: theme.accent }]}>
                    {wakeParts.time} {wakeParts.period}
                  </Text>
                  <Pressable
                    onPress={() => stepWakeTarget(15)}
                    style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
                  >
                    <Ionicons name="add" size={16} color={theme.text} />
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
                    style={[
                      styles.cycleChip,
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
                    ]}
                  >
                    <Text style={[styles.cycleTime, { color: theme.text }]}>{c.label}</Text>
                    <Text
                      style={[
                        styles.cycleMeta,
                        { color: c.quality === 'Optimal' ? theme.success : theme.textSecondary },
                      ]}
                    >
                      {c.cycles} cycles • {c.sleepHours}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={createWakeAlarm}
                style={[styles.ctaBtn, { backgroundColor: theme.accent }]}
              >
                <Text style={styles.ctaText}>
                  Set {wakeParts.time} {wakeParts.period} Wake Alarm
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Bedtime Routine Builder Modal */}
      <Modal
        visible={routineOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setRoutineOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={[styles.tallSheet, { backgroundColor: theme.bgSecondary }]}>
            <View style={[styles.sheetHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Bedtime Routine Builder</Text>
              <Pressable onPress={() => setRoutineOpen(false)}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.sheetBody} showsVerticalScrollIndicator={false}>
              {/* Current Routine */}
              <View style={styles.routineSection}>
                <View style={styles.routineHeader}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>Your Routine</Text>
                  {routineSteps.length > 0 && (
                    <Text style={[styles.routineTotal, { color: theme.accent }]}>
                      {totalRoutineMinutes} min total
                    </Text>
                  )}
                </View>

                {routineSteps.length === 0 ? (
                  <View style={styles.routineEmpty}>
                    <Ionicons name="add-circle-outline" size={32} color={theme.textMuted} />
                    <Text style={[styles.routineEmptyText, { color: theme.textSecondary }]}>
                      No steps added yet. Tap activities below to build your routine.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.routineList}>
                    {routineSteps.map((step, idx) => (
                      <View key={step.id} style={styles.routineStepRow}>
                        <Pressable
                          onPress={() => moveStep(idx, idx - 1)}
                          disabled={idx === 0}
                          style={styles.dragHandle}
                        >
                          <Ionicons name="reorder-two" size={20} color={theme.textMuted} />
                        </Pressable>
                        <View style={[
                          styles.stepColorBar,
                          { backgroundColor: step.color },
                        ]} />
                        <View style={styles.stepInfo}>
                          <Text style={[styles.stepName, { color: theme.text }]}>{step.name}</Text>
                          <Text style={[styles.stepDuration, { color: theme.textSecondary }]}>{step.duration} minutes</Text>
                        </View>
                        <View style={styles.stepDurationControl}>
                          <Pressable
                            onPress={() => updateStepDuration(step.id, step.duration - 1)}
                            style={styles.durationBtn}
                          >
                            <Ionicons name="remove" size={16} color={theme.text} />
                          </Pressable>
                          <Text style={[styles.durationValue, { color: theme.text }]}>{step.duration}</Text>
                          <Pressable
                            onPress={() => updateStepDuration(step.id, step.duration + 1)}
                            style={styles.durationBtn}
                          >
                            <Ionicons name="add" size={16} color={theme.text} />
                          </Pressable>
                        </View>
                        <Pressable
                          onPress={() => removeRoutineStep(step.id)}
                          style={styles.removeBtn}
                        >
                          <Ionicons name="trash-outline" size={18} color={theme.danger} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Activity Library */}
              <View style={styles.routineSection}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Add Activity</Text>
                <View style={styles.activityGrid}>
                  {ROUTINE_STEPS.map((activity) => {
                    const isAdded = routineSteps.some((s) => s.id === activity.id || (activity.id === 'custom' && s.custom));
                    return (
                      <Pressable
                        key={activity.id}
                        onPress={() => !isAdded && addRoutineStep(activity.id)}
                        style={[
                          styles.activityCard,
                          { 
                            backgroundColor: isAdded ? theme.accentSoft : theme.card,
                            borderColor: isAdded ? theme.accent : theme.cardBorder,
                            opacity: isAdded ? 0.6 : 1,
                          },
                        ]}
                        disabled={isAdded}
                      >
                        <View style={[
                          styles.activityIcon,
                          { backgroundColor: activity.color + '20' },
                        ]}>
                          <Ionicons name={activity.icon} size={22} color={activity.color} />
                        </View>
                        <Text style={[styles.activityName, { color: theme.text }]}>{activity.name}</Text>
                        <Text style={[styles.activityDuration, { color: theme.textSecondary }]}>
                          {activity.defaultDuration} min
                        </Text>
                        {isAdded && (
                          <View style={styles.addedBadge}>
                            <Ionicons name="checkmark" size={14} color={theme.accent} />
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Routine Reminder */}
              <View style={styles.routineSection}>
                <View style={[styles.groupRow, { borderBottomColor: theme.cardBorder }]}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>Routine Reminder</Text>
                    <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                      Get notified when it's time to start your wind-down
                    </Text>
                  </View>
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
                  <View style={[styles.groupRow, { borderBottomWidth: 0 }]}>
                    <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>Reminder Time</Text>
                    <View style={styles.stepRow}>
                      <Pressable
                        onPress={() => setRoutineReminderTime((t) => {
                          const total = t.hour * 60 + t.minute - 15;
                          const newTotal = ((total % 1440) + 1440) % 1440;
                          saveRoutine();
                          return { hour: Math.floor(newTotal / 60), minute: newTotal % 60 };
                        })}
                        style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
                      >
                        <Text style={[styles.stepText, { color: theme.text }]}>-15m</Text>
                      </Pressable>
                      <Text style={[styles.timeVal, { color: theme.text }]}>
                        {routineReminderParts.time} {routineReminderParts.period}
                      </Text>
                      <Pressable
                        onPress={() => setRoutineReminderTime((t) => {
                          const total = t.hour * 60 + t.minute + 15;
                          const newTotal = ((total % 1440) + 1440) % 1440;
                          saveRoutine();
                          return { hour: Math.floor(newTotal / 60), minute: newTotal % 60 };
                        })}
                        style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
                      >
                        <Text style={[styles.stepText, { color: theme.text }]}>+15m</Text>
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
                style={[styles.ctaBtn, { backgroundColor: theme.accent }]}
              >
                <Text style={styles.ctaText}>Save Routine</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Sleep Sound Selector Modal */}
      <Modal
        visible={soundSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSoundSheetOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={[styles.tallSheet, { backgroundColor: theme.bgSecondary }]}>
            <View style={[styles.sheetHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Sleep Sounds</Text>
              <Pressable onPress={() => setSoundSheetOpen(false)}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }} showsVerticalScrollIndicator={false}>
              {SLEEP_SOUNDS.map((sound) => {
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
                    style={[
                      styles.soundItem,
                      {
                        backgroundColor: selected ? theme.accentSoft : theme.card,
                        borderColor: selected ? theme.accent : theme.cardBorder,
                      },
                    ]}
                  >
                    <View style={[
                      styles.soundItemIcon,
                      { backgroundColor: theme.cardElevated },
                    ]}>
                      <Ionicons name="musical-notes" size={20} color={theme.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.soundItemName, { color: theme.text }]}>{sound.name}</Text>
                      <Text style={[styles.soundItemMeta, { color: theme.textSecondary }]}>{sound.category} • {sound.description}</Text>
                    </View>
                    {isPlaying && (
                      <Ionicons name="pause-circle" size={24} color={theme.accent} />
                    )}
                    {selected && !isPlaying && (
                      <Ionicons name="checkmark-circle" size={24} color={theme.accent} />
                    )}
                    <Pressable
                      onPress={() => {
                        haptic('light');
                        audioEngine.startSleepAmbience(sound.id, 0.5, soundMins);
                        setTimeout(() => audioEngine.stopSleepAmbience(), 3000);
                      }}
                      style={styles.previewBtn}
                    >
                      <Ionicons name={isPlaying ? 'stop' : 'play'} size={18} color={theme.accent} />
                    </Pressable>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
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
  content: { paddingHorizontal: 18, gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 30,
    letterSpacing: -0.6,
  },
  pageSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 3,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  cardSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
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
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  stepText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  timeVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  rainControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  minTag: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  minTagText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  playCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routinePreview: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
    gap: 8,
  },
  routineStepPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepPreviewDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stepPreviewName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    flex: 1,
  },
  stepPreviewDuration: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  stepPreviewMore: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 4,
  },
  routineActionBtn: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  routineActionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 30,
  },
  tallSheet: {
    height: '85%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 30,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginBottom: 6,
  },
  sheetBody: {
    padding: 20,
    gap: 16,
  },
  cyclesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cycleChip: {
    width: '48.5%',
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  cycleTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  cycleMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  ctaBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  // Routine Builder Styles
  routineSection: { gap: 12 },
  routineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  routineTotal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  routineEmpty: {
    alignItems: 'center',
    padding: 24,
    gap: 8,
  },
  routineEmptyText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  routineList: { gap: 8 },
  routineStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  dragHandle: {
    padding: 8,
  },
  stepColorBar: {
    width: 4,
    height: 40,
    borderRadius: 2,
    flexShrink: 0,
  },
  stepInfo: { flex: 1 },
  stepName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  stepDuration: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  stepDurationControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  durationBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    minWidth: 24,
    textAlign: 'center',
  },
  removeBtn: {
    padding: 8,
  },
  activityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  activityCard: {
    width: '31.3%',
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    position: 'relative',
  },
  activityIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    textAlign: 'center',
  },
  activityDuration: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
  },
  addedBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FF3B5C',
    alignItems: 'center',
    justifyContent: 'center',
  },
});