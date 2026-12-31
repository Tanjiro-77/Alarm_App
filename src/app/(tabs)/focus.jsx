import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import { formatTimerRemaining } from '../../utils/time';
import { audioEngine } from '../../services/audioEngine';
import { cancelTimerNotification, scheduleTimerNotification } from '../../services/alarmScheduler';
import {
  clearOngoingTimerNotification,
  showOngoingTimerNotification,
} from '../../services/ongoingTimerNotification';
import SoundMixerSheet from '../../components/SoundMixerSheet';
import { getItem, setItem } from '../../services/storage';
import PrecisionRing from '../../components/PrecisionRing';
import {
  AppleLargeHeader,
  GlassButton,
  GlassIconButton,
  GlassPress,
  GlassScreenEnter,
  GlassScrollTabStrip,
  GlassSegmentedControl,
  GlassSeparator,
  GlassSheet,
  GlassStagger,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from '../../components/LiquidGlass';

const FOCUS_STORAGE_KEY = '@mornix_focus_sessions_v1';
const FOCUS_TIMER_ID = 'focus_pomodoro_active';

const POMODORO_PRESETS = [
  { name: 'Classic', work: 25, break: 5, longBreak: 15, sessions: 4, tokenKey: 'accent' },
  { name: 'Extended', work: 50, break: 10, longBreak: 20, sessions: 3, tokenKey: 'secondary' },
  { name: 'Quick', work: 15, break: 3, longBreak: 10, sessions: 6, tokenKey: 'success' },
  { name: 'Deep Work', work: 90, break: 20, longBreak: 30, sessions: 2, tokenKey: 'info' },
];

const TASK_TAGS = [
  { id: 'deep', label: 'Deep Work', icon: 'layers-outline' },
  { id: 'study', label: 'Study', icon: 'book-outline' },
  { id: 'code', label: 'Code', icon: 'code-slash-outline' },
  { id: 'write', label: 'Writing', icon: 'create-outline' },
  { id: 'review', label: 'Review', icon: 'checkmark-done-outline' },
];

const AMBIENCE_OPTIONS = [
  { id: 'sleep_rain', label: 'Rain', icon: 'rainy-outline' },
  { id: 'brown_noise', label: 'Brown', icon: 'radio-outline' },
  { id: 'pink_noise', label: 'Pink', icon: 'pulse-outline' },
  { id: 'white_noise', label: 'White', icon: 'options-outline' },
  { id: 'forest_ambience', label: 'Forest', icon: 'leaf-outline' },
  { id: 'fireplace', label: 'Fire', icon: 'flame-outline' },
];

const formatHours = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

const resolvePresetColor = (preset, theme) => {
  if (preset?.color) return preset.color;
  return (preset?.tokenKey && theme[preset.tokenKey]) || theme.accent;
};

export default function FocusTabScreen() {
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const { settings, theme, haptic, updateSettings } = useAlarmStore();
  const { t } = useTranslation();

  const phaseLabels = useMemo(
    () => ({
      work: t('focus.focusPhase'),
      break: t('focus.shortBreak'),
      longBreak: t('focus.longBreak'),
    }),
    [t]
  );

  const [focusSessions, setFocusSessions] = useState([]);
  const [currentPreset, setCurrentPreset] = useState(POMODORO_PRESETS[0]);
  const [phase, setPhase] = useState('work');
  const [timeRemaining, setTimeRemaining] = useState(POMODORO_PRESETS[0].work * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [activeTask, setActiveTask] = useState(TASK_TAGS[0].id);
  const [taskNote, setTaskNote] = useState('');
  const [dailyGoalMins, setDailyGoalMins] = useState(120);
  const [activeAmbience, setActiveAmbience] = useState(null);
  const endAtRef = useRef(null);
  const ambienceActiveRef = useRef(false);

  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customWork, setCustomWork] = useState('25');
  const [customBreak, setCustomBreak] = useState('5');
  const [customLongBreak, setCustomLongBreak] = useState('15');
  const [customSessions, setCustomSessions] = useState('4');
  const [showStats, setShowStats] = useState(false);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [completedTimer, setCompletedTimer] = useState(null);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await getItem(FOCUS_STORAGE_KEY);
        if (raw && mounted) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed?.sessions)) setFocusSessions(parsed.sessions);
          if (typeof parsed?.completedSessions === 'number') {
            setCompletedSessions(parsed.completedSessions);
          }
          if (typeof parsed?.taskNote === 'string') setTaskNote(parsed.taskNote);
          if (typeof parsed?.dailyGoalMins === 'number' && parsed.dailyGoalMins >= 15) {
            setDailyGoalMins(parsed.dailyGoalMins);
          }
        }
      } catch {
        // ignore
      } finally {
        if (mounted) setHistoryLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;
    setItem(
      FOCUS_STORAGE_KEY,
      JSON.stringify({ sessions: focusSessions, completedSessions, taskNote, dailyGoalMins })
    );
  }, [historyLoaded, focusSessions, completedSessions, taskNote, dailyGoalMins]);

  useEffect(() => {
    return () => {
      audioEngine.stopAlarmSound();
      if (ambienceActiveRef.current) {
        ambienceActiveRef.current = false;
        audioEngine.stopSleepAmbience();
      }
    };
  }, []);

  useEffect(() => {
    if (!isRunning) {
      endAtRef.current = null;
      return;
    }
    if (!endAtRef.current) {
      endAtRef.current = Date.now() + timeRemaining * 1000;
    }
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setTimeRemaining(rem);
    }, 500);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  const isDark = theme.isDark !== false;
  const presetColor = resolvePresetColor(currentPreset, theme);
  const phaseColors = useMemo(
    () => ({
      work: presetColor,
      break: theme.success,
      longBreak: theme.info || theme.secondary,
    }),
    [presetColor, theme.success, theme.info, theme.secondary]
  );
  const activeColor = phaseColors[phase];
  const secondaryRingColor =
    phase === 'work'
      ? theme.accentGradEnd || activeColor
      : phase === 'break'
        ? theme.info || theme.success
        : theme.accentGradEnd || theme.info || theme.secondary;

  const totalPhaseTime =
    phase === 'work'
      ? currentPreset.work * 60
      : phase === 'break'
        ? currentPreset.break * 60
        : currentPreset.longBreak * 60;
  const progress =
    totalPhaseTime > 0 ? Math.max(0, Math.min(1, timeRemaining / totalPhaseTime)) : 0;

  const cycleCompleted = completedSessions % currentPreset.sessions;
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';
  const ringTrack = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(60, 60, 67, 0.08)';

  const handlePhaseComplete = useCallback(() => {
    endAtRef.current = null;
    cancelTimerNotification(FOCUS_TIMER_ID);
    if (ambienceActiveRef.current) {
      ambienceActiveRef.current = false;
      setActiveAmbience(null);
      audioEngine.stopSleepAmbience();
    }
    audioEngine.startAlarmSound({
      soundId: settings.defaultSound || 'morning_clock',
      volume: 0.85,
      crescendo: false,
      vibrate: true,
      vibrationPattern: 'pulse',
      loop: true,
    });

    haptic('success');
    setIsRunning(false);

    const finishedDuration =
      phase === 'work'
        ? currentPreset.work
        : phase === 'break'
          ? currentPreset.break
          : currentPreset.longBreak;

    if (phase === 'work') {
      const nextCompleted = completedSessions + 1;
      setCompletedSessions(nextCompleted);
      const session = {
        id: `${Date.now()}`,
        type: 'work',
        duration: currentPreset.work,
        completedAt: Date.now(),
        preset: currentPreset.name,
      };
      setFocusSessions((prev) => [session, ...prev].slice(0, 100));

      if (nextCompleted % currentPreset.sessions === 0) {
        setPhase('longBreak');
        setTimeRemaining(currentPreset.longBreak * 60);
      } else {
        setPhase('break');
        setTimeRemaining(currentPreset.break * 60);
      }
    } else {
      setPhase('work');
      setTimeRemaining(currentPreset.work * 60);
    }

    setCompletedTimer({
      phase,
      preset: currentPreset.name,
      duration: finishedDuration,
    });
  }, [phase, completedSessions, currentPreset, haptic, settings.defaultSound]);

  useEffect(() => {
    if (isRunning && timeRemaining === 0) {
      handlePhaseComplete();
    }
  }, [isRunning, timeRemaining, handlePhaseComplete]);

  const dismissCompletedTimer = async () => {
    haptic('light');
    await audioEngine.stopAlarmSound();
    setCompletedTimer(null);
  };

  const handleContinueNextPhase = async () => {
    haptic('medium');
    await audioEngine.stopAlarmSound();
    setCompletedTimer(null);
    endAtRef.current = Date.now() + timeRemaining * 1000;
    scheduleTimerNotification(FOCUS_TIMER_ID, phaseLabels[phase], timeRemaining);
    setIsRunning(true);
  };

  const toggleTimer = () => {
    haptic('medium');
    if (isRunning) {
      endAtRef.current = null;
      cancelTimerNotification(FOCUS_TIMER_ID);
      clearOngoingTimerNotification('focus');
      setIsRunning(false);
    } else {
      const endAt = Date.now() + timeRemaining * 1000;
      endAtRef.current = endAt;
      scheduleTimerNotification(FOCUS_TIMER_ID, phaseLabels[phase], timeRemaining);
      showOngoingTimerNotification({
        tag: 'focus',
        title: `Focus · ${phaseLabels[phase]}`,
        endAt,
      });
      setIsRunning(true);
    }
  };

  const resetTimer = (presetOverride = currentPreset) => {
    haptic('light');
    endAtRef.current = null;
    cancelTimerNotification(FOCUS_TIMER_ID);
    clearOngoingTimerNotification('focus');
    setIsRunning(false);
    setPhase('work');
    setCompletedSessions(0);
    setTimeRemaining(presetOverride.work * 60);
  };

  const selectPhase = (nextPhase) => {
    if (nextPhase === phase && !isRunning) return;
    haptic('light');
    endAtRef.current = null;
    cancelTimerNotification(FOCUS_TIMER_ID);
    setIsRunning(false);
    setPhase(nextPhase);
    const nextMins =
      nextPhase === 'work'
        ? currentPreset.work
        : nextPhase === 'break'
          ? currentPreset.break
          : currentPreset.longBreak;
    setTimeRemaining(nextMins * 60);
  };

  const skipPhase = () => {
    haptic('light');
    endAtRef.current = null;
    cancelTimerNotification(FOCUS_TIMER_ID);
    setIsRunning(false);

    if (phase === 'work') {
      const nextIsLong = (completedSessions + 1) % currentPreset.sessions === 0;
      if (nextIsLong) {
        setPhase('longBreak');
        setTimeRemaining(currentPreset.longBreak * 60);
      } else {
        setPhase('break');
        setTimeRemaining(currentPreset.break * 60);
      }
    } else {
      setPhase('work');
      setTimeRemaining(currentPreset.work * 60);
    }
  };

  const applyPreset = (preset) => {
    haptic('medium');
    setCurrentPreset(preset);
    resetTimer(preset);
  };

  const toggleAmbience = async (soundId) => {
    haptic('light');
    if (activeAmbience === soundId) {
      ambienceActiveRef.current = false;
      setActiveAmbience(null);
      await audioEngine.stopSleepAmbience();
      return;
    }
    ambienceActiveRef.current = true;
    setActiveAmbience(soundId);
    await audioEngine.startSleepAmbience(soundId, 0.35, 0);
  };

  const createCustom = () => {
    const work = Math.max(1, Math.min(180, parseInt(customWork, 10) || 25));
    const breakTime = Math.max(1, Math.min(60, parseInt(customBreak, 10) || 5));
    const longBreak = Math.max(1, Math.min(120, parseInt(customLongBreak, 10) || 15));
    const sessions = Math.max(1, Math.min(10, parseInt(customSessions, 10) || 4));
    const customPreset = {
      name: 'Custom',
      work,
      break: breakTime,
      longBreak,
      sessions,
      tokenKey: 'accent',
    };
    haptic('success');
    setCurrentPreset(customPreset);
    resetTimer(customPreset);
    setCustomModalOpen(false);
  };

  const displayedPresets = useMemo(
    () => (currentPreset.name === 'Custom' ? [currentPreset, ...POMODORO_PRESETS] : POMODORO_PRESETS),
    [currentPreset]
  );

  const stats = useMemo(() => {
    const totalFocusTime = focusSessions.reduce((sum, s) => sum + s.duration, 0);
    const totalSessions = focusSessions.length;
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const thisWeek = focusSessions.filter((s) => s.completedAt >= weekAgo);
    const thisWeekTime = thisWeek.reduce((sum, s) => sum + s.duration, 0);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const today = focusSessions.filter((s) => s.completedAt >= todayStart.getTime());
    const todayTime = today.reduce((sum, s) => sum + s.duration, 0);
    return {
      totalFocusTime,
      totalSessions,
      thisWeekTime,
      thisWeekSessions: thisWeek.length,
      todayTime,
      todaySessions: today.length,
    };
  }, [focusSessions]);

  const modeOptions = useMemo(
    () => [
      { key: 'work', label: phaseLabels.work },
      { key: 'break', label: phaseLabels.break },
      { key: 'longBreak', label: phaseLabels.longBreak },
    ],
    [phaseLabels]
  );

  const floatingBottomPad = Math.max(insets.bottom, 12) + 104;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} secondaryColor={activeColor} />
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
          title={t('focus.title')}
          subtitle={
            isRunning
              ? `${phaseLabels[phase]} in progress`
              : `${currentPreset.name} · ${currentPreset.work}/${currentPreset.break} min`
          }
          theme={theme}
          trailing={
            <>
              <GlassIconButton
                icon="analytics-outline"
                size={18}
                diameter={40}
                theme={theme}
                color={theme.text}
                onPress={() => {
                  haptic('light');
                  setShowStats(true);
                }}
                accessibilityLabel={t('focus.stats')}
              />
              <GlassIconButton
                icon="add"
                size={22}
                diameter={40}
                theme={theme}
                active
                onPress={() => {
                  haptic('light');
                  setCustomModalOpen(true);
                }}
                accessibilityLabel={t('focus.customPreset')}
              />
            </>
          }
        />

        <GlassStagger index={0}>
          <GlassSegmentedControl
            options={modeOptions}
            value={phase}
            onChange={selectPhase}
            theme={theme}
            height={42}
          />
        </GlassStagger>

        {/* Hero Liquid Glass Focus Ring */}
        <GlassScreenEnter triggerKey={phase}>
          <LiquidGlass
            tint={isDark ? theme.card : '#FFFFFF'}
            intensity="elevated"
            radius={32}
            accentColor={activeColor}
            useBlur
          >
            <View style={styles.stageInner}>
              {/* Custom Task Label Input Pill */}
              <TextInput
                value={taskNote}
                onChangeText={setTaskNote}
                placeholder="What are you focusing on?"
                placeholderTextColor={theme.textMuted}
                maxLength={50}
                style={[
                  styles.taskInputPill,
                  { backgroundColor: pillSurface, color: theme.text },
                ]}
              />

              {/* Daily Focus Goal Progress Strip */}
              <View style={styles.goalStrip}>
                <View style={styles.goalHeader}>
                  <Text style={[styles.goalLabel, { color: theme.textMuted }]}>
                    Daily Goal · {stats.todayTime} / {dailyGoalMins}m
                  </Text>
                  <GlassPress
                    onPress={() => {
                      haptic('light');
                      const nextGoals = [60, 90, 120, 180, 240];
                      const next = nextGoals[(nextGoals.indexOf(dailyGoalMins) + 1) % nextGoals.length];
                      setDailyGoalMins(next);
                    }}
                    activeScale={0.9}
                  >
                    <Text style={[styles.goalEdit, { color: activeColor }]}>Change</Text>
                  </GlassPress>
                </View>
                <View style={[styles.goalTrack, { backgroundColor: pillSurface }]}>
                  <LinearGradient
                    colors={[activeColor, secondaryRingColor]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[
                      styles.goalFill,
                      {
                        width: `${Math.min(100, Math.round((stats.todayTime / Math.max(1, dailyGoalMins)) * 100))}%`,
                      },
                    ]}
                  />
                </View>
              </View>

              <PrecisionRing
                size={ui.ringSize}
                strokeWidth={ui.ringStroke}
                progress={progress}
                color={activeColor}
                secondaryColor={secondaryRingColor}
                trackColor={ringTrack}
                tickColor={theme.textMuted}
                majorTickColor={theme.textSecondary}
                active={isRunning}
                isDark={isDark}
                gradientId={`focusRing-${phase}`}
              >
                <View style={styles.ringCenter}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[
                      styles.ringDigits,
                      { color: theme.text, fontSize: ui.ringDigits + 4 },
                    ]}
                  >
                    {formatTimerRemaining(timeRemaining)}
                  </Text>
                  <Text
                    style={[
                      styles.ringSub,
                      { color: isRunning ? activeColor : theme.textMuted },
                    ]}
                  >
                    {isRunning ? phaseLabels[phase] : 'Ready'}
                  </Text>
                </View>
              </PrecisionRing>

              {/* Soft Session Dots */}
              <View style={styles.dotsRow}>
                {Array.from({ length: currentPreset.sessions }).map((_, idx) => {
                  const done = phase === 'longBreak' ? true : idx < cycleCompleted;
                  const current = phase === 'work' && idx === cycleCompleted;
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.sessionDot,
                        {
                          width: current ? 24 : 9,
                          backgroundColor: done
                            ? activeColor
                            : current
                              ? withAlpha(activeColor, 0.55)
                              : pillSurface,
                        },
                      ]}
                    />
                  );
                })}
              </View>

              {/* Circular Glass Transport Controls */}
              <View style={styles.controlsRow}>
                <GlassIconButton
                  icon="refresh"
                  size={21}
                  diameter={56}
                  theme={theme}
                  color={theme.text}
                  testID="focus-reset-button"
                  accessibilityLabel={t('focus.reset')}
                  onPress={() => resetTimer()}
                />

                <GlassPress
                  onPress={toggleTimer}
                  testID="focus-toggle-button"
                  accessibilityLabel={isRunning ? t('focus.pause') : t('focus.start')}
                  activeScale={0.92}
                  style={[styles.playCircle, { shadowColor: activeColor }]}
                >
                  <LinearGradient
                    colors={
                      isRunning
                        ? [theme.danger, '#FF6961']
                        : [activeColor, secondaryRingColor]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <LinearGradient
                    pointerEvents="none"
                    colors={['rgba(255,255,255,0.34)', 'transparent']}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 0.6 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Ionicons
                    name={isRunning ? 'pause' : 'play'}
                    size={28}
                    color="#FFFFFF"
                    style={!isRunning ? { marginLeft: 3 } : undefined}
                  />
                </GlassPress>

                <GlassIconButton
                  icon="play-skip-forward"
                  size={20}
                  diameter={56}
                  theme={theme}
                  color={theme.text}
                  testID="focus-skip-button"
                  accessibilityLabel="Skip phase"
                  onPress={skipPhase}
                />
              </View>
            </View>
          </LiquidGlass>
        </GlassScreenEnter>

        {/* Presets Pills */}
        <GlassStagger index={2}>
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Presets</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
              <GlassScrollTabStrip
                theme={theme}
                accentColor={presetColor}
                value={currentPreset.name}
                onChange={(name) => {
                  const found = displayedPresets.find((p) => p.name === name);
                  if (found) applyPreset(found);
                }}
                options={displayedPresets.map((p) => ({
                  key: p.name,
                  label: p.name,
                  meta: `${p.work}/${p.break}m`,
                }))}
              />
            </ScrollView>
          </View>
        </GlassStagger>

        {/* Focus Category Pills */}
        <GlassStagger index={3}>
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Focus on</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
              <GlassScrollTabStrip
                theme={theme}
                accentColor={activeColor}
                value={activeTask}
                onChange={(id) => {
                  haptic('light');
                  setActiveTask(id);
                }}
                options={TASK_TAGS.map((tag) => ({
                  key: tag.id,
                  label: tag.label,
                  icon: tag.icon,
                }))}
              />
            </ScrollView>
          </View>
        </GlassStagger>

        {/* Ambient Sound Pills */}
        <GlassStagger index={4}>
          <View style={styles.sectionBlock}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Background Sound</Text>
              <GlassPress
                onPress={() => {
                  haptic('light');
                  setMixerOpen(true);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: withAlpha(theme.accent, 0.14),
                }}
              >
                <Ionicons name="options-outline" size={14} color={theme.accent} />
                <Text style={{ fontFamily: 'Ubuntu_700Bold', fontSize: 12, color: theme.accent }}>
                  Mixer
                </Text>
              </GlassPress>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
              <GlassScrollTabStrip
                theme={theme}
                accentColor={theme.accent}
                value={activeAmbience || ''}
                onChange={(id) => toggleAmbience(id)}
                options={AMBIENCE_OPTIONS.map((sound) => ({
                  key: sound.id,
                  label: sound.label,
                  icon: activeAmbience === sound.id ? 'volume-high' : sound.icon,
                }))}
              />
            </ScrollView>
          </View>
        </GlassStagger>
      </ScrollView>

      <SoundMixerSheet
        visible={mixerOpen}
        onClose={() => setMixerOpen(false)}
        theme={theme}
        volumes={settings.mixerVolumes}
        onVolumesChange={(vols) => updateSettings({ mixerVolumes: vols })}
        haptic={haptic}
        bottomInset={insets.bottom}
      />

      {/* Stats Sheet */}
      <GlassSheet
        visible={showStats}
        onClose={() => setShowStats(false)}
        title={t('focus.stats')}
        subtitle="Your focus summary"
        theme={theme}
        bottomInset={insets.bottom}
      >
        <View style={styles.sheetBody}>
          <View style={styles.statsGrid}>
            {[
              { label: 'Today', value: formatHours(stats.todayTime), sub: `${stats.todaySessions} sessions`, color: theme.accent },
              { label: 'This Week', value: formatHours(stats.thisWeekTime), sub: `${stats.thisWeekSessions} sessions`, color: theme.success },
              { label: 'All Time', value: formatHours(stats.totalFocusTime), sub: `${stats.totalSessions} total`, color: theme.secondary },
            ].map((item) => (
              <LiquidGlass
                key={item.label}
                tint={isDark ? theme.card : '#FFFFFF'}
                intensity="subtle"
                radius={22}
                accentColor={item.color}
                style={{ flex: 1 }}
              >
                <View style={styles.statTile}>
                  <Text style={[styles.statLabel, { color: item.color }]}>{item.label}</Text>
                  <Text style={[styles.statValue, { color: theme.text }]}>{item.value}</Text>
                  <Text style={[styles.statSub, { color: theme.textMuted }]}>{item.sub}</Text>
                </View>
              </LiquidGlass>
            ))}
          </View>

          {focusSessions.length > 0 && (
            <LiquidGlass
              tint={isDark ? theme.card : '#FFFFFF'}
              intensity="subtle"
              radius={22}
              style={{ marginTop: 16 }}
            >
              {focusSessions.slice(0, 5).map((s, idx) => (
                <View key={s.id}>
                  <View style={styles.historyRow}>
                    <Text style={[styles.historyTitle, { color: theme.text }]}>
                      {s.preset || 'Focus'}
                    </Text>
                    <Text style={[styles.historyVal, { color: theme.accent }]}>
                      {s.duration}m
                    </Text>
                  </View>
                  {idx < Math.min(4, focusSessions.length - 1) && (
                    <GlassSeparator insetLeft={16} theme={theme} />
                  )}
                </View>
              ))}
            </LiquidGlass>
          )}
        </View>
      </GlassSheet>

      {/* Custom Preset Sheet */}
      <GlassSheet
        visible={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        title={t('focus.customPreset')}
        subtitle="Customize durations in minutes"
        theme={theme}
        bottomInset={insets.bottom}
        keyboardAware
      >
        <View style={styles.sheetBody}>
          <View style={styles.customGrid}>
            {[
              { label: 'Focus (min)', value: customWork, setter: setCustomWork },
              { label: 'Break (min)', value: customBreak, setter: setCustomBreak },
              { label: 'Long Break', value: customLongBreak, setter: setCustomLongBreak },
              { label: 'Rounds', value: customSessions, setter: setCustomSessions },
            ].map((field) => (
              <View key={field.label} style={styles.customField}>
                <Text style={[styles.customLabel, { color: theme.textMuted }]}>
                  {field.label}
                </Text>
                <TextInput
                  value={field.value}
                  onChangeText={field.setter}
                  keyboardType="number-pad"
                  maxLength={3}
                  style={[
                    styles.customInput,
                    { backgroundColor: pillSurface, color: theme.text },
                  ]}
                />
              </View>
            ))}
          </View>
          <GlassButton
            label="Save Preset"
            icon="checkmark"
            theme={theme}
            size="lg"
            fullWidth
            onPress={createCustom}
            style={{ marginTop: 18 }}
          />
        </View>
      </GlassSheet>

      {/* Phase Completed Sheet */}
      <GlassSheet
        visible={Boolean(completedTimer)}
        onClose={dismissCompletedTimer}
        theme={theme}
        bottomInset={insets.bottom}
      >
        <View style={styles.completeBody}>
          <View
            style={[
              styles.completeCircle,
              { backgroundColor: withAlpha(activeColor, isDark ? 0.22 : 0.14) },
            ]}
          >
            <Ionicons name="checkmark" size={34} color={activeColor} />
          </View>
          <Text style={[styles.completeTitle, { color: theme.text }]}>
            {completedTimer?.phase === 'work' ? 'Focus complete' : 'Break finished'}
          </Text>
          <Text style={[styles.completeSub, { color: theme.textMuted }]}>
            {completedTimer?.duration} min · Up next: {phaseLabels[phase]}
          </Text>
          <View style={styles.completeActions}>
            <GlassButton
              label="Close"
              variant="secondary"
              theme={theme}
              size="lg"
              onPress={dismissCompletedTimer}
              style={{ flex: 1 }}
            />
            <GlassButton
              label={`Start ${phaseLabels[phase]}`}
              theme={theme}
              size="lg"
              onPress={handleContinueNextPhase}
              style={{ flex: 1.4 }}
            />
          </View>
        </View>
      </GlassSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { gap: 16 },
  stageInner: {
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 16,
  },
  taskInputPill: {
    width: '100%',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
    textAlign: 'center',
  },
  goalStrip: {
    width: '100%',
    gap: 6,
  },
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  goalLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  goalEdit: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
  },
  goalTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  goalFill: {
    height: '100%',
    borderRadius: 999,
  },
  ringCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  ringDigits: {
    fontFamily: 'Ubuntu_700Bold',
    fontVariant: ['tabular-nums'],
    letterSpacing: -2.2,
  },
  ringSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sessionDot: {
    height: 9,
    borderRadius: 999,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    paddingTop: 2,
  },
  playCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    shadowOpacity: 0.42,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 9,
  },
  sectionBlock: { gap: 10 },
  sectionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 19,
    letterSpacing: -0.35,
    marginLeft: 4,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 9,
    paddingRight: 16,
  },
  presetPill: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    alignItems: 'center',
    gap: 2,
  },
  presetPillName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },
  presetPillMeta: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  chipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  chipPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
  },
  sheetBody: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  statLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
  },
  statValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  statSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  historyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  historyVal: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  customGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  customField: {
    width: '47%',
    flexGrow: 1,
    gap: 6,
  },
  customLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    marginLeft: 4,
  },
  customInput: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  completeBody: {
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 6,
  },
  completeCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  completeTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 24,
    letterSpacing: -0.45,
  },
  completeSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    marginTop: 5,
  },
  completeActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    width: '100%',
  },
});
