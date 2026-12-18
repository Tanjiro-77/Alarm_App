import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAlarmStore } from '../../context/AlarmContext';
import { formatTimeParts, formatTimerRemaining, getNextEnabledAlarm } from '../../utils/time';

/**
 * Widget Components for Expo Widgets
 * These components are used by the widget system
 */

// ============================================
// Next Alarm Widget (Small)
// ============================================
export function NextAlarmWidgetSmall({ data, theme }) {
  const { nextAlarm, timeFormat } = data;
  
  if (!nextAlarm) {
    return (
      <View style={styles.widgetSmall}>
        <View style={styles.widgetHeader}>
          <Ionicons name="alarm" size={20} color={theme.accent} />
          <Text style={styles.widgetTitle}>Next Alarm</Text>
        </View>
        <Text style={styles.noAlarmText}>No alarms set</Text>
        <Text style={styles.widgetHint}>Tap to add</Text>
      </View>
    );
  }

  const parts = formatTimeParts(nextAlarm.hour, nextAlarm.minute, timeFormat === '24h');

  return (
    <View style={styles.widgetSmall}>
      <View style={styles.widgetHeader}>
        <Ionicons name="alarm" size={20} color={theme.accent} />
        <Text style={styles.widgetTitle}>Next Alarm</Text>
      </View>
      <View style={styles.alarmTimeContainer}>
        <Text style={styles.alarmTime}>{parts.time}</Text>
        {parts.period && <Text style={styles.alarmPeriod}>{parts.period}</Text>}
      </View>
      <Text style={styles.alarmLabel}>{nextAlarm.label}</Text>
    </View>
  );
}

// ============================================
// Next Alarm Widget (Medium)
// ============================================
export function NextAlarmWidgetMedium({ data, theme }) {
  const { nextAlarm, timeFormat, upcomingAlarms } = data;
  
  if (!nextAlarm) {
    return (
      <View style={styles.widgetMedium}>
        <View style={styles.widgetHeader}>
          <Ionicons name="alarm" size={24} color={theme.accent} />
          <Text style={styles.widgetTitle}>Next Alarm</Text>
        </View>
        <Text style={styles.noAlarmText}>No alarms scheduled</Text>
        <Text style={styles.widgetHint}>Tap to add an alarm</Text>
      </View>
    );
  }

  const parts = formatTimeParts(nextAlarm.hour, nextAlarm.minute, timeFormat === '24h');

  return (
    <View style={styles.widgetMedium}>
      <View style={styles.widgetHeader}>
        <Ionicons name="alarm" size={24} color={theme.accent} />
        <Text style={styles.widgetTitle}>Next Alarm</Text>
      </View>
      <View style={styles.mainAlarm}>
        <View style={styles.mainAlarmTime}>
          <Text style={styles.mainAlarmTimeText}>{parts.time}</Text>
          {parts.period && <Text style={styles.mainAlarmPeriod}>{parts.period}</Text>}
        </View>
        <View style={styles.mainAlarmInfo}>
          <Text style={styles.mainAlarmLabel}>{nextAlarm.label}</Text>
          <Text style={styles.mainAlarmDays}>{formatRepeatDays(nextAlarm.repeatDays)}</Text>
        </View>
      </View>
      {upcomingAlarms && upcomingAlarms.length > 0 && (
        <View style={styles.upcomingList}>
          {upcomingAlarms.slice(0, 3).map((alarm, i) => (
            <View key={alarm.id} style={styles.upcomingItem}>
              <View style={styles.upcomingDot} />
              <View style={styles.upcomingInfo}>
                <Text style={styles.upcomingTime}>
                  {formatTimeParts(alarm.hour, alarm.minute, timeFormat === '24h').time}
                </Text>
                <Text style={styles.upcomingLabel}>{alarm.label}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ============================================
// Timer Widget (Small)
// ============================================
export function TimerWidgetSmall({ data, theme }) {
  const { activeTimer, presets } = data;

  return (
    <View style={styles.widgetSmall}>
      <View style={styles.widgetHeader}>
        <Ionicons name="timer" size={20} color={theme.accent} />
        <Text style={styles.widgetTitle}>Timer</Text>
      </View>
      {activeTimer ? (
        <>
          <Text style={styles.timerTime}>{formatTimerRemaining(activeTimer.remainingSeconds)}</Text>
          <Text style={styles.timerLabel}>{activeTimer.label}</Text>
          <View style={styles.quickActions}>
            {presets?.slice(0, 2).map((p) => (
              <Text key={p.label} style={styles.presetPill}>{p.label}</Text>
            ))}
          </View>
        </>
      ) : (
        <>
          <Text style={styles.noTimerText}>No active timer</Text>
          <View style={styles.quickActions}>
            {presets?.slice(0, 3).map((p) => (
              <Text key={p.label} style={styles.presetPill}>{p.label}</Text>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

// ============================================
// Focus Timer Widget (Medium)
// ============================================
export function FocusWidgetMedium({ data, theme }) {
  const { activeSession, preset, stats } = data;

  return (
    <View style={styles.widgetMedium}>
      <View style={styles.widgetHeader}>
        <Ionicons name="timer" size={24} color={theme.accent} />
        <Text style={styles.widgetTitle}>Focus Timer</Text>
      </View>
      {activeSession ? (
        <>
          <View style={styles.sessionProgress}>
            <Text style={styles.sessionPhase}>{activeSession.phase === 'work' ? 'Focus' : 'Break'}</Text>
            <Text style={styles.sessionTime}>{formatTimerRemaining(activeSession.timeRemaining)}</Text>
            <View style={styles.sessionBar}>
              <View style={[
                styles.sessionFill,
                { width: `${activeSession.progress}%`, backgroundColor: theme.accent },
              ]} />
            </View>
          </View>
          <View style={styles.sessionStats}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{activeSession.sessionNumber}</Text>
              <Text style={styles.statLabel}>of {preset?.sessions || 4}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats?.todaySessions || 0}</Text>
              <Text style={styles.statLabel}>Today</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatTimerRemaining(stats?.todayTime || 0)}</Text>
              <Text style={styles.statLabel}>Focus Time</Text>
            </View>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.noSessionText}>No active session</Text>
          <Text style={styles.presetName}>{preset?.name || 'Classic'} ({preset?.work || 25}/{preset?.break || 5})</Text>
          <View style={styles.quickActions}>
            <Text style={styles.presetPill}>Start Focus</Text>
          </View>
        </>
      )}
    </View>
  );
}

// ============================================
// Lock Screen Complication (iOS)
// ============================================
export function LockScreenComplication({ data, theme }) {
  const { nextAlarm } = data;

  if (!nextAlarm) {
    return (
      <View style={styles.complication}>
        <Ionicons name="alarm" size={18} color={theme.accent} />
        <Text style={styles.complicationText}>No alarm</Text>
      </View>
    );
  }

  const parts = formatTimeParts(nextAlarm.hour, nextAlarm.minute, true);

  return (
    <View style={styles.complication}>
      <Text style={styles.complicationTime}>{parts.time}</Text>
      <Text style={styles.complicationLabel}>{nextAlarm.label}</Text>
    </View>
  );
}

// ============================================
// StandBy Mode Clock (iOS 17+)
// ============================================
export function StandByClock({ data, theme }) {
  const { time, date, nextAlarm } = data;

  return (
    <View style={styles.standbyClock}>
      <Text style={styles.standbyTime}>{time}</Text>
      <Text style={styles.standbyDate}>{date}</Text>
      {nextAlarm && (
        <View style={styles.standbyNextAlarm}>
          <Ionicons name="alarm" size={16} color={theme.accent} />
          <Text style={styles.standbyNextAlarmText}>
            Next: {formatTimeParts(nextAlarm.hour, nextAlarm.minute, true).time}
          </Text>
        </View>
      )}
    </View>
  );
}

// ============================================
// Helper Functions
// ============================================
function formatRepeatDays(repeatDays = []) {
  if (!repeatDays || repeatDays.length === 0) return 'Once';
  if (repeatDays.length === 7) return 'Every day';
  if (repeatDays.length === 5 && repeatDays.join(',') === '1,2,3,4,5') return 'Weekdays';
  if (repeatDays.length === 2 && repeatDays.join(',') === '0,6') return 'Weekends';
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return repeatDays.map((d) => dayNames[d]).join(', ');
}

// ============================================
// Styles
// ============================================
const styles = StyleSheet.create({
  widgetSmall: {
    flex: 1,
    padding: 12,
    gap: 8,
  },
  widgetMedium: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  widgetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  widgetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#F8FAFC',
  },
  alarmTimeContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  alarmTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
    color: '#FFFFFF',
  },
  alarmPeriod: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#CBD5E1',
  },
  alarmLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: '#94A3B8',
  },
  mainAlarm: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  mainAlarmTime: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  mainAlarmTimeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 48,
    color: '#FFFFFF',
  },
  mainAlarmPeriod: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    color: '#CBD5E1',
  },
  mainAlarmInfo: { flex: 1 },
  mainAlarmLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#F8FAFC',
  },
  mainAlarmDays: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  upcomingList: {
    gap: 8,
    marginTop: 8,
  },
  upcomingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  upcomingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B5C',
  },
  upcomingInfo: { flex: 1 },
  upcomingTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#F8FAFC',
  },
  upcomingLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: '#94A3B8',
  },
  timerTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 28,
    color: '#FFFFFF',
  },
  timerLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: '#94A3B8',
  },
  noTimerText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: '#94A3B8',
  },
  noAlarmText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: '#94A3B8',
  },
  noSessionText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: '#94A3B8',
  },
  widgetHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    color: '#64748B',
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  presetPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,59,92,0.2)',
    borderWidth: 1,
    borderColor: '#FF3B5C',
  },
  sessionProgress: { gap: 8 },
  sessionPhase: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#F59E0B',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sessionTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 42,
    color: '#FFFFFF',
  },
  sessionBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#334155',
    overflow: 'hidden',
  },
  sessionFill: {
    height: '100%',
    borderRadius: 3,
  },
  sessionStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  statItem: { alignItems: 'center' },
  statValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    color: '#FFFFFF',
  },
  statLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    color: '#94A3B8',
  },
  presetName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
  },
  complication: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  complicationTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 24,
    color: '#FFFFFF',
  },
  complicationText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    color: '#94A3B8',
  },
  complicationLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    color: '#64748B',
  },
  standbyClock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  standbyTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 72,
    color: '#FFFFFF',
  },
  standbyDate: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 18,
    color: '#94A3B8',
  },
  standbyNextAlarm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  standbyNextAlarmText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#F59E0B',
  },
});