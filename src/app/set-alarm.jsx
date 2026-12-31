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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { showToast } from '../components/Toast';
import { showAlert } from '../components/AppAlert';
import TimeWheelPicker from '../components/TimeWheelPicker';
import GlowSwitch from '../components/GlowSwitch';
import ChallengeSelector from '../components/challenges/ChallengeSelector';
import SmartAlarmSettings from '../components/SmartAlarmSettings';
import CustomSoundImporter from '../components/CustomSoundImporter';
import {
  GlassIconButton,
  GlassSegmentedControl,
  LiquidBackdrop,
  isLightSurface,
  withAlpha,
} from '../components/LiquidGlass';
import { ALARM_SOUNDS, getAlarmSound } from '../constants/sounds';
import { audioEngine } from '../services/audioEngine';
import { getItem } from '../services/storage';
import { useTranslation } from '../hooks/useTranslation';
import { WEEKDAYS, formatRepeatDays, formatTimeParts, pad2 } from '../utils/time';

const VOLUME_STEPS = [0.4, 0.7, 0.9, 1.0];
const VIBRATION_MODES = ['pulse', 'heartbeat', 'sos', 'intense'];
const SNOOZE_MINS = [3, 5, 10, 15];

const REPEAT_PRESETS = [
  { key: 'weekdays', labelKey: 'setAlarm.weekdays', fallback: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { key: 'weekends', labelKey: 'setAlarm.weekends', fallback: 'Weekend', days: [0, 6] },
  { key: 'daily', labelKey: 'setAlarm.everyDay', fallback: 'Daily', days: [0, 1, 2, 3, 4, 5, 6] },
  { key: 'once', labelKey: 'setAlarm.once', fallback: 'Once', days: [] },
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
  { id: 'math', label: 'Math', icon: 'calculator-outline', tone: 'info', defaultDifficulty: 'Easy' },
  { id: 'memory', label: 'Memory', icon: 'grid-outline', tone: 'accent', defaultDifficulty: 'Easy' },
  { id: 'shake', label: 'Shake', icon: 'sparkles-outline', tone: 'warning', defaultDifficulty: 'Light' },
  { id: 'typing', label: 'Typing', icon: 'keypad-outline', tone: 'danger', defaultDifficulty: 'Easy' },
  { id: 'steps', label: 'Steps', icon: 'walk-outline', tone: 'success', defaultDifficulty: 'Easy' },
  { id: 'photo', label: 'Photo', icon: 'camera-outline', tone: 'info', defaultDifficulty: null },
  { id: 'qr_code', label: 'QR Code', icon: 'qr-code-outline', tone: 'success', defaultDifficulty: null },
  { id: 'nfc', label: 'NFC', icon: 'radio-outline', tone: 'secondary', defaultDifficulty: null },
  { id: 'barcode', label: 'Barcode', icon: 'barcode-outline', tone: 'danger', defaultDifficulty: null },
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

const resolveTone = (theme, tone) => {
  switch (tone) {
    case 'secondary':
      return theme.secondary || theme.accent;
    case 'info':
      return theme.info || theme.accent;
    case 'success':
      return theme.success || theme.accent;
    case 'warning':
      return theme.warning || theme.secondary || theme.accent;
    case 'danger':
      return theme.danger || theme.accent;
    default:
      return theme.accent;
  }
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
  const [torchPulse, setTorchPulse] = useState(existing?.torchPulse ?? false);
  const [skipDays, setSkipDays] = useState(0);
  const [smartAlarm, setSmartAlarm] = useState(existing?.smartAlarm ?? null);

  const [showAdvanced, setShowAdvanced] = useState(true);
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

  const armedParts = useMemo(
    () => formatTimeParts(hour, minute, settings.use24Hour),
    [hour, minute, settings.use24Hour]
  );
  const armedDisplay = `${armedParts.time}${armedParts.period ? ` ${armedParts.period}` : ''}`;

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
    if (days.length === 0) {
      setRepeatDays([]);
      return;
    }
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
      torchPulse,
      skipUntil: skipDays > 0 ? Date.now() + skipDays * 24 * 60 * 60 * 1000 : null,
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
  const accent = theme.accent;
  const accentEnd = theme.accentGradEnd || accent;
  const textOnAccent = theme.textOnAccent || '#FFFFFF';
  const borderCol = theme.cardBorder || (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60, 60, 67, 0.10)');
  const sunkenBg = theme.surfaceSunken || (isDark ? '#0C0C0E' : 'rgba(118,118,128,0.12)');
  const elevatedBg = theme.cardElevated || (isDark ? '#2C2C2E' : 'rgba(118,118,128,0.16)');
  const sheetBg = theme.bgSecondary || theme.card;
  const dangerCol = theme.danger || accent;
  const successCol = theme.success || accent;
  const infoCol = theme.info || accent;
  const warningCol = theme.warning || theme.secondary || accent;
  const secondaryCol = theme.secondary || accent;
  const accentSoftBg = theme.accentSoft || withAlpha(accent, isDark ? 0.16 : 0.11);
  const dangerSoftBg = theme.dangerSoft || withAlpha(dangerCol, isDark ? 0.15 : 0.11);

  const renderIconBadge = (iconName, color) => (
    <View
      style={[
        styles.rowIconBadge,
        {
          backgroundColor: withAlpha(color, isDark ? 0.16 : 0.11),
          borderColor: withAlpha(color, isDark ? 0.36 : 0.28),
        },
      ]}
    >
      <Ionicons name={iconName} size={15} color={color} />
    </View>
  );

  const renderRackHeader = (indexCode, titleText, rightNode) => (
    <View style={[styles.rackHeader, { borderBottomColor: 'transparent' }]}>
      <View style={styles.rackHeaderLeft}>
        <Text style={[styles.rackTitle, { color: theme.textSecondary, fontSize: 13.5, letterSpacing: 0 }]}>
          {String(titleText || '').charAt(0).toUpperCase() + String(titleText || '').slice(1).toLowerCase()}
        </Text>
      </View>
      {rightNode ? <View style={styles.rackHeaderRight}>{rightNode}</View> : null}
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Sleek Apple iOS 26 Top Bar */}
        <View
          style={[
            styles.header,
            {
              paddingTop: 8,
              backgroundColor: 'transparent',
              borderBottomColor: 'transparent',
            },
          ]}
        >
        <GlassIconButton
          icon="close"
          size={20}
          diameter={40}
          theme={theme}
          color={theme.text}
          testID="cancel-alarm-button"
          accessibilityLabel={t('common.cancel')}
          onPress={() => {
            audioEngine.stopPreviewSound();
            router.back();
          }}
        />

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
            {existing ? t('setAlarm.editTitle') : t('setAlarm.newTitle')}
          </Text>
          {!!ringsInText && (
            <View
              style={[
                styles.armedPill,
                {
                  backgroundColor: accentSoftBg,
                  borderColor: 'transparent',
                  borderRadius: 999,
                },
              ]}
            >
              <View style={[styles.armedLed, { backgroundColor: accent }]} />
              <Text style={[styles.armedPillText, { color: accent }]} numberOfLines={1}>
                {ringsInText}
              </Text>
            </View>
          )}
        </View>

        <Pressable
          onPress={handleSave}
          hitSlop={10}
          testID="save-alarm-button"
          accessibilityRole="button"
          accessibilityLabel={t('common.save')}
          style={({ pressed }) => [
            styles.saveKey,
            {
              backgroundColor: accent,
              transform: [{ scale: pressed ? 0.96 : 1 }],
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          <LinearGradient
            colors={[accent, accentEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Text style={[styles.saveKeyText, { color: textOnAccent }]}>
            {t('common.save').toUpperCase()}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        scrollEnabled={!wheelScrolling}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 24 },
        ]}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Recessed Hero Drum Picker Deck */}
        <View
          style={[
            styles.heroDeck,
            {
              backgroundColor: theme.card,
              borderColor: borderCol,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[accent, accentEnd]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.heroAccentStrip}
          />

          <View style={styles.heroDeckHeader}>
            <View style={styles.heroDeckLeft}>
              <View style={[styles.rackLed, { backgroundColor: accent }]} />
              <Text style={[styles.heroEyebrow, { color: theme.textMuted }]}>
                TIME DIAL · {settings.use24Hour ? '24H' : '12H'}
              </Text>
            </View>
            <View
              style={[
                styles.heroTimeTag,
                {
                  backgroundColor: sunkenBg,
                  borderColor: borderCol,
                },
              ]}
            >
              <Text style={[styles.heroTimeTagText, { color: theme.text }]}>
                {armedDisplay}
              </Text>
            </View>
          </View>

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

          {/* Tactile Delta Nudge Keybar */}
          <View style={styles.deltaBar}>
            {[-30, -15, 15, 30, 60].map((delta) => (
              <Pressable
                key={delta}
                onPress={() => {
                  haptic('light');
                  const total = (((hour * 60 + minute + delta) % 1440) + 1440) % 1440;
                  setHour(Math.floor(total / 60));
                  setMinute(total % 60);
                }}
                hitSlop={4}
                style={({ pressed }) => [
                  styles.deltaKey,
                  {
                    backgroundColor: sunkenBg,
                    borderColor: borderCol,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.deltaKeyText,
                    { color: delta > 0 ? accent : theme.textSecondary },
                  ]}
                >
                  {delta > 0 ? (delta === 60 ? '+1H' : `+${delta}M`) : `${delta}M`}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Quick Templates Strip (new alarm only) */}
        {!existing && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.templateStrip}
          >
            {QUICK_TEMPLATES.map((tpl) => {
              const tag = tpl.offsetMinutes
                ? `+${tpl.offsetMinutes}M`
                : `${pad2(tpl.hour)}:${pad2(tpl.minute)}`;
              return (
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
                    styles.templateKey,
                    {
                      backgroundColor: theme.card,
                      borderColor: borderCol,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.templateTime, { color: accent }]}>{tag}</Text>
                  <Text style={[styles.templateLabel, { color: theme.textSecondary }]}>
                    {tpl.label.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* 7-Day Matrix Selector */}
        <View
          style={[
            styles.panel,
            {
              backgroundColor: theme.card,
              borderColor: borderCol,
            },
          ]}
        >
          <View style={[styles.matrixHeader, { borderBottomColor: borderCol }]}>
            <View style={styles.rackHeaderLeft}>
              <View
                style={[
                  styles.rackLed,
                  { backgroundColor: repeatDays.length > 0 ? accent : theme.textMuted },
                ]}
              />
              <Text style={[styles.rackEyebrow, { color: theme.textMuted }]}>
                {t('setAlarm.repeat').toUpperCase()}
              </Text>
            </View>
            <View
              style={[
                styles.metaBadge,
                {
                  backgroundColor: repeatDays.length > 0 ? accentSoftBg : sunkenBg,
                  borderColor: repeatDays.length > 0 ? withAlpha(accent, 0.36) : borderCol,
                },
              ]}
            >
              <Text
                style={[
                  styles.metaBadgeText,
                  { color: repeatDays.length > 0 ? accent : theme.textMuted },
                ]}
              >
                {(repeatDays.length === 0 ? t('setAlarm.once') : formatRepeatDays(repeatDays)).toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.matrixBody}>
            <View style={styles.daysGrid}>
              {WEEKDAYS.map((wd) => {
                const active = repeatDays.includes(wd.index);
                return (
                  <Pressable
                    key={wd.index}
                    onPress={() => toggleDay(wd.index)}
                    style={({ pressed }) => [
                      styles.dayKey,
                      {
                        backgroundColor: active ? accent : sunkenBg,
                        borderColor: active ? accent : borderCol,
                        transform: [{ scale: pressed ? 0.94 : 1 }],
                      },
                    ]}
                  >
                    {active && (
                      <LinearGradient
                        colors={[accent, accentEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                    )}
                    <Text
                      style={[
                        styles.dayKeyText,
                        { color: active ? textOnAccent : theme.textSecondary },
                      ]}
                    >
                      {wd.short.toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.dayKeyLed,
                        {
                          backgroundColor: active
                            ? withAlpha(textOnAccent, 0.85)
                            : withAlpha(theme.textMuted, 0.2),
                        },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>

            {/* Quick Preset Rocker: WEEKDAYS / WEEKEND / DAILY / ONCE */}
            <View
              style={[
                styles.rockerTrack,
                {
                  backgroundColor: sunkenBg,
                  borderColor: borderCol,
                },
              ]}
            >
              {REPEAT_PRESETS.map((preset) => {
                const active =
                  preset.days.length === 0
                    ? repeatDays.length === 0
                    : preset.days.length === repeatDays.length &&
                      preset.days.every((d, i) => d === repeatDays[i]);
                return (
                  <Pressable
                    key={preset.key}
                    onPress={() => applyRepeatPreset(preset.days)}
                    style={({ pressed }) => [
                      styles.rockerSegment,
                      active && {
                        backgroundColor: accent,
                      },
                      {
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                        opacity: pressed && !active ? 0.7 : 1,
                      },
                    ]}
                  >
                    {active && (
                      <LinearGradient
                        colors={[accent, accentEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                    )}
                    <Text
                      style={[
                        styles.rockerSegmentText,
                        { color: active ? textOnAccent : theme.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {t(preset.labelKey, preset.fallback).toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* RACK IDENTITY */}
        <View
          style={[
            styles.rackCard,
            {
              backgroundColor: theme.card,
              borderColor: borderCol,
            },
          ]}
        >
          {renderRackHeader(
            '01',
            'IDENTITY',
            <View
              style={[
                styles.metaBadge,
                { backgroundColor: sunkenBg, borderColor: borderCol },
              ]}
            >
              <Text style={[styles.metaBadgeText, { color: theme.textMuted }]}>
                {(existing?.category || 'SCHEDULE').toUpperCase()}
              </Text>
            </View>
          )}

          <View style={styles.identityBody}>
            <View style={styles.identityLabelRow}>
              {renderIconBadge('pricetag-outline', secondaryCol)}
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.label')}</Text>
                <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                  Shown on screen when alarm triggers
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.inputWell,
                {
                  backgroundColor: sunkenBg,
                  borderColor: borderCol,
                },
              ]}
            >
              <TextInput
                value={label}
                onChangeText={setLabel}
                placeholder={t('setAlarm.labelPlaceholder')}
                testID="alarm-label-input"
                accessibilityLabel={t('setAlarm.label')}
                placeholderTextColor={theme.textMuted}
                returnKeyType="done"
                style={[styles.textInput, { color: theme.text }]}
              />
              {label.length > 0 && (
                <Pressable
                  onPress={() => {
                    haptic('light');
                    setLabel('');
                  }}
                  hitSlop={8}
                  style={({ pressed }) => ({ opacity: pressed ? 0.5 : 0.75 })}
                >
                  <Ionicons name="close-circle" size={16} color={theme.textMuted} />
                </Pressable>
              )}
            </View>
          </View>
        </View>

        {/* RACK AUDIO */}
        <View
          style={[
            styles.rackCard,
            {
              backgroundColor: theme.card,
              borderColor: borderCol,
            },
          ]}
        >
          {renderRackHeader(
            '02',
            'AUDIO',
            <View
              style={[
                styles.metaBadge,
                { backgroundColor: sunkenBg, borderColor: borderCol },
              ]}
            >
              <Text style={[styles.metaBadgeText, { color: theme.textMuted }]}>
                {Math.round(volume * 100)}% · {vibrate ? vibrationPattern.toUpperCase() : 'SILENT VIBE'}
              </Text>
            </View>
          )}

          {/* Sound Selector */}
          <Pressable
            onPress={() => {
              haptic('light');
              setSoundSheetOpen(true);
            }}
            style={({ pressed }) => [
              styles.listRow,
              { borderBottomColor: borderCol, opacity: pressed ? 0.68 : 1 },
            ]}
          >
            <View style={[styles.rowLeft, { flex: 1 }]}>
              {renderIconBadge('musical-notes-outline', successCol)}
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.sound')}</Text>
                <Text style={[styles.rowHint, { color: theme.textMuted }]} numberOfLines={1}>
                  {selectedSoundName}
                </Text>
              </View>
            </View>
            <View style={styles.rowRight}>
              <View
                style={[
                  styles.metaBadge,
                  {
                    backgroundColor: sunkenBg,
                    borderColor: borderCol,
                  },
                ]}
              >
                <Text style={[styles.metaBadgeText, { color: theme.textSecondary }]}>
                  {(selectedSound.tag || 'TONE').toUpperCase()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          </Pressable>

          {/* Volume Rocker */}
          <View style={[styles.stackedRow, { borderBottomColor: borderCol }]}>
            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                {renderIconBadge('volume-medium-outline', infoCol)}
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.volume')}</Text>
              </View>
              <Text style={[styles.numericValue, { color: accent }]}>
                {Math.round(volume * 100)}%
              </Text>
            </View>
            <GlassSegmentedControl
              options={VOLUME_STEPS.map((v) => ({ key: v, label: `${Math.round(v * 100)}%` }))}
              value={volume}
              onChange={(v) => {
                haptic('light');
                setVolume(v);
              }}
              theme={theme}
              height={38}
              accentTint
            />
          </View>

          {/* Fade In */}
          <View style={[styles.listRow, { borderBottomColor: borderCol }]}>
            <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
              {renderIconBadge('volume-high-outline', secondaryCol)}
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

          {/* Sound Power-Up */}
          <View style={[styles.listRow, { borderBottomColor: borderCol }]}>
            <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
              {renderIconBadge('rocket-outline', dangerCol)}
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

          {/* Vibration */}
          <View
            style={[
              styles.listRow,
              {
                borderBottomWidth: 0,
                paddingBottom: vibrate ? 10 : 14,
              },
            ]}
          >
            <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
              {renderIconBadge('phone-portrait-outline', accent)}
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
            <View style={styles.subRockerWrap}>
              <GlassSegmentedControl
                options={VIBRATION_MODES.map((m) => ({
                  key: m,
                  label: m.charAt(0).toUpperCase() + m.slice(1),
                }))}
                value={vibrationPattern}
                onChange={(m) => {
                  haptic('light');
                  setVibrationPattern(m);
                }}
                theme={theme}
                height={38}
                accentTint
              />
            </View>
          )}
        </View>

        {/* RACK WAKE MISSION */}
        <View
          style={[
            styles.rackCard,
            {
              backgroundColor: theme.card,
              borderColor: borderCol,
            },
          ]}
        >
          {renderRackHeader(
            '03',
            'WAKE MISSION',
            <View
              style={[
                styles.metaBadge,
                {
                  backgroundColor: hasChallenge || (comboEnabled && comboMissions.length > 0) ? accentSoftBg : sunkenBg,
                  borderColor: hasChallenge || (comboEnabled && comboMissions.length > 0) ? withAlpha(accent, 0.36) : borderCol,
                },
              ]}
            >
              <Text
                style={[
                  styles.metaBadgeText,
                  {
                    color: hasChallenge || (comboEnabled && comboMissions.length > 0) ? accent : theme.textMuted,
                  },
                ]}
              >
                {comboEnabled && comboMissions.length > 0
                  ? `${comboMissions.length} CHAIN`
                  : hasChallenge
                    ? 'ARMED'
                    : t('common.off').toUpperCase()}
              </Text>
            </View>
          )}

          {/* Primary Wake-Up Challenge Row */}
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
              { borderBottomColor: borderCol, opacity: pressed ? 0.68 : 1 },
            ]}
          >
            <View style={[styles.rowLeft, { flex: 1, paddingRight: 10 }]}>
              {renderIconBadge('flash', hasChallenge ? accent : theme.textMuted)}
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.mission')}</Text>
                <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                  {hasChallenge ? 'Solve to dismiss alarm' : 'Tap to add a wake-up task'}
                </Text>
              </View>
            </View>
            <View style={styles.rowRight}>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: hasChallenge ? accent : sunkenBg,
                    borderColor: hasChallenge ? accent : borderCol,
                  },
                ]}
              >
                {hasChallenge && (
                  <LinearGradient
                    colors={[accent, accentEnd]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: hasChallenge ? textOnAccent : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {challengeSummary.toUpperCase()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          </Pressable>

          {/* Combo Mission Toggle */}
          <View
            style={[
              styles.listRow,
              {
                borderBottomWidth: 0,
                paddingBottom: comboEnabled ? 10 : 14,
              },
            ]}
          >
            <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
              {renderIconBadge('layers-outline', comboEnabled ? accent : secondaryCol)}
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.comboMission')}</Text>
                <Text
                  style={[
                    styles.rowHint,
                    { color: comboEnabled && comboMissions.length > 0 ? accent : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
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
            <View testID="combo-builder-panel" style={styles.comboBuilderWrap}>
              <View
                style={[
                  styles.comboBuilderCard,
                  {
                    backgroundColor: sunkenBg,
                    borderColor: borderCol,
                  },
                ]}
              >
                <View style={styles.comboHeaderRow}>
                  <View style={styles.comboHeaderLeft}>
                    <View style={[styles.rackLed, { backgroundColor: accent }]} />
                    <Text style={[styles.comboEyebrow, { color: theme.textMuted }]}>
                      {t('setAlarm.activeChain').toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.metaBadge,
                        {
                          backgroundColor: comboMissions.length === MAX_COMBO_MISSIONS ? accentSoftBg : theme.card,
                          borderColor: comboMissions.length === MAX_COMBO_MISSIONS ? withAlpha(accent, 0.42) : borderCol,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.metaBadgeText,
                          {
                            color: comboMissions.length === MAX_COMBO_MISSIONS ? accent : theme.textSecondary,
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
                          backgroundColor: theme.card,
                          borderColor: borderCol,
                          opacity: pressed ? 0.65 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.comboClearText, { color: theme.textSecondary }]}>
                        {t('setAlarm.clear').toUpperCase()}
                      </Text>
                    </Pressable>
                  )}
                </View>

                {/* Live Sequence Preview */}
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
                      backgroundColor: theme.card,
                      borderColor: borderCol,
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
                            tone: 'accent',
                          };
                          const chipColor = resolveTone(theme, meta.tone);
                          return (
                            <React.Fragment key={mId}>
                              {idx > 0 && (
                                <Ionicons
                                  name="arrow-forward"
                                  size={11}
                                  color={theme.textMuted}
                                />
                              )}
                              <View
                                style={[
                                  styles.comboPreviewPill,
                                  {
                                    backgroundColor: withAlpha(chipColor, isDark ? 0.16 : 0.11),
                                    borderColor: withAlpha(chipColor, isDark ? 0.40 : 0.30),
                                  },
                                ]}
                              >
                                <View
                                  style={[
                                    styles.comboPreviewBadge,
                                    { backgroundColor: chipColor },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.comboPreviewBadgeText,
                                      {
                                        color:
                                          meta.tone === 'accent'
                                            ? textOnAccent
                                            : isLightSurface(chipColor)
                                              ? '#000000'
                                              : '#FFFFFF',
                                      },
                                    ]}
                                  >
                                    {idx + 1}
                                  </Text>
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

                {/* Tactile Mission Keys */}
                <View style={styles.comboChipsGrid}>
                  {COMBO_OPTIONS.map((opt) => {
                    const orderIdx = comboMissions.findIndex(
                      (m) => getComboMissionId(m) === opt.id
                    );
                    const selected = orderIdx !== -1;
                    const isLockedOut =
                      !selected && comboMissions.length >= MAX_COMBO_MISSIONS;
                    const chipColor = resolveTone(theme, opt.tone);
                    const activeFg =
                      opt.tone === 'accent'
                        ? textOnAccent
                        : isLightSurface(chipColor)
                          ? '#000000'
                          : '#FFFFFF';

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
                            backgroundColor: selected ? chipColor : theme.card,
                            borderColor: selected ? chipColor : borderCol,
                            transform: [{ scale: pressed ? 0.96 : 1 }],
                            opacity: pressed ? 0.78 : isLockedOut ? 0.42 : 1,
                          },
                        ]}
                      >
                        <Ionicons
                          name={opt.icon}
                          size={13}
                          color={selected ? activeFg : chipColor}
                        />
                        <Text
                          style={[
                            styles.comboChipText,
                            { color: selected ? activeFg : theme.text },
                          ]}
                        >
                          {t(`missions.${opt.id}`, opt.label)}
                        </Text>
                        {selected && (
                          <View
                            style={[
                              styles.comboOrderBadge,
                              { backgroundColor: withAlpha(activeFg, 0.92) },
                            ]}
                          >
                            <Text style={[styles.comboOrderBadgeText, { color: chipColor }]}>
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
                    ? 'Chain ready · Tap an active key to swap'
                    : 'Tap to add in order · Tap again to remove'}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Compact Collapse/Expand Bar for Extended Instrument Racks */}
        <Pressable
          onPress={() => {
            haptic('light');
            setShowAdvanced((v) => !v);
          }}
          style={({ pressed }) => [
            styles.advancedToggleBar,
            {
              backgroundColor: elevatedBg,
              borderColor: borderCol,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <View style={styles.rackHeaderLeft}>
            <Ionicons name="options-outline" size={14} color={accent} />
            <Text style={[styles.advancedToggleText, { color: theme.textSecondary }]}>
              {(showAdvanced ? t('setAlarm.hideOptions') : t('setAlarm.moreOptions')).toUpperCase()}
            </Text>
          </View>
          <View style={styles.rowRight}>
            <Text style={[styles.metaBadgeText, { color: theme.textMuted }]}>04–05</Text>
            <Ionicons
              name={showAdvanced ? 'chevron-up' : 'chevron-down'}
              size={15}
              color={theme.textMuted}
            />
          </View>
        </Pressable>

        {showAdvanced && (
          <>
            {/* RACK SMART & SENSORS */}
            <View
              style={[
                styles.rackCard,
                {
                  backgroundColor: theme.card,
                  borderColor: borderCol,
                },
              ]}
            >
              {renderRackHeader(
                '04',
                'SMART & SENSORS',
                <View
                  style={[
                    styles.metaBadge,
                    {
                      backgroundColor: smartAlarm?.enabled ? accentSoftBg : sunkenBg,
                      borderColor: smartAlarm?.enabled ? withAlpha(accent, 0.36) : borderCol,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.metaBadgeText,
                      { color: smartAlarm?.enabled ? accent : theme.textMuted },
                    ]}
                  >
                    {smartAlarm?.enabled ? `${smartAlarm.windowMinutes || 30}M WIN` : 'STANDARD'}
                  </Text>
                </View>
              )}

              {/* Smart Alarm Settings Block */}
              <View style={[styles.blockRow, { borderBottomColor: borderCol }]}>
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

              {/* Sunrise Glow */}
              <View style={[styles.listRow, { borderBottomColor: borderCol }]}>
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  {renderIconBadge('sunny-outline', warningCol)}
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

              {/* Flip to Snooze */}
              <View style={[styles.listRow, { borderBottomColor: borderCol }]}>
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  {renderIconBadge('sync-outline', infoCol)}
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

              {/* Wake-Up Check */}
              <View style={[styles.listRow, { borderBottomWidth: 0 }]}>
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  {renderIconBadge('checkmark-done-outline', successCol)}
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
            </View>

            {/* RACK SNOOZE & OPTIONS */}
            <View
              style={[
                styles.rackCard,
                {
                  backgroundColor: theme.card,
                  borderColor: borderCol,
                },
              ]}
            >
              {renderRackHeader(
                '05',
                'SNOOZE & OPTIONS',
                <View
                  style={[
                    styles.metaBadge,
                    { backgroundColor: sunkenBg, borderColor: borderCol },
                  ]}
                >
                  <Text style={[styles.metaBadgeText, { color: theme.textMuted }]}>
                    {snoozeMinutes}M REPEAT
                  </Text>
                </View>
              )}

              {/* Safety Snooze */}
              <View style={[styles.listRow, { borderBottomColor: borderCol }]}>
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  {renderIconBadge('shield-checkmark-outline', infoCol)}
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

              {/* Snooze Duration Rocker */}
              <View style={[styles.stackedRow, { borderBottomColor: borderCol }]}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowLeft}>
                    {renderIconBadge('timer-outline', secondaryCol)}
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{t('setAlarm.snooze')}</Text>
                  </View>
                  <Text style={[styles.numericValue, { color: accent }]}>{snoozeMinutes}m</Text>
                </View>
                <GlassSegmentedControl
                  options={SNOOZE_MINS.map((m) => ({ key: m, label: `${m}m` }))}
                  value={snoozeMinutes}
                  onChange={(m) => {
                    haptic('light');
                    setSnoozeMinutes(m);
                  }}
                  theme={theme}
                  height={38}
                  accentTint
                />
              </View>

              {/* Torch Flash Pulse */}
              <View style={[styles.listRow, { borderBottomColor: borderCol }]}>
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  {renderIconBadge('flashlight-outline', warningCol)}
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>Flashlight Pulse</Text>
                    <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                      Blink camera torch while alarm rings (needs camera permission)
                    </Text>
                  </View>
                </View>
                <GlowSwitch
                  value={torchPulse}
                  onValueChange={() => {
                    haptic('light');
                    setTorchPulse((v) => !v);
                  }}
                  theme={theme}
                />
              </View>

              {/* Holiday / Vacation Skip Days */}
              <View style={[styles.stackedRow, { borderBottomColor: borderCol }]}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowLeft}>
                    {renderIconBadge('airplane-outline', infoCol)}
                    <Text style={[styles.rowTitle, { color: theme.text }]}>Holiday Skip</Text>
                  </View>
                  <Text style={[styles.numericValue, { color: accent }]}>
                    {skipDays > 0 ? `${skipDays}d` : 'Off'}
                  </Text>
                </View>
                <GlassSegmentedControl
                  options={[
                    { key: 0, label: 'Off' },
                    { key: 1, label: '1d' },
                    { key: 3, label: '3d' },
                    { key: 7, label: '7d' },
                    { key: 14, label: '14d' },
                  ]}
                  value={skipDays}
                  onChange={(d) => {
                    haptic('light');
                    setSkipDays(d);
                  }}
                  theme={theme}
                  height={38}
                  accentTint
                />
              </View>

              {/* Anti-Cheat */}
              <View style={[styles.listRow, { borderBottomWidth: 0 }]}>
                <View style={[styles.rowLeft, { flex: 1, paddingRight: 12 }]}>
                  {renderIconBadge('lock-closed-outline', warningCol)}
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
            </View>
          </>
        )}

        {/* Danger-Framed Delete Panel */}
        {existing && (
          <Pressable
            onPress={handleDelete}
            style={({ pressed }) => [
              styles.deletePanel,
              {
                borderColor: withAlpha(dangerCol, isDark ? 0.44 : 0.34),
                backgroundColor: dangerSoftBg,
                transform: [{ scale: pressed ? 0.98 : 1 }],
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <View style={[styles.deleteRail, { backgroundColor: dangerCol }]} />
            <View style={styles.deleteInner}>
              <Ionicons name="trash-outline" size={16} color={dangerCol} />
              <Text style={[styles.deleteText, { color: dangerCol }]}>
                {t('setAlarm.deleteAlarm').toUpperCase()}
              </Text>
            </View>
          </Pressable>
        )}
      </ScrollView>

      {/* Sleek Full-Width Bottom Save Bar */}
      <View
        style={[
          styles.bottomSaveBar,
          {
            backgroundColor: theme.bg,
            borderTopColor: borderCol,
            paddingBottom: Math.max(insets.bottom, 12) + 4,
          },
        ]}
      >
        <View style={styles.bottomMetaRow}>
          <View style={styles.bottomMetaLeft}>
            <View style={[styles.armedLed, { backgroundColor: accent }]} />
            <Text style={[styles.bottomMetaLabel, { color: theme.textMuted }]}>ARMED</Text>
            <Text style={[styles.bottomMetaTime, { color: theme.text }]}>{armedDisplay}</Text>
          </View>
          <Text style={[styles.bottomMetaCountdown, { color: accent }]}>
            {(ringsInText || (repeatDays.length === 0 ? t('setAlarm.once') : formatRepeatDays(repeatDays))).toUpperCase()}
          </Text>
        </View>

        <Pressable
          onPress={handleSave}
          testID="save-alarm-button-bottom"
          accessibilityRole="button"
          accessibilityLabel={t('common.save')}
          style={({ pressed }) => [
            styles.bottomSaveBtn,
            {
              backgroundColor: accent,
              transform: [{ scale: pressed ? 0.98 : 1 }],
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <LinearGradient
            colors={[accent, accentEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Ionicons name="checkmark-sharp" size={18} color={textOnAccent} />
          <Text style={[styles.bottomSaveText, { color: textOnAccent }]}>
            {t('common.save').toUpperCase()}
          </Text>
        </Pressable>
      </View>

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
                  borderColor: borderCol,
                  paddingBottom: Math.max(insets.bottom, 20),
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[accent, accentEnd]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.sheetAccentStrip}
              />
              <View style={[styles.dragHandle, { backgroundColor: withAlpha(theme.textMuted, 0.42) }]} />

              <View style={[styles.sheetHeader, { borderBottomColor: borderCol }]}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={[styles.sheetEyebrow, { color: accent }]}>MISSION SELECT</Text>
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
                    styles.doneKey,
                    {
                      backgroundColor: accentSoftBg,
                      borderColor: withAlpha(accent, isDark ? 0.44 : 0.34),
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.doneKeyText, { color: accent }]}>
                    {t('common.done').toUpperCase()}
                  </Text>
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

      {/* Sound Picker Modal Sheet */}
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
                  borderColor: borderCol,
                  paddingBottom: Math.max(insets.bottom, 16),
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[accent, accentEnd]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.sheetAccentStrip}
              />
              <View style={[styles.dragHandle, { backgroundColor: withAlpha(theme.textMuted, 0.42) }]} />

              <View style={[styles.sheetHeader, { borderBottomColor: borderCol }]}>
                <View>
                  <Text style={[styles.sheetEyebrow, { color: accent }]}>AUDIO BANK</Text>
                  <Text style={[styles.sheetTitle, { color: theme.text }]}>{t('setAlarm.sound')}</Text>
                </View>
                <Pressable
                  onPress={closeSoundSheet}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.doneKey,
                    {
                      backgroundColor: accentSoftBg,
                      borderColor: withAlpha(accent, isDark ? 0.44 : 0.34),
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.doneKeyText, { color: accent }]}>
                    {t('common.done').toUpperCase()}
                  </Text>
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
                          backgroundColor: selected ? accentSoftBg : theme.card,
                          borderColor: selected ? withAlpha(accent, isDark ? 0.46 : 0.36) : borderCol,
                          opacity: pressed ? 0.72 : 1,
                        },
                      ]}
                    >
                      {selected && (
                        <View style={[styles.soundRail, { backgroundColor: accent }]} />
                      )}
                      <View style={styles.checkCol}>
                        <View
                          style={[
                            styles.soundRadio,
                            {
                              borderColor: selected ? accent : borderCol,
                              backgroundColor: selected ? accent : 'transparent',
                            },
                          ]}
                        >
                          {selected && (
                            <Ionicons name="checkmark" size={12} color={textOnAccent} />
                          )}
                        </View>
                      </View>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text
                          style={[
                            styles.soundName,
                            { color: selected ? theme.text : theme.textSecondary },
                          ]}
                        >
                          {s.name}
                        </Text>
                        <View style={styles.soundMetaRow}>
                          <Text style={[styles.soundMeta, { color: theme.textMuted }]}>
                            {String(s.tag || '').toUpperCase()}
                          </Text>
                          <Text style={[styles.soundMeta, { color: theme.textMuted }]}>•</Text>
                          <Text style={[styles.soundMeta, { color: selected ? accent : theme.textMuted }]}>
                            {String(s.intensity || '').toUpperCase()}
                          </Text>
                        </View>
                      </View>
                      {s.asset && (
                        <Pressable
                          onPress={() => handlePreviewSound(s.id)}
                          hitSlop={8}
                          style={({ pressed }) => [
                            styles.previewBtn,
                            {
                              backgroundColor: isPreview ? accent : sunkenBg,
                              borderColor: isPreview ? accent : borderCol,
                              opacity: pressed ? 0.65 : 1,
                            },
                          ]}
                        >
                          <Ionicons
                            name={isPreview ? 'stop' : 'play-outline'}
                            size={15}
                            color={isPreview ? textOnAccent : theme.textSecondary}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  closeKey: {
    width: 40,
    height: 40,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  headerTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 1.5,
  },
  armedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  armedLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  armedPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  saveKey: {
    minWidth: 68,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  saveKeyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 1.1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 12,
  },
  heroDeck: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    overflow: 'hidden',
    position: 'relative',
    gap: 10,
  },
  heroAccentStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  heroDeckHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  heroDeckLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  heroEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  heroTimeTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  heroTimeTagText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.3,
  },
  deltaBar: {
    flexDirection: 'row',
    gap: 6,
  },
  deltaKey: {
    flex: 1,
    height: 34,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deltaKeyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
  templateStrip: {
    gap: 8,
    paddingVertical: 2,
  },
  templateKey: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  templateTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.3,
  },
  templateLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.8,
  },
  panel: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  matrixHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  matrixBody: {
    padding: 12,
    gap: 10,
  },
  daysGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  dayKey: {
    flex: 1,
    height: 44,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    gap: 4,
  },
  dayKeyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  dayKeyLed: {
    width: 10,
    height: 2,
    borderRadius: 1,
  },
  rockerTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 3,
  },
  rockerSegment: {
    flex: 1,
    minHeight: 32,
    paddingHorizontal: 4,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  rockerSegmentText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  rackCard: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  rackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    position: 'relative',
    overflow: 'hidden',
  },
  rackAccentStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  rackHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rackHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rackLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  rackEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
    fontVariant: ['tabular-nums'],
  },
  rackDot: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
  },
  rackTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  metaBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  metaBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  identityBody: {
    padding: 14,
    gap: 10,
  },
  identityLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  inputWell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  textInput: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    paddingVertical: 0,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stackedRow: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  subRockerWrap: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  blockRow: {
    width: '100%',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  rowHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
  },
  numericValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '50%',
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  statusBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  comboBuilderWrap: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  comboBuilderCard: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 10,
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
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  comboClearBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  comboClearText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  comboPreviewBar: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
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
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  comboPreviewBadge: {
    width: 15,
    height: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comboPreviewBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    fontVariant: ['tabular-nums'],
  },
  comboPreviewPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  comboPreviewLine: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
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
    gap: 6,
  },
  comboChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  comboChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  comboOrderBadge: {
    width: 16,
    height: 16,
    borderRadius: 999,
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
    textAlign: 'center',
  },
  advancedToggleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  advancedToggleText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  deletePanel: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
    marginTop: 2,
  },
  deleteRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  deleteInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  deleteText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 1.2,
  },
  bottomSaveBar: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bottomMetaLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
  },
  bottomMetaTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.2,
  },
  bottomMetaCountdown: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  bottomSaveBtn: {
    height: 48,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    overflow: 'hidden',
    position: 'relative',
  },
  bottomSaveText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 1.5,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.56)',
    justifyContent: 'flex-end',
  },
  challengeSheet: {
    maxHeight: '80%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingTop: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  soundSheet: {
    height: '76%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingTop: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  sheetAccentStrip: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.4,
    marginBottom: 2,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.6,
  },
  sheetSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  dragHandle: {
    width: 40,
    height: 3,
    borderRadius: 1.5,
    alignSelf: 'center',
    marginBottom: 10,
  },
  doneKey: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  doneKeyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 1.0,
  },
  challengeSheetBody: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  soundList: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    gap: 6,
  },
  soundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  soundRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  checkCol: {
    width: 28,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  soundRadio: {
    width: 18,
    height: 18,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  soundMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  soundMeta: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  previewBtn: {
    width: 34,
    height: 34,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
