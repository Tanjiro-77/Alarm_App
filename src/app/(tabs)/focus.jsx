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

const PHASE_LABELS = {
  work: 'Focus Time',
  break: 'Short Break',
  longBreak: 'Long Break',
};

const formatHours = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

export default function FocusTabScreen() {
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const { settings, theme, haptic } = useAlarmStore();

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
  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;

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
    scheduleTimerNotification(FOCUS_TIMER_ID, PHASE_LABELS[phase], timeRemaining);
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
      scheduleTimerNotification(FOCUS_TIMER_ID, PHASE_LABELS[phase], timeRemaining);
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

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[`${activeColor}20`, `${activeColor}06`, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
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
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>Focus</Text>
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
              accessibilityLabel="Focus statistics"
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
                setCustomModalOpen(true);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Create custom preset"
              style={({ pressed }) => [
                styles.addBtn,
                {
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.22)',
                  backgroundColor: theme.accent,
                  shadowColor: theme.accent,
                  shadowOpacity: 0.42,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 5,
                  opacity: pressed ? 0.84 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="add" size={19} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Preset Pills */}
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
                    overflow: 'hidden',
                    backgroundColor: active ? preset.color : theme.card,
                    borderColor: active ? 'rgba(255,255,255,0.22)' : theme.cardBorder,
                    shadowColor: active ? preset.color : 'transparent',
                    shadowOpacity: active ? 0.36 : 0,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: active ? 5 : 0,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                {active && (
                  <LinearGradient
                    colors={[preset.color, theme.accentGradEnd || preset.color]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}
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

        {/* Focus Ring Hero Card */}
        <View
          style={[
            styles.ringSection,
            {
              backgroundColor: theme.card,
              borderColor: `${activeColor}38`,
              borderWidth: 1,
              borderRadius: 26,
              paddingVertical: 24,
              paddingHorizontal: 16,
              overflow: 'hidden',
              position: 'relative',
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${activeColor}28`, `${theme.accentGradEnd || activeColor}10`, 'transparent']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.9 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}36`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1 }}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -54,
              right: -46,
              width: 150,
              height: 150,
              borderRadius: 75,
              backgroundColor: activeColor,
              opacity: 0.15,
            }}
          />
          <View style={styles.phaseIndicator}>
            <View style={[styles.phaseDot, { backgroundColor: activeColor }]} />
            <Text style={[styles.phaseLabel, { color: activeColor }]}>
              {PHASE_LABELS[phase]}
            </Text>
            <Text style={[styles.sessionCount, { color: theme.textMuted }]}>
              • {currentCycleIndex}/{currentPreset.sessions}
            </Text>
          </View>

          {/* Session Cycle Dots */}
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
                        ? `${activeColor}55`
                        : theme.cardBorder,
                      width: current ? 18 : 7,
                    },
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.ringWrap}>
            <PrecisionRing
              size={size}
              strokeWidth={stroke}
              progress={progress}
              color={activeColor}
              secondaryColor={phase === 'work' ? theme.accentGradEnd || theme.secondary : '#38BDF8'}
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
                <Text style={[styles.ringStatus, { color: activeColor }]}>
                  {isRunning ? 'IN FOCUS' : 'PAUSED'}
                </Text>
              </View>
            </PrecisionRing>
          </View>

          <View style={styles.ringActions}>
            <Pressable
              onPress={() => resetTimer()}
              hitSlop={8}
              testID="focus-reset-button"
              accessibilityRole="button"
              accessibilityLabel="Reset timer"
              style={({ pressed }) => [
                styles.circleBtn,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
              <Ionicons name="refresh" size={18} color={theme.textSecondary} />
            </Pressable>

            <Pressable
              onPress={toggleTimer}
              testID="focus-toggle-button"
              accessibilityRole="button"
              accessibilityLabel={isRunning ? 'Pause focus timer' : 'Start focus timer'}
              style={({ pressed }) => [
                styles.mainPlayBtn,
                {
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.22)',
                  backgroundColor: isRunning ? theme.danger : activeColor,
                  shadowColor: isRunning ? theme.danger : activeColor,
                  shadowOpacity: 0.5,
                  shadowRadius: 16,
                  shadowOffset: { width: 0, height: 7 },
                  elevation: 8,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={
                  isRunning
                    ? [theme.danger, '#D94F64']
                    : [activeColor, theme.accentGradEnd || activeColor]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name={isRunning ? 'pause' : 'play'} size={18} color="#FFFFFF" />
              <Text style={styles.mainPlayText}>
                {isRunning ? 'Pause' : 'Start'}
              </Text>
            </Pressable>

            <Pressable
              onPress={skipPhase}
              hitSlop={8}
              testID="focus-skip-button"
              accessibilityRole="button"
              accessibilityLabel="Skip phase"
              style={({ pressed }) => [
                styles.circleBtn,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
              <Ionicons name="play-skip-forward-outline" size={18} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* 3-Column Stats Strip */}
        <View
          style={[
            styles.quickStats,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
              borderWidth: 1,
              borderRadius: 24,
              overflow: 'hidden',
              position: 'relative',
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}18`, 'transparent', `${theme.success}14`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}2E`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1 }}
          />
          <StatItem
            label="Today"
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
              RECENT SESSIONS
            </Text>
            <View
              style={[
                styles.listCard,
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
                colors={['transparent', `${theme.text}2C`, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1, zIndex: 2 }}
              />
              {focusSessions.slice(0, 5).map((session, idx, arr) => (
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
                      styles.sessionTypeDot,
                      {
                        backgroundColor:
                          session.type === 'work' ? theme.accent : theme.success,
                      },
                    ]}
                  />
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={[styles.sessionType, { color: theme.text }]} numberOfLines={1}>
                      {session.type === 'work' ? 'Focus' : 'Break'} • {session.preset}
                    </Text>
                    <Text style={[styles.sessionTime, { color: theme.textMuted }]}>
                      {new Date(session.completedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      · {new Date(session.completedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text style={[styles.sessionDuration, { color: theme.textSecondary }]}>
                    {session.duration}m
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons
              name="timer-outline"
              size={26}
              color={theme.textMuted}
              style={{ opacity: 0.45 }}
            />
            <Text style={[styles.emptyTitle, { color: theme.textSecondary }]}>
              No focus sessions yet
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
              Start a session to track your deep work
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
                backgroundColor: theme.bgSecondary,
                borderColor: theme.cardBorder,
                paddingBottom: sheetBottomPad,
              },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            <View style={styles.completeHeader}>
              <Ionicons
                name={
                  completedTimer?.phase === 'work'
                    ? 'checkmark-circle-outline'
                    : 'cafe-outline'
                }
                size={34}
                color={completedTimer?.phase === 'work' ? theme.success : theme.secondary}
              />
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
                    backgroundColor: 'transparent',
                    borderColor: theme.cardBorder,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}
              >
                <Text style={[styles.dismissBtnText, { color: theme.textSecondary }]}>
                  Dismiss
                </Text>
              </Pressable>
              <Pressable
                onPress={handleContinueNextPhase}
                style={({ pressed }) => [
                  styles.dismissBtn,
                  {
                    backgroundColor: activeColor,
                    borderColor: activeColor,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={styles.dismissBtnText}>
                  Start {PHASE_LABELS[phase]}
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
                  backgroundColor: theme.bgSecondary,
                  borderColor: theme.cardBorder,
                  paddingBottom: sheetBottomPad,
                },
              ]}
            >
              <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Custom Pomodoro</Text>

              <View style={styles.customInputs}>
                <LabeledNumberInput
                  label="Work (min)"
                  value={customWork}
                  onChangeText={setCustomWork}
                  theme={theme}
                />
                <LabeledNumberInput
                  label="Short Break (min)"
                  value={customBreak}
                  onChangeText={setCustomBreak}
                  theme={theme}
                />
                <LabeledNumberInput
                  label="Long Break (min)"
                  value={customLongBreak}
                  onChangeText={setCustomLongBreak}
                  theme={theme}
                />
                <LabeledNumberInput
                  label="Sessions / Cycle"
                  value={customSessions}
                  onChangeText={setCustomSessions}
                  theme={theme}
                />
              </View>

              <Pressable
                onPress={createCustom}
                style={({ pressed }) => [
                  styles.createBtn,
                  { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text style={styles.createBtnText}>Apply Preset</Text>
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
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Focus Statistics</Text>
              <Pressable
                onPress={() => setShowStats(false)}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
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
                  subtitle={`${stats.totalSessions} sessions`}
                  icon="timer-outline"
                  color={theme.accent}
                  theme={theme}
                />
                <StatCard
                  title="This Week"
                  value={formatHours(stats.thisWeekTime)}
                  subtitle={`${stats.thisWeekSessions} sessions`}
                  icon="calendar-outline"
                  color={theme.secondary}
                  theme={theme}
                />
                <StatCard
                  title="Today"
                  value={formatHours(stats.todayTime)}
                  subtitle={`${stats.todaySessions} sessions`}
                  icon="sunny-outline"
                  color={theme.success}
                  theme={theme}
                />
                <StatCard
                  title="Avg Session"
                  value={`${stats.avgSessionLength}m`}
                  subtitle="Per session"
                  icon="analytics-outline"
                  color={theme.accent}
                  theme={theme}
                />
              </View>

              <View
                style={[
                  styles.chartCard,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}
              >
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

function LabeledNumberInput({ label, value, onChangeText, theme }) {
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
          { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
        ]}
      />
    </View>
  );
}

function StatItem({ label, value, subtitle, color, theme }) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statItemValue, { color }]}>{value}</Text>
      <Text style={[styles.statItemLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[styles.statItemSub, { color: theme.textMuted }]}>{subtitle}</Text>
    </View>
  );
}

function StatCard({ title, value, subtitle, icon, color, theme }) {
  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}
    >
      <View style={styles.statCardTop}>
        <Text style={[styles.statCardTitle, { color: theme.textMuted }]}>{title}</Text>
        <Ionicons name={icon} size={15} color={color} style={{ opacity: 0.85 }} />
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
          const height = Math.max(4, (d.minutes / maxMinutes) * chartHeight);
          return (
            <View key={d.day} style={styles.barWrapper}>
              {d.minutes > 0 && (
                <Text style={[styles.barValue, { color: theme.textMuted }]}>
                  {d.minutes >= 60 ? `${Math.round((d.minutes / 60) * 10) / 10}h` : `${d.minutes}m`}
                </Text>
              )}
              <View
                style={[
                  styles.chartBar,
                  {
                    height,
                    backgroundColor: d.isToday
                      ? theme.accent
                      : d.minutes > 0
                      ? `${theme.accent}70`
                      : theme.cardBorder,
                  },
                ]}
              />
              <Text
                style={[
                  styles.barLabel,
                  { color: d.isToday ? theme.text : theme.textMuted },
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
  content: { paddingHorizontal: 18, gap: 20 },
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
    opacity: 0.75,
  },
  headerBtns: {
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
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetRow: {
    gap: 8,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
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
  ringSection: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  phaseIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  phaseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  phaseLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  sessionCount: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    opacity: 0.75,
  },
  cycleDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    marginBottom: 18,
  },
  cycleDot: {
    height: 7,
    borderRadius: 4,
  },
  ringWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringDigits: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 48,
    letterSpacing: -1.6,
    fontVariant: ['tabular-nums'],
  },
  ringStatus: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 4,
    opacity: 0.85,
    letterSpacing: 0.3,
  },
  ringActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 26,
  },
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 30,
    height: 48,
    borderRadius: 999,
  },
  mainPlayText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  quickStats: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  statItemValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  statItemLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  statItemSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    opacity: 0.65,
  },
  listSection: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    marginLeft: 4,
    opacity: 0.7,
  },
  listCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  sessionTypeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sessionType: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  sessionTime: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.75,
  },
  sessionDuration: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  emptyState: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    marginTop: 4,
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.75,
    textAlign: 'center',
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
    opacity: 0.6,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 14,
  },
  statsSheet: {
    height: '76%',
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
    fontSize: 11,
    marginLeft: 2,
  },
  customInput: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  createBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  createBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  completeSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
    alignItems: 'center',
  },
  completeHeader: {
    alignItems: 'center',
    marginBottom: 22,
    gap: 6,
  },
  completeTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginTop: 4,
    textAlign: 'center',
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
    borderWidth: StyleSheet.hairlineWidth,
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
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 15,
    gap: 4,
  },
  statCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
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
    opacity: 0.7,
  },
  chartCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 12,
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
    width: 18,
    borderRadius: 6,
  },
  barLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  barValue: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
});