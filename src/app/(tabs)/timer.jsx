import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { formatTimerRemaining } from '../../utils/time';
import { audioEngine } from '../../services/audioEngine';

const PRESETS = [
  { label: '1m', secs: 60 },
  { label: '3m', secs: 180 },
  { label: '5m', secs: 300 },
  { label: '10m', secs: 600 },
  { label: '25m', secs: 1500 },
  { label: '45m', secs: 2700 },
];

export default function TimerTabScreen() {
  const insets = useSafeAreaInsets();
  const {
    timers,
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

  const size = 228;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress =
    activeTimer && activeTimer.totalSeconds > 0
      ? Math.max(0, Math.min(1, activeTimer.remainingSeconds / activeTimer.totalSeconds))
      : 0;
  const strokeDashoffset = circumference * (1 - progress);

  // Watch for timer completion in the timers array (set by AlarmContext)
  useEffect(() => {
    const justCompleted = timers.find(
      (t) => t.completed && t.id === selectedId
    );
    if (justCompleted && !completedTimer) {
      setCompletedTimer(justCompleted);
    }
  }, [timers, selectedId, completedTimer]);

  // Play sound when completedTimer is set (foreground only - background handled by AlarmContext)
  useEffect(() => {
    let mounted = true;
    if (completedTimer && mounted) {
      audioEngine.startAlarmSound({
        soundId: 'radar',
        volume: 0.85,
        crescendo: false,
        vibrate: true,
        vibrationPattern: 'pulse',
        loop: true,
      });
    }
    return () => {
      mounted = false;
      if (completedTimer) {
        audioEngine.stopAlarmSound();
      }
    };
  }, [completedTimer]);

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
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 12) + 12, paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Timer</Text>
          <View style={styles.headerBtns}>
            <Pressable
              onPress={() => audioEngine.stopAlarmSound()}
              style={[styles.iconBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            >
              <Ionicons name="volume-mute-outline" size={18} color={theme.text} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setCustomModalOpen(true);
              }}
              style={[styles.addBtn, { backgroundColor: theme.accent }]}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Focused Hero Ring */}
        <View style={[styles.ringCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          {activeTimer && (
            <Text style={[styles.activeLabel, { color: theme.textSecondary }]}>
              {activeTimer.label}
            </Text>
          )}

          <View style={styles.ringWrap}>
            <Svg width={size} height={size}>
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={theme.cardElevated}
                strokeWidth={stroke}
                fill="none"
              />
              {activeTimer && (
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={activeTimer.completed ? theme.success : theme.accent}
                  strokeWidth={stroke}
                  fill="none"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              )}
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={[styles.ringDigits, { color: activeTimer ? theme.text : theme.textMuted }]}>
                {activeTimer ? formatTimerRemaining(activeTimer.remainingSeconds) : '00:00'}
              </Text>
              <Text style={[styles.ringStatus, { color: activeTimer ? theme.accent : theme.textMuted }]}>
                {activeTimer
                  ? activeTimer.completed
                    ? 'Completed'
                    : activeTimer.running
                    ? 'Running'
                    : 'Paused'
                  : 'Select preset'}
              </Text>
            </View>
          </View>

          {activeTimer && (
            <View style={styles.ringActions}>
              <Pressable
                onPress={() => resetTimer(activeTimer.id)}
                style={[styles.circleBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Ionicons name="refresh" size={19} color={theme.text} />
              </Pressable>

              <Pressable
                onPress={() => toggleTimer(activeTimer.id)}
                style={[styles.mainPlayBtn, { backgroundColor: theme.accent }]}
              >
                <Ionicons
                  name={activeTimer.running ? 'pause' : 'play'}
                  size={22}
                  color="#FFFFFF"
                />
                <Text style={styles.mainPlayText}>
                  {activeTimer.running ? 'Pause' : 'Start'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => addMinuteToTimer(activeTimer.id)}
                style={[styles.circleBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.plusOneText, { color: theme.text }]}>+1m</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Compact Quick Presets */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {PRESETS.map((p) => (
            <Pressable
              key={p.label}
              onPress={() => addTimer(`${p.label} Timer`, p.secs)}
              style={[
                styles.presetChip,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <Text style={[styles.presetText, { color: theme.text }]}>+ {p.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Saved Timers (only if user has created timers) */}
        {timers.length > 0 && (
          <View style={[styles.listCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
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
                  style={[
                    styles.timerRow,
                    !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.cardBorder },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.timerName, { color: isSelected ? theme.accent : theme.text }]}>
                      {t.label}
                    </Text>
                    <Text style={[styles.timerRemain, { color: theme.textSecondary }]}>
                      {formatTimerRemaining(t.remainingSeconds)}
                    </Text>
                  </View>
                  <View style={styles.timerRowBtns}>
                    <Pressable
                      onPress={() => toggleTimer(t.id)}
                      style={[styles.smallBtn, { backgroundColor: theme.cardElevated }]}
                    >
                      <Ionicons
                        name={t.running ? 'pause' : 'play'}
                        size={15}
                        color={t.running ? theme.accent : theme.text}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => deleteTimer(t.id)}
                      style={[styles.smallBtn, { backgroundColor: theme.cardElevated }]}
                    >
                      <Ionicons name="trash-outline" size={15} color={theme.danger} />
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Timer Completed Modal */}
      <Modal
        visible={!!completedTimer}
        transparent
        animationType="fade"
        onRequestClose={dismissCompletedTimer}
      >
        <Pressable style={styles.backdrop} onPress={dismissCompletedTimer}>
          <Pressable
            onPress={() => {}}
            style={[styles.completeSheet, { backgroundColor: theme.bgSecondary }]}
          >
            <View style={styles.completeHeader}>
              <Ionicons name="checkmark-circle" size={32} color={theme.success} />
              <Text style={[styles.completeTitle, { color: theme.text }]}>Timer Finished</Text>
              <Text style={[styles.completeSubtitle, { color: theme.textSecondary }]}>
                {completedTimer?.label || 'Timer'} completed
              </Text>
            </View>
            <Pressable
              onPress={dismissCompletedTimer}
              style={[styles.dismissBtn, { backgroundColor: theme.accent }]}
            >
              <Text style={styles.dismissBtnText}>Dismiss</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Custom Timer Modal Sheet */}
      <Modal
        visible={customModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCustomModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setCustomModalOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[styles.sheet, { backgroundColor: theme.bgSecondary }]}
          >
            <Text style={[styles.sheetTitle, { color: theme.text }]}>New Custom Timer</Text>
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
              style={[styles.createBtn, { backgroundColor: theme.accent }]}
            >
              <Text style={styles.createBtnText}>Create Timer</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 14 },
  headerRow: {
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
  headerBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  activeLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    marginBottom: 14,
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
    fontSize: 44,
    fontVariant: ['tabular-nums'],
  },
  ringStatus: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    marginTop: 4,
  },
  ringActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 22,
  },
  circleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusOneText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  mainPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 28,
    height: 50,
    borderRadius: 25,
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
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  presetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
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
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  timerRemain: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  timerRowBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  smallBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
    gap: 14,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  customInputs: {
    flexDirection: 'row',
    gap: 8,
  },
  labelInput: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  minInput: {
    width: 78,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    textAlign: 'center',
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  createBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  createBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  completeSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 34,
    alignItems: 'center',
  },
  completeHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  completeTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
    marginTop: 10,
  },
  completeSubtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    marginTop: 4,
  },
  dismissBtn: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  dismissBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
  },
});
