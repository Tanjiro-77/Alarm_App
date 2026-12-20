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

const formatChallengeShort = (challengeId) => {
  if (!challengeId || challengeId === 'none') return null;
  return String(challengeId)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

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
  const challengeName = formatChallengeShort(alarm.challengeId);
  const dimStyle = alarm.enabled ? null : styles.dimmed;

  return (
    <Pressable
      onPress={onEdit}
      onLongPress={onMore}
      testID={`alarm-card-${alarm.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${alarm.label || 'Alarm'} at ${parts.time} ${parts.period || ''}`.trim()}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: alarm.enabled ? theme.cardBorder : `${theme.cardBorder}99`,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      {/* Top Line: Label + Badges + Countdown + More */}
      <View style={styles.topRow}>
        <View style={[styles.labelGroup, dimStyle]}>
          <Text style={[styles.labelText, { color: theme.textSecondary }]} numberOfLines={1}>
            {alarm.label || 'Alarm'}
          </Text>

          {alarm.skipNext && alarm.enabled && (
            <View style={[styles.badgePill, { backgroundColor: `${theme.secondary}1F` }]}>
              <Text style={[styles.badgeText, { color: theme.secondary }]}>Skip 1x</Text>
            </View>
          )}

          {challengeName && (
            <View style={[styles.badgePill, { backgroundColor: `${theme.accent}1A` }]}>
              <Ionicons name="flash" size={10} color={theme.accent} />
              <Text style={[styles.badgeText, { color: theme.accent }]} numberOfLines={1}>
                {challengeName}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.topRight}>
          {!!countdown && (
            <View style={[styles.countdownPill, { backgroundColor: `${theme.accent}18` }]}>
              <Text style={[styles.countdownText, { color: theme.accent }]}>{countdown}</Text>
            </View>
          )}
          <Pressable
            onPress={(e) => {
              e?.stopPropagation?.();
              onMore?.();
            }}
            hitSlop={12}
            testID={`alarm-more-${alarm.id}`}
            accessibilityRole="button"
            accessibilityLabel={`More actions for ${alarm.label || 'Alarm'}`}
            style={({ pressed }) => [styles.moreBtn, { opacity: pressed ? 0.4 : 0.7 }]}
          >
            <Ionicons name="ellipsis-horizontal" size={16} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Main Row: Time + Switch */}
      <View style={styles.mainRow}>
        <View style={[styles.timeLine, dimStyle]}>
          <Text style={[styles.timeText, { color: theme.text }]}>{parts.time}</Text>
          {!!parts.period && (
            <Text style={[styles.periodText, { color: theme.textMuted }]}>
              {parts.period}
            </Text>
          )}
        </View>

        <GlowSwitch value={alarm.enabled} onValueChange={onToggle} theme={theme} />
      </View>

      {/* Bottom Row: Repeat Days + Sound Meta */}
      <View style={[styles.bottomRow, dimStyle]}>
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
                      opacity: active ? 1 : 0.32,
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
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 10,
  },
  dimmed: {
    opacity: 0.45,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  labelText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    flexShrink: 1,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countdownPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countdownText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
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
    gap: 8,
  },
  onceText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.75,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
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
    opacity: 0.7,
  },
  soundText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
});