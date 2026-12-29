import React, { useState, useEffect } from 'react';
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
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import { formatTimeParts, formatTimerRemaining } from '../../utils/time';
import { audioEngine } from '../../services/audioEngine';
import PrecisionRing from '../../components/PrecisionRing';

const PRESETS = [
  { label: '1m', secs: 60 },
  { label: '3m', secs: 180 },
  { label: '5m', secs: 300 },
  { label: '10m', secs: 600 },
  { label: '15m', secs: 900 },
  { label: '25m', secs: 1500 },
  { label: '45m', secs: 2700 },
  { label: '60m', secs: 3600 },
];

export default function TimerTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const { t } = useTranslation();
  const {
    timers,
    settings,
    theme,
    haptic,
    addTimer,
    toggleTimer,
    resetTimer,
    addMinuteToTimer,
    deleteTimer,
  } = useAlarmStore();

  const [selectedId, setSelectedId] = useState(timers[0]?.id || null);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customMins, setCustomMins] = useState('15');
  const [customLabel, setCustomLabel] = useState('');
  const [completedTimer, setCompletedTimer] = useState(null);

  const isDark = theme.isDark !== false;
  const specularPeak = isDark ? 'rgba(255,255,255,0.46)' : 'rgba(255,255,255,0.98)';
  const specularSoft = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.90)';
  const innerRefraction = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.88)';
  const glassSheenTop = isDark ? 'rgba(255,255,255,0.085)' : 'rgba(255,255,255,0.85)';
  const glassSheenMid = isDark ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.28)';
  const glassPillBg = isDark ? 'rgba(255,255,255,0.065)' : 'rgba(255,255,255,0.78)';
  const glassBorder = theme.rim || theme.cardBorder;
  const primaryGlowEnd = theme.accentGradEnd || theme.accent;

  const activeTimer = timers.find((t) => t.id === selectedId) || timers[0] || null;
  const isCompleted = Boolean(activeTimer?.completed);
  const isRunning = Boolean(activeTimer?.running);
  const stateColor = isCompleted ? theme.success : isRunning ? theme.accent : theme.textMuted;

  const size = ui.ringSize;
  const stroke = ui.ringStroke;
  const progress =
    activeTimer && activeTimer.totalSeconds > 0
      ? Math.max(0, Math.min(1, activeTimer.remainingSeconds / activeTimer.totalSeconds))
      : 0;
  const endsAtLabel = (() => {
    if (!activeTimer?.running || !activeTimer?.endAt) return null;
    const d = new Date(activeTimer.endAt);
    const p = formatTimeParts(d.getHours(), d.getMinutes(), settings.use24Hour);
    return `Ends ${p.time}${p.period ? ` ${p.period}` : ''}`;
  })();
  const dockHeight = Math.max(insets.bottom, 10) + ui.dockHeight;

  // Watch for timer completion in the timers array (set by AlarmContext)
  useEffect(() => {
    const justCompleted = timers.find(
      (t) => t.completed && t.id === activeTimer?.id
    );
    if (justCompleted && !completedTimer) {
      setCompletedTimer(justCompleted);
    }
  }, [timers, activeTimer?.id, completedTimer]);

  // Play sound when completedTimer is set (foreground only - background handled by AlarmContext)
  useEffect(() => {
    if (completedTimer) {
      audioEngine.startAlarmSound({
        soundId: settings.defaultSound || 'morning_clock',
        volume: 0.85,
        crescendo: false,
        vibrate: true,
        vibrationPattern: 'pulse',
        loop: true,
      });
    }
    return () => {
      if (completedTimer) {
        audioEngine.stopAlarmSound();
      }
    };
  }, [completedTimer, settings.defaultSound]);

  const dismissCompletedTimer = async () => {
    await audioEngine.stopAlarmSound();
    await resetTimer(completedTimer.id);
    setCompletedTimer(null);
  };

  const createCustom = async () => {
    const mins = Math.max(1, Math.min(360, parseInt(customMins, 10) || 5));
    await addTimer(customLabel.trim() || `${mins}m Timer`, mins * 60);
    setCustomLabel('');
    setCustomModalOpen(false);
  };

  const statusLabel = activeTimer
    ? isCompleted
      ? t('timer.finished')
      : isRunning
      ? endsAtLabel || 'Running'
      : 'Paused'
    : t('timer.presets');

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Lightweight atmospheric glass wash */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          `${isCompleted ? theme.success : theme.accent}${isDark ? '24' : '14'}`,
          `${primaryGlowEnd}${isDark ? '0E' : '08'}`,
          'transparent',
        ]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={styles.ambientTop}
      />
      <View
        pointerEvents="none"
        style={[
          styles.ambientOrb,
          {
            backgroundColor: isCompleted ? theme.success : theme.accent,
            opacity: isDark ? 0.09 : 0.06,
          },
        ]}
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
        {/* Liquid Glass Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>
              {t('timer.title')}
            </Text>
            <Text style={[styles.headerSub, { color: isRunning ? theme.accent : theme.textMuted }]}>
              {timers.length > 0
                ? `${timers.filter((t) => t.running).length} active · ${timers.length} saved`
                : 'Precision countdown'}
            </Text>
          </View>
          <View style={styles.headerBtns}>
            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/(tabs)/stopwatch');
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Open stopwatch"
              style={({ pressed }) => [
                styles.iconGlassBtn,
                {
                  backgroundColor: glassPillBg,
                  borderColor: glassBorder,
                  opacity: pressed ? 0.6 : 1,
                  transform: [{ scale: pressed ? 0.95 : 1 }],
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[glassSheenTop, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="stopwatch-outline" size={18} color={theme.textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => audioEngine.stopAlarmSound()}
              hitSlop={8}
              style={({ pressed }) => [
                styles.iconGlassBtn,
                {
                  backgroundColor: glassPillBg,
                  borderColor: glassBorder,
                  opacity: pressed ? 0.6 : 1,
                  transform: [{ scale: pressed ? 0.95 : 1 }],
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[glassSheenTop, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="volume-mute-outline" size={18} color={theme.textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => {
                haptic('light');
                setCustomModalOpen(true);
              }}
              hitSlop={8}
              style={({ pressed }) => [
                styles.addBtn,
                {
                  backgroundColor: theme.accent,
                  borderColor: 'rgba(255,255,255,0.3)',
                  shadowColor: theme.accent,
                  opacity: pressed ? 0.84 : 1,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, primaryGlowEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0.38)', 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.55 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Hero Liquid Glass Countdown Card */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: theme.card,
              borderColor: isCompleted
                ? `${theme.success}58`
                : isRunning
                ? `${theme.accent}56`
                : glassBorder,
              shadowColor: isCompleted ? theme.success : isRunning ? theme.accent : '#000000',
              shadowOpacity: isDark ? (isRunning || isCompleted ? 0.24 : 0.32) : 0.09,
              shadowRadius: isRunning || isCompleted ? 24 : 18,
              shadowOffset: { width: 0, height: 12 },
              elevation: 8,
            },
          ]}
        >
          {/* Multi-layer liquid sheen */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              `${isCompleted ? theme.success : theme.accent}${isDark ? '26' : '12'}`,
              `${primaryGlowEnd}${isDark ? '0E' : '06'}`,
              'transparent',
            ]}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 0.95 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[glassSheenTop, glassSheenMid, 'transparent']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 0.65 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Inner refraction hairline */}
          <View
            pointerEvents="none"
            style={[styles.innerFrame28, { borderColor: innerRefraction }]}
          />
          {/* Specular top-rim glass highlight */}
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', specularPeak, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.topSpecular}
          />

          {/* Soft ambient glow corner */}
          <View
            pointerEvents="none"
            style={[
              styles.heroGlowOrb,
              {
                backgroundColor: isCompleted ? theme.success : theme.accent,
                opacity: isDark ? (isRunning ? 0.18 : 0.11) : 0.08,
              },
            ]}
          />

          {/* Frosted active timer label pill */}
          {activeTimer && (
            <View
              style={[
                styles.labelPill,
                {
                  backgroundColor: glassPillBg,
                  borderColor: isRunning ? `${theme.accent}42` : glassBorder,
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: stateColor },
                ]}
              />
              <Text
                style={[styles.activeLabel, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                {activeTimer.label}
              </Text>
            </View>
          )}

          {/* Ring wrapped in subtle frosted glass bezel */}
          <View style={styles.ringWrap}>
            <PrecisionRing
              size={size}
              strokeWidth={stroke}
              progress={progress}
              color={isCompleted ? theme.success : theme.accent}
              secondaryColor={isCompleted ? theme.success : primaryGlowEnd}
              trackColor={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)'}
              tickColor={theme.textMuted}
              majorTickColor={theme.textSecondary}
              active={isRunning}
              gradientId="timerRingGrad"
            >
              <View style={styles.ringCenter}>
                <Text
                  style={[
                    styles.ringDigits,
                    { color: activeTimer ? theme.text : theme.textMuted, fontSize: ui.ringDigits },
                  ]}
                >
                  {activeTimer ? formatTimerRemaining(activeTimer.remainingSeconds) : '00:00'}
                </Text>

                {/* Frosted status capsule */}
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: isCompleted
                        ? `${theme.success}1F`
                        : isRunning
                        ? `${theme.accent}1E`
                        : glassPillBg,
                      borderColor: isCompleted
                        ? `${theme.success}48`
                        : isRunning
                        ? `${theme.accent}46`
                        : glassBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.ringStatus,
                      {
                        color: isCompleted
                          ? theme.success
                          : activeTimer
                          ? isRunning
                            ? theme.accent
                            : theme.textSecondary
                          : theme.textMuted,
                      },
                    ]}
                  >
                    {statusLabel}
                  </Text>
                </View>

                {activeTimer && activeTimer.totalSeconds > 0 && (
                  <Text style={[styles.pctText, { color: theme.textMuted }]}>
                    {Math.round(progress * 100)}% left
                  </Text>
                )}
              </View>
            </PrecisionRing>
          </View>

          {/* Liquid Glass Controls */}
          {activeTimer && (
            <View style={styles.ringActions}>
              <Pressable
                onPress={() => resetTimer(activeTimer.id)}
                testID="timer-reset-button"
                accessibilityRole="button"
                accessibilityLabel={t('timer.reset')}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.glassControlBtn,
                  {
                    backgroundColor: glassPillBg,
                    borderColor: glassBorder,
                    opacity: pressed ? 0.62 : 1,
                    transform: [{ scale: pressed ? 0.94 : 1 }],
                  },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={[glassSheenTop, 'transparent']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 0.6 }}
                  style={StyleSheet.absoluteFill}
                />
                <Ionicons name="refresh" size={18} color={theme.textSecondary} />
              </Pressable>

              <Pressable
                onPress={() => toggleTimer(activeTimer.id)}
                testID="timer-toggle-button"
                accessibilityRole="button"
                accessibilityLabel={activeTimer.running ? t('timer.pause') : t('timer.start')}
                style={({ pressed }) => [
                  styles.mainPlayBtn,
                  {
                    backgroundColor: isRunning ? theme.danger : theme.accent,
                    borderColor: 'rgba(255,255,255,0.28)',
                    shadowColor: isRunning ? theme.danger : theme.accent,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                    opacity: pressed ? 0.92 : 1,
                  },
                ]}
              >
                <LinearGradient
                  colors={
                    isRunning
                      ? [theme.danger, '#D94F64']
                      : [theme.accent, primaryGlowEnd]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.34)', 'transparent']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 0.55 }}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  pointerEvents="none"
                  colors={['transparent', 'rgba(255,255,255,0.6)', 'transparent']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.pillTopSpecular}
                />
                <Ionicons
                  name={isRunning ? 'pause' : 'play'}
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.mainPlayText}>
                  {isRunning ? t('timer.pause') : t('timer.start')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => addMinuteToTimer(activeTimer.id)}
                accessibilityRole="button"
                accessibilityLabel={t('timer.addMin')}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.glassControlBtn,
                  styles.plusOnePillBtn,
                  {
                    backgroundColor: glassPillBg,
                    borderColor: glassBorder,
                    opacity: pressed ? 0.62 : 1,
                    transform: [{ scale: pressed ? 0.94 : 1 }],
                  },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={[glassSheenTop, 'transparent']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 0.6 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text
                  style={[styles.plusOneText, { color: theme.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {t('timer.addMin')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => addMinuteToTimer(activeTimer.id, 5)}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.glassControlBtn,
                  {
                    backgroundColor: `${theme.accent}${isDark ? '20' : '14'}`,
                    borderColor: `${theme.accent}52`,
                    opacity: pressed ? 0.62 : 1,
                    transform: [{ scale: pressed ? 0.94 : 1 }],
                  },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.18)', 'transparent']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 0.6 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={[styles.plusOneText, { color: theme.accent }]}>+5m</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Quick Preset Frosted Glass Chips */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
            {t('timer.presets').toUpperCase()}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetRow}
          >
            {PRESETS.map((p) => {
              const matchesActive = activeTimer && activeTimer.totalSeconds === p.secs;
              return (
                <Pressable
                  key={p.label}
                  onPress={() => addTimer(`${p.label} Timer`, p.secs)}
                  testID={`timer-preset-${p.label}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Start ${p.label} timer`}
                  style={({ pressed }) => [
                    styles.presetChip,
                    {
                      backgroundColor: matchesActive ? `${theme.accent}22` : theme.card,
                      borderColor: matchesActive ? `${theme.accent}58` : glassBorder,
                      opacity: pressed ? 0.65 : 1,
                      transform: [{ scale: pressed ? 0.95 : 1 }],
                    },
                  ]}
                >
                  <LinearGradient
                    pointerEvents="none"
                    colors={[glassSheenTop, 'transparent']}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 0.7 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <LinearGradient
                    pointerEvents="none"
                    colors={['transparent', specularSoft, 'transparent']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.chipTopSpecular}
                  />
                  <Text
                    style={[
                      styles.presetText,
                      { color: matchesActive ? theme.accent : theme.textSecondary },
                    ]}
                  >
                    + {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Saved Timers Liquid Glass Card */}
        {timers.length > 0 && (
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
              {`${t('timer.savedTimers').toUpperCase()} (${timers.length})`}
            </Text>
            <View
              style={[
                styles.listCard,
                {
                  backgroundColor: theme.card,
                  borderColor: glassBorder,
                  shadowColor: '#000000',
                  shadowOpacity: isDark ? 0.25 : 0.06,
                  shadowRadius: 16,
                  shadowOffset: { width: 0, height: 8 },
                  elevation: 5,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[glassSheenTop, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.3 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', specularSoft, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.cardTopSpecular}
              />
              {timers.map((t, idx) => {
                const isSelected = activeTimer?.id === t.id;
                const isLast = idx === timers.length - 1;
                const rowProgress =
                  t.totalSeconds > 0
                    ? Math.max(0, Math.min(1, t.remainingSeconds / t.totalSeconds))
                    : 0;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      haptic('light');
                      setSelectedId(t.id);
                    }}
                    style={({ pressed }) => [
                      styles.timerRow,
                      isSelected && {
                        backgroundColor: `${theme.accent}${isDark ? '18' : '0E'}`,
                      },
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.cardBorder,
                      },
                      { opacity: pressed ? 0.72 : 1 },
                    ]}
                  >
                    {isSelected && (
                      <LinearGradient
                        colors={[theme.accent, primaryGlowEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 0, y: 1 }}
                        style={styles.activeRail}
                      />
                    )}
                    <View style={styles.timerRowBody}>
                      <View style={styles.timerRowTop}>
                        <Text
                          style={[
                            styles.timerName,
                            { color: isSelected ? theme.accent : theme.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {t.label}
                        </Text>
                        {t.running && (
                          <View
                            style={[
                              styles.liveMiniPill,
                              {
                                backgroundColor: `${theme.accent}20`,
                                borderColor: `${theme.accent}42`,
                              },
                            ]}
                          >
                            <View style={[styles.liveMiniDot, { backgroundColor: theme.accent }]} />
                            <Text style={[styles.liveMiniText, { color: theme.accent }]}>Live</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.timerRemain, { color: theme.text }]}>
                        {formatTimerRemaining(t.remainingSeconds)}
                      </Text>
                      <View
                        style={[
                          styles.rowProgressTrack,
                          {
                            backgroundColor: isDark
                              ? 'rgba(255,255,255,0.08)'
                              : 'rgba(15,23,42,0.07)',
                          },
                        ]}
                      >
                        <LinearGradient
                          colors={
                            t.completed
                              ? [theme.success, theme.success]
                              : [theme.accent, primaryGlowEnd]
                          }
                          start={{ x: 0, y: 0.5 }}
                          end={{ x: 1, y: 0.5 }}
                          style={[
                            styles.rowProgressFill,
                            { width: `${Math.round(rowProgress * 100)}%` },
                          ]}
                        />
                      </View>
                    </View>

                    <View style={styles.timerRowBtns}>
                      <Pressable
                        onPress={() => toggleTimer(t.id)}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.smallGlassBtn,
                          {
                            backgroundColor: t.running ? `${theme.accent}1E` : glassPillBg,
                            borderColor: t.running ? `${theme.accent}48` : glassBorder,
                            opacity: pressed ? 0.55 : 1,
                          },
                        ]}
                      >
                        <Ionicons
                          name={t.running ? 'pause' : 'play'}
                          size={15}
                          color={t.running ? theme.accent : theme.textSecondary}
                        />
                      </Pressable>
                      <Pressable
                        onPress={() => deleteTimer(t.id)}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.smallGlassBtn,
                          {
                            backgroundColor: `${theme.danger}14`,
                            borderColor: `${theme.danger}32`,
                            opacity: pressed ? 0.55 : 0.85,
                          },
                        ]}
                      >
                        <Ionicons name="trash-outline" size={15} color={theme.danger} />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Timer Completed Liquid Glass Modal */}
      {!!completedTimer && (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={dismissCompletedTimer}
        >
          <Pressable style={styles.backdrop} onPress={dismissCompletedTimer}>
            <Pressable
              onPress={() => {}}
              style={[
                styles.completeSheet,
                {
                  backgroundColor: theme.bgSecondary,
                  borderColor: glassBorder,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[`${theme.success}22`, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.7 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', specularPeak, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.sheetTopSpecular}
              />
              <View style={[styles.dragHandle, { backgroundColor: glassBorder }]} />
              <View style={styles.completeHeader}>
                <View
                  style={[
                    styles.completeIconOrb,
                    {
                      backgroundColor: `${theme.success}1F`,
                      borderColor: `${theme.success}4A`,
                    },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={32} color={theme.success} />
                </View>
                <Text style={[styles.completeTitle, { color: theme.text }]}>
                  {t('timer.finished')}
                </Text>
                <Text style={[styles.completeSubtitle, { color: theme.textMuted }]}>
                  {completedTimer?.label || 'Timer'} completed
                </Text>
              </View>
              <Pressable
                onPress={dismissCompletedTimer}
                style={({ pressed }) => [
                  styles.dismissBtn,
                  {
                    backgroundColor: theme.accent,
                    borderColor: 'rgba(255,255,255,0.28)',
                    shadowColor: theme.accent,
                    opacity: pressed ? 0.86 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                <LinearGradient
                  colors={[theme.accent, primaryGlowEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.3)', 'transparent']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 0.55 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.dismissBtnText}>{t('common.close')}</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}

      {/* Custom Timer Liquid Glass Modal Sheet */}
      {customModalOpen && (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setCustomModalOpen(false)}
        >
          <Pressable style={styles.backdrop} onPress={() => setCustomModalOpen(false)}>
            <Pressable
              onPress={() => {}}
              style={[
                styles.sheet,
                {
                  backgroundColor: theme.bgSecondary,
                  borderColor: glassBorder,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[glassSheenTop, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.4 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', specularPeak, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.sheetTopSpecular}
              />
              <View style={[styles.dragHandle, { backgroundColor: glassBorder }]} />
              <Text style={[styles.sheetTitle, { color: theme.text }]}>New Timer</Text>
              <View style={styles.customInputs}>
                <TextInput
                  value={customLabel}
                  onChangeText={setCustomLabel}
                  placeholder={t('timer.labelPlaceholder')}
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.labelInput,
                    {
                      backgroundColor: glassPillBg,
                      color: theme.text,
                      borderColor: glassBorder,
                    },
                  ]}
                />
                <TextInput
                  value={customMins}
                  onChangeText={setCustomMins}
                  keyboardType="number-pad"
                  placeholder="Min"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.minInput,
                    {
                      backgroundColor: glassPillBg,
                      color: theme.text,
                      borderColor: glassBorder,
                    },
                  ]}
                />
              </View>
              <Pressable
                onPress={createCustom}
                style={({ pressed }) => [
                  styles.createBtn,
                  {
                    backgroundColor: theme.accent,
                    borderColor: 'rgba(255,255,255,0.28)',
                    shadowColor: theme.accent,
                    opacity: pressed ? 0.86 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                <LinearGradient
                  colors={[theme.accent, primaryGlowEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.3)', 'transparent']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 0.55 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.createBtnText}>{t('common.save')}</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  ambientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 260,
  },
  ambientOrb: {
    position: 'absolute',
    top: -60,
    right: -50,
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  content: { paddingHorizontal: 18, gap: 18 },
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
    opacity: 0.85,
  },
  headerBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconGlassBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.44,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: 28,
    paddingVertical: 26,
    paddingHorizontal: 16,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  innerFrame28: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderRadius: 27,
    borderWidth: StyleSheet.hairlineWidth,
  },
  topSpecular: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  cardTopSpecular: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    zIndex: 2,
  },
  chipTopSpecular: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  pillTopSpecular: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1,
  },
  sheetTopSpecular: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1.2,
  },
  heroGlowOrb: {
    position: 'absolute',
    top: -58,
    left: -48,
    width: 170,
    height: 170,
    borderRadius: 85,
  },
  labelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 16,
    maxWidth: '82%',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  activeLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    letterSpacing: 0.25,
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
  statusPill: {
    paddingHorizontal: 11,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ringStatus: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  pctText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    opacity: 0.72,
    fontVariant: ['tabular-nums'],
  },
  ringActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 24,
  },
  glassControlBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  plusOnePillBtn: {
    width: undefined,
    minWidth: 46,
    paddingHorizontal: 10,
  },
  plusOneText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  mainPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 28,
    height: 48,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOpacity: 0.48,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 8,
  },
  mainPlayText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },
  sectionBlock: {
    gap: 9,
  },
  sectionEyebrow: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.9,
    opacity: 0.72,
    paddingHorizontal: 4,
  },
  presetRow: {
    gap: 8,
    paddingVertical: 1,
  },
  presetChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  presetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  listCard: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    position: 'relative',
    gap: 12,
  },
  activeRail: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 3.5,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  timerRowBody: {
    flex: 1,
    gap: 3,
  },
  timerRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timerName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    flexShrink: 1,
  },
  liveMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  liveMiniDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  liveMiniText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
    letterSpacing: 0.2,
  },
  timerRemain: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  rowProgressTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 4,
    maxWidth: 180,
  },
  rowProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  timerRowBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  smallGlassBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
    opacity: 0.7,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
    gap: 14,
    overflow: 'hidden',
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    letterSpacing: -0.3,
  },
  customInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  labelInput: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  minInput: {
    width: 82,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    textAlign: 'center',
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  createBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 2,
    overflow: 'hidden',
    shadowOpacity: 0.44,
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
    paddingBottom: 34,
    alignItems: 'center',
    overflow: 'hidden',
  },
  completeHeader: {
    alignItems: 'center',
    marginBottom: 22,
  },
  completeIconOrb: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 19,
    marginTop: 12,
    letterSpacing: -0.3,
  },
  completeSubtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 4,
  },
  dismissBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.44,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  dismissBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
});
