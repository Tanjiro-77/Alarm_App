import React, { useState } from 'react';
import {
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
  { label: '1m HIIT', secs: 60 },
  { label: '3m Tea', secs: 180 },
  { label: '5m Boil', secs: 300 },
  { label: '10m Stretch', secs: 600 },
  { label: '25m Focus', secs: 1500 },
  { label: '45m Deep Work', secs: 2700 },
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
  const [customMins, setCustomMins] = useState('15');
  const [customLabel, setCustomLabel] = useState('');

  const activeTimer =
    timers.find((t) => t.id === selectedId) || timers[0] || null;

  const size = 216;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress =
    activeTimer && activeTimer.totalSeconds > 0
      ? Math.max(0, Math.min(1, activeTimer.remainingSeconds / activeTimer.totalSeconds))
      : 0;
  const strokeDashoffset = circumference * (1 - progress);

  const createCustom = async () => {
    const mins = Math.max(1, Math.min(360, parseInt(customMins, 10) || 5));
    await addTimer(customLabel.trim() || `${mins}m Timer`, mins * 60);
    setCustomLabel('');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 14) + 10, paddingBottom: 112 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Focus & Timers</Text>
            <Text style={[styles.pageSub, { color: theme.textSecondary }]}>
              Multi-timer engine with background completion alerts
            </Text>
          </View>
          <Pressable
            onPress={() => audioEngine.stopAlarmSound()}
            style={[styles.muteBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
          >
            <Ionicons name="volume-mute-outline" size={18} color={theme.text} />
          </Pressable>
        </View>

        {/* Featured Circular Ring */}
        {activeTimer && (
          <View
            style={[
              styles.ringCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <Text style={[styles.activeLabel, { color: theme.textSecondary }]}>
              {activeTimer.label}
            </Text>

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
              </Svg>
              <View style={styles.ringCenter}>
                <Text style={[styles.ringDigits, { color: theme.text }]}>
                  {formatTimerRemaining(activeTimer.remainingSeconds)}
                </Text>
                <Text style={[styles.ringStatus, { color: theme.accent }]}>
                  {activeTimer.completed
                    ? 'Done!'
                    : activeTimer.running
                    ? 'Running'
                    : 'Paused'}
                </Text>
              </View>
            </View>

            <View style={styles.ringActions}>
              <Pressable
                onPress={() => resetTimer(activeTimer.id)}
                style={[styles.circleBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Ionicons name="refresh" size={20} color={theme.text} />
              </Pressable>

              <Pressable
                onPress={() => toggleTimer(activeTimer.id)}
                style={[styles.mainPlayBtn, { backgroundColor: theme.accent }]}
              >
                <Ionicons
                  name={activeTimer.running ? 'pause' : 'play'}
                  size={24}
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
          </View>
        )}

        {/* Quick Presets */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Presets</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {PRESETS.map((p) => (
            <Pressable
              key={p.label}
              onPress={() => addTimer(p.label, p.secs)}
              style={[
                styles.presetChip,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <Ionicons name="add-circle-outline" size={15} color={theme.accent} />
              <Text style={[styles.presetText, { color: theme.text }]}>{p.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Custom Timer Builder */}
        <View
          style={[
            styles.customCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 10 }]}>
            New Custom Timer
          </Text>
          <View style={styles.customRow}>
            <TextInput
              value={customLabel}
              onChangeText={setCustomLabel}
              placeholder="Label (e.g. Workout)"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.labelInput,
                {
                  backgroundColor: theme.cardElevated,
                  color: theme.text,
                  borderColor: theme.cardBorder,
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
                  backgroundColor: theme.cardElevated,
                  color: theme.text,
                  borderColor: theme.cardBorder,
                },
              ]}
            />
            <Pressable
              onPress={createCustom}
              style={[styles.createBtn, { backgroundColor: theme.accent }]}
            >
              <Ionicons name="add" size={22} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* All Timers List */}
        <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 10 }]}>
          All Timers ({timers.length})
        </Text>
        {timers.map((t) => {
          const isSelected = activeTimer?.id === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => {
                haptic('light');
                setSelectedId(t.id);
              }}
              style={[
                styles.timerRow,
                {
                  backgroundColor: theme.card,
                  borderColor: isSelected ? theme.accent : theme.cardBorder,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.timerName, { color: theme.text }]}>{t.label}</Text>
                <Text style={[styles.timerRemain, { color: theme.accent }]}>
                  {formatTimerRemaining(t.remainingSeconds)}
                </Text>
              </View>
              <View style={styles.timerRowBtns}>
                <Pressable
                  onPress={() => toggleTimer(t.id)}
                  style={[
                    styles.smallIconBtn,
                    { backgroundColor: t.running ? theme.accentSoft : theme.cardElevated },
                  ]}
                >
                  <Ionicons
                    name={t.running ? 'pause' : 'play'}
                    size={16}
                    color={t.running ? theme.accent : theme.text}
                  />
                </Pressable>
                <Pressable
                  onPress={() => deleteTimer(t.id)}
                  style={[styles.smallIconBtn, { backgroundColor: theme.cardElevated }]}
                >
                  <Ionicons name="trash-outline" size={16} color={theme.danger} />
                </Pressable>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 26,
    letterSpacing: -0.4,
  },
  pageSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 4,
  },
  muteBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginBottom: 18,
  },
  activeLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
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
    fontSize: 40,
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
    marginTop: 18,
  },
  circleBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusOneText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  mainPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 28,
    height: 52,
    borderRadius: 26,
  },
  mainPlayText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    marginBottom: 8,
  },
  presetRow: {
    gap: 8,
    paddingBottom: 16,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  presetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  customCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 18,
  },
  customRow: {
    flexDirection: 'row',
    gap: 8,
  },
  labelInput: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  minInput: {
    width: 68,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    textAlign: 'center',
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  createBtn: {
    width: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    marginBottom: 10,
  },
  timerName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  timerRemain: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  timerRowBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  smallIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
