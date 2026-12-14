import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GlowSwitch from './GlowSwitch';
import { getAlarmSound } from '../constants/sounds';
import {
  WEEKDAYS,
  formatCountdown,
  formatRepeatDays,
  formatTimeParts,
  getNextOccurrence,
} from '../utils/time';

const CHALLENGE_META = {
  none: null,
  random: { icon: 'shuffle-outline', label: 'Random' },
  shake30: { icon: 'flash-outline', label: '30s Move' },
  reflex30: { icon: 'locate-outline', label: '30s Reflex' },
  balance30: { icon: 'compass-outline', label: '30s Focus' },
  math: { icon: 'calculator-outline', label: 'Math' },
  shake: { icon: 'phone-portrait-outline', label: 'Shake' },
  memory: { icon: 'grid-outline', label: 'Memory' },
  typing: { icon: 'key-outline', label: 'Code' },
};

export default function AlarmCard({
  alarm,
  now,
  use24Hour,
  theme,
  onToggle,
  onEdit,
  onSkipNext,
  onDuplicate,
  onTestRing,
  onDelete,
}) {
  const [expanded, setExpanded] = useState(false);

  const parts = formatTimeParts(alarm.hour, alarm.minute, use24Hour);
  const nextOcc = alarm.enabled ? getNextOccurrence(alarm, now) : null;
  const countdown = alarm.enabled ? formatCountdown(nextOcc, now) : 'Paused';
  const soundDef = getAlarmSound(alarm.soundId);
  const challengeMeta = CHALLENGE_META[alarm.challenge?.type || 'none'];
  const repeatDays = Array.isArray(alarm.repeatDays) ? alarm.repeatDays : [];

  return (
    <Pressable
      onPress={() => setExpanded((v) => !v)}
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: alarm.enabled ? `${theme.accent}44` : theme.cardBorder,
          opacity: alarm.enabled ? 1 : 0.72,
        },
      ]}
    >
      {/* Top Row: Category + Countdown + Sound */}
      <View style={styles.topRow}>
        <View style={styles.badgesRow}>
          <View style={[styles.catBadge, { backgroundColor: theme.accentSoft }]}>
            <Text style={[styles.catText, { color: theme.accent }]}>
              {alarm.category || 'Schedule'}
            </Text>
          </View>

          {challengeMeta && (
            <View style={[styles.metaBadge, { backgroundColor: theme.secondarySoft }]}>
              <Ionicons name={challengeMeta.icon} size={11} color={theme.secondary} />
              <Text style={[styles.metaText, { color: theme.secondary }]}>
                {challengeMeta.label}
              </Text>
            </View>
          )}

          {alarm.skipNext && alarm.enabled && (
            <View style={[styles.metaBadge, { backgroundColor: 'rgba(239, 68, 68, 0.16)' }]}>
              <Ionicons name="play-skip-forward" size={11} color={theme.danger} />
              <Text style={[styles.metaText, { color: theme.danger }]}>Skipping next</Text>
            </View>
          )}
        </View>

        <Text
          style={[
            styles.countdownText,
            { color: alarm.enabled ? theme.accent : theme.textMuted },
          ]}
        >
          {countdown}
        </Text>
      </View>

      {/* Main Row: Big Time + Label + Switch */}
      <View style={styles.mainRow}>
        <Pressable onPress={onEdit} style={styles.timeBlock}>
          <View style={styles.timeLine}>
            <Text style={[styles.timeText, { color: theme.text }]}>{parts.time}</Text>
            {!!parts.period && (
              <Text style={[styles.periodText, { color: theme.textSecondary }]}>
                {parts.period}
              </Text>
            )}
          </View>
          <Text style={[styles.labelText, { color: theme.textSecondary }]} numberOfLines={1}>
            {alarm.label || 'Alarm'}
          </Text>
        </Pressable>

        <GlowSwitch value={alarm.enabled} onValueChange={onToggle} theme={theme} />
      </View>

      {/* Bottom Row: Day Pills + Sound info */}
      <View style={styles.bottomRow}>
        <View style={styles.daysRow}>
          {repeatDays.length === 0 ? (
            <Text style={[styles.repeatSummary, { color: theme.textMuted }]}>
              {formatRepeatDays(repeatDays)}
            </Text>
          ) : (
            WEEKDAYS.map((wd) => {
              const active = repeatDays.includes(wd.index);
              return (
                <View
                  key={wd.index}
                  style={[
                    styles.dayDot,
                    {
                      backgroundColor: active ? theme.accentSoft : 'transparent',
                      borderColor: active ? theme.accent : theme.cardBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayDotText,
                      { color: active ? theme.accent : theme.textMuted },
                    ]}
                  >
                    {wd.short}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.soundRow}>
          <Ionicons
            name={alarm.soundId === 'silent' ? 'volume-mute-outline' : 'musical-notes-outline'}
            size={12}
            color={theme.textMuted}
          />
          <Text style={[styles.soundText, { color: theme.textMuted }]}>{soundDef.name}</Text>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={theme.textMuted}
            style={{ marginLeft: 4 }}
          />
        </View>
      </View>

      {/* Expandable Action Tray */}
      {expanded && (
        <View style={[styles.actionTray, { borderTopColor: theme.cardBorder }]}>
          <Pressable onPress={onEdit} style={styles.actionBtn}>
            <Ionicons name="create-outline" size={16} color={theme.text} />
            <Text style={[styles.actionText, { color: theme.text }]}>Edit</Text>
          </Pressable>

          {repeatDays.length > 0 && alarm.enabled && (
            <Pressable onPress={onSkipNext} style={styles.actionBtn}>
              <Ionicons
                name="play-skip-forward-outline"
                size={16}
                color={alarm.skipNext ? theme.secondary : theme.text}
              />
              <Text
                style={[
                  styles.actionText,
                  { color: alarm.skipNext ? theme.secondary : theme.text },
                ]}
              >
                {alarm.skipNext ? 'Unskip' : 'Skip 1x'}
              </Text>
            </Pressable>
          )}

          <Pressable onPress={onTestRing} style={styles.actionBtn}>
            <Ionicons name="notifications-outline" size={16} color={theme.accent} />
            <Text style={[styles.actionText, { color: theme.accent }]}>Ring Now</Text>
          </Pressable>

          <Pressable onPress={onDuplicate} style={styles.actionBtn}>
            <Ionicons name="copy-outline" size={16} color={theme.text} />
            <Text style={[styles.actionText, { color: theme.text }]}>Copy</Text>
          </Pressable>

          <Pressable onPress={onDelete} style={styles.actionBtn}>
            <Ionicons name="trash-outline" size={16} color={theme.danger} />
            <Text style={[styles.actionText, { color: theme.danger }]}>Delete</Text>
          </Pressable>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 15,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  catBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  catText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  metaText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  countdownText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    marginLeft: 8,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeBlock: {
    flex: 1,
    paddingRight: 12,
  },
  timeLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  timeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 40,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  periodText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  labelText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  repeatSummary: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  dayDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayDotText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  soundText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  actionTray: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  actionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
});
