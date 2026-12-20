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
      testID={`alarm-card-${alarm.id}`}
      accessibilityLabel={`${alarm.label || 'Alarm'} at ${parts.time} ${parts.period || ''}`.trim()}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
          opacity: pressed ? 0.78 : alarm.enabled ? 1 : 0.48,
        },
      ]}
    >
      {/* Top Line: Label + Countdown + More */}
      <View style={styles.topRow}>
        <View style={styles.labelGroup}>
          <Text style={[styles.labelText, { color: theme.textSecondary }]} numberOfLines={1}>
            {alarm.label || 'Alarm'}
          </Text>
          {alarm.skipNext && alarm.enabled && (
            <Text style={[styles.skipText, { color: theme.secondary }]}>• Skip 1x</Text>
          )}
        </View>

        <View style={styles.topRight}>
          {!!countdown && (
            <Text style={[styles.countdownText, { color: theme.accent }]}>{countdown}</Text>
          )}
          <Pressable
            onPress={onMore}
            hitSlop={12}
            testID={`alarm-more-${alarm.id}`}
            accessibilityLabel={`More actions for ${alarm.label || 'Alarm'}`}
            style={({ pressed }) => [styles.moreBtn, { opacity: pressed ? 0.45 : 0.65 }]}
          >
            <Ionicons name="ellipsis-horizontal" size={16} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Main Row: Crisp Time + Switch */}
      <View style={styles.mainRow}>
        <View style={styles.timeLine}>
          <Text style={[styles.timeText, { color: theme.text }]}>{parts.time}</Text>
          {!!parts.period && (
            <Text style={[styles.periodText, { color: theme.textMuted }]}>
              {parts.period}
            </Text>
          )}
        </View>

        <GlowSwitch value={alarm.enabled} onValueChange={onToggle} theme={theme} />
      </View>

      {/* Bottom Row: Borderless Days + Sound Meta */}
      <View style={styles.bottomRow}>
        {repeatDays.length === 0 ? (
          <Text style={[styles.onceText, { color: theme.textMuted }]}>One-time</Text>
        ) : (
          <View style={styles.daysRow}>
            {WEEKDAYS.map((wd) => {
              const active = repeatDays.includes(wd.index);
              return (
                <Text
                  key={wd.index}
                  style={[
                    styles.dayText,
                    {
                      color: active ? theme.accent : theme.textMuted,
                      opacity: active ? 1 : 0.35,
                    },
                  ]}
                >
                  {wd.short}
                </Text>
              );
            })}
          </View>
        )}

        <View style={styles.soundMeta}>
          <Ionicons
            name={alarm.soundId === 'silent' ? 'volume-mute-outline' : 'musical-note-outline'}
            size={11}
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
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginBottom: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    paddingRight: 8,
  },
  labelText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    flexShrink: 1,
  },
  skipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countdownText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.9,
  },
  moreBtn: {
    padding: 2,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  timeLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  timeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 40,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  periodText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  onceText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.75,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  soundMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '46%',
    opacity: 0.65,
  },
  soundText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
});