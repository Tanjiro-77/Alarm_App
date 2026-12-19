import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Modal,
  TextInput,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { formatTimerRemaining } from '../../utils/time';
import { audioEngine } from '../../services/audioEngine';

const POMODORO_PRESETS = [
  { name: 'Classic', work: 25, break: 5, longBreak: 15, sessions: 4, color: '#FF3B5C' },
  { name: 'Extended', work: 50, break: 10, longBreak: 20, sessions: 3, color: '#3B82F6' },
  { name: 'Quick', work: 15, break: 3, longBreak: 10, sessions: 6, color: '#10B981' },
  { name: 'Deep Work', work: 90, break: 20, longBreak: 30, sessions: 2, color: '#8B5CF6' },
];

export default function FocusTabScreen() {
  const insets = useSafeAreaInsets();
  const { theme, haptic, timers: allTimers } = useAlarmStore();
  
  // Focus-specific state (separate from regular timers)
  const [focusSessions, setFocusSessions] = useState([]);
  const [currentPreset, setCurrentPreset] = useState(POMODORO_PRESETS[0]);
  const [phase, setPhase] = useState('work'); // work, break, longBreak
  const [timeRemaining, setTimeRemaining] = useState(POMODORO_PRESETS[0].work * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customWork, setCustomWork] = useState('25');
  const [customBreak, setCustomBreak] = useState('5');
  const [customLongBreak, setCustomLongBreak] = useState('15');
  const [customSessions, setCustomSessions] = useState('4');
  const [showStats, setShowStats] = useState(false);
  const [completedTimer, setCompletedTimer] = useState(null);

  const size = 228;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const totalPhaseTime = phase === 'work' 
    ? currentPreset.work * 60 
    : phase === 'break' 
      ? currentPreset.break * 60 
      : currentPreset.longBreak * 60;
  const progress = totalPhaseTime > 0 ? Math.max(0, Math.min(1, timeRemaining / totalPhaseTime)) : 0;
  const strokeDashoffset = circumference * (1 - progress);

  // Timer tick
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          handlePhaseComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const handlePhaseComplete = useCallback(() => {
    audioEngine.startAlarmSound({
      soundId: 'radar',
      volume: 0.85,
      crescendo: false,
      vibrate: true,
      vibrationPattern: 'pulse',
      loop: true,
    });
    
    haptic('success');
    setIsRunning(false);
    
    if (phase === 'work') {
      const newCompleted = completedSessions + 1;
      setCompletedSessions(newCompleted);
      setSessionCount((prev) => prev + 1);
      
      // Save completed session
      const session = {
        id: Date.now().toString(),
        type: 'work',
        duration: currentPreset.work,
        completedAt: Date.now(),
        preset: currentPreset.name,
      };
      setFocusSessions((prev) => [session, ...prev].slice(0, 100));
      
      // Determine next phase
      if (newCompleted % currentPreset.sessions === 0) {
        setPhase('longBreak');
        setTimeRemaining(currentPreset.longBreak * 60);
      } else {
        setPhase('break');
        setTimeRemaining(currentPreset.break * 60);
      }
    } else {
      // Break completed, go back to work
      setPhase('work');
      setTimeRemaining(currentPreset.work * 60);
    }
    
    setCompletedTimer({ phase, preset: currentPreset.name });
  }, [phase, completedSessions, currentPreset, haptic]);

  const dismissCompletedTimer = async () => {
    await audioEngine.stopAlarmSound();
    setCompletedTimer(null);
  };

  const toggleTimer = () => {
    haptic('medium');
    setIsRunning((prev) => !prev);
  };

  const resetTimer = () => {
    haptic('light');
    setIsRunning(false);
    setPhase('work');
    setCompletedSessions(0);
    setTimeRemaining(currentPreset.work * 60);
  };

  const skipPhase = () => {
    haptic('light');
    handlePhaseComplete();
  };

  const applyPreset = (preset) => {
    haptic('medium');
    setCurrentPreset(preset);
    resetTimer();
  };

  const createCustom = async () => {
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
    
    setCurrentPreset(customPreset);
    setCustomModalOpen(false);
  };

  // Stats calculations
  const stats = useMemo(() => {
    const totalFocusTime = focusSessions.reduce((sum, s) => sum + s.duration, 0);
    const totalSessions = focusSessions.length;
    const avgSessionLength = totalSessions > 0 ? (totalFocusTime / totalSessions).toFixed(0) : 0;
    
    // This week
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const thisWeek = focusSessions.filter((s) => s.completedAt >= weekAgo);
    const thisWeekTime = thisWeek.reduce((sum, s) => sum + s.duration, 0);
    const thisWeekSessions = thisWeek.length;
    
    // Today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const today = focusSessions.filter((s) => s.completedAt >= todayStart.getTime());
    const todayTime = today.reduce((sum, s) => sum + s.duration, 0);
    const todaySessions = today.length;
    
    return {
      totalFocusTime,
      totalSessions,
      avgSessionLength,
      thisWeekTime,
      thisWeekSessions,
      todayTime,
      todaySessions,
    };
  }, [focusSessions]);

  const formatHours = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const phaseColors = {
    work: currentPreset.color,
    break: '#10B981',
    longBreak: '#3B82F6',
  };

  const phaseLabels = {
    work: 'Focus Time',
    break: 'Short Break',
    longBreak: 'Long Break',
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
          <Text style={[styles.pageTitle, { color: theme.text }]}>Focus</Text>
          <View style={styles.headerBtns}>
            <Pressable
              onPress={() => { haptic('light'); setShowStats(true); }}
              style={[styles.iconBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            >
              <Ionicons name="analytics-outline" size={18} color={theme.text} />
            </Pressable>
            <Pressable
              onPress={() => { haptic('light'); setCustomModalOpen(true); }}
              style={[styles.addBtn, { backgroundColor: theme.accent }]}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Preset Selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {POMODORO_PRESETS.map((preset) => (
            <Pressable
              key={preset.name}
              onPress={() => applyPreset(preset)}
              style={[
                styles.presetChip,
                { 
                  backgroundColor: currentPreset.name === preset.name ? preset.color : theme.card,
                  borderColor: currentPreset.name === preset.name ? preset.color : theme.cardBorder,
                },
              ]}
            >
              <Text style={[
                styles.presetText, 
                { color: currentPreset.name === preset.name ? '#FFFFFF' : theme.text },
              ]}>
                {preset.name}
              </Text>
              <Text style={[
                styles.presetDetail,
                { color: currentPreset.name === preset.name ? 'rgba(255,255,255,0.8)' : theme.textSecondary },
              ]}>
                {preset.work}/{preset.break}×{preset.sessions}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Focus Timer Ring */}
        <View style={[styles.ringCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.phaseIndicator}>
            <View style={[
              styles.phaseDot,
              { backgroundColor: phaseColors[phase] },
            ]} />
            <Text style={[
              styles.phaseLabel,
              { color: phaseColors[phase] },
            ]}>
              {phaseLabels[phase]}
            </Text>
            <Text style={[
              styles.sessionCount,
              { color: theme.textSecondary },
            ]}>
              Session {Math.min(completedSessions + 1, currentPreset.sessions)} of {currentPreset.sessions}
            </Text>
          </View>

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
                stroke={phaseColors[phase]}
                strokeWidth={stroke}
                fill="none"
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={[
                styles.ringDigits,
                { color: phaseColors[phase] },
              ]}>
                {formatTimerRemaining(timeRemaining)}
              </Text>
              <Text style={[
                styles.ringStatus,
                { color: theme.textSecondary },
              ]}>
                {isRunning ? 'Running' : 'Paused'}
              </Text>
            </View>
          </View>

          <View style={styles.ringActions}>
            <Pressable
              onPress={resetTimer}
              style={[styles.circleBtn, { backgroundColor: theme.cardElevated }]}
            >
              <Ionicons name="refresh" size={19} color={theme.text} />
            </Pressable>

            <Pressable
              onPress={toggleTimer}
              style={[
                styles.mainPlayBtn,
                { backgroundColor: isRunning ? theme.danger : phaseColors[phase] },
              ]}
            >
              <Ionicons
                name={isRunning ? 'pause' : 'play'}
                size={22}
                color="#FFFFFF"
              />
              <Text style={styles.mainPlayText}>
                {isRunning ? 'Pause' : 'Start'}
              </Text>
            </Pressable>

            <Pressable
              onPress={skipPhase}
              style={[styles.circleBtn, { backgroundColor: theme.cardElevated }]}
            >
              <Ionicons name="skip-forward-outline" size={19} color={theme.text} />
            </Pressable>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStats}>
          <StatItem
            label="Today"
            value={formatHours(stats.todayTime)}
            subtitle={`${stats.todaySessions} sessions`}
            color={theme.accent}
            theme={theme}
          />
          <StatItem
            label="This Week"
            value={formatHours(stats.thisWeekTime)}
            subtitle={`${stats.thisWeekSessions} sessions`}
            color={theme.secondary}
            theme={theme}
          />
          <StatItem
            label="All Time"
            value={formatHours(stats.totalFocusTime)}
            subtitle={`${stats.totalSessions} sessions`}
            color={theme.success}
            theme={theme}
          />
        </View>

        {/* Recent Sessions */}
        {focusSessions.length > 0 && (
          <View style={[styles.listCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[styles.listTitle, { color: theme.text }]}>Recent Sessions</Text>
            {focusSessions.slice(0, 5).map((session, idx) => (
              <View
                key={session.id}
                style={[
                  styles.sessionRow,
                  idx < 4 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.cardBorder },
                ]}
              >
                <View style={[
                  styles.sessionTypeDot,
                  { backgroundColor: session.type === 'work' ? theme.accent : theme.success },
                ]} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sessionType, { color: theme.text }]}>
                    {session.type === 'work' ? 'Focus' : 'Break'} • {session.preset}
                  </Text>
                  <Text style={[styles.sessionTime, { color: theme.textSecondary }]}>
                    {new Date(session.completedAt).toLocaleString()}
                  </Text>
                </View>
                <Text style={[styles.sessionDuration, { color: theme.accent }]}>
                  {session.duration}m
                </Text>
              </View>
            ))}
          </View>
        )}

        {focusSessions.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Ionicons name="timer-outline" size={48} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No Focus Sessions Yet</Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              Start a Pomodoro timer to track your deep work sessions.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Session Complete Modal */}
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
              <View style={[
                styles.completeIcon,
                { backgroundColor: completedTimer?.phase === 'work' ? theme.success + '20' : theme.secondary + '20' },
              ]}>
                <Ionicons 
                  name={completedTimer?.phase === 'work' ? 'checkmark-circle' : 'coffee'} 
                  size={32} 
                  color={completedTimer?.phase === 'work' ? theme.success : theme.secondary} 
                />
              </View>
              <Text style={[styles.completeTitle, { color: theme.text }]}>
                {completedTimer?.phase === 'work' ? 'Focus Session Complete!' : 'Break Over!'}
              </Text>
              <Text style={[styles.completeSubtitle, { color: theme.textSecondary }]}>
                {completedTimer?.phase === 'work' 
                  ? `Great work! You completed ${currentPreset.work} minutes of deep focus.`
                  : 'Break finished. Ready for the next session?'}
              </Text>
            </View>
            <View style={styles.completeActions}>
              <Pressable
                onPress={dismissCompletedTimer}
                style={[styles.dismissBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
              >
                <Text style={[styles.dismissBtnText, { color: theme.text }]}>Dismiss</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  dismissCompletedTimer();
                  setIsRunning(true);
                }}
                style={[styles.dismissBtn, { backgroundColor: phaseColors[phase] }]}
              >
                <Text style={styles.dismissBtnText}>Continue</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Custom Preset Modal */}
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
            <Text style={[styles.sheetTitle, { color: theme.text }]}>Custom Pomodoro</Text>
            <View style={styles.customInputs}>
              <TextInput
                value={customWork}
                onChangeText={setCustomWork}
                keyboardType="number-pad"
                placeholder="Work (min)"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.customInput,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
              <TextInput
                value={customBreak}
                onChangeText={setCustomBreak}
                keyboardType="number-pad"
                placeholder="Break (min)"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.customInput,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
              <TextInput
                value={customLongBreak}
                onChangeText={setCustomLongBreak}
                keyboardType="number-pad"
                placeholder="Long Break (min)"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.customInput,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
              <TextInput
                value={customSessions}
                onChangeText={setCustomSessions}
                keyboardType="number-pad"
                placeholder="Sessions"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.customInput,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
            </View>
            <Pressable
              onPress={createCustom}
              style={[styles.createBtn, { backgroundColor: theme.accent }]}
            >
              <Text style={styles.createBtnText}>Create Preset</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Stats Modal */}
      <Modal
        visible={showStats}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStats(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setShowStats(false)}>
          <Pressable
            onPress={() => {}}
            style={[styles.statsSheet, { backgroundColor: theme.bgSecondary }]}
          >
            <View style={[styles.sheetHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Focus Statistics</Text>
              <Pressable onPress={() => setShowStats(false)}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
              <View style={styles.statsGrid}>
                <StatCard
                  title="Total Focus Time"
                  value={formatHours(stats.totalFocusTime)}
                  subtitle={`${stats.totalSessions} sessions`}
                  icon="timer"
                  color={theme.accent}
                  theme={theme}
                />
                <StatCard
                  title="This Week"
                  value={formatHours(stats.thisWeekTime)}
                  subtitle={`${stats.thisWeekSessions} sessions`}
                  icon="calendar"
                  color={theme.secondary}
                  theme={theme}
                />
                <StatCard
                  title="Today"
                  value={formatHours(stats.todayTime)}
                  subtitle={`${stats.todaySessions} sessions`}
                  icon="sunny"
                  color={theme.success}
                  theme={theme}
                />
                <StatCard
                  title="Avg Session"
                  value={`${stats.avgSessionLength} min`}
                  subtitle="Per focus session"
                  icon="analytics"
                  color={theme.accent}
                  theme={theme}
                />
              </View>
              
              <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.chartTitle, { color: theme.text }]}>Weekly Focus</Text>
                <WeeklyFocusChart sessions={focusSessions} theme={theme} />
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function StatItem({ label, value, subtitle, color, theme }) {
  return (
    <View style={[
      styles.statItem,
      { backgroundColor: theme.card, borderColor: theme.cardBorder },
    ]}>
      <View style={[
        styles.statItemIcon,
        { backgroundColor: color + '20' },
      ]}>
        <Ionicons name="timer" size={18} color={color} />
      </View>
      <Text style={[styles.statItemValue, { color: theme.text }]}>{value}</Text>
      <View>
        <Text style={[styles.statItemLabel, { color: theme.textSecondary }]}>{label}</Text>
        <Text style={[styles.statItemSub, { color: theme.textMuted }]}>{subtitle}</Text>
      </View>
    </View>
  );
}

function StatCard({ title, value, subtitle, icon, color, theme }) {
  return (
    <View style={[
      styles.statCard,
      { backgroundColor: theme.card, borderColor: theme.cardBorder },
    ]}>
      <View style={[
        styles.statCardIcon,
        { backgroundColor: color + '20' },
      ]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.statCardValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.statCardTitle, { color: theme.textSecondary }]}>{title}</Text>
      <Text style={[styles.statCardSub, { color: theme.textMuted }]}>{subtitle}</Text>
    </View>
  );
}

function WeeklyFocusChart({ sessions, theme }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekData = days.map((day, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (date.getDay() - 1 - i + 7) % 7);
    date.setHours(0, 0, 0, 0);
    const nextDate = new Date(date);
    nextDate.setDate(date.getDate() + 1);
    
    const daySessions = sessions.filter((s) => 
      s.completedAt >= date.getTime() && s.completedAt < nextDate.getTime() && s.type === 'work'
    );
    const totalMinutes = daySessions.reduce((sum, s) => sum + s.duration, 0);
    
    return { day, minutes: totalMinutes };
  });
  
  const maxMinutes = Math.max(1, ...weekData.map((d) => d.minutes));
  const barWidth = 32;
  const chartHeight = 120;
  
  return (
    <View style={styles.weeklyChart}>
      <View style={styles.chartBars}>
        {weekData.map((d, i) => {
          const height = (d.minutes / maxMinutes) * chartHeight;
          const isToday = new Date().getDay() === ((i + 1) % 7) || (i === 6 && new Date().getDay() === 0);
          return (
            <View key={i} style={styles.barWrapper}>
              <Animated.View
                style={[
                  styles.chartBar,
                  { 
                    height: height,
                    backgroundColor: isToday ? theme.accent : theme.cardElevated,
                  },
                ]}
              />
              <Text style={[
                styles.barLabel,
                { color: theme.textMuted },
              ]}>
                {d.day}
              </Text>
              {d.minutes > 0 && (
                <Text style={[
                  styles.barValue,
                  { color: theme.text },
                ]}>
                  {Math.round(d.minutes / 60 * 10) / 10}h
                </Text>
              )}
            </View>
          );
        })}
      </View>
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
  presetRow: {
    gap: 8,
    marginBottom: 8,
  },
  presetChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 100,
    alignItems: 'center',
    gap: 2,
  },
  presetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  presetDetail: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
  },
  ringCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  phaseIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  phaseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  phaseLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  sessionCount: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginLeft: 4,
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
  quickStats: {
    flexDirection: 'row',
    gap: 10,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  statItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statItemValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  statItemLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  statItemSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    marginTop: 1,
  },
  listCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  listTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    paddingVertical: 12,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  sessionTypeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sessionType: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  sessionTime: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  sessionDuration: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  emptyCard: {
    marginTop: 28,
    borderRadius: 22,
    borderWidth: 1,
    padding: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginTop: 16,
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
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
  statsSheet: {
    height: '75%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 34,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  customInputs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  customInput: {
    flex: 1,
    minWidth: '45%',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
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
  completeIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  completeTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
    marginTop: 10,
    textAlign: 'center',
  },
  completeSubtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
    lineHeight: 20,
  },
  completeActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  dismissBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
  },
  dismissBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: '47%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  statCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statCardValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
  },
  statCardTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    textAlign: 'center',
  },
  statCardSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    textAlign: 'center',
  },
  chartCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  chartTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  weeklyChart: {
    paddingVertical: 8,
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 140,
    paddingHorizontal: 10,
  },
  barWrapper: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  chartBar: {
    width: 32,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    minHeight: 2,
  },
  barLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  barValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
  },
});