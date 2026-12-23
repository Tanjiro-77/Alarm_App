import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GlowSwitch from './GlowSwitch';
import { getAlarmSound } from '../constants/sounds';
import { useCompactMetrics } from '../hooks/useResponsive';
import {
  WEEKDAYS,
  formatCountdown,
  formatTimeParts,
  getNextOccurrence,
} from '../utils/time';

const CHALLENGE_ACRONYMS = { qr: 'QR', nfc: 'NFC', id: 'ID' };

const formatChallengeShort = (challengeId) => {
  if (!challengeId || challengeId === 'none') return null;
  return String(challengeId)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w+/g, (word) => {
      const lower = word.toLowerCase();
      if (CHALLENGE_ACRONYMS[lower]) return CHALLENGE_ACRONYMS[lower];
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    });
};

function AlarmCard({
  alarm,
  now,
  use24Hour,
  theme,
  onToggle,
  onEdit,
  onMore,
}) {
  const ui = useCompactMetrics();
  const parts = formatTimeParts(alarm.hour, alarm.minute, use24Hour);
  const nextOcc = alarm.enabled ? getNextOccurrence(alarm, now) : null;
  const countdown = alarm.enabled ? formatCountdown(nextOcc, now) : '';
  const soundDef = getAlarmSound(alarm.soundId);
  const repeatDays = Array.isArray(alarm.repeatDays) ? alarm.repeatDays : [];
  const snoozeMins = alarm.snoozeMinutes || 3;
  const challengeName = formatChallengeShort(alarm.challengeId);
  const dimStyle = alarm.enabled ? null : styles.dimmed;

  const daySize = ui.isTiny ? 17 : ui.isSmall ? 19 : 21;

  return (
    <Pressable
      onPress={() => onEdit?.(alarm.id)}
      onLongPress={() => onMore?.(alarm)}
      testID={`alarm-card-${alarm.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${alarm.label || 'Alarm'} at ${parts.time} ${parts.period || ''}`.trim()}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: alarm.enabled ? `${theme.accent}3A` : theme.cardBorder,
          borderRadius: ui.cardRadius,
          paddingHorizontal: ui.isSmall ? 13 : 16,
          paddingVertical: ui.isSmall ? 11 : 14,
          marginBottom: ui.isSmall ? 8 : 10,
          transform: [{ scale: pressed ? 0.985 : 1 }],
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      {/* Subtle matte top wash when armed */}
      <LinearGradient
        pointerEvents="none"
        colors={
          alarm.enabled
            ? [`${theme.accent}13`, `${theme.accent}03`, 'transparent']
            : ['transparent', 'transparent']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Crisp minimal left accent rail */}
      {alarm.enabled && (
        <>
          <View
            pointerEvents="none"
            style={[styles.topRim, { backgroundColor: theme.rim || `${theme.text}14` }]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.activeRail,
              {
                backgroundColor: theme.accent,
                top: ui.isSmall ? 12 : 14,
                bottom: ui.isSmall ? 12 : 14,
              },
            ]}
          />
        </>
      )}

      {/* Top Line: Label + Badges + Countdown + More */}
      <View style={styles.topRow}>
        <View style={[styles.labelGroup, dimStyle]}>
          <Text
            style={[
              styles.labelText,
              { color: theme.textSecondary, fontSize: ui.isSmall ? 12 : 12.5 },
            ]}
            numberOfLines={1}
          >
            {alarm.label || 'Alarm'}
          </Text>

          {alarm.skipNext && alarm.enabled && (
            <View style={[styles.badgePill, { backgroundColor: `${theme.secondary}1C` }]}>
              <Text style={[styles.badgeText, { color: theme.secondary }]}>Skip 1x</Text>
            </View>
          )}

          {challengeName && (
            <View style={[styles.badgePill, { backgroundColor: `${theme.accent}1A` }]}>
              <Ionicons name="flash" size={9.5} color={theme.accent} />
              <Text style={[styles.badgeText, { color: theme.accent }]} numberOfLines={1}>
                {challengeName}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.topRight}>
          {!!countdown && (
            <View style={[styles.countdownPill, { backgroundColor: `${theme.accent}16` }]}>
              <Text style={[styles.countdownText, { color: theme.accent }]}>{countdown}</Text>
            </View>
          )}
          <Pressable
            onPress={(e) => {
              e?.stopPropagation?.();
              onMore?.(alarm);
            }}
            hitSlop={12}
            testID={`alarm-more-${alarm.id}`}
            accessibilityRole="button"
            accessibilityLabel={`More actions for ${alarm.label || 'Alarm'}`}
            style={({ pressed }) => [styles.moreBtn, { opacity: pressed ? 0.4 : 0.7 }]}
          >
            <Ionicons name="ellipsis-horizontal" size={15} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Main Row: Time + Switch */}
      <View style={[styles.mainRow, { marginVertical: ui.isSmall ? 1 : 3 }]}>
        <View style={[styles.timeLine, dimStyle]}>
          <Text
            style={[
              styles.timeText,
              {
                color: theme.text,
                fontSize: ui.alarmTime,
                lineHeight: ui.alarmTime + 4,
              },
            ]}
          >
            {parts.time}
          </Text>
          {!!parts.period && (
            <Text
              style={[
                styles.periodText,
                {
                  color: alarm.enabled ? theme.accent : theme.textMuted,
                  fontSize: ui.alarmPeriod,
                },
              ]}
            >
              {parts.period}
            </Text>
          )}
        </View>

        <GlowSwitch
          value={alarm.enabled}
          onValueChange={() => onToggle?.(alarm.id)}
          theme={theme}
          compact={ui.isSmall}
        />
      </View>

      {/* Bottom Row: Repeat Days + Sound Meta */}
      <View style={[styles.bottomRow, dimStyle, { marginTop: ui.isSmall ? 5 : 7 }]}>
        {repeatDays.length === 0 ? (
          <View style={[styles.oncePill, { backgroundColor: `${theme.textMuted}16` }]}>
            <Text style={[styles.onceText, { color: theme.textMuted }]}>One-time</Text>
          </View>
        ) : (
          <View style={styles.daysRow}>
            {WEEKDAYS.map((wd) => {
              const active = repeatDays.includes(wd.index);
              return (
                <View
                  key={wd.index}
                  style={[
                    styles.dayPill,
                    {
                      width: daySize,
                      height: daySize,
                      borderRadius: daySize / 2,
                      backgroundColor: active ? `${theme.accent}20` : 'transparent',
                      borderColor: active ? `${theme.accent}4C` : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      {
                        fontSize: ui.isTiny ? 8.5 : 9.5,
                        color: active ? theme.accent : theme.textMuted,
                        opacity: active ? 1 : 0.4,
                      },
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
            size={10.5}
            color={theme.textMuted}
          />
          <Text
            style={[
              styles.soundText,
              { color: theme.textMuted, fontSize: ui.isSmall ? 10 : 10.5 },
            ]}
            numberOfLines={1}
          >
            {soundDef.name} · {snoozeMins}m
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: StyleSheet.hairlineWidth,
  },
  activeRail: {
    position: 'absolute',
    left: 0,
    width: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  dimmed: {
    opacity: 0.44,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
    gap: 8,
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  labelText: {
    fontFamily: 'Ubuntu_500Medium',
    flexShrink: 1,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 9.5,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countdownPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countdownText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  moreBtn: {
    padding: 2,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  timeText: {
    fontFamily: 'Ubuntu_500Medium',
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  periodText: {
    fontFamily: 'Ubuntu_500Medium',
    letterSpacing: 0.4,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  oncePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  onceText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dayPill: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: 'Ubuntu_500Medium',
  },
  soundMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: '45%',
    opacity: 0.78,
  },
  soundText: {
    fontFamily: 'Ubuntu_400Regular',
  },
});

export default React.memo(AlarmCard, (prev, next) => {
  const prevMin = Math.floor(prev.now.getTime() / 60000);
  const nextMin = Math.floor(next.now.getTime() / 60000);
  return (
    prev.alarm === next.alarm &&
    prev.use24Hour === next.use24Hour &&
    prev.theme === next.theme &&
    prevMin === nextMin
  );
});
