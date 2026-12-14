import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GlowSwitch from './GlowSwitch';
import { getAlarmSound } from '../constants/sounds';
import {
  WEEKDAYS,
  formatCountdown,
  formatTimeParts,
  getNextOccurrence,
} from '../utils/time';

export default function AlarmCard({
  alarm,
  now,
  use24Hour,
  theme,
  onToggle,
  onEdit,
  onMore,
}) {
  const parts = formatTimeParts(alarm.hour, alarm.minute, use24Hour);
  const nextOcc = alarm.enabled ? getNextOccurrence(alarm, now) : null;
  const countdown = alarm.enabled ? formatCountdown(nextOcc, now) : '';
  const soundDef = getAlarmSound(alarm.soundId);
  const repeatDays = Array.isArray(alarm.repeatDays) ? alarm.repeatDays : [];
  const snoozeMins = alarm.snoozeMinutes || 3;

  return (
    <Pressable
      onPress={onEdit}
      onLongPress={onMore}
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: alarm.enabled ? `${theme.accent}3D` : theme.cardBorder,
          opacity: alarm.enabled ? 1 : 0.6,
        },
      ]}
    >
      {/* Top Line: Label + Quick Status + More */}
      <View style={styles.topRow}>
        <View style={styles.labelGroup}>
          {alarm.enabled && <View style={[styles.liveDot, { backgroundColor: theme.accent }]} />}
          <Text style={[styles.labelText, { color: theme.textSecondary }]} numberOfLines={1}>
            {alarm.label || 'Alarm'}
          </Text>
          {alarm.skipNext && alarm.enabled && (
            <View style={[styles.skipBadge, { backgroundColor: theme.secondarySoft }]}>
              <Text style={[styles.skipBadgeText, { color: theme.secondary }]}>Skip 1x</Text>
            </View>
          )}
        </View>

        <View style={styles.topRight}>
          {!!countdown && (
            <Text style={[styles.countdownText, { color: theme.accent }]}>{countdown}</Text>
          )}
          <Pressable onPress={onMore} hitSlop={12} style={styles.moreBtn}>
            <Ionicons name="ellipsis-horizontal" size={16} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Main Row: Big Crisp Time + Switch */}
      <View style={styles.mainRow}>
        <View style={styles.timeLine}>
          <Text style={[styles.timeText, { color: theme.text }]}>{parts.time}</Text>
          {!!parts.period && (
            <Text style={[styles.periodText, { color: theme.textSecondary }]}>
              {parts.period}
            </Text>
          )}
        </View>

        <GlowSwitch value={alarm.enabled} onValueChange={onToggle} theme={theme} />
      </View>

      {/* Bottom Row: Crisp 7-Day Indicators + Sound & Snooze */}
      <View style={styles.bottomRow}>
        {repeatDays.length === 0 ? (
          <View style={[styles.oncePill, { backgroundColor: theme.cardElevated }]}>
            <Text style={[styles.onceText, { color: theme.textSecondary }]}>One-time</Text>
          </View>
        ) : (
          <View style={styles.daysRow}>
            {WEEKDAYS.map((wd) => {
              const active = repeatDays.includes(wd.index);
              return (
                <View
                  key={wd.index}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: active ? theme.accentSoft : 'transparent',
                      borderColor: active ? `${theme.accent}66` : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: active ? theme.accent : theme.textMuted },
                    ]}
                  >
                    {wd.short}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.soundMeta}>
          <Ionicons
            name={alarm.soundId === 'silent' ? 'volume-mute-outline' : 'musical-note-outline'}
            size={12}
            color={theme.textMuted}
          />
          <Text style={[styles.soundText, { color: theme.textMuted }]} numberOfLines={1}>
            {soundDef.name} • {snoozeMins}m
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 15,
    marginBottom: 11,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    paddingRight: 8,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  labelText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    flexShrink: 1,
  },
  skipBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  skipBadgeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countdownText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  moreBtn: {
    padding: 2,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  timeLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  timeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 44,
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
  periodText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  oncePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  onceText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dayChip: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
  },
  soundMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '46%',
  },
  soundText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
});
