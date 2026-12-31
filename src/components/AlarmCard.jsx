import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GlowSwitch from './GlowSwitch';
import { GlassPress, LiquidGlass, withAlpha } from './LiquidGlass';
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
  const isDark = theme?.isDark !== false;
  const parts = formatTimeParts(alarm.hour, alarm.minute, use24Hour);
  const nextOcc = alarm.enabled ? getNextOccurrence(alarm, now) : null;
  const countdown = alarm.enabled ? formatCountdown(nextOcc, now) : '';
  const soundDef = getAlarmSound(alarm.soundId);
  const repeatDays = Array.isArray(alarm.repeatDays) ? alarm.repeatDays : [];
  const snoozeMins = alarm.snoozeMinutes || 3;
  const challengeName = formatChallengeShort(alarm.challengeId);

  const accent = theme?.accent || '#0A84FF';
  const accentSoft = theme?.accentSoft || withAlpha(accent, isDark ? 0.18 : 0.12);
  const secondary = theme?.secondary || '#FF9F0A';
  const secondarySoft = theme?.secondarySoft || withAlpha(secondary, isDark ? 0.16 : 0.12);
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textSecondary =
    theme?.textSecondary || (isDark ? 'rgba(235,235,245,0.82)' : '#2C2C30');
  const textMuted =
    theme?.textMuted || (isDark ? 'rgba(235,235,245,0.52)' : '#63636A');
  const onAccent = theme?.textOnAccent || '#FFFFFF';
  const pillSurface = isDark
    ? 'rgba(255,255,255,0.08)'
    : 'rgba(118,118,128,0.10)';
  const dividerColor =
    theme?.separator ||
    (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(60,60,67,0.10)');

  const radius = ui.isSmall ? 24 : 26;

  return (
    <GlassPress
      onPress={() => onEdit?.(alarm.id)}
      onLongPress={() => (onLongPress ? onLongPress(alarm) : onMore?.(alarm))}
      delayLongPress={380}
      activeScale={0.975}
      testID={`alarm-card-${alarm.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${alarm.label || 'Alarm'} at ${parts.time} ${parts.period || ''}`.trim()}
      accessibilityHint="Tap to edit, hold for quick actions"
      containerStyle={{ marginBottom: ui.isSmall ? 10 : 12 }}
    >
      <LiquidGlass
        tint={isDark ? (alarm.enabled ? theme?.card || '#1C1C1E' : '#141416') : '#FFFFFF'}
        intensity={alarm.enabled ? 'regular' : 'subtle'}
        radius={radius}
        accentColor={alarm.enabled ? accent : undefined}
        borderColor={
          alarm.enabled
            ? withAlpha(accent, isDark ? 0.24 : 0.16)
            : isDark
              ? 'rgba(255,255,255,0.06)'
              : 'rgba(60,60,67,0.05)'
        }
        style={{ opacity: alarm.enabled ? 1 : 0.62 }}
      >
        <View
          style={{
            paddingHorizontal: ui.isSmall ? 16 : 18,
            paddingTop: ui.isSmall ? 14 : 16,
            paddingBottom: ui.isSmall ? 13 : 14,
          }}
        >
          {/* Top Metadata Row */}
          <View style={styles.topRow}>
            <View style={styles.labelGroup}>
              <Text
                style={[
                  styles.labelText,
                  { color: alarm.enabled ? textSecondary : textMuted },
                ]}
                numberOfLines={1}
              >
                {alarm.label || 'Alarm'}
              </Text>

              {alarm.skipNext && alarm.enabled && (
                <View style={[styles.chip, { backgroundColor: secondarySoft }]}>
                  <Ionicons name="play-skip-forward" size={10} color={secondary} />
                  <Text style={[styles.chipText, { color: secondary }]}>Skip once</Text>
                </View>
              )}

              {challengeName && (
                <View style={[styles.chip, { backgroundColor: accentSoft }]}>
                  <Ionicons name="flash" size={10} color={accent} />
                  <Text style={[styles.chipText, { color: accent }]} numberOfLines={1}>
                    {challengeName}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.topRight}>
              {!!countdown && (
                <View style={[styles.countdownPill, { backgroundColor: accentSoft }]}>
                  <Text style={[styles.countdownText, { color: accent }]}>
                    {countdown}
                  </Text>
                </View>
              )}
              <GlassPress
                onPress={(e) => {
                  e?.stopPropagation?.();
                  onMore?.(alarm);
                }}
                hitSlop={10}
                activeScale={0.86}
                testID={`alarm-more-${alarm.id}`}
                accessibilityLabel={`More actions for ${alarm.label || 'Alarm'}`}
                style={[
                  styles.moreBtn,
                  { backgroundColor: pillSurface },
                ]}
              >
                <Ionicons name="ellipsis-horizontal" size={15} color={textSecondary} />
              </GlassPress>
            </View>
          </View>

          {/* Monumental Time + Liquid Glass Switch */}
          <View style={styles.mainRow}>
            <View style={styles.timeLine}>
              <Text
                style={[
                  styles.timeText,
                  {
                    color: alarm.enabled ? textColor : textMuted,
                    fontSize: ui.isSmall ? Math.min(ui.alarmTime, 42) : Math.max(ui.alarmTime, 46),
                    lineHeight: ui.isSmall ? 46 : 52,
                  },
                ]}
              >
                {parts.time}
              </Text>
              {!!parts.period && (
                <View
                  style={[
                    styles.periodPill,
                    {
                      backgroundColor: alarm.enabled ? accentSoft : pillSurface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.periodText,
                      { color: alarm.enabled ? accent : textMuted },
                    ]}
                  >
                    {parts.period}
                  </Text>
                </View>
              )}
            </View>

            <GlowSwitch
              value={alarm.enabled}
              onValueChange={() => onToggle?.(alarm.id)}
              theme={theme}
            />
          </View>

          {/* Soft hairline separator */}
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />

          {/* Repeat Bubbles + Sound & Snooze */}
          <View style={styles.bottomRow}>
            {repeatDays.length > 0 ? (
              <View style={styles.daysRow}>
                {WEEKDAYS.map((wd) => {
                  const active = repeatDays.includes(wd.index);
                  return (
                    <View
                      key={wd.index}
                      style={[
                        styles.dayBubble,
                        {
                          backgroundColor: active
                            ? alarm.enabled
                              ? accent
                              : withAlpha(textMuted, isDark ? 0.28 : 0.18)
                            : pillSurface,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          {
                            color: active
                              ? alarm.enabled
                                ? onAccent
                                : textSecondary
                              : textMuted,
                            opacity: active ? 1 : 0.65,
                          },
                        ]}
                      >
                        {wd.short}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={[styles.oncePill, { backgroundColor: pillSurface }]}>
                <Text style={[styles.onceText, { color: textMuted }]}>One-time</Text>
              </View>
            )}

            <View style={styles.metaRight}>
              {alarm.smartAlarm?.enabled && (
                <Ionicons name="analytics-outline" size={12} color={accent} />
              )}
              {alarm.sunriseGlow && (
                <Ionicons name="sunny-outline" size={12} color={secondary} />
              )}
              {alarm.flipToSnooze && (
                <Ionicons name="phone-portrait-outline" size={11.5} color={textMuted} />
              )}
              <Ionicons
                name={alarm.soundId === 'silent' ? 'volume-mute-outline' : 'musical-note-outline'}
                size={11.5}
                color={textMuted}
              />
              <Text style={[styles.soundText, { color: textMuted }]} numberOfLines={1}>
                {soundDef.name} · {snoozeMins}m
              </Text>
            </View>
          </View>
        </View>
      </LiquidGlass>
    </GlassPress>
  );
}

const styles = StyleSheet.create({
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
    minWidth: 0,
  },
  labelText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
    flexShrink: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 0,
  },
  chipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  countdownPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countdownText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  moreBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginVertical: 2,
  },
  timeLine: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 7,
  },
  timeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 46,
    letterSpacing: -2.0,
    fontVariant: ['tabular-nums'],
  },
  periodPill: {
    marginBottom: 8,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  periodText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 0.4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginTop: 10,
    marginBottom: 10,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dayBubble: {
    width: 23,
    height: 23,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
  },
  oncePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  onceText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  metaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    flexShrink: 1,
    maxWidth: '48%',
  },
  soundText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    flexShrink: 1,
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
