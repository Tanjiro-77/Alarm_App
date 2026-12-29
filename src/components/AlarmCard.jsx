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
  onLongPress,
}) {
  const ui = useCompactMetrics();
  const isDark = theme.isDark !== false;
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
      onPress={() => onEdit?.(alarm.id)}
      onLongPress={() => (onLongPress ? onLongPress(alarm) : onMore?.(alarm))}
      delayLongPress={380}
      testID={`alarm-card-${alarm.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${alarm.label || 'Alarm'} at ${parts.time} ${parts.period || ''}`.trim()}
      accessibilityHint="Tap to edit, hold for quick actions"
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: isDark
            ? alarm.enabled
              ? 'rgba(255,255,255,0.08)'
              : 'rgba(255,255,255,0.045)'
            : alarm.enabled
              ? 'rgba(255,255,255,0.88)'
              : 'rgba(255,255,255,0.68)',
          borderColor: alarm.enabled
            ? `${theme.accent}52`
            : isDark
              ? 'rgba(255,255,255,0.12)'
              : 'rgba(15,23,42,0.08)',
          borderRadius: ui.isSmall ? 20 : 24,
          paddingHorizontal: ui.isSmall ? 15 : 18,
          paddingVertical: ui.isSmall ? 13 : 16,
          marginBottom: ui.isSmall ? 10 : 12,
          shadowColor: alarm.enabled ? theme.accent : '#000',
          shadowOpacity: isDark ? (alarm.enabled ? 0.18 : 0.08) : (alarm.enabled ? 0.12 : 0.05),
          shadowRadius: alarm.enabled ? 14 : 8,
          shadowOffset: { width: 0, height: 6 },
          elevation: alarm.enabled ? 3 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      {/* Layered Apple Liquid Glass refraction fill */}
      <LinearGradient
        pointerEvents="none"
        colors={
          alarm.enabled
            ? isDark
              ? [
                  'rgba(255,255,255,0.11)',
                  `${theme.accent}22`,
                  `${theme.accentGradEnd || theme.secondary}0E`,
                  'rgba(255,255,255,0.01)',
                ]
              : [
                  'rgba(255,255,255,0.95)',
                  `${theme.accent}14`,
                  `${theme.accentGradEnd || theme.secondary}08`,
                  'rgba(255,255,255,0.60)',
                ]
            : isDark
              ? ['rgba(255,255,255,0.055)', 'rgba(255,255,255,0.01)', 'transparent']
              : ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.45)']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Crisp specular top rim highlight */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          'transparent',
          isDark
            ? alarm.enabled
              ? 'rgba(255,255,255,0.48)'
              : 'rgba(255,255,255,0.22)'
            : 'rgba(255,255,255,0.96)',
          'transparent',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.topRim}
      />

      {/* Subtle bottom inner bounce rim for glass thickness */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          'transparent',
          isDark
            ? alarm.enabled
              ? `${theme.accent}36`
              : 'rgba(255,255,255,0.08)'
            : 'rgba(15,23,42,0.05)',
          'transparent',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.bottomRim}
      />

      {/* Glowing gradient energy rail when armed */}
      {alarm.enabled && (
        <LinearGradient
          pointerEvents="none"
          colors={[theme.accent, theme.accentGradEnd || theme.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[
            styles.activeRail,
            {
              shadowColor: theme.accent,
              shadowOpacity: 0.72,
              shadowRadius: 8,
              shadowOffset: { width: 2, height: 0 },
            },
          ]}
        />
      )}
      {/* Top Line: Label + Badges + Countdown + More */}
      <View style={styles.topRow}>
        <View style={[styles.labelGroup, dimStyle]}>
          <Text style={[styles.labelText, { color: theme.textSecondary }]} numberOfLines={1}>
            {alarm.label || 'Alarm'}
          </Text>

          {alarm.skipNext && alarm.enabled && (
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: `${theme.secondary}24`,
                  borderColor: `${theme.secondary}44`,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <Ionicons name="play-skip-forward" size={9.5} color={theme.secondary} />
              <Text style={[styles.badgeText, { color: theme.secondary }]}>Skip 1x</Text>
            </View>
          )}

          {challengeName && (
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: `${theme.accent}1E`,
                  borderColor: `${theme.accent}3A`,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <Ionicons name="flash" size={10} color={theme.accent} />
              <Text style={[styles.badgeText, { color: theme.accent }]} numberOfLines={1}>
                {challengeName}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.topRight}>
          {!!countdown && (
            <View
              style={[
                styles.countdownPill,
                {
                  backgroundColor: isDark ? `${theme.accent}22` : `${theme.accent}14`,
                  borderColor: `${theme.accent}40`,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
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
            style={({ pressed }) => [styles.moreBtn, { opacity: pressed ? 0.4 : 0.72 }]}
          >
            <Ionicons name="ellipsis-horizontal" size={16} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Main Row: Time + Switch */}
      <View style={styles.mainRow}>
        <View style={[styles.timeLine, dimStyle]}>
          <Text style={[styles.timeText, { color: theme.text, fontSize: ui.alarmTime }]}>{parts.time}</Text>
          {!!parts.period && (
            <View
              style={{
                marginLeft: 6,
                marginBottom: 4,
                paddingHorizontal: 8,
                paddingVertical: 2.5,
                borderRadius: 9,
                backgroundColor: alarm.enabled
                  ? isDark
                    ? `${theme.accent}24`
                    : `${theme.accent}14`
                  : isDark
                    ? 'rgba(255,255,255,0.06)'
                    : 'rgba(15,23,42,0.04)',
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: alarm.enabled
                  ? `${theme.accent}4A`
                  : isDark
                    ? 'rgba(255,255,255,0.12)'
                    : 'rgba(15,23,42,0.08)',
              }}
            >
              <Text
                style={[
                  styles.periodText,
                  { color: alarm.enabled ? theme.accent : theme.textMuted },
                ]}
              >
                {parts.period}
              </Text>
            </View>
          )}
        </View>

        <GlowSwitch value={alarm.enabled} onValueChange={() => onToggle?.(alarm.id)} theme={theme} />
      </View>

      {/* Bottom Row: Repeat Days + Sound Meta */}
      <View style={[styles.bottomRow, dimStyle]}>
        {repeatDays.length === 0 ? (
          <View
            style={[
              styles.oncePill,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.05)',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)',
                borderWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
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
                      backgroundColor: active
                        ? isDark
                          ? `${theme.accent}28`
                          : `${theme.accent}16`
                        : 'transparent',
                      borderColor: active ? `${theme.accent}5E` : 'transparent',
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
          {alarm.smartAlarm?.enabled && (
            <Ionicons name="analytics-outline" size={11} color={theme.accent} />
          )}
          {alarm.sunriseGlow && (
            <Ionicons name="sunny-outline" size={11} color={theme.secondary} />
          )}
          {alarm.flipToSnooze && (
            <Ionicons name="phone-portrait-outline" size={10.5} color={theme.textMuted} />
          )}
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
    left: 20,
    right: 20,
    height: 1,
  },
  bottomRim: {
    position: 'absolute',
    bottom: 0,
    left: 28,
    right: 28,
    height: 1,
  },
  activeRail: {
    position: 'absolute',
    left: 0,
    top: 14,
    bottom: 14,
    width: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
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
    alignItems: 'flex-end',
    gap: 4,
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