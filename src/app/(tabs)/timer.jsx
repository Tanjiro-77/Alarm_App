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

  const activeTimer = timers.find((t) => t.id === selectedId) || timers[0] || null;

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

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[`${activeTimer?.completed ? theme.success : theme.accent}1C`, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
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
        {/* Minimal Floating Header */}
        <View style={styles.headerRow}>
          <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>Timer</Text>
          <View style={styles.headerBtns}>
            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/(tabs)/stopwatch');
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Open stopwatch"
              style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.45 : 1 }]}
            >
              <Ionicons name="stopwatch-outline" size={20} color={theme.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => audioEngine.stopAlarmSound()}
              hitSlop={8}
              style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.45 : 1 }]}
            >
              <Ionicons name="volume-mute-outline" size={20} color={theme.textSecondary} />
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

        {/* Elevated Floating Hero Ring Card */}
        <View
          style={[
            styles.ringSection,
            {
              backgroundColor: theme.card,
              borderColor: activeTimer?.running ? `${theme.accent}44` : theme.cardBorder,
              borderWidth: 1,
              borderRadius: 26,
              paddingVertical: 28,
              paddingHorizontal: 16,
              overflow: 'hidden',
              position: 'relative',
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}28`, `${theme.accentGradEnd || theme.secondary}10`, 'transparent']}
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
              left: -46,
              width: 148,
              height: 148,
              borderRadius: 74,
              backgroundColor: theme.accent,
              opacity: 0.14,
            }}
          />
          {activeTimer && (
            <Text style={[styles.activeLabel, { color: theme.textMuted }]} numberOfLines={1}>
              {activeTimer.label}
            </Text>
          )}

          <View style={styles.ringWrap}>
            <PrecisionRing
              size={size}
              strokeWidth={stroke}
              progress={progress}
              color={activeTimer?.completed ? theme.success : theme.accent}
              secondaryColor={activeTimer?.completed ? theme.success : theme.accentGradEnd || theme.secondary}
              trackColor={theme.cardBorder}
              tickColor={theme.textMuted}
              majorTickColor={theme.textSecondary}
              active={Boolean(activeTimer?.running)}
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
                <Text
                  style={[
                    styles.ringStatus,
                    { color: activeTimer?.completed ? theme.success : activeTimer ? theme.accent : theme.textMuted },
                  ]}
                >
                  {activeTimer
                    ? activeTimer.completed
                      ? 'Completed'
                      : activeTimer.running
                      ? endsAtLabel || 'Running'
                      : 'Paused'
                    : 'Select preset'}
                </Text>
              </View>
            </PrecisionRing>
          </View>

          {activeTimer && (
            <View style={styles.ringActions}>
              <Pressable
                onPress={() => resetTimer(activeTimer.id)}
                testID="timer-reset-button"
                accessibilityRole="button"
                accessibilityLabel="Reset timer"
                hitSlop={8}
                style={({ pressed }) => [
                  styles.circleBtn,
                  { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                ]}
              >
                <Ionicons name="refresh" size={18} color={theme.textSecondary} />
              </Pressable>

              <Pressable
                onPress={() => toggleTimer(activeTimer.id)}
                testID="timer-toggle-button"
                accessibilityRole="button"
                accessibilityLabel={activeTimer.running ? 'Pause timer' : 'Start timer'}
                style={({ pressed }) => [
                  styles.mainPlayBtn,
                  {
                    overflow: 'hidden',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.22)',
                    backgroundColor: activeTimer.running ? theme.danger : theme.accent,
                    shadowColor: activeTimer.running ? theme.danger : theme.accent,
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
                    activeTimer.running
                      ? [theme.danger, '#D94F64']
                      : [theme.accent, theme.accentGradEnd || theme.accent]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Ionicons
                  name={activeTimer.running ? 'pause' : 'play'}
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.mainPlayText}>
                  {activeTimer.running ? 'Pause' : 'Start'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => addMinuteToTimer(activeTimer.id)}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.circleBtn,
                  { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                ]}
              >
                <Text style={[styles.plusOneText, { color: theme.textSecondary }]}>+1m</Text>
              </Pressable>

              <Pressable
                onPress={() => addMinuteToTimer(activeTimer.id, 5)}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.circleBtn,
                  { borderColor: `${theme.accent}44`, backgroundColor: `${theme.accent}14`, opacity: pressed ? 0.5 : 1 },
                ]}
              >
                <Text style={[styles.plusOneText, { color: theme.accent }]}>+5m</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Minimal Quick Presets */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {PRESETS.map((p) => (
            <Pressable
              key={p.label}
              onPress={() => addTimer(`${p.label} Timer`, p.secs)}
              testID={`timer-preset-${p.label}`}
              accessibilityRole="button"
              accessibilityLabel={`Start ${p.label} timer`}
              style={({ pressed }) => [
                styles.presetChip,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
              <Text style={[styles.presetText, { color: theme.textSecondary }]}>
                + {p.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Saved Timers (only if user has created timers) */}
        {timers.length > 0 && (
          <View
            style={[
              styles.listCard,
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
              colors={['transparent', `${theme.text}2E`, 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1, zIndex: 2 }}
            />
            {timers.map((t, idx) => {
              const isSelected = activeTimer?.id === t.id;
              const isLast = idx === timers.length - 1;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    haptic('light');
                    setSelectedId(t.id);
                  }}
                  style={({ pressed }) => [
                    styles.timerRow,
                    { position: 'relative' },
                    isSelected && { backgroundColor: `${theme.accent}12` },
                    !isLast && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: theme.cardBorder,
                    },
                    { opacity: pressed ? 0.65 : 1 },
                  ]}
                >
                  {isSelected && (
                    <LinearGradient
                      colors={[theme.accent, theme.accentGradEnd || theme.secondary]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 12,
                        bottom: 12,
                        width: 3.5,
                        borderTopRightRadius: 3,
                        borderBottomRightRadius: 3,
                      }}
                    />
                  )}
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text
                      style={[
                        styles.timerName,
                        { color: isSelected ? theme.accent : theme.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {t.label}
                    </Text>
                    <Text style={[styles.timerRemain, { color: theme.text }]}>
                      {formatTimerRemaining(t.remainingSeconds)}
                    </Text>
                  </View>

                  <View style={styles.timerRowBtns}>
                    <Pressable
                      onPress={() => toggleTimer(t.id)}
                      hitSlop={8}
                      style={({ pressed }) => [styles.smallBtn, { opacity: pressed ? 0.45 : 1 }]}
                    >
                      <Ionicons
                        name={t.running ? 'pause' : 'play-outline'}
                        size={18}
                        color={t.running ? theme.accent : theme.textSecondary}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => deleteTimer(t.id)}
                      hitSlop={8}
                      style={({ pressed }) => [styles.smallBtn, { opacity: pressed ? 0.45 : 0.7 }]}
                    >
                      <Ionicons name="trash-outline" size={17} color={theme.danger} />
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Timer Completed Modal */}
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
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            <View style={styles.completeHeader}>
              <Ionicons name="checkmark-circle-outline" size={30} color={theme.success} />
              <Text style={[styles.completeTitle, { color: theme.text }]}>Timer Finished</Text>
              <Text style={[styles.completeSubtitle, { color: theme.textMuted }]}>
                {completedTimer?.label || 'Timer'} completed
              </Text>
            </View>
            <Pressable
              onPress={dismissCompletedTimer}
              style={({ pressed }) => [
                styles.dismissBtn,
                {
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.22)',
                  backgroundColor: theme.accent,
                  shadowColor: theme.accent,
                  shadowOpacity: 0.45,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 5 },
                  elevation: 6,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.dismissBtnText}>Dismiss</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Custom Timer Modal Sheet */}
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
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            <Text style={[styles.sheetTitle, { color: theme.text }]}>New Timer</Text>
            <View style={styles.customInputs}>
              <TextInput
                value={customLabel}
                onChangeText={setCustomLabel}
                placeholder="Label (optional)"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.labelInput,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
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
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
            </View>
            <Pressable
              onPress={createCustom}
              style={({ pressed }) => [
                styles.createBtn,
                {
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.22)',
                  backgroundColor: theme.accent,
                  shadowColor: theme.accent,
                  shadowOpacity: 0.45,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 5 },
                  elevation: 6,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.createBtnText}>Create Timer</Text>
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
  headerBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSection: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginBottom: 16,
    letterSpacing: 0.2,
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
    opacity: 0.8,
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
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusOneText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  mainPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 28,
    height: 48,
    borderRadius: 999,
  },
  mainPlayText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  presetRow: {
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  presetText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  listCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  timerName: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  timerRemain: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    letterSpacing: -0.6,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  timerRowBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  smallBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingBottom: 34,
    gap: 14,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  customInputs: {
    flexDirection: 'row',
    gap: 8,
  },
  labelInput: {
    flex: 1,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  minInput: {
    width: 76,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 12,
    textAlign: 'center',
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  createBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 2,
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
    paddingBottom: 34,
    alignItems: 'center',
  },
  completeHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  completeTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginTop: 10,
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
    alignItems: 'center',
  },
  dismissBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
});