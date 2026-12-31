import React, { useEffect, useState } from 'react';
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
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import { formatTimeParts, formatTimerRemaining } from '../../utils/time';
import { audioEngine } from '../../services/audioEngine';
import {
  clearOngoingTimerNotification,
  showOngoingTimerNotification,
} from '../../services/ongoingTimerNotification';
import PrecisionRing from '../../components/PrecisionRing';
import {
  AppleLargeHeader,
  GlassButton,
  GlassIconButton,
  GlassPress,
  GlassSegmentedControl,
  GlassSeparator,
  GlassSheet,
  GlassStagger,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from '../../components/LiquidGlass';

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

const QUICK_CUSTOM_MINS = [5, 10, 15, 30, 45, 60];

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
  const accentEnd = theme.accentGradEnd || theme.accent;
  const onAccent = theme.textOnAccent || '#FFFFFF';
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';
  const ringTrack = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(60, 60, 67, 0.08)';

  const activeTimer = timers.find((item) => item.id === selectedId) || timers[0] || null;
  const isCompleted = Boolean(activeTimer?.completed);
  const isRunning = Boolean(activeTimer?.running);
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
    return `Ends at ${p.time}${p.period ? ` ${p.period}` : ''}`;
  })();

  useEffect(() => {
    const justCompleted = timers.find(
      (item) => item.completed && item.id === activeTimer?.id
    );
    if (justCompleted && !completedTimer) {
      setCompletedTimer(justCompleted);
    }
  }, [timers, activeTimer?.id, completedTimer]);

  useEffect(() => {
    if (completedTimer) {
      clearOngoingTimerNotification('timer');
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
      if (completedTimer) audioEngine.stopAlarmSound();
    };
  }, [completedTimer, settings.defaultSound]);

  useEffect(() => {
    if (activeTimer?.running && activeTimer?.endAt) {
      showOngoingTimerNotification({
        tag: 'timer',
        title: activeTimer.label || 'Timer Running',
        endAt: activeTimer.endAt,
      });
    } else {
      clearOngoingTimerNotification('timer');
    }
  }, [activeTimer?.running, activeTimer?.endAt, activeTimer?.label]);

  const dismissCompletedTimer = async () => {
    await audioEngine.stopAlarmSound();
    await resetTimer(completedTimer.id);
    setCompletedTimer(null);
  };

  const adjustCustomMins = (delta) => {
    haptic('light');
    const current = parseInt(customMins, 10) || 1;
    const next = Math.max(1, Math.min(360, current + delta));
    setCustomMins(String(next));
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
    : 'Pick a duration below';

  const parsedCustomMins = Math.max(1, Math.min(360, parseInt(customMins, 10) || 5));
  const modeOptions = [
    { key: 'timer', label: 'Timer', icon: 'hourglass-outline' },
    { key: 'stopwatch', label: 'Stopwatch', icon: 'stopwatch-outline' },
    { key: 'world', label: 'World', icon: 'globe-outline' },
  ];

  const floatingBottomPad = Math.max(insets.bottom, 12) + 104;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} />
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
          title={t('timer.title')}
          subtitle={
            timers.length > 0
              ? `${timers.filter((item) => item.running).length} running · ${timers.length} total`
              : 'Quick countdowns'
          }
          theme={theme}
          trailing={
            <>
              <GlassIconButton
                icon="volume-mute-outline"
                size={18}
                diameter={40}
                theme={theme}
                color={theme.text}
                onPress={() => {
                  haptic('light');
                  audioEngine.stopAlarmSound();
                }}
                accessibilityLabel="Mute sound"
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
                accessibilityLabel="New timer"
              />
            </>
          }
        />

        <GlassStagger index={0} style={{ gap: 6 }}>
          <GlassSegmentedControl
            options={modeOptions}
            value="timer"
            theme={theme}
            height={42}
            onChange={(key) => {
              haptic('light');
              if (key === 'stopwatch') router.push('/(tabs)/stopwatch');
              if (key === 'world') router.push('/(tabs)/world');
            }}
          />
          <Text
            style={{
              fontFamily: 'Ubuntu_500Medium',
              fontSize: 11.5,
              color: theme.textMuted,
              textAlign: 'center',
            }}
          >
            Hold the Timer tab below to switch modes
          </Text>
        </GlassStagger>

        {/* Hero Liquid Glass Timer Ring Stage */}
        <GlassStagger index={1}>
          <LiquidGlass
            tint={isDark ? theme.card : '#FFFFFF'}
            intensity="elevated"
            radius={32}
            accentColor={isCompleted ? theme.success : theme.accent}
            useBlur
          >
            <View style={styles.stageInner}>
              {activeTimer ? (
                <Text
                  style={[styles.activeLabel, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {activeTimer.label}
                </Text>
              ) : null}

              <View style={styles.ringWrap}>
                <PrecisionRing
                  size={size}
                  strokeWidth={stroke}
                  progress={progress}
                  color={isCompleted ? theme.success : theme.accent}
                  secondaryColor={isCompleted ? theme.success : accentEnd}
                  trackColor={ringTrack}
                  tickColor={theme.textMuted}
                  majorTickColor={theme.textSecondary}
                  active={isRunning}
                  gradientId="timerRingGrad"
                >
                  <View style={styles.ringCenter}>
                    <Text
                      style={[
                        styles.ringDigits,
                        {
                          color: activeTimer ? theme.text : theme.textMuted,
                          fontSize: ui.ringDigits,
                        },
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {activeTimer ? formatTimerRemaining(activeTimer.remainingSeconds) : '00:00'}
                    </Text>

                    <Text
                      style={[
                        styles.ringStatus,
                        {
                          color: isCompleted
                            ? theme.success
                            : isRunning
                              ? theme.accent
                              : theme.textMuted,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {statusLabel}
                    </Text>
                  </View>
                </PrecisionRing>
              </View>

              {activeTimer ? (
                <View style={styles.controlsRow}>
                  <GlassIconButton
                    icon="refresh"
                    size={21}
                    diameter={56}
                    theme={theme}
                    color={theme.text}
                    testID="timer-reset-button"
                    accessibilityLabel={t('timer.reset')}
                    onPress={() => resetTimer(activeTimer.id)}
                  />

                  <GlassPress
                    onPress={() => toggleTimer(activeTimer.id)}
                    testID="timer-toggle-button"
                    accessibilityLabel={activeTimer.running ? t('timer.pause') : t('timer.start')}
                    activeScale={0.92}
                    style={[
                      styles.playCircle,
                      {
                        shadowColor: isRunning ? theme.danger : theme.accent,
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={
                        isRunning
                          ? [theme.danger, '#FF6961']
                          : [theme.accent, accentEnd]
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
                      color={isRunning ? '#FFFFFF' : onAccent}
                      style={!isRunning ? { marginLeft: 3 } : undefined}
                    />
                  </GlassPress>

                  <GlassPress
                    onPress={() => addMinuteToTimer(activeTimer.id)}
                    accessibilityLabel={t('timer.addMin')}
                    activeScale={0.92}
                    style={[
                      styles.plusPillCircle,
                      {
                        backgroundColor: pillSurface,
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
                      },
                    ]}
                  >
                    <Text style={[styles.plusPillText, { color: theme.text }]}>+1m</Text>
                  </GlassPress>
                </View>
              ) : (
                <GlassButton
                  label="Custom Timer"
                  icon="add"
                  theme={theme}
                  size="lg"
                  onPress={() => {
                    haptic('light');
                    setCustomModalOpen(true);
                  }}
                />
              )}
            </View>
          </LiquidGlass>
        </GlassStagger>

        {/* Smooth Capsule Preset Grid */}
        <GlassStagger index={2}>
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t('timer.presets')}
            </Text>
            <View style={styles.presetGrid}>
              {PRESETS.map((p) => {
                const matchesActive = activeTimer && activeTimer.totalSeconds === p.secs;
                return (
                  <GlassPress
                    key={p.label}
                    onPress={() => addTimer(`${p.label} Timer`, p.secs)}
                    testID={`timer-preset-${p.label}`}
                    accessibilityLabel={`Start ${p.label} timer`}
                    activeScale={0.92}
                    containerStyle={styles.presetItem}
                  >
                    <LiquidGlass
                      tint={
                        matchesActive
                          ? theme.accent
                          : isDark
                            ? theme.card
                            : '#FFFFFF'
                      }
                      intensity="pill"
                      radius={999}
                      borderColor={
                        matchesActive
                          ? 'rgba(255,255,255,0.28)'
                          : isDark
                            ? 'rgba(255,255,255,0.09)'
                            : 'rgba(60,60,67,0.06)'
                      }
                    >
                      <View style={styles.presetInner}>
                        <Text
                          style={[
                            styles.presetText,
                            { color: matchesActive ? '#FFFFFF' : theme.text },
                          ]}
                        >
                          {p.label}
                        </Text>
                      </View>
                    </LiquidGlass>
                  </GlassPress>
                );
              })}
            </View>
          </View>
        </GlassStagger>

        {/* Inset Grouped Active / Saved Timers */}
        {timers.length > 0 && (
          <GlassStagger index={3}>
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('timer.savedTimers')}
                <Text style={[styles.sectionCount, { color: theme.textMuted }]}>
                  {`  ${timers.length}`}
                </Text>
              </Text>

              <LiquidGlass
                tint={isDark ? theme.card : '#FFFFFF'}
                intensity="regular"
                radius={26}
                borderColor={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(60,60,67,0.07)'}
              >
                {timers.map((item, idx) => {
                  const isSelected = activeTimer?.id === item.id;
                  const rowProgress =
                    item.totalSeconds > 0
                      ? Math.max(0, Math.min(1, item.remainingSeconds / item.totalSeconds))
                      : 0;
                  const rowColor = item.completed
                    ? theme.success
                    : item.running
                      ? theme.accent
                      : theme.textMuted;

                  return (
                    <View key={item.id}>
                      <Pressable
                        onPress={() => {
                          haptic('light');
                          setSelectedId(item.id);
                        }}
                        style={({ pressed }) => [
                          styles.timerRow,
                          {
                            backgroundColor: pressed
                              ? isDark
                                ? 'rgba(255,255,255,0.05)'
                                : 'rgba(0,0,0,0.03)'
                              : isSelected
                                ? withAlpha(theme.accent, isDark ? 0.10 : 0.06)
                                : 'transparent',
                          },
                        ]}
                      >
                        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                          <View style={styles.rowTop}>
                            <Text
                              style={[styles.rowLabel, { color: theme.textSecondary }]}
                              numberOfLines={1}
                            >
                              {item.label}
                            </Text>
                            <View style={[styles.rowStateDot, { backgroundColor: rowColor }]} />
                          </View>
                          <Text style={[styles.rowTime, { color: theme.text }]}>
                            {formatTimerRemaining(item.remainingSeconds)}
                          </Text>
                          <View style={[styles.progressTrack, { backgroundColor: pillSurface }]}>
                            <LinearGradient
                              colors={
                                item.completed
                                  ? [theme.success, theme.success]
                                  : [theme.accent, accentEnd]
                              }
                              start={{ x: 0, y: 0.5 }}
                              end={{ x: 1, y: 0.5 }}
                              style={[
                                styles.progressFill,
                                { width: `${Math.round(rowProgress * 100)}%` },
                              ]}
                            />
                          </View>
                        </View>

                        <View style={styles.rowActions}>
                          <GlassIconButton
                            icon={item.running ? 'pause' : 'play'}
                            size={16}
                            diameter={38}
                            theme={theme}
                            active={item.running}
                            color={theme.accent}
                            onPress={() => toggleTimer(item.id)}
                            accessibilityLabel={item.running ? `Pause ${item.label}` : `Start ${item.label}`}
                          />
                          <GlassIconButton
                            icon="trash-outline"
                            size={16}
                            diameter={38}
                            theme={theme}
                            color={theme.danger}
                            onPress={() => deleteTimer(item.id)}
                            accessibilityLabel={`Delete ${item.label}`}
                          />
                        </View>
                      </Pressable>
                      {idx < timers.length - 1 && (
                        <GlassSeparator insetLeft={18} theme={theme} />
                      )}
                    </View>
                  );
                })}
              </LiquidGlass>
            </View>
          </GlassStagger>
        )}
      </ScrollView>

      {/* Timer Completed Animated Glass Sheet */}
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
              { backgroundColor: withAlpha(theme.success, isDark ? 0.22 : 0.14) },
            ]}
          >
            <Ionicons name="checkmark" size={34} color={theme.success} />
          </View>
          <Text style={[styles.completeTitle, { color: theme.text }]}>
            {t('timer.finished')}
          </Text>
          <Text style={[styles.completeSub, { color: theme.textMuted }]}>
            {completedTimer?.label || 'Timer'} is complete
          </Text>
          <GlassButton
            label={t('common.close')}
            theme={theme}
            size="lg"
            fullWidth
            onPress={dismissCompletedTimer}
            style={{ marginTop: 22 }}
          />
        </View>
      </GlassSheet>

      {/* Custom Timer Animated Glass Sheet */}
      <GlassSheet
        visible={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        title="New Timer"
        subtitle="Set a custom duration and label"
        theme={theme}
        bottomInset={insets.bottom}
        keyboardAware
      >
        <View style={styles.sheetBody}>
          <View style={styles.stepperRow}>
            <GlassIconButton
              icon="remove"
              size={22}
              diameter={48}
              theme={theme}
              color={theme.text}
              onPress={() => adjustCustomMins(-1)}
              accessibilityLabel="Subtract 1 minute"
            />

            <View
              style={[
                styles.minsWell,
                {
                  backgroundColor: pillSurface,
                  borderColor: withAlpha(theme.accent, 0.34),
                },
              ]}
            >
              <TextInput
                value={customMins}
                onChangeText={setCustomMins}
                keyboardType="number-pad"
                placeholder="15"
                placeholderTextColor={theme.textMuted}
                maxLength={3}
                style={[styles.minsInput, { color: theme.text }]}
              />
              <Text style={[styles.minsSuffix, { color: theme.textMuted }]}>min</Text>
            </View>

            <GlassIconButton
              icon="add"
              size={22}
              diameter={48}
              theme={theme}
              color={theme.text}
              onPress={() => adjustCustomMins(1)}
              accessibilityLabel="Add 1 minute"
            />
          </View>

          <GlassSegmentedControl
            options={QUICK_CUSTOM_MINS.map((m) => ({ key: m, label: `${m}m` }))}
            value={parsedCustomMins}
            onChange={(m) => {
              haptic('light');
              setCustomMins(String(m));
            }}
            theme={theme}
            height={38}
            accentTint
            style={{ marginBottom: 16 }}
          />

          <TextInput
            value={customLabel}
            onChangeText={setCustomLabel}
            placeholder="Label (optional)"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.labelInput,
              {
                backgroundColor: pillSurface,
                color: theme.text,
              },
            ]}
          />

          <GlassButton
            label={`Start ${parsedCustomMins}m Timer`}
            icon="play"
            theme={theme}
            size="lg"
            fullWidth
            onPress={createCustom}
            style={{ marginTop: 16 }}
          />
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
    gap: 18,
  },
  activeLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    letterSpacing: -0.2,
  },
  ringWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 6,
  },
  ringDigits: {
    fontFamily: 'Ubuntu_700Bold',
    fontVariant: ['tabular-nums'],
    letterSpacing: -2,
  },
  ringStatus: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    paddingTop: 4,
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
  plusPillCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  sectionBlock: { gap: 10 },
  sectionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    letterSpacing: -0.4,
    marginLeft: 4,
  },
  sectionCount: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  presetItem: {
    width: '22.8%',
    flexGrow: 1,
  },
  presetInner: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 15,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  rowLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
    flexShrink: 1,
  },
  rowStateDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  rowTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 26,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 4,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  completeBody: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 10,
  },
  completeCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  completeTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 24,
    letterSpacing: -0.5,
  },
  completeSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
    marginTop: 6,
  },
  sheetBody: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 18,
  },
  minsWell: {
    minWidth: 136,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 14,
  },
  minsInput: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 38,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    minWidth: 56,
    paddingVertical: 0,
  },
  minsSuffix: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  quickCustomRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 16,
  },
  quickCustomPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  quickCustomText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  labelInput: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15.5,
  },
});
