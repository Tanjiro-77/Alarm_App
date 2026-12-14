import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GlowSwitch from './GlowSwitch';
import { getAlarmSound } from '../constants/sounds';
import {
  formatCountdown,
  formatRepeatDays,
  formatTimeParts,
  getNextOccurrence,
} from '../utils/time';

const CHALLENGE_META = {
  none: null,
  random: { icon: 'shuffle-outline', label: 'Random Mission' },
  shake30: { icon: 'flash-outline', label: '30s Motion' },
  reflex30: { icon: 'locate-outline', label: '30s Reflex' },
  balance30: { icon: 'compass-outline', label: '30s Balance' },
  math: { icon: 'calculator-outline', label: 'Math' },
  stroop: { icon: 'color-palette-outline', label: 'Color Match' },
  order: { icon: 'apps-outline', label: '1→9 Order' },
  steps: { icon: 'walk-outline', label: 'Steps' },
  memory: { icon: 'grid-outline', label: 'Memory' },
  typing: { icon: 'key-outline', label: 'Wake Code' },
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
  const challengeMeta = CHALLENGE_META[alarm.challenge?.type || 'none'];
  const repeatText = formatRepeatDays(alarm.repeatDays);

  return (
    <Pressable
      onPress={onEdit}
      onLongPress={onMore}
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: alarm.enabled ? `${theme.accent}35` : theme.cardBorder,
          opacity: alarm.enabled ? 1 : 0.62,
        },
      ]}
    >
      {/* Subtle Top Line */}
      <View style={styles.topRow}>
        <Text style={[styles.labelText, { color: theme.textSecondary }]} numberOfLines={1}>
          {alarm.label || 'Alarm'}
        </Text>

        <View style={styles.rightMeta}>
          {challengeMeta && (
            <View style={[styles.missionTag, { backgroundColor: theme.cardElevated }]}>
              <Ionicons name={challengeMeta.icon} size={11} color={theme.accent} />
              <Text style={[styles.missionText, { color: theme.textSecondary }]}>
                {challengeMeta.label}
              </Text>
            </View>
          )}
          <Pressable onPress={onMore} hitSlop={10} style={styles.moreBtn}>
            <Ionicons name="ellipsis-horizontal" size={16} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Main Time & Toggle */}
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

      {/* Clean Bottom Row */}
      <View style={styles.bottomRow}>
        <Text style={[styles.metaText, { color: theme.textMuted }]} numberOfLines={1}>
          {repeatText}
          {soundDef.name ? ` • ${soundDef.name}` : ''}
          {alarm.skipNext && alarm.enabled ? ' • Skipping next' : ''}
        </Text>

        {!!countdown && (
          <Text style={[styles.countdownText, { color: theme.accent }]}>{countdown}</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 15,
    marginBottom: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  labelText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    flex: 1,
    paddingRight: 8,
  },
  rightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  missionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  missionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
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
    fontSize: 42,
    letterSpacing: -1,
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
    marginTop: 6,
  },
  metaText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    flex: 1,
    paddingRight: 8,
  },
  countdownText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
});
