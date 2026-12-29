import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { showToast } from '../components/Toast';
import { showAlert } from '../components/AppAlert';
import TimeWheelPicker from '../components/TimeWheelPicker';
import GlowSwitch from '../components/GlowSwitch';
import ChallengeSelector from '../components/challenges/ChallengeSelector';
import SmartAlarmSettings from '../components/SmartAlarmSettings';
import CustomSoundImporter from '../components/CustomSoundImporter';
import { ALARM_SOUNDS, getAlarmSound } from '../constants/sounds';
import { audioEngine } from '../services/audioEngine';
import { getItem } from '../services/storage';
import { WEEKDAYS, formatRepeatDays, formatTimeParts } from '../utils/time';

const VOLUME_STEPS = [0.4, 0.7, 0.9, 1.0];
const VIBRATION_MODES = ['pulse', 'heartbeat', 'sos', 'intense'];
const SNOOZE_MINS = [3, 5, 10, 15];

const REPEAT_PRESETS = [
  { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { label: 'Weekends', days: [0, 6] },
  { label: 'Every day', days: [0, 1, 2, 3, 4, 5, 6] },
];

const QUICK_TEMPLATES = [
  { id: 'early', label: 'Early Rise', hour: 6, minute: 0, days: [1, 2, 3, 4, 5], soundId: 'sunrise', challengeId: 'math', diff: 'Easy' },
  { id: 'gym', label: 'Gym', hour: 6, minute: 30, days: [1, 3, 5], soundId: 'radar', challengeId: 'shake', diff: 'Medium' },
  { id: 'work', label: 'Workday', hour: 7, minute: 0, days: [1, 2, 3, 4, 5], soundId: 'morning_clock', challengeId: 'none', diff: null },
  { id: 'study', label: 'Deep Study', hour: 8, minute: 0, days: [1, 2, 3, 4, 5], soundId: 'classic_alarm', challengeId: 'memory', diff: 'Easy' },
  { id: 'weekend', label: 'Weekend', hour: 9, minute: 0, days: [0, 6], soundId: 'zen', challengeId: 'none', diff: null },
  { id: 'nap', label: 'Nap +20m', offsetMinutes: 20, days: [], soundId: 'sunrise', challengeId: 'none', diff: null },
];

const CHALLENGE_ACRONYMS = { qr: 'QR', nfc: 'NFC', id: 'ID' };

const formatChallengeLabel = (challengeId, difficulty) => {
  if (!challengeId || challengeId === 'none') return 'Off';
  const name = String(challengeId)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w+/g, (word) => {
      const lower = word.toLowerCase();
      if (CHALLENGE_ACRONYMS[lower]) return CHALLENGE_ACRONYMS[lower];
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    });
  if (!difficulty) return name;
  const diff = String(difficulty).replace(/\b\w/g, (c) => c.toUpperCase());
  return `${name} · ${diff}`;
};

const getTimeUntilAlarm = (hour, minute, repeatDays) => {
  const now = new Date();
  const candidates = [];

  if (repeatDays.length === 0) {
    const target = new Date(now);
    target.setHours(hour, minute, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    candidates.push(target);
  } else {
    for (let offset = 0; offset <= 7; offset += 1) {
      const target = new Date(now);
      target.setDate(now.getDate() + offset);
      target.setHours(hour, minute, 0, 0);
      if (repeatDays.includes(target.getDay()) && target > now) {
        candidates.push(target);
        break;
      }
    }
  }

  if (!candidates.length) return '';
  const diffMins = Math.max(1, Math.round((candidates[0] - now) / 60000));
  const days = Math.floor(diffMins / 1440);
  const hours = Math.floor((diffMins % 1440) / 60);
  const mins = diffMins % 60;

  if (days > 0) return `Rings in ${days}d ${hours}h`;
  if (hours > 0 && mins > 0) return `Rings in ${hours}h ${mins}m`;
  if (hours > 0) return `Rings in ${hours}h`;
  return `Rings in ${mins}m`;
};

export default function SetAlarmScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams();
  const { alarms, settings, theme, haptic, addAlarm, updateAlarm, deleteAlarm } = useAlarmStore();

  const existing = id ? alarms.find((a) => a.id === String(id)) : null;
  const hydratedIdRef = React.useRef(null);

  const [hour, setHour] = useState(existing?.hour ?? 7);
  const [minute, setMinute] = useState(existing?.minute ?? 0);
  const [label, setLabel] = useState(existing?.label ?? '');
  const [repeatDays, setRepeatDays] = useState(existing?.repeatDays ?? []);
  const [soundId, setSoundId] = useState(existing?.soundId ?? settings.defaultSound ?? 'morning_clock');
  const [volume, setVolume] = useState(existing?.volume ?? 0.9);
  const [crescendo, setCrescendo] = useState(existing?.crescendo ?? settings.defaultCrescendo);
  const [vibrate, setVibrate] = useState(existing?.vibrate ?? true);
  const [vibrationPattern, setVibrationPattern] = useState(existing?.vibrationPattern ?? 'pulse');
  const [sunriseGlow, setSunriseGlow] = useState(existing?.sunriseGlow ?? true);
  const [flipToSnooze, setFlipToSnooze] = useState(existing?.flipToSnooze ?? true);
  const [snoozeOnStop, setSnoozeOnStop] = useState(existing?.snoozeOnStop ?? settings.snoozeOnStop ?? true);
  const [snoozeMinutes, setSnoozeMinutes] = useState(existing?.snoozeMinutes ?? settings.defaultSnooze ?? 3);
  const [challengeId, setChallengeId] = useState(existing?.challengeId ?? 'none');
  const [challengeDifficulty, setChallengeDifficulty] = useState(existing?.challengeDifficulty ?? null);
  const [smartAlarm, setSmartAlarm] = useState(existing?.smartAlarm ?? null);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [wheelScrolling, setWheelScrolling] = useState(false);
  const [soundSheetOpen, setSoundSheetOpen] = useState(false);
  const [challengeSheetOpen, setChallengeSheetOpen] = useState(false);
  const [previewingId, setPreviewingId] = useState(null);
  const [customSounds, setCustomSounds] = useState([]);
  const previewTimerRef = React.useRef(null);

  const clearPreviewTimer = React.useCallback(() => {
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
  }, []);

  const refreshCustomSounds = React.useCallback(async () => {
    try {
      const raw = await getItem('@mornix_custom_sounds_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCustomSounds(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshCustomSounds();
    return () => {
      clearPreviewTimer();
      audioEngine.stopPreviewSound();
    };
  }, [refreshCustomSounds, clearPreviewTimer]);

  // Sync form fields once if editing an alarm that loaded asynchronously
  useEffect(() => {
    if (!existing || hydratedIdRef.current === existing.id) return;
    hydratedIdRef.current = existing.id;
    setHour(existing.hour ?? 7);
    setMinute(existing.minute ?? 0);
    setLabel(existing.label ?? '');
    setRepeatDays(existing.repeatDays ?? []);
    setSoundId(existing.soundId ?? settings.defaultSound ?? 'morning_clock');
    setVolume(existing.volume ?? 0.9);
    setCrescendo(existing.crescendo ?? settings.defaultCrescendo);
    setVibrate(existing.vibrate ?? true);
    setVibrationPattern(existing.vibrationPattern ?? 'pulse');
    setSunriseGlow(existing.sunriseGlow ?? true);
    setFlipToSnooze(existing.flipToSnooze ?? true);
    setSnoozeOnStop(existing.snoozeOnStop ?? settings.snoozeOnStop ?? true);
    setSnoozeMinutes(existing.snoozeMinutes ?? settings.defaultSnooze ?? 3);
    setChallengeId(existing.challengeId ?? 'none');
    setChallengeDifficulty(existing.challengeDifficulty ?? null);
    setSmartAlarm(existing.smartAlarm ?? null);
  }, [existing, settings.defaultCrescendo, settings.defaultSnooze, settings.defaultSound, settings.snoozeOnStop]);

  const selectedSound = getAlarmSound(soundId);
  const selectedSoundName =
    customSounds.find((s) => s.id === soundId)?.name || selectedSound.name;
  const hasChallenge = challengeId && challengeId !== 'none';
  const challengeSummary = useMemo(
    () => formatChallengeLabel(challengeId, challengeDifficulty),
    [challengeId, challengeDifficulty]
  );
  const ringsInText = useMemo(
    () => getTimeUntilAlarm(hour, minute, repeatDays),
    [hour, minute, repeatDays]
  );

  const closeSoundSheet = () => {
    clearPreviewTimer();
    audioEngine.stopPreviewSound();
    setPreviewingId(null);
    setSoundSheetOpen(false);
  };

  const toggleDay = (idx) => {
    haptic('light');
    setRepeatDays((prev) =>
      prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const applyRepeatPreset = (days) => {
    haptic('light');
    const isSame =
      days.length === repeatDays.length && days.every((d, i) => d === repeatDays[i]);
    setRepeatDays(isSame ? [] : days);
  };

  const handlePreviewSound = async (sId) => {
    haptic('light');
    clearPreviewTimer();
    if (previewingId === sId) {
      await audioEngine.stopPreviewSound();
      setPreviewingId(null);
      return;
    }
    setPreviewingId(sId);
    await audioEngine.previewAlarmSound(sId, volume);
    previewTimerRef.current = setTimeout(() => {
      setPreviewingId(null);
      previewTimerRef.current = null;
    }, 3550);
  };

  const handleSmartAlarmUpdate = (_alarmId, updates) => {
    if (updates?.smartAlarm !== undefined) {
      setSmartAlarm(updates.smartAlarm);
    }
  };

  const handleSave = async () => {
    haptic('success');
    await audioEngine.stopPreviewSound();
    const payload = {
      hour,
      minute,
      label: label.trim() || 'Alarm',
      category: existing?.category || 'Schedule',
      enabled: true,
      skipNext: false,
      repeatDays,
      soundId,
      volume,
      crescendo,
      vibrate,
      vibrationPattern,
      sunriseGlow,
      flipToSnooze,
      snoozeOnStop,
      snoozeMinutes,
      maxSnoozes: existing?.maxSnoozes ?? 5,
      challengeId,
      challengeDifficulty,
      smartAlarm: smartAlarm ?? null,
    };

    if (existing) {
      await updateAlarm(existing.id, payload);
    } else {
      await addAlarm(payload);
    }
    const p = formatTimeParts(hour, minute, settings.use24Hour);
    showToast(
      `${existing ? 'Alarm updated' : 'Alarm set'} · ${p.time}${p.period ? ` ${p.period}` : ''}`,
      'success',
      2200
    );
    router.back();
  };

  const handleDelete = () => {
    if (!existing) return;
    showAlert('Delete Alarm', 'Are you sure you want to delete this alarm?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          haptic('medium');
          await audioEngine.stopPreviewSound();
          await deleteAlarm(existing.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.accent}1D`, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
      />
      {/* Floating Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Pressable
          onPress={() => {
            audioEngine.stopPreviewSound();
            router.back();
          }}
          hitSlop={12}
          testID="cancel-alarm-button"
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          style={({ pressed }) => ({ opacity: pressed ? 0.45 : 1 })}
        >
          <Text style={[styles.cancelText, { color: theme.textSecondary }]}>Cancel</Text>
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {existing ? 'Edit Alarm' : 'New Alarm'}
          </Text>
          {!!ringsInText && (
            <Text style={[styles.headerSub, { color: theme.textMuted }]}>{ringsInText}</Text>
          )}
        </View>

        <Pressable
          onPress={handleSave}
          hitSlop={12}
          testID="save-alarm-button"
          accessibilityRole="button"
          accessibilityLabel="Save alarm"
          style={({ pressed }) => [
            styles.saveBtn,
            {
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.22)',
              backgroundColor: theme.accent,
              shadowColor: theme.accent,
              shadowOpacity: 0.48,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 5 },
              elevation: 6,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <LinearGradient
            colors={[theme.accent, theme.accentGradEnd || theme.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>

      <ScrollView
        scrollEnabled={!wheelScrolling}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 32 },
        ]}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.card,
              borderColor: `${theme.accent}42`,
              overflow: 'hidden',
              position: 'relative',
              paddingHorizontal: 0,
              paddingVertical: 8,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}1E`, 'transparent', `${theme.accentGradEnd || theme.secondary}12`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}32`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 20, right: 20, height: 1 }}
          />
          <TimeWheelPicker
            hour={hour}
            minute={minute}
            use24Hour={settings.use24Hour}
            theme={theme}
            onTick={() => haptic('tick')}
            onScrollActiveChange={setWheelScrolling}
            onChange={(h, m) => {
              setHour(h);
              setMinute(m);
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 8,
              paddingHorizontal: 14,
              paddingTop: 6,
              paddingBottom: 6,
            }}
          >
            {[-30, -15, 15, 30, 60].map((delta) => (
              <Pressable
                key={delta}
                onPress={() => {
                  haptic('light');
                  const total = ((hour * 60 + minute + delta) % 1440 + 1440) % 1440;
                  setHour(Math.floor(total / 60));
                  setMinute(total % 60);
                }}
                hitSlop={4}
                style={({ pressed }) => ({
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: `${theme.accent}3D`,
                  backgroundColor: `${theme.accent}14`,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Text
                  style={{
                    fontFamily: 'Ubuntu_500Medium',
                    fontSize: 11.5,
                    color: theme.accent,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {delta > 0 ? (delta === 60 ? '+1h' : `+${delta}m`) : `${delta}m`}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Quick Templates (new alarm only) */}
        {!existing && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          >
            {QUICK_TEMPLATES.map((tpl) => (
              <Pressable
                key={tpl.id}
                onPress={() => {
                  haptic('light');
                  if (tpl.offsetMinutes) {
                    const target = new Date(Date.now() + tpl.offsetMinutes * 60 * 1000);
                    setHour(target.getHours());
                    setMinute(target.getMinutes());
                    setLabel(`${tpl.offsetMinutes}m Power Nap`);
                  } else {
                    setHour(tpl.hour);
                    setMinute(tpl.minute);
                    setLabel(tpl.label);
                  }
                  setRepeatDays(tpl.days);
                  setSoundId(tpl.soundId);
                  setChallengeId(tpl.challengeId);
                  setChallengeDifficulty(tpl.diff);
                }}
                style={({ pressed }) => [
                  styles.presetChip,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.cardBorder,
                    paddingVertical: 7,
                    paddingHorizontal: 12,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}
              >
                <Text style={[styles.presetText, { color: theme.textSecondary, fontSize: 12 }]}>
                  {tpl.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Repeat Card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionLabel, { color: theme.text }]}>Repeat</Text>
            <Text style={[styles.sectionValue, { color: theme.textMuted }]}>
              {formatRepeatDays(repeatDays)}
            </Text>
          </View>

          <View style={styles.daysGrid}>
            {WEEKDAYS.map((wd) => {
              const active = repeatDays.includes(wd.index);
              return (
                <Pressable
                  key={wd.index}
                  onPress={() => toggleDay(wd.index)}
                  style={({ pressed }) => [
                    styles.dayBtn,
                    {
                      overflow: 'hidden',
                      backgroundColor: active ? theme.accent : 'transparent',
                      borderColor: active ? 'rgba(255,255,255,0.2)' : theme.cardBorder,
                      shadowColor: active ? theme.accent : 'transparent',
                      shadowOpacity: active ? 0.36 : 0,
                      shadowRadius: 8,
                      shadowOffset: { width: 0, height: 3 },
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  {active && (
                    <LinearGradient
                      colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                  )}
                  <Text
                    style={[
                      styles.dayBtnText,
                      { color: active ? '#FFFFFF' : theme.textSecondary },
                    ]}
                  >
                    {wd.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.presetRow}>
            {REPEAT_PRESETS.map((preset) => {
              const active =
                preset.days.length === repeatDays.length &&
                preset.days.every((d, i) => d === repeatDays[i]);
              return (
                <Pressable
                  key={preset.label}
                  onPress={() => applyRepeatPreset(preset.days)}
                  style={({ pressed }) => [
                    styles.presetChip,
                    {
                      backgroundColor: active ? theme.accent : 'transparent',
                      borderColor: active ? theme.accent : theme.cardBorder,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: active ? '#FFFFFF' : theme.textMuted },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Core Options Group */}
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder, overflow: 'hidden', position: 'relative' }]}>
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}2E`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1, zIndex: 2 }}
          />
          {/* Label */}
          <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
            <View style={styles.rowLeft}>
              <View style={[styles.rowIconBadge, { backgroundColor: `${theme.secondary}1F`, borderColor: `${theme.secondary}40` }]}>
                <Ionicons name="pricetag-outline" size={15} color={theme.secondary} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Label</Text>
            </View>
            <TextInput
              value={label}
              onChangeText={setLabel}
              placeholder="Alarm name"
              testID="alarm-label-input"
              accessibilityLabel="Alarm label"
              placeholderTextColor={theme.textMuted}
              returnKeyType="done"
              style={[styles.inlineInput, { color: theme.text }]}
              textAlign="right"
            />
          </View>

          {/* Sound */}
          <Pressable
            onPress={() => {
              haptic('light');
              setSoundSheetOpen(true);
            }}
            style={({ pressed }) => [
              styles.listRow,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.rowIconBadge, { backgroundColor: '#10B9811F', borderColor: '#10B98140' }]}>
                <Ionicons name="musical-notes-outline" size={15} color="#10B981" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Sound</Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.textSecondary }]} numberOfLines={1}>
                {selectedSoundName}
              </Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          {/* Wake-Up Challenge (Dedicated Picker Row) */}
          <Pressable
            onPress={() => {
              haptic('light');
              setChallengeSheetOpen(true);
            }}
            testID="challenge-row"
            accessibilityRole="button"
            accessibilityLabel="Wake-Up Challenge"
            style={({ pressed }) => [
              styles.listRow,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={styles.rowLeft}>
              <View
                style={[
                  styles.rowIconBadge,
                  {
                    backgroundColor: hasChallenge ? `${theme.accent}24` : `${theme.textMuted}1A`,
                    borderColor: hasChallenge ? `${theme.accent}52` : `${theme.textMuted}33`,
                  },
                ]}
              >
                <Ionicons
                  name="flash"
                  size={15}
                  color={hasChallenge ? theme.accent : theme.textMuted}
                />
              </View>
              <View>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Wake-Up Challenge</Text>
                <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                  {hasChallenge ? 'Solve to dismiss alarm' : 'Tap to add a wake-up task'}
                </Text>
              </View>
            </View>
            <View style={styles.rowRight}>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: hasChallenge ? theme.accent : 'transparent',
                    borderColor: hasChallenge ? theme.accent : theme.cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    { color: hasChallenge ? '#FFFFFF' : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {challengeSummary}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          {/* Safety Snooze */}
          <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
            <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
              <View style={[styles.rowIconBadge, { backgroundColor: '#3B82F61F', borderColor: '#3B82F640' }]}>
                <Ionicons name="shield-checkmark-outline" size={15} color="#3B82F6" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Safety Snooze on Stop</Text>
                <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                  Pressing Stop arms a {snoozeMinutes}m repeat
                </Text>
              </View>
            </View>
            <GlowSwitch
              value={snoozeOnStop}
              onValueChange={() => {
                haptic('light');
                setSnoozeOnStop((v) => !v);
              }}
              theme={theme}
            />
          </View>

          {/* More Options Toggle */}
          <Pressable
            onPress={() => {
              haptic('light');
              setShowAdvanced((v) => !v);
            }}
            style={({ pressed }) => [
              styles.listRow,
              {
                borderBottomWidth: showAdvanced ? StyleSheet.hairlineWidth : 0,
                borderBottomColor: theme.cardBorder,
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Text style={[styles.rowTitle, { color: theme.textMuted }]}>
              {showAdvanced ? 'Hide Advanced Options' : 'More Options'}
            </Text>
            <Ionicons
              name={showAdvanced ? 'chevron-up' : 'chevron-down'}
              size={15}
              color={theme.textMuted}
            />
          </Pressable>

          {showAdvanced && (
            <>
              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Volume</Text>
                <View style={styles.segRow}>
                  {VOLUME_STEPS.map((v) => {
                    const active = volume === v;
                    return (
                      <Pressable
                        key={v}
                        onPress={() => {
                          haptic('light');
                          setVolume(v);
                        }}
                        style={({ pressed }) => [
                          styles.segChip,
                          {
                            backgroundColor: active ? theme.accent : 'transparent',
                            borderColor: active ? theme.accent : theme.cardBorder,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segText,
                            { color: active ? '#FFFFFF' : theme.textSecondary },
                          ]}
                        >
                          {Math.round(v * 100)}%
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Snooze</Text>
                <View style={styles.segRow}>
                  {SNOOZE_MINS.map((m) => {
                    const active = snoozeMinutes === m;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => {
                          haptic('light');
                          setSnoozeMinutes(m);
                        }}
                        style={({ pressed }) => [
                          styles.segChip,
                          {
                            backgroundColor: active ? theme.accent : 'transparent',
                            borderColor: active ? theme.accent : theme.cardBorder,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segText,
                            { color: active ? '#FFFFFF' : theme.textSecondary },
                          ]}
                        >
                          {m}m
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Volume Fade-In</Text>
                <GlowSwitch
                  value={crescendo}
                  onValueChange={() => {
                    haptic('light');
                    setCrescendo((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Sunrise Glow</Text>
                <GlowSwitch
                  value={sunriseGlow}
                  onValueChange={() => {
                    haptic('light');
                    setSunriseGlow((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Flip to Snooze</Text>
                <GlowSwitch
                  value={flipToSnooze}
                  onValueChange={() => {
                    haptic('light');
                    setFlipToSnooze((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              <View
                style={[
                  styles.listRow,
                  { borderBottomColor: vibrate ? 'transparent' : theme.cardBorder },
                ]}
              >
                <Text style={[styles.rowTitle, { color: theme.text }]}>Vibration</Text>
                <GlowSwitch
                  value={vibrate}
                  onValueChange={() => {
                    haptic('light');
                    setVibrate((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              {vibrate && (
                <View style={[styles.subSegRow, { borderBottomColor: theme.cardBorder }]}>
                  {VIBRATION_MODES.map((m) => {
                    const active = vibrationPattern === m;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => {
                          haptic('light');
                          setVibrationPattern(m);
                        }}
                        style={({ pressed }) => [
                          styles.segChip,
                          {
                            flex: 1,
                            backgroundColor: active ? theme.accent : 'transparent',
                            borderColor: active ? theme.accent : theme.cardBorder,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segText,
                            {
                              color: active ? '#FFFFFF' : theme.textSecondary,
                              textTransform: 'capitalize',
                            },
                          ]}
                        >
                          {m}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {/* Smart Alarm (Vertical Block Container) */}
              <View style={styles.blockRow}>
                <SmartAlarmSettings
                  alarm={{
                    id: existing?.id || 'new',
                    smartAlarm,
                  }}
                  onUpdate={handleSmartAlarmUpdate}
                  theme={theme}
                  haptic={haptic}
                />
              </View>
            </>
          )}
        </View>

        {existing && (
          <Pressable
            onPress={handleDelete}
            style={({ pressed }) => [
              styles.deleteBtn,
              {
                borderColor: theme.cardBorder,
                backgroundColor: theme.card,
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Ionicons name="trash-outline" size={16} color={theme.danger} />
            <Text style={[styles.deleteText, { color: theme.danger }]}>Delete Alarm</Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Wake-Up Challenge Modal Sheet */}
      {challengeSheetOpen && (
      <Modal
        visible
        animationType="slide"
        transparent
        onRequestClose={() => setChallengeSheetOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setChallengeSheetOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.challengeSheet,
              {
                backgroundColor: theme.bgSecondary,
                borderColor: theme.cardBorder,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>Wake-Up Challenge</Text>
                <Text style={[styles.sheetSub, { color: theme.textMuted }]}>
                  Complete a quick task to turn off your alarm
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  haptic('light');
                  setChallengeSheetOpen(false);
                }}
                testID="challenge-sheet-done"
                accessibilityRole="button"
                accessibilityLabel="Done selecting challenge"
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
              >
                <Text style={[styles.doneText, { color: theme.accent }]}>Done</Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.challengeSheetBody}
            >
              <ChallengeSelector
                inline
                challengeId={challengeId}
                difficulty={challengeDifficulty}
                onChange={(nextId) => {
                  haptic('medium');
                  setChallengeId(nextId);
                }}
                onDifficultyChange={(nextDiff) => {
                  haptic('light');
                  setChallengeDifficulty(nextDiff);
                }}
                theme={theme}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Dedicated Sound Picker Modal Sheet */}
      {soundSheetOpen && (
      <Modal
        visible
        animationType="slide"
        transparent
        onRequestClose={closeSoundSheet}
      >
        <Pressable style={styles.backdrop} onPress={closeSoundSheet}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.soundSheet,
              {
                backgroundColor: theme.bgSecondary,
                borderColor: theme.cardBorder,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Ringtone</Text>
              <Pressable
                onPress={closeSoundSheet}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
              >
                <Text style={[styles.doneText, { color: theme.accent }]}>Done</Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.soundList}
            >
              {ALARM_SOUNDS.map((s) => {
                const selected = soundId === s.id;
                const isPreview = previewingId === s.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      haptic('light');
                      setSoundId(s.id);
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
                        <Ionicons name="checkmark" size={18} color={theme.accent} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.soundName,
                          { color: selected ? theme.text : theme.textSecondary },
                        ]}
                      >
                        {s.name}
                      </Text>
                      <Text style={[styles.soundMeta, { color: theme.textMuted }]}>
                        {s.tag} • {s.intensity}
                      </Text>
                    </View>
                    {s.asset && (
                      <Pressable
                        onPress={() => handlePreviewSound(s.id)}
                        hitSlop={10}
                        style={({ pressed }) => [
                          styles.previewBtn,
                          { opacity: pressed ? 0.45 : 1 },
                        ]}
                      >
                        <Ionicons
                          name={isPreview ? 'stop' : 'play-outline'}
                          size={17}
                          color={isPreview ? theme.accent : theme.textSecondary}
                        />
                      </Pressable>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>

            <CustomSoundImporter
              theme={theme}
              haptic={haptic}
              onSoundImported={(sound) => {
                setCustomSounds((prev) =>
                  prev.some((s) => s.id === sound.id) ? prev : [sound, ...prev]
                );
                setSoundId(sound.id);
                closeSoundSheet();
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerCenter: {
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
  },
  headerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  headerSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.8,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
  saveText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#FFFFFF',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 4,
    gap: 14,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  sectionValue: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.75,
  },
  daysGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  dayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  presetText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  groupCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  blockRow: {
    width: '100%',
    paddingVertical: 14,
  },
  rowIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  rowHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.75,
  },
  inlineInput: {
    flex: 1,
    marginLeft: 16,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    paddingVertical: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '48%',
  },
  rowVal: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  segRow: {
    flexDirection: 'row',
    gap: 6,
  },
  subSegRow: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  segChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  segText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 4,
  },
  deleteText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  challengeSheet: {
    maxHeight: '78%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  challengeSheetBody: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 12,
  },
  soundSheet: {
    height: '76%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
    opacity: 0.6,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  sheetSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.75,
  },
  doneText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  soundList: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 4,
  },
  soundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  checkCol: {
    width: 26,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  soundName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  soundMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 1,
    opacity: 0.7,
  },
  previewBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});