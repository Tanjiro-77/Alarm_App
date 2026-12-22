import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GlowSwitch from './GlowSwitch';
import { getAlarmSound } from '../constants/sounds';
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
          borderColor: alarm.enabled ? `${theme.accent}42` : theme.cardBorder,
          transform: [{ scale: pressed ? 0.982 : 1 }],
          opacity: pressed ? 0.92 : 1,
          shadowColor: alarm.enabled ? theme.accent : '#000',
          shadowOpacity: alarm.enabled ? 0.14 : 0,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
        },
      ]}
    >
      {/* Layered specular glass gradient when armed */}
      <LinearGradient
        pointerEvents="none"
        colors={
          alarm.enabled
            ? [`${theme.accent}1A`, `${theme.accent}05`, 'transparent']
            : ['rgba(255,255,255,0.03)', 'transparent']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle Top Rim & Active Left Accent Rail */}
      {alarm.enabled && (
        <>
          <View
            pointerEvents="none"
            style={[styles.topRim, { backgroundColor: `${theme.text}20` }]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.activeRail,
              {
                backgroundColor: theme.accent,
                shadowColor: theme.accent,
              },
            ]}
          />
        </>
      )}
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
            <Text
              style={[
                styles.periodText,
                { color: alarm.enabled ? theme.accent : theme.textMuted },
              ]}
            >
              {parts.period}
            </Text>
          )}
        </View>

        <GlowSwitch value={alarm.enabled} onValueChange={onToggle} theme={theme} />
      </View>

      {/* Bottom Row: Repeat Days + Sound Meta */}
      <View style={[styles.bottomRow, dimStyle]}>
        {repeatDays.length === 0 ? (
          <View style={[styles.oncePill, { backgroundColor: `${theme.textMuted}18` }]}>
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
                      backgroundColor: active ? `${theme.accent}22` : 'transparent',
                      borderColor: active ? `${theme.accent}55` : 'transparent',
                    },
                  ]}
                >
                  <Text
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
                </View>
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
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginBottom: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1,
  },
  activeRail: {
    position: 'absolute',
    left: 0,
    top: 16,
    bottom: 16,
    width: 3.5,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: { width: 2, height: 0 },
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
    fontSize: 44,
    letterSpacing: -1.6,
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
  oncePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  onceText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dayPill: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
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
    opacity: 0.7,
  },
  soundText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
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