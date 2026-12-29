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
import { useTranslation } from '../hooks/useTranslation';
import { WEEKDAYS, formatRepeatDays, formatTimeParts } from '../utils/time';

const VOLUME_STEPS = [0.4, 0.7, 0.9, 1.0];
const VIBRATION_MODES = ['pulse', 'heartbeat', 'sos', 'intense'];
const SNOOZE_MINS = [3, 5, 10, 15];

const REPEAT_PRESETS = [
  { labelKey: 'setAlarm.weekdays', days: [1, 2, 3, 4, 5] },
  { labelKey: 'setAlarm.weekends', days: [0, 6] },
  { labelKey: 'setAlarm.everyDay', days: [0, 1, 2, 3, 4, 5, 6] },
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

const MAX_COMBO_MISSIONS = 3;

const DEFAULT_COMBO_MISSIONS = [
  { id: 'shake', difficulty: 'Light' },
  { id: 'math', difficulty: 'Easy' },
  { id: 'steps', difficulty: 'Easy' },
];

const COMBO_OPTIONS = [
  { id: 'math', label: 'Math', icon: 'calculator-outline', color: '#3B82F6', grad: ['#3B82F6', '#6366F1'], defaultDifficulty: 'Easy' },
  { id: 'memory', label: 'Memory', icon: 'grid-outline', color: '#8B5CF6', grad: ['#8B5CF6', '#EC4899'], defaultDifficulty: 'Easy' },
  { id: 'shake', label: 'Shake', icon: 'sparkles-outline', color: '#F59E0B', grad: ['#F59E0B', '#EF4444'], defaultDifficulty: 'Light' },
  { id: 'typing', label: 'Typing', icon: 'keypad-outline', color: '#F43F5E', grad: ['#F43F5E', '#EC4899'], defaultDifficulty: 'Easy' },
  { id: 'steps', label: 'Steps', icon: 'walk-outline', color: '#14B8A6', grad: ['#14B8A6', '#06B6D4'], defaultDifficulty: 'Easy' },
  { id: 'photo', label: 'Photo', icon: 'camera-outline', color: '#0EA5E9', grad: ['#0EA5E9', '#3B82F6'], defaultDifficulty: null },
  { id: 'qr_code', label: 'QR Code', icon: 'qr-code-outline', color: '#10B981', grad: ['#10B981', '#06B6D4'], defaultDifficulty: null },
  { id: 'nfc', label: 'NFC', icon: 'radio-outline', color: '#06B6D4', grad: ['#06B6D4', '#3B82F6'], defaultDifficulty: null },
  { id: 'barcode', label: 'Barcode', icon: 'barcode-outline', color: '#EC4899', grad: ['#EC4899', '#F43F5E'], defaultDifficulty: null },
];

const COMBO_OPTION_MAP = COMBO_OPTIONS.reduce((acc, opt) => {
  acc[opt.id] = opt;
  return acc;
}, {});

const getComboMissionId = (mission) => (typeof mission === 'string' ? mission : mission?.id);

const normalizeComboMissions = (list) => {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const normalized = [];
  for (const item of list) {
    const mId = getComboMissionId(item);
    if (!mId || !COMBO_OPTION_MAP[mId] || seen.has(mId)) continue;
    seen.add(mId);
    const meta = COMBO_OPTION_MAP[mId];
    const diff =
      typeof item === 'object' && item?.difficulty !== undefined
        ? item.difficulty
        : meta.defaultDifficulty;
    normalized.push({ id: mId, difficulty: diff });
    if (normalized.length >= MAX_COMBO_MISSIONS) break;
  }
  return normalized;
};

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

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
};

export default function SetAlarmScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams();
  const { alarms, settings, theme, haptic, addAlarm, updateAlarm, deleteAlarm } = useAlarmStore();
  const { t } = useTranslation();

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
  const [comboMissions, setComboMissions] = useState(() =>
    normalizeComboMissions(existing?.comboMissions)
  );
  const [comboEnabled, setComboEnabled] = useState(
    () => normalizeComboMissions(existing?.comboMissions).length > 0
  );
  const [wakeUpCheck, setWakeUpCheck] = useState(existing?.wakeUpCheck ?? false);
  const [soundPowerUp, setSoundPowerUp] = useState(existing?.soundPowerUp ?? false);
  const [antiCheat, setAntiCheat] = useState(existing?.antiCheat ?? false);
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
    const nextCombo = normalizeComboMissions(existing.comboMissions);
    setComboMissions(nextCombo);
    setComboEnabled(nextCombo.length > 0);
    setWakeUpCheck(Boolean(existing.wakeUpCheck));
    setSoundPowerUp(Boolean(existing.soundPowerUp));
    setAntiCheat(Boolean(existing.antiCheat));
    setSmartAlarm(existing.smartAlarm ?? null);
  }, [existing, settings.defaultCrescendo, settings.defaultSnooze, settings.defaultSound, settings.snoozeOnStop]);

  const selectedSound = getAlarmSound(soundId);
  const selectedSoundName =
    customSounds.find((s) => s.id === soundId)?.name || selectedSound.name;
  const hasChallenge = challengeId && challengeId !== 'none';
  const challengeSummary = useMemo(() => {
    if (!challengeId || challengeId === 'none') return t('common.off');
    const translatedName = t(`missions.${challengeId}`, formatChallengeLabel(challengeId, null));
    if (!challengeDifficulty) return translatedName;
    const diff = String(challengeDifficulty).replace(/\b\w/g, (c) => c.toUpperCase());
    return `${translatedName} · ${diff}`;
  }, [challengeId, challengeDifficulty, t]);
  const comboChainPreview = useMemo(
    () =>
      comboMissions
        .map((m) => {
          const mId = getComboMissionId(m);
          return t(`missions.${mId}`, COMBO_OPTION_MAP[mId]?.label || formatChallengeLabel(mId, null));
        })
        .join(' → '),
    [comboMissions, t]
  );
  const ringsInText = useMemo(() => {
    const duration = getTimeUntilAlarm(hour, minute, repeatDays);
    return duration ? t('setAlarm.ringsIn', { time: duration }) : '';
  }, [hour, minute, repeatDays, t]);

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

  const handleToggleCombo = () => {
    haptic('light');
    if (comboEnabled) {
      setComboEnabled(false);
      setComboMissions([]);
      return;
    }
    setComboEnabled(true);
    setComboMissions((prev) => (prev.length > 0 ? prev : DEFAULT_COMBO_MISSIONS));
  };

  const handleToggleComboMission = (missionId) => {
    const meta = COMBO_OPTION_MAP[missionId];
    if (!meta) return;
    const exists = comboMissions.some((m) => getComboMissionId(m) === missionId);
    if (exists) {
      haptic('light');
      setComboMissions((prev) => prev.filter((m) => getComboMissionId(m) !== missionId));
      return;
    }
    if (comboMissions.length >= MAX_COMBO_MISSIONS) {
      haptic('medium');
      showToast('Max 3 missions — tap an active chip to remove', 'info', 1800);
      return;
    }
    haptic('light');
    setComboMissions((prev) => [
      ...prev,
      { id: missionId, difficulty: meta.defaultDifficulty },
    ]);
  };

  const handleClearCombo = () => {
    haptic('light');
    setComboMissions([]);
  };

  const handleSave = async () => {
    // Anti-cheat: block editing if enabled and alarm rings within 10 minutes
    if (existing?.antiCheat && existing?.enabled) {
      const now = new Date();
      const target = new Date(now);
      target.setHours(existing.hour, existing.minute, 0, 0);
      const diffMins = (target.getTime() - now.getTime()) / 60000;
      if (diffMins > 0 && diffMins <= 10) {
        showAlert(
          'Anti-Cheat Active',
          `This alarm rings in ${Math.ceil(diffMins)} min and cannot be modified right now.`
        );
        return;
      }
    }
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
      comboMissions:
        comboEnabled && Array.isArray(comboMissions)
          ? normalizeComboMissions(comboMissions)
          : [],
      wakeUpCheck,
      wakeUpCheckMinutes: existing?.wakeUpCheckMinutes ?? 3,
      soundPowerUp,
      powerUpSeconds: existing?.powerUpSeconds ?? 35,
      antiCheat,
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
    showAlert(t('setAlarm.deleteAlarm'), 'Are you sure you want to delete this alarm?', [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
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

  const isDark = theme.isDark !== false;
  const rimColors = isDark
    ? ['transparent', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0.12)', 'transparent']
    : ['transparent', 'rgba(255,255,255,0.96)', 'rgba(255,255,255,0.58)', 'transparent'];
  const frostSheen = isDark
    ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.00)']
    : ['rgba(255,255,255,0.78)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0.04)'];
  const groupBorder = isDark ? 'rgba(196,216,255,0.16)' : 'rgba(15,23,42,0.08)';
  const rowDivider = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.07)';
  const pillTrackBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)';
  const pillTrackBorder = isDark ? 'rgba(210,226,255,0.16)' : 'rgba(255,255,255,0.88)';
  const sheetBg = theme.bgSecondary || theme.card;
  const sheetRimColors = isDark
    ? ['transparent', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0.12)', 'transparent']
    : ['transparent', 'rgba(255,255,255,0.98)', 'rgba(255,255,255,0.6)', 'transparent'];

  const renderCardSheen = () => (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={frostSheen}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={rimColors}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.cardTopRim}
      />
    </>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.accent}22`, `${theme.accentGradEnd || theme.secondary}0D`, 'transparent']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 280 }}
      />
      <View
        pointerEvents="none"
        style={[
          styles.ambientOrb,
          {
            top: -70,
            right: -60,
            width: 240,
            height: 240,
            borderRadius: 120,
            backgroundColor: theme.accentGradEnd || theme.accent,
            opacity: isDark ? 0.12 : 0.08,
          },
        ]}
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
          accessibilityLabel={t('common.cancel')}
          style={({ pressed }) => [
            styles.cancelPill,
            {
              backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.72)',
              borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.08)',
              opacity: pressed ? 0.55 : 1,
            },
          ]}
        >
          <Text style={[styles.cancelText, { color: theme.textSecondary }]}>{t('common.cancel')}</Text>
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {existing ? t('setAlarm.editTitle') : t('setAlarm.newTitle')}
          </Text>
          {!!ringsInText && (
            <Text style={[styles.headerSub, { color: theme.accent }]}>{ringsInText}</Text>
          )}
        </View>

        <Pressable
          onPress={handleSave}
          hitSlop={12}
          testID="save-alarm-button"
          accessibilityRole="button"
          accessibilityLabel={t('common.save')}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.32)',
              backgroundColor: theme.accent,
              shadowColor: theme.accent,
              shadowOpacity: isDark ? 0.5 : 0.28,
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
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.pillTopRim}
          />
          <Text style={styles.saveText}>{t('common.save')}</Text>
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
        {/* Flagship Time Wheel Picker Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.card,
              borderColor: isDark ? `${theme.accent}4D` : `${theme.accent}35`,
              borderRadius: 26,
              paddingHorizontal: 0,
              paddingVertical: 10,
              shadowColor: theme.accent,
              shadowOpacity: isDark ? 0.24 : 0.12,
              shadowRadius: 22,
              shadowOffset: { width: 0, height: 10 },
              elevation: 5,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={
              isDark
                ? [`${theme.accent}24`, 'rgba(255,255,255,0.03)', `${theme.accentGradEnd || theme.secondary}16`]
                : [`${theme.accent}12`, 'rgba(255,255,255,0.72)', `${theme.accentGradEnd || theme.secondary}0C`]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={rimColors}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.cardTopRim}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -54,
              right: -46,
              width: 148,
              height: 148,
              borderRadius: 74,
              backgroundColor: theme.accentGradEnd || theme.accent,
              opacity: isDark ? 0.15 : 0.08,
            }}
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
            style={[
              styles.deltaBar,
              { borderTopColor: rowDivider },
            ]}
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
                  borderColor: isDark ? `${theme.accent}48` : `${theme.accent}35`,
                  backgroundColor: isDark ? `${theme.accent}18` : `${theme.accent}10`,
                  opacity: pressed ? 0.65 : 1,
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
                  styles.templateChip,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.78)',
                    borderColor: groupBorder,
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={rimColors}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.pillTopRim}
                />
                <Text style={[styles.presetText, { color: theme.textSecondary, fontSize: 12 }]}>
                  {tpl.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Repeat Card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: groupBorder }]}>
          {renderCardSheen()}
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionLabel, { color: theme.text }]}>{t('setAlarm.repeat')}</Text>
            <Text style={[styles.sectionValue, { color: theme.textMuted }]}>
              {repeatDays.length === 0 ? t('setAlarm.once') : formatRepeatDays(repeatDays)}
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
                      backgroundColor: active ? theme.accent : pillTrackBg,
                      borderColor: active
                        ? 'rgba(255,255,255,0.32)'
                        : pillTrackBorder,
                      shadowColor: active ? theme.accent : 'transparent',
                      shadowOpacity: active ? (isDark ? 0.44 : 0.24) : 0,
                      shadowRadius: 8,
                      shadowOffset: { width: 0, height: 3 },
                      opacity: pressed ? 0.68 : 1,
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

          <View
            style={[
              styles.presetRow,
              { backgroundColor: pillTrackBg, borderColor: pillTrackBorder },
            ]}
          >
            {REPEAT_PRESETS.map((preset) => {
              const active =
                preset.days.length === repeatDays.length &&
                preset.days.every((d, i) => d === repeatDays[i]);
              return (
                <Pressable
                  key={preset.labelKey}
                  onPress={() => applyRepeatPreset(preset.days)}
                  style={({ pressed }) => [
                    styles.presetChip,
                    active && {
                      borderColor: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.5)',
                      shadowColor: theme.accent,
                      shadowOpacity: isDark ? 0.35 : 0.18,
                      shadowRadius: 8,
                      shadowOffset: { width: 0, height: 2 },
                    },
                    { opacity: pressed ? 0.68 : 1 },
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
                      styles.presetText,
                      { color: active ? '#FFFFFF' : theme.textSecondary },
                    ]}
                  >
                    {t(preset.labelKey)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Core Options Group */}
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: groupBorder }]}>
          {renderCardSheen()}
          {/* Label */}
          <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
            <View style={styles.rowLeft}>
              <View style={[styles.rowIconBadge, { backgroundColor: `${theme.secondary}1F`, borderColor: `${theme.secondary}46` }]}>
                <Ionicons name="pricetag-outline" size={15} color={theme.secondary} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.label')}</Text>
            </View>
            <TextInput
              value={label}
              onChangeText={setLabel}
              placeholder={t('setAlarm.labelPlaceholder')}
              testID="alarm-label-input"
              accessibilityLabel={t('setAlarm.label')}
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
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.rowIconBadge, { backgroundColor: '#10B9811F', borderColor: '#10B98146' }]}>
                <Ionicons name="musical-notes-outline" size={15} color="#10B981" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.sound')}</Text>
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
            accessibilityLabel={t('setAlarm.mission')}
            style={({ pressed }) => [
              styles.listRow,
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={styles.rowLeft}>
              <View
                style={[
                  styles.rowIconBadge,
                  {
                    backgroundColor: hasChallenge ? `${theme.accent}24` : `${theme.textMuted}1C`,
                    borderColor: hasChallenge ? `${theme.accent}56` : `${theme.textMuted}38`,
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
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.mission')}</Text>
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
                    backgroundColor: hasChallenge ? theme.accent : pillTrackBg,
                    borderColor: hasChallenge ? 'rgba(255,255,255,0.28)' : pillTrackBorder,
                  },
                ]}
              >
                {hasChallenge && (
                  <LinearGradient
                    colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}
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
          <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
            <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
              <View style={[styles.rowIconBadge, { backgroundColor: '#3B82F61F', borderColor: '#3B82F646' }]}>
                <Ionicons name="shield-checkmark-outline" size={15} color="#3B82F6" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.safetySnooze')}</Text>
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
                borderBottomColor: rowDivider,
                opacity: pressed ? 0.62 : 1,
              },
            ]}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.rowIconBadge, { backgroundColor: `${theme.accent}18`, borderColor: `${theme.accent}3E` }]}>
                <Ionicons name="options-outline" size={15} color={theme.accent} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.textSecondary }]}>
                {showAdvanced ? t('setAlarm.hideOptions') : t('setAlarm.moreOptions')}
              </Text>
            </View>
            <Ionicons
              name={showAdvanced ? 'chevron-up' : 'chevron-down'}
              size={15}
              color={theme.textMuted}
            />
          </Pressable>

          {showAdvanced && (
            <>
              <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.volume')}</Text>
                <View style={[styles.segTrack, { backgroundColor: pillTrackBg, borderColor: pillTrackBorder }]}>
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
                          active && {
                            borderColor: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.5)',
                            shadowColor: theme.accent,
                            shadowOpacity: isDark ? 0.35 : 0.18,
                            shadowRadius: 8,
                            shadowOffset: { width: 0, height: 2 },
                          },
                          { opacity: pressed ? 0.7 : 1 },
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

              <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.snooze')}</Text>
                <View style={[styles.segTrack, { backgroundColor: pillTrackBg, borderColor: pillTrackBorder }]}>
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
                          active && {
                            borderColor: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.5)',
                            shadowColor: theme.accent,
                            shadowOpacity: isDark ? 0.35 : 0.18,
                            shadowRadius: 8,
                            shadowOffset: { width: 0, height: 2 },
                          },
                          { opacity: pressed ? 0.7 : 1 },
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

              <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
                <View style={styles.rowLeft}>
                  <View style={[styles.rowIconBadge, { backgroundColor: `${theme.secondary}1F`, borderColor: `${theme.secondary}44` }]}>
                    <Ionicons name="volume-high-outline" size={15} color={theme.secondary} />
                  </View>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.fadeIn')}</Text>
                </View>
                <GlowSwitch
                  value={crescendo}
                  onValueChange={() => {
                    haptic('light');
                    setCrescendo((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
                <View style={styles.rowLeft}>
                  <View style={[styles.rowIconBadge, { backgroundColor: '#F59E0B1F', borderColor: '#F59E0B44' }]}>
                    <Ionicons name="sunny-outline" size={15} color="#F59E0B" />
                  </View>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.sunriseGlow')}</Text>
                </View>
                <GlowSwitch
                  value={sunriseGlow}
                  onValueChange={() => {
                    haptic('light');
                    setSunriseGlow((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
                <View style={styles.rowLeft}>
                  <View style={[styles.rowIconBadge, { backgroundColor: '#8B5CF61F', borderColor: '#8B5CF644' }]}>
                    <Ionicons name="sync-outline" size={15} color="#8B5CF6" />
                  </View>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.flipToSnooze')}</Text>
                </View>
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
                  { borderBottomColor: vibrate ? 'transparent' : rowDivider },
                ]}
              >
                <View style={styles.rowLeft}>
                  <View style={[styles.rowIconBadge, { backgroundColor: `${theme.accent}1F`, borderColor: `${theme.accent}44` }]}>
                    <Ionicons name="phone-portrait-outline" size={15} color={theme.accent} />
                  </View>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.vibration')}</Text>
                </View>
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
                <View style={[styles.subSegRow, { borderBottomColor: rowDivider }]}>
                  <View style={[styles.segTrack, { flex: 1, backgroundColor: pillTrackBg, borderColor: pillTrackBorder }]}>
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
                            { flex: 1 },
                            active && {
                              borderColor: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.5)',
                              shadowColor: theme.accent,
                              shadowOpacity: isDark ? 0.35 : 0.18,
                              shadowRadius: 8,
                              shadowOffset: { width: 0, height: 2 },
                            },
                            { opacity: pressed ? 0.7 : 1 },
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
                </View>
              )}

              <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  <View style={[styles.rowIconBadge, { backgroundColor: `${theme.success}1F`, borderColor: `${theme.success}46` }]}>
                    <Ionicons name="checkmark-done-outline" size={15} color={theme.success} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.wakeUpCheck')}</Text>
                    <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                      Re-rings 3m after dismiss to confirm you stayed awake
                    </Text>
                  </View>
                </View>
                <GlowSwitch
                  value={wakeUpCheck}
                  onValueChange={() => {
                    haptic('light');
                    setWakeUpCheck((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  <View style={[styles.rowIconBadge, { backgroundColor: `${theme.danger}1F`, borderColor: `${theme.danger}46` }]}>
                    <Ionicons name="rocket-outline" size={15} color={theme.danger} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.soundPowerUp')}</Text>
                    <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                      Switches to max-volume backup tone after 35s
                    </Text>
                  </View>
                </View>
                <GlowSwitch
                  value={soundPowerUp}
                  onValueChange={() => {
                    haptic('light');
                    setSoundPowerUp((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              <View style={[styles.listRow, { borderBottomColor: rowDivider }]}>
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  <View style={[styles.rowIconBadge, { backgroundColor: '#F59E0B1F', borderColor: '#F59E0B46' }]}>
                    <Ionicons name="lock-closed-outline" size={15} color="#F59E0B" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.antiCheat')}</Text>
                    <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                      Blocks editing within 10 min of alarm ringing
                    </Text>
                  </View>
                </View>
                <GlowSwitch
                  value={antiCheat}
                  onValueChange={() => {
                    haptic('light');
                    setAntiCheat((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              <View
                style={[
                  styles.listRow,
                  { borderBottomColor: comboEnabled ? 'transparent' : rowDivider },
                ]}
              >
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  <View style={[styles.rowIconBadge, { backgroundColor: '#8B5CF61F', borderColor: '#8B5CF646' }]}>
                    <Ionicons name="layers-outline" size={15} color="#8B5CF6" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.comboMission')}</Text>
                    <Text style={[styles.rowHint, { color: comboEnabled && comboMissions.length > 0 ? theme.accent : theme.textMuted }]} numberOfLines={1}>
                      {comboEnabled
                        ? comboChainPreview || 'Select up to 3 missions below'
                        : 'Chain up to 3 missions in sequence'}
                    </Text>
                  </View>
                </View>
                <GlowSwitch
                  testID="combo-mission-switch"
                  accessibilityLabel="Toggle Combo Mission"
                  value={comboEnabled}
                  onValueChange={handleToggleCombo}
                  theme={theme}
                />
              </View>

              {comboEnabled && (
                <View
                  testID="combo-builder-panel"
                  style={[styles.comboBuilderWrap, { borderBottomColor: rowDivider }]}
                >
                  <View
                    style={[
                      styles.comboBuilderCard,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.68)',
                        borderColor: isDark ? 'rgba(196,216,255,0.18)' : 'rgba(15,23,42,0.09)',
                      },
                    ]}
                  >
                    <LinearGradient
                      pointerEvents="none"
                      colors={
                        isDark
                          ? ['rgba(139,92,246,0.14)', 'rgba(255,255,255,0.02)', 'rgba(59,130,246,0.08)']
                          : ['rgba(139,92,246,0.08)', 'rgba(255,255,255,0.72)', 'rgba(59,130,246,0.05)']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <LinearGradient
                      pointerEvents="none"
                      colors={rimColors}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.comboTopRim}
                    />

                    {/* Builder Header */}
                    <View style={styles.comboHeaderRow}>
                      <View style={styles.comboHeaderLeft}>
                        <Text style={[styles.comboEyebrow, { color: theme.textMuted }]}>
                          {t('setAlarm.activeChain').toUpperCase()}
                        </Text>
                        <View
                          style={[
                            styles.comboCountPill,
                            {
                              backgroundColor:
                                comboMissions.length === MAX_COMBO_MISSIONS
                                  ? `${theme.accent}26`
                                  : pillTrackBg,
                              borderColor:
                                comboMissions.length === MAX_COMBO_MISSIONS
                                  ? `${theme.accent}52`
                                  : pillTrackBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.comboCountText,
                              {
                                color:
                                  comboMissions.length === MAX_COMBO_MISSIONS
                                    ? theme.accent
                                    : theme.textSecondary,
                              },
                            ]}
                          >
                            {comboMissions.length}/{MAX_COMBO_MISSIONS}
                          </Text>
                        </View>
                      </View>
                      {comboMissions.length > 0 && (
                        <Pressable
                          onPress={handleClearCombo}
                          hitSlop={8}
                          testID="combo-clear-button"
                          accessibilityRole="button"
                          accessibilityLabel="Clear combo chain"
                          style={({ pressed }) => [
                            styles.comboClearBtn,
                            {
                              backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
                              borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)',
                              opacity: pressed ? 0.6 : 1,
                            },
                          ]}
                        >
                          <Text style={[styles.comboClearText, { color: theme.textSecondary }]}>
                            {t('setAlarm.clear')}
                          </Text>
                        </Pressable>
                      )}
                    </View>

                    {/* Live Chain Preview Bar */}
                    <View
                      testID="combo-chain-preview"
                      accessibilityLabel={
                        comboMissions.length > 0
                          ? `Combo sequence: ${comboChainPreview}`
                          : 'No combo missions selected'
                      }
                      style={[
                        styles.comboPreviewBar,
                        {
                          backgroundColor: isDark ? 'rgba(8,12,24,0.42)' : 'rgba(255,255,255,0.78)',
                          borderColor: isDark ? 'rgba(196,216,255,0.14)' : 'rgba(15,23,42,0.07)',
                        },
                      ]}
                    >
                      {comboMissions.length > 0 ? (
                        <>
                          <View style={styles.comboStepRow}>
                            {comboMissions.map((mission, idx) => {
                              const mId = getComboMissionId(mission);
                              const meta = COMBO_OPTION_MAP[mId] || {
                                label: formatChallengeLabel(mId, null),
                                icon: 'flash-outline',
                                color: theme.accent,
                              };
                              return (
                                <React.Fragment key={mId}>
                                  {idx > 0 && (
                                    <Ionicons
                                      name="arrow-forward"
                                      size={11}
                                      color={theme.textMuted}
                                      style={{ opacity: 0.7 }}
                                    />
                                  )}
                                  <View
                                    style={[
                                      styles.comboPreviewPill,
                                      {
                                        backgroundColor: `${meta.color}${isDark ? '24' : '18'}`,
                                        borderColor: `${meta.color}${isDark ? '54' : '3F'}`,
                                      },
                                    ]}
                                  >
                                    <View
                                      style={[
                                        styles.comboPreviewBadge,
                                        { backgroundColor: meta.color },
                                      ]}
                                    >
                                      <Text style={styles.comboPreviewBadgeText}>{idx + 1}</Text>
                                    </View>
                                    <Text
                                      style={[
                                        styles.comboPreviewPillText,
                                        { color: theme.text },
                                      ]}
                                    >
                                      {t(`missions.${mId}`, meta.label)}
                                    </Text>
                                  </View>
                                </React.Fragment>
                              );
                            })}
                          </View>
                          <Text
                            style={[styles.comboPreviewLine, { color: theme.textMuted }]}
                            numberOfLines={1}
                          >
                            {comboChainPreview}
                          </Text>
                        </>
                      ) : (
                        <Text style={[styles.comboEmptyText, { color: theme.textMuted }]}>
                          Tap up to 3 missions below to build your sequence
                        </Text>
                      )}
                    </View>

                    {/* Interactive Pill Chips */}
                    <View style={styles.comboChipsGrid}>
                      {COMBO_OPTIONS.map((opt) => {
                        const orderIdx = comboMissions.findIndex(
                          (m) => getComboMissionId(m) === opt.id
                        );
                        const selected = orderIdx !== -1;
                        const isLockedOut =
                          !selected && comboMissions.length >= MAX_COMBO_MISSIONS;

                        return (
                          <Pressable
                            key={opt.id}
                            onPress={() => handleToggleComboMission(opt.id)}
                            testID={`combo-chip-${opt.id}`}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            accessibilityLabel={
                              selected
                                ? `${opt.label}, step ${orderIdx + 1}, tap to remove`
                                : `Add ${opt.label} to combo`
                            }
                            style={({ pressed }) => [
                              styles.comboChip,
                              {
                                backgroundColor: selected
                                  ? opt.color
                                  : isDark
                                    ? 'rgba(255,255,255,0.06)'
                                    : 'rgba(255,255,255,0.86)',
                                borderColor: selected
                                  ? 'rgba(255,255,255,0.34)'
                                  : isDark
                                    ? 'rgba(210,226,255,0.16)'
                                    : 'rgba(15,23,42,0.09)',
                                shadowColor: selected ? opt.color : 'transparent',
                                shadowOpacity: selected ? (isDark ? 0.42 : 0.24) : 0,
                                shadowRadius: 9,
                                shadowOffset: { width: 0, height: 3 },
                                elevation: selected ? 4 : 0,
                                opacity: pressed ? 0.72 : isLockedOut ? 0.44 : 1,
                              },
                            ]}
                          >
                            {selected && (
                              <>
                                <LinearGradient
                                  colors={opt.grad}
                                  start={{ x: 0, y: 0 }}
                                  end={{ x: 1, y: 1 }}
                                  style={StyleSheet.absoluteFill}
                                />
                                <LinearGradient
                                  pointerEvents="none"
                                  colors={[
                                    'transparent',
                                    'rgba(255,255,255,0.52)',
                                    'transparent',
                                  ]}
                                  start={{ x: 0, y: 0.5 }}
                                  end={{ x: 1, y: 0.5 }}
                                  style={styles.pillTopRim}
                                />
                              </>
                            )}
                            <Ionicons
                              name={opt.icon}
                              size={13.5}
                              color={selected ? '#FFFFFF' : opt.color}
                            />
                            <Text
                              style={[
                                styles.comboChipText,
                                { color: selected ? '#FFFFFF' : theme.text },
                              ]}
                            >
                              {t(`missions.${opt.id}`, opt.label)}
                            </Text>
                            {selected && (
                              <View style={styles.comboOrderBadge}>
                                <Text style={[styles.comboOrderBadgeText, { color: opt.color }]}>
                                  {orderIdx + 1}
                                </Text>
                              </View>
                            )}
                          </Pressable>
                        );
                      })}
                    </View>

                    <Text style={[styles.comboFooterHint, { color: theme.textMuted }]}>
                      {comboMissions.length === MAX_COMBO_MISSIONS
                        ? 'Chain ready · Tap an active chip to swap'
                        : 'Tap to add in order · Tap again to remove'}
                    </Text>
                  </View>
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
                borderColor: `${theme.danger}48`,
                backgroundColor: isDark ? `${theme.danger}14` : `${theme.danger}10`,
                opacity: pressed ? 0.65 : 1,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.75)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.cardTopRim}
            />
            <Ionicons name="trash-outline" size={16} color={theme.danger} />
            <Text style={[styles.deleteText, { color: theme.danger }]}>{t('setAlarm.deleteAlarm')}</Text>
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
                backgroundColor: sheetBg,
                borderColor: groupBorder,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={sheetRimColors}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.sheetTopRim}
            />
            <View style={[styles.dragHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)' }]} />

            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>{t('setAlarm.mission')}</Text>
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
                accessibilityLabel={t('common.done')}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.donePill,
                  {
                    backgroundColor: `${theme.accent}1E`,
                    borderColor: `${theme.accent}52`,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}
              >
                <Text style={[styles.doneText, { color: theme.accent }]}>{t('common.done')}</Text>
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
                backgroundColor: sheetBg,
                borderColor: groupBorder,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={sheetRimColors}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.sheetTopRim}
            />
            <View style={[styles.dragHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)' }]} />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>{t('setAlarm.sound')}</Text>
              <Pressable
                onPress={closeSoundSheet}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.donePill,
                  {
                    backgroundColor: `${theme.accent}1E`,
                    borderColor: `${theme.accent}52`,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}
              >
                <Text style={[styles.doneText, { color: theme.accent }]}>{t('common.done')}</Text>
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
                        backgroundColor: selected ? (isDark ? 'rgba(255,255,255,0.08)' : theme.card) : 'transparent',
                        borderColor: selected ? `${theme.accent}52` : 'transparent',
                        opacity: pressed ? 0.65 : 1,
                      },
                    ]}
                  >
                    <View style={styles.checkCol}>
                      {selected && (
                        <Ionicons name="checkmark-circle" size={19} color={theme.accent} />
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
                          {
                            backgroundColor: isPreview ? `${theme.accent}22` : pillTrackBg,
                            borderColor: isPreview ? `${theme.accent}56` : groupBorder,
                            opacity: pressed ? 0.55 : 1,
                          },
                        ]}
                      >
                        <Ionicons
                          name={isPreview ? 'stop' : 'play-outline'}
                          size={15}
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
  ambientOrb: {
    position: 'absolute',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  headerCenter: {
    alignItems: 'center',
  },
  cancelPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  cancelText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
  },
  headerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    letterSpacing: -0.2,
  },
  headerSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.9,
  },
  saveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    position: 'relative',
  },
  saveText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  pillTopRim: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  cardTopRim: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    zIndex: 2,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 4,
    gap: 14,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  deltaBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
  },
  sectionValue: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.78,
  },
  daysGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  dayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  dayBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  templateChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 14,
    padding: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
    position: 'relative',
  },
  presetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  groupCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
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
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14.5,
  },
  rowHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
    opacity: 0.76,
  },
  inlineInput: {
    flex: 1,
    marginLeft: 16,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14.5,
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
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  statusPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  segTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
    gap: 2,
  },
  subSegRow: {
    flexDirection: 'row',
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  comboBuilderWrap: {
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  comboBuilderCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  comboTopRim: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    zIndex: 2,
  },
  comboHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  comboHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  comboEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 0.8,
  },
  comboCountPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  comboCountText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  comboClearBtn: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  comboClearText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
  },
  comboPreviewBar: {
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 5,
  },
  comboStepRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
  },
  comboPreviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 3,
    paddingRight: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  comboPreviewBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comboPreviewBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  comboPreviewPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  comboPreviewLine: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    opacity: 0.78,
  },
  comboEmptyText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    textAlign: 'center',
    paddingVertical: 2,
  },
  comboChipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  comboChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  comboChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  comboOrderBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 1,
  },
  comboOrderBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  comboFooterHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    opacity: 0.7,
    textAlign: 'center',
  },
  segChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  segText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 15,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  deleteText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  challengeSheet: {
    maxHeight: '78%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingTop: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  challengeSheetBody: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 12,
  },
  soundSheet: {
    height: '76%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingTop: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  sheetTopRim: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1.2,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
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
    fontSize: 17.5,
  },
  sheetSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.75,
  },
  donePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  doneText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
  soundList: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 5,
  },
  soundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  checkCol: {
    width: 28,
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
    opacity: 0.72,
  },
  previewBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});