import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import { formatTimerRemaining } from '../../utils/time';
import { audioEngine } from '../../services/audioEngine';
import { cancelTimerNotification, scheduleTimerNotification } from '../../services/alarmScheduler';
import { getItem, setItem } from '../../services/storage';
import PrecisionRing from '../../components/PrecisionRing';

const FOCUS_STORAGE_KEY = '@mornix_focus_sessions_v1';
const FOCUS_TIMER_ID = 'focus_pomodoro_active';

const POMODORO_PRESETS = [
  { name: 'Classic', work: 25, break: 5, longBreak: 15, sessions: 4, color: '#5B8DEF' },
  { name: 'Extended', work: 50, break: 10, longBreak: 20, sessions: 3, color: '#8B7EF8' },
  { name: 'Quick', work: 15, break: 3, longBreak: 10, sessions: 6, color: '#4CC39B' },
  { name: 'Deep Work', work: 90, break: 20, longBreak: 30, sessions: 2, color: '#F0B262' },
];

const formatHours = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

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

function GlassTopRim({ theme, inset = 22, opacity = 1 }) {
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

export default function FocusTabScreen() {
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const { settings, theme, haptic } = useAlarmStore();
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
  const [phase, setPhase] = useState('work'); // work | break | longBreak
  const [timeRemaining, setTimeRemaining] = useState(POMODORO_PRESETS[0].work * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const endAtRef = useRef(null);

  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customWork, setCustomWork] = useState('25');
  const [customBreak, setCustomBreak] = useState('5');
  const [customLongBreak, setCustomLongBreak] = useState('15');
  const [customSessions, setCustomSessions] = useState('4');
  const [showStats, setShowStats] = useState(false);
  const [completedTimer, setCompletedTimer] = useState(null);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  // Restore persisted focus history on mount (before enabling persistence!).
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

  // Persist focus history only after initial hydration completes (prevents wiping saved data!).
  useEffect(() => {
    if (!historyLoaded) return;
    setItem(FOCUS_STORAGE_KEY, JSON.stringify({ sessions: focusSessions, completedSessions }));
  }, [historyLoaded, focusSessions, completedSessions]);

  const size = ui.ringSize;
  const stroke = ui.ringStroke;

  const totalPhaseTime =
    phase === 'work'
      ? currentPreset.work * 60
      : phase === 'break'
      ? currentPreset.break * 60
      : currentPreset.longBreak * 60;

  const progress =
    totalPhaseTime > 0 ? Math.max(0, Math.min(1, timeRemaining / totalPhaseTime)) : 0;
  const dockHeight = Math.max(insets.bottom, 10) + ui.dockHeight;

  const phaseColors = useMemo(
    () => ({
      work: currentPreset.color,
      break: '#10B981',
      longBreak: '#3B82F6',
    }),
    [currentPreset.color]
  );

  const activeColor = phaseColors[phase];
  const secondaryRingColor = phase === 'work' ? theme.accentGradEnd || theme.secondary : '#38BDF8';
  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;
  const glassBg = getGlassBg(theme);
  const sunkenBg = theme.surfaceSunken || (theme.isDark ? 'rgba(4,6,14,0.46)' : 'rgba(15,23,42,0.04)');
  const rimColor = getRimColor(theme);

  const cycleCompleted = completedSessions % currentPreset.sessions;
  const currentCycleIndex =
    phase === 'longBreak' ? currentPreset.sessions : cycleCompleted + 1;

  // Stop sound if user leaves screen while completion modal is ringing
  useEffect(() => {
    return () => {
      audioEngine.stopAlarmSound();
    };
  }, []);

  // 1-second timestamp-based countdown tick (accurate across background/sleep)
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

  const handlePhaseComplete = useCallback(() => {
    endAtRef.current = null;
    cancelTimerNotification(FOCUS_TIMER_ID);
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

  // Trigger completion safely outside the state updater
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
      setIsRunning(false);
    } else {
      endAtRef.current = Date.now() + timeRemaining * 1000;
      scheduleTimerNotification(FOCUS_TIMER_ID, phaseLabels[phase], timeRemaining);
      setIsRunning(true);
    }
  };

  const resetTimer = (presetOverride = currentPreset) => {
    haptic('light');
    endAtRef.current = null;
    cancelTimerNotification(FOCUS_TIMER_ID);
    setIsRunning(false);
    setPhase('work');
    setCompletedSessions(0);
    setTimeRemaining(presetOverride.work * 60);
  };

  // Skip cleanly without ringing alarm or logging an incomplete focus session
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
      color: theme.accent,
    };

    haptic('success');
    setCurrentPreset(customPreset);
    resetTimer(customPreset);
    setCustomModalOpen(false);
  };

  const displayedPresets = useMemo(() => {
    if (currentPreset.name === 'Custom') {
      return [currentPreset, ...POMODORO_PRESETS];
    }
    return POMODORO_PRESETS;
  }, [currentPreset]);

  const stats = useMemo(() => {
    const totalFocusTime = focusSessions.reduce((sum, s) => sum + s.duration, 0);
    const totalSessions = focusSessions.length;
    const avgSessionLength =
      totalSessions > 0 ? Math.round(totalFocusTime / totalSessions) : 0;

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
      avgSessionLength,
      thisWeekTime,
      thisWeekSessions: thisWeek.length,
      todayTime,
      todaySessions: today.length,
    };
  }, [focusSessions]);

  const haloSize = size + 24;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Living phase-reactive ambient atmosphere */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          `${activeColor}${theme.isDark ? '26' : '16'}`,
          `${secondaryRingColor}${theme.isDark ? '10' : '08'}`,
          'transparent',
        ]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.topAura}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[`${secondaryRingColor}${theme.isDark ? '12' : '08'}`, 'transparent']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 0.85 }}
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
        <View style={styles.headerRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>
              {t('focus.title')}
            </Text>
            <Text style={[styles.headerSub, { color: theme.textMuted }]}>
              {currentPreset.name} · {currentPreset.work}m work / {currentPreset.break}m break
            </Text>
          </View>

          <View style={styles.headerBtns}>
            <Pressable
              onPress={() => {
                haptic('light');
                setShowStats(true);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('focus.stats')}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: glassBg,
                  borderColor: theme.cardBorder,
                  borderTopColor: rimColor,
                  transform: [{ scale: pressed ? 0.93 : 1 }],
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Ionicons name="analytics-outline" size={18} color={theme.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setCustomModalOpen(true);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('focus.customPreset')}
              style={({ pressed }) => [
                styles.addBtn,
                {
                  backgroundColor: theme.accent,
                  borderColor: 'rgba(255,255,255,0.28)',
                  shadowColor: theme.accent,
                  transform: [{ scale: pressed ? 0.93 : 1 }],
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <GlassTopRim theme={theme} inset={6} opacity={0.75} />
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Liquid Glass Pomodoro Preset Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {displayedPresets.map((preset) => {
            const active = currentPreset.name === preset.name;
            return (
              <Pressable
                key={preset.name}
                onPress={() => applyPreset(preset)}
                style={({ pressed }) => [
                  styles.presetChip,
                  {
                    backgroundColor: active ? preset.color : glassBg,
                    borderColor: active ? 'rgba(255,255,255,0.28)' : theme.cardBorder,
                    borderTopColor: active ? 'rgba(255,255,255,0.48)' : rimColor,
                    shadowColor: active ? preset.color : 'transparent',
                    shadowOpacity: active ? 0.36 : 0,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: active ? 5 : 0,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
              >
                {active ? (
                  <LinearGradient
                    colors={[preset.color, theme.accentGradEnd || preset.color]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                ) : (
                  <GlassFrostSheen theme={theme} />
                )}
                <View
                  style={[
                    styles.presetDot,
                    { backgroundColor: active ? 'rgba(255,255,255,0.9)' : preset.color },
                  ]}
                />
                <Text
                  style={[
                    styles.presetText,
                    { color: active ? '#FFFFFF' : theme.text },
                  ]}
                >
                  {preset.name}
                </Text>
                <Text
                  style={[
                    styles.presetDetail,
                    { color: active ? 'rgba(255,255,255,0.86)' : theme.textMuted },
                  ]}
                >
                  {preset.work}/{preset.break}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Focus Timer Hero Ring Card */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: glassBg,
              borderColor: `${activeColor}42`,
            },
          ]}
        >
          <GlassFrostSheen theme={theme} />
          <LinearGradient
            pointerEvents="none"
            colors={[
              `${activeColor}${theme.isDark ? '28' : '16'}`,
              `${secondaryRingColor}${theme.isDark ? '12' : '08'}`,
              'transparent',
            ]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.92 }}
            style={StyleSheet.absoluteFill}
          />
          <GlassTopRim theme={theme} inset={26} />
          <View
            pointerEvents="none"
            style={[
              styles.auraOrbTopRight,
              { backgroundColor: activeColor, opacity: theme.isDark ? 0.16 : 0.09 },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.auraOrbBottomLeft,
              { backgroundColor: secondaryRingColor, opacity: theme.isDark ? 0.12 : 0.07 },
            ]}
          />

          {/* Phase Capsule */}
          <View
            style={[
              styles.phaseCapsule,
              {
                backgroundColor: `${activeColor}${theme.isDark ? '20' : '14'}`,
                borderColor: `${activeColor}4C`,
                borderTopColor: rimColor,
              },
            ]}
          >
            <View style={[styles.phaseDot, { backgroundColor: activeColor }]} />
            <Text style={[styles.phaseLabel, { color: activeColor }]}>
              {phaseLabels[phase]}
            </Text>
            <Text style={[styles.sessionCount, { color: theme.textSecondary }]}>
              {currentCycleIndex}/{currentPreset.sessions}
            </Text>
          </View>

          {/* Session Cycle Pips */}
          <View style={styles.cycleDots}>
            {Array.from({ length: currentPreset.sessions }).map((_, idx) => {
              const done =
                phase === 'longBreak' ? true : idx < cycleCompleted;
              const current = phase === 'work' && idx === cycleCompleted;
              return (
                <View
                  key={idx}
                  style={[
                    styles.cycleDot,
                    {
                      backgroundColor: done
                        ? activeColor
                        : current
                        ? `${activeColor}66`
                        : theme.cardBorder,
                      borderColor: current ? activeColor : 'transparent',
                      borderWidth: current ? 1 : 0,
                      width: current ? 22 : done ? 10 : 7,
                    },
                  ]}
                />
              );
            })}
          </View>

          {/* Frosted Glass Ring Vessel */}
          <View
            style={[
              styles.ringHalo,
              {
                width: haloSize,
                height: haloSize,
                borderRadius: haloSize / 2,
                backgroundColor: sunkenBg,
                borderColor: `${activeColor}30`,
                borderTopColor: rimColor,
              },
            ]}
          >
            <View style={styles.ringWrap}>
              <PrecisionRing
                size={size}
                strokeWidth={stroke}
                progress={progress}
                color={activeColor}
                secondaryColor={secondaryRingColor}
                trackColor={theme.cardBorder}
                tickColor={theme.textMuted}
                majorTickColor={theme.textSecondary}
                active={isRunning}
                gradientId={`focusRing-${phase}`}
              >
                <View style={styles.ringCenter}>
                  <Text style={[styles.ringDigits, { color: theme.text, fontSize: ui.ringDigits }]}>
                    {formatTimerRemaining(timeRemaining)}
                  </Text>
                  <View
                    style={[
                      styles.ringStatusPill,
                      {
                        backgroundColor: isRunning
                          ? `${activeColor}22`
                          : theme.isDark
                          ? 'rgba(255,255,255,0.06)'
                          : 'rgba(15,23,42,0.05)',
                        borderColor: isRunning ? `${activeColor}4A` : theme.cardBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.ringStatus,
                        { color: isRunning ? activeColor : theme.textMuted },
                      ]}
                    >
                      {isRunning ? 'IN FOCUS' : 'PAUSED'}
                    </Text>
                  </View>
                </View>
              </PrecisionRing>
            </View>
          </View>

          {/* Tactile Glass Controls */}
          <View style={styles.ringActions}>
            <Pressable
              onPress={() => resetTimer()}
              hitSlop={8}
              testID="focus-reset-button"
              accessibilityRole="button"
              accessibilityLabel={t('focus.reset')}
              style={({ pressed }) => [
                styles.circleBtn,
                {
                  backgroundColor: sunkenBg,
                  borderColor: theme.cardBorder,
                  borderTopColor: rimColor,
                  transform: [{ scale: pressed ? 0.92 : 1 }],
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons name="refresh" size={19} color={theme.textSecondary} />
            </Pressable>

            <Pressable
              onPress={toggleTimer}
              testID="focus-toggle-button"
              accessibilityRole="button"
              accessibilityLabel={isRunning ? t('focus.pause') : t('focus.start')}
              style={({ pressed }) => [
                styles.mainPlayBtn,
                {
                  borderColor: 'rgba(255,255,255,0.32)',
                  backgroundColor: isRunning ? theme.danger : activeColor,
                  shadowColor: isRunning ? theme.danger : activeColor,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={
                  isRunning
                    ? [theme.danger, '#D94F64']
                    : [activeColor, secondaryRingColor]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <GlassTopRim theme={theme} inset={18} opacity={0.85} />
              <Ionicons name={isRunning ? 'pause' : 'play'} size={19} color="#FFFFFF" />
              <Text style={styles.mainPlayText}>
                {isRunning ? t('focus.pause') : t('focus.start')}
              </Text>
            </Pressable>

            <Pressable
              onPress={skipPhase}
              hitSlop={8}
              testID="focus-skip-button"
              accessibilityRole="button"
              accessibilityLabel={t('focus.skip')}
              style={({ pressed }) => [
                styles.circleBtn,
                {
                  backgroundColor: sunkenBg,
                  borderColor: theme.cardBorder,
                  borderTopColor: rimColor,
                  transform: [{ scale: pressed ? 0.92 : 1 }],
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons name="play-skip-forward-outline" size={19} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* 3-Column Stats Strip */}
        <View
          style={[
            styles.quickStats,
            {
              backgroundColor: glassBg,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          <GlassFrostSheen theme={theme} />
          <LinearGradient
            pointerEvents="none"
            colors={[
              `${theme.accent}${theme.isDark ? '1C' : '0E'}`,
              'transparent',
              `${theme.success}${theme.isDark ? '18' : '0C'}`,
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <GlassTopRim theme={theme} inset={22} />
          <StatItem
            label={t('world.today')}
            value={formatHours(stats.todayTime)}
            subtitle={`${stats.todaySessions} sess`}
            color={theme.accent}
            theme={theme}
          />
          <View style={[styles.statDivider, { backgroundColor: theme.cardBorder }]} />
          <StatItem
            label="Week"
            value={formatHours(stats.thisWeekTime)}
            subtitle={`${stats.thisWeekSessions} sess`}
            color={theme.secondary}
            theme={theme}
          />
          <View style={[styles.statDivider, { backgroundColor: theme.cardBorder }]} />
          <StatItem
            label="Total"
            value={formatHours(stats.totalFocusTime)}
            subtitle={`${stats.totalSessions} sess`}
            color={theme.success}
            theme={theme}
          />
        </View>

        {/* Recent Sessions */}
        {focusSessions.length > 0 ? (
          <View style={styles.listSection}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
              {t('focus.recentSessions').toUpperCase()}
            </Text>
            <View
              style={[
                styles.listCard,
                {
                  backgroundColor: glassBg,
                  borderColor: theme.cardBorder,
                },
              ]}
            >
              <GlassFrostSheen theme={theme} />
              <GlassTopRim theme={theme} inset={22} />
              {focusSessions.slice(0, 5).map((session, idx, arr) => {
                const isWork = session.type === 'work';
                const tone = isWork ? theme.accent : theme.success;
                return (
                  <View
                    key={session.id}
                    style={[
                      styles.sessionRow,
                      idx < arr.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.cardBorder,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.sessionIconWrap,
                        { backgroundColor: `${tone}20`, borderColor: `${tone}42` },
                      ]}
                    >
                      <Ionicons
                        name={isWork ? 'flash-outline' : 'cafe-outline'}
                        size={14}
                        color={tone}
                      />
                    </View>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={[styles.sessionType, { color: theme.text }]} numberOfLines={1}>
                        {isWork ? t('focus.focusPhase') : t('focus.shortBreak')} • {session.preset}
                      </Text>
                      <Text style={[styles.sessionTime, { color: theme.textMuted }]}>
                        {new Date(session.completedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {new Date(session.completedAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.sessionDurationPill,
                        { backgroundColor: sunkenBg, borderColor: theme.cardBorder },
                      ]}
                    >
                      <Text style={[styles.sessionDuration, { color: theme.textSecondary }]}>
                        {session.duration}m
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.emptyState,
              {
                backgroundColor: glassBg,
                borderColor: theme.cardBorder,
              },
            ]}
          >
            <GlassFrostSheen theme={theme} />
            <GlassTopRim theme={theme} inset={24} opacity={0.8} />
            <View
              style={[
                styles.emptyIconWell,
                {
                  backgroundColor: `${activeColor}1A`,
                  borderColor: `${activeColor}40`,
                },
              ]}
            >
              <Ionicons name="timer-outline" size={22} color={activeColor} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No focus sessions yet
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
              Start a session to track your deep work rhythm
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Session Complete Modal */}
      {!!completedTimer && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={dismissCompletedTimer}
      >
        <Pressable style={styles.backdrop} onPress={dismissCompletedTimer}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.completeSheet,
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
              colors={[
                `${completedTimer?.phase === 'work' ? theme.success : theme.secondary}${theme.isDark ? '22' : '12'}`,
                'transparent',
              ]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.sheetTopAura}
            />
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.18)' },
              ]}
            />
            <View style={styles.completeHeader}>
              <View
                style={[
                  styles.completeIconWell,
                  {
                    backgroundColor: `${completedTimer?.phase === 'work' ? theme.success : theme.secondary}22`,
                    borderColor: `${completedTimer?.phase === 'work' ? theme.success : theme.secondary}4C`,
                  },
                ]}
              >
                <Ionicons
                  name={
                    completedTimer?.phase === 'work'
                      ? 'checkmark-circle-outline'
                      : 'cafe-outline'
                  }
                  size={30}
                  color={completedTimer?.phase === 'work' ? theme.success : theme.secondary}
                />
              </View>
              <Text style={[styles.completeTitle, { color: theme.text }]}>
                {completedTimer?.phase === 'work' ? 'Focus Session Complete' : 'Break Over'}
              </Text>
              <Text style={[styles.completeSubtitle, { color: theme.textMuted }]}>
                {completedTimer?.phase === 'work'
                  ? `You completed ${completedTimer.duration} minutes of deep focus.`
                  : 'Ready for the next focus session?'}
              </Text>
            </View>
            <View style={styles.completeActions}>
              <Pressable
                onPress={dismissCompletedTimer}
                style={({ pressed }) => [
                  styles.dismissBtn,
                  {
                    backgroundColor: sunkenBg,
                    borderColor: theme.cardBorder,
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}
              >
                <Text style={[styles.dismissBtnText, { color: theme.textSecondary }]}>
                  {t('common.close')}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleContinueNextPhase}
                style={({ pressed }) => [
                  styles.dismissBtn,
                  {
                    overflow: 'hidden',
                    backgroundColor: activeColor,
                    borderColor: 'rgba(255,255,255,0.28)',
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}
              >
                <LinearGradient
                  colors={[activeColor, secondaryRingColor]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.dismissBtnText}>
                  {t('focus.start')} {phaseLabels[phase]}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Custom Preset Modal */}
      {customModalOpen && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={() => setCustomModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.backdrop} onPress={() => setCustomModalOpen(false)}>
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
              <View
                style={[
                  styles.dragHandle,
                  { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.18)' },
                ]}
              />
              <View style={styles.customHeader}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>{t('focus.customPreset')}</Text>
                <Pressable
                  onPress={() => setCustomModalOpen(false)}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.sheetCloseBtn,
                    { backgroundColor: sunkenBg, borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                  ]}
                >
                  <Ionicons name="close" size={16} color={theme.textSecondary} />
                </Pressable>
              </View>

              <View style={styles.customInputs}>
                <LabeledNumberInput
                  label="Work (min)"
                  value={customWork}
                  onChangeText={setCustomWork}
                  theme={theme}
                  sunkenBg={sunkenBg}
                />
                <LabeledNumberInput
                  label="Short Break (min)"
                  value={customBreak}
                  onChangeText={setCustomBreak}
                  theme={theme}
                  sunkenBg={sunkenBg}
                />
                <LabeledNumberInput
                  label="Long Break (min)"
                  value={customLongBreak}
                  onChangeText={setCustomLongBreak}
                  theme={theme}
                  sunkenBg={sunkenBg}
                />
                <LabeledNumberInput
                  label={t('focus.sessions')}
                  value={customSessions}
                  onChangeText={setCustomSessions}
                  theme={theme}
                  sunkenBg={sunkenBg}
                />
              </View>

              <Pressable
                onPress={createCustom}
                style={({ pressed }) => [
                  styles.createBtn,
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
                <Text style={styles.createBtnText}>{t('common.save')}</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
      )}

      {/* Stats Modal */}
      {showStats && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={() => setShowStats(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setShowStats(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.statsSheet,
              {
                backgroundColor: getSheetBg(theme),
                borderColor: theme.cardBorder,
                borderTopColor: rimColor,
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
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.18)' },
              ]}
            />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>{t('focus.stats')}</Text>
              <Pressable
                onPress={() => setShowStats(false)}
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
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.statsScroll,
                { paddingBottom: sheetBottomPad },
              ]}
            >
              <View style={styles.statsGrid}>
                <StatCard
                  title="Total Focus"
                  value={formatHours(stats.totalFocusTime)}
                  subtitle={`${stats.totalSessions} ${t('focus.sessions').toLowerCase()}`}
                  icon="timer-outline"
                  color={theme.accent}
                  theme={theme}
                  glassBg={glassBg}
                />
                <StatCard
                  title="This Week"
                  value={formatHours(stats.thisWeekTime)}
                  subtitle={`${stats.thisWeekSessions} ${t('focus.sessions').toLowerCase()}`}
                  icon="calendar-outline"
                  color={theme.secondary}
                  theme={theme}
                  glassBg={glassBg}
                />
                <StatCard
                  title={t('world.today')}
                  value={formatHours(stats.todayTime)}
                  subtitle={`${stats.todaySessions} ${t('focus.sessions').toLowerCase()}`}
                  icon="sunny-outline"
                  color={theme.success}
                  theme={theme}
                  glassBg={glassBg}
                />
                <StatCard
                  title="Avg Session"
                  value={`${stats.avgSessionLength}m`}
                  subtitle="Per session"
                  icon="analytics-outline"
                  color={theme.accentGradEnd || theme.accent}
                  theme={theme}
                  glassBg={glassBg}
                />
              </View>

              <View
                style={[
                  styles.chartCard,
                  { backgroundColor: glassBg, borderColor: theme.cardBorder },
                ]}
              >
                <GlassFrostSheen theme={theme} />
                <GlassTopRim theme={theme} inset={20} />
                <Text style={[styles.sectionLabel, { color: theme.textMuted, marginLeft: 0 }]}>
                  WEEKLY FOCUS
                </Text>
                <WeeklyFocusChart sessions={focusSessions} theme={theme} />
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      )}
    </View>
  );
}

function LabeledNumberInput({ label, value, onChangeText, theme, sunkenBg }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.inputLabel, { color: theme.textMuted }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType="number-pad"
        maxLength={3}
        style={[
          styles.customInput,
          { backgroundColor: sunkenBg, color: theme.text, borderColor: theme.cardBorder },
        ]}
      />
    </View>
  );
}

function StatItem({ label, value, subtitle, color, theme }) {
  return (
    <View style={styles.statItem}>
      <View style={[styles.statAccentDot, { backgroundColor: color }]} />
      <Text style={[styles.statItemValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.statItemLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[styles.statItemSub, { color: theme.textMuted }]}>{subtitle}</Text>
    </View>
  );
}

function StatCard({ title, value, subtitle, icon, color, theme, glassBg }) {
  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: glassBg, borderColor: `${color}38` },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[`${color}${theme.isDark ? '1E' : '12'}`, 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <GlassTopRim theme={theme} inset={14} opacity={0.85} />
      <View style={styles.statCardTop}>
        <Text style={[styles.statCardTitle, { color: theme.textMuted }]}>{title}</Text>
        <View
          style={[
            styles.statCardIconWell,
            { backgroundColor: `${color}20`, borderColor: `${color}42` },
          ]}
        >
          <Ionicons name={icon} size={13} color={color} />
        </View>
      </View>
      <Text style={[styles.statCardValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.statCardSub, { color: theme.textMuted }]}>{subtitle}</Text>
    </View>
  );
}

function WeeklyFocusChart({ sessions, theme }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIdx = (today.getDay() + 6) % 7; // Mon=0 ... Sun=6

  const monday = new Date(today);
  monday.setDate(today.getDate() - todayIdx);

  const weekData = days.map((day, i) => {
    const start = new Date(monday);
    start.setDate(monday.getDate() + i);
    const end = new Date(start);
    end.setDate(start.getDate() + 1);

    const totalMinutes = sessions
      .filter(
        (s) =>
          s.completedAt >= start.getTime() &&
          s.completedAt < end.getTime() &&
          s.type === 'work'
      )
      .reduce((sum, s) => sum + s.duration, 0);

    return { day, minutes: totalMinutes, isToday: i === todayIdx };
  });

  const maxMinutes = Math.max(1, ...weekData.map((d) => d.minutes));
  const chartHeight = 110;

  return (
    <View style={styles.weeklyChart}>
      <View style={styles.chartBars}>
        {weekData.map((d) => {
          const height = Math.max(5, (d.minutes / maxMinutes) * chartHeight);
          const hasData = d.minutes > 0;
          return (
            <View key={d.day} style={styles.barWrapper}>
              {hasData && (
                <Text style={[styles.barValue, { color: d.isToday ? theme.accent : theme.textMuted }]}>
                  {d.minutes >= 60 ? `${Math.round((d.minutes / 60) * 10) / 10}h` : `${d.minutes}m`}
                </Text>
              )}
              <View
                style={[
                  styles.chartBar,
                  {
                    height,
                    overflow: 'hidden',
                    backgroundColor: !hasData
                      ? theme.cardBorder
                      : d.isToday
                      ? theme.accent
                      : `${theme.accent}78`,
                  },
                ]}
              >
                {d.isToday && hasData && (
                  <LinearGradient
                    colors={[theme.accentGradEnd || theme.accent, theme.accent]}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.barLabel,
                  {
                    color: d.isToday ? theme.text : theme.textMuted,
                    fontFamily: d.isToday ? 'Ubuntu_500Medium' : 'Ubuntu_400Regular',
                  },
                ]}
              >
                {d.day}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topAura: { position: 'absolute', top: 0, left: 0, right: 0, height: 280 },
  cornerAura: { position: 'absolute', top: 0, right: 0, width: 220, height: 200 },
  specularRim: { position: 'absolute', top: 0, height: 1, zIndex: 2 },
  content: { paddingHorizontal: 18, gap: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  headerBtns: {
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
  addBtn: {
    width: 39,
    height: 39,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.42,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  presetRow: {
    gap: 8,
    paddingRight: 4,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  presetDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  presetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  presetDetail: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  heroCard: {
    borderRadius: 30,
    borderWidth: 1,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  auraOrbTopRight: {
    position: 'absolute',
    top: -60,
    right: -48,
    width: 162,
    height: 162,
    borderRadius: 81,
  },
  auraOrbBottomLeft: {
    position: 'absolute',
    bottom: -64,
    left: -52,
    width: 158,
    height: 158,
    borderRadius: 79,
  },
  phaseCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  phaseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  phaseLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    letterSpacing: 0.25,
  },
  sessionCount: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
    opacity: 0.85,
  },
  cycleDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    marginBottom: 18,
  },
  cycleDot: {
    height: 7,
    borderRadius: 4,
  },
  ringHalo: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    gap: 6,
  },
  ringDigits: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 48,
    letterSpacing: -1.6,
    fontVariant: ['tabular-nums'],
  },
  ringStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ringStatus: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 0.9,
  },
  ringActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 24,
  },
  circleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 34,
    height: 52,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    shadowOpacity: 0.46,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 8,
  },
  mainPlayText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  quickStats: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 15,
    overflow: 'hidden',
    position: 'relative',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statAccentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginBottom: 2,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
  },
  statItemValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  statItemLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  statItemSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    opacity: 0.72,
  },
  listSection: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1,
    marginLeft: 6,
    opacity: 0.72,
  },
  listCard: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  sessionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionType: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
  },
  sessionTime: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.75,
  },
  sessionDurationPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sessionDuration: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  emptyState: {
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 5,
    overflow: 'hidden',
    position: 'relative',
  },
  emptyIconWell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.76,
    textAlign: 'center',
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
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  statsSheet: {
    height: '76%',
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
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  customInputs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  inputGroup: {
    flex: 1,
    minWidth: '46%',
    gap: 5,
  },
  inputLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginLeft: 2,
  },
  customInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  createBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
    overflow: 'hidden',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  createBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  completeSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  completeHeader: {
    alignItems: 'center',
    marginBottom: 22,
    gap: 8,
  },
  completeIconWell: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  completeTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 19,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  completeSubtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  completeActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  dismissBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
    borderWidth: 1,
  },
  dismissBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  statsScroll: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: '46%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  statCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statCardIconWell: {
    width: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statCardValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  statCardTitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  statCardSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.72,
  },
  chartCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  weeklyChart: {
    paddingTop: 6,
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 142,
    paddingHorizontal: 4,
  },
  barWrapper: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  chartBar: {
    width: 20,
    borderRadius: 8,
  },
  barLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  barValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
});
