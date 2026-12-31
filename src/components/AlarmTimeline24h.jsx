import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LiquidGlass, withAlpha } from './LiquidGlass';
import { formatTimeParts } from '../utils/time';

/**
 * Sleek horizontal 24-hour Apple Liquid Glass Alarm Timeline.
 * Visualizes sleep window, current time needle, and armed alarm pins (tap pin to edit).
 */
export default function AlarmTimeline24h({
  alarms = [],
  settings = {},
  now = new Date(),
  theme,
  onSelectAlarm,
}) {
  const isDark = theme?.isDark !== false;
  const accent = theme?.accent || '#0A84FF';
  const sleepColor = theme?.secondary || '#5E5CE6';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textMuted = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.55)' : '#63636A');

  const enabledAlarms = useMemo(
    () => (Array.isArray(alarms) ? alarms.filter((a) => a.enabled) : []),
    [alarms]
  );

  const nowPct = ((now.getHours() * 60 + now.getMinutes()) / 1440) * 100;
  const bedMins = (Number(settings.bedtimeHour ?? 22) * 60 + Number(settings.bedtimeMinute ?? 45)) % 1440;
  const wakeMins = (Number(settings.wakeTargetHour ?? 6) * 60 + Number(settings.wakeTargetMinute ?? 45)) % 1440;
  const bedPct = (bedMins / 1440) * 100;
  const wakePct = (wakeMins / 1440) * 100;

  if (enabledAlarms.length === 0) return null;

  return (
    <LiquidGlass
      tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'}
      intensity="subtle"
      radius={22}
      style={{ marginBottom: 12 }}
    >
      <View style={styles.wrap}>
        <View style={styles.topRow}>
          <View style={styles.titleRow}>
            <Ionicons name="analytics-outline" size={13} color={accent} />
            <Text style={[styles.title, { color: textColor }]}>24h Schedule</Text>
          </View>
          <Text style={[styles.sub, { color: textMuted }]}>
            {enabledAlarms.length} armed · tap pin to edit
          </Text>
        </View>

        <View
          style={[
            styles.track,
            { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
          ]}
        >
          {/* Sleep window band */}
          {bedPct > wakePct ? (
            <>
              <View
                style={[
                  styles.sleepBand,
                  { left: `${bedPct}%`, right: 0, backgroundColor: withAlpha(sleepColor, 0.28) },
                ]}
              />
              <View
                style={[
                  styles.sleepBand,
                  { left: 0, width: `${wakePct}%`, backgroundColor: withAlpha(sleepColor, 0.28) },
                ]}
              />
            </>
          ) : (
            <View
              style={[
                styles.sleepBand,
                {
                  left: `${bedPct}%`,
                  width: `${Math.max(2, wakePct - bedPct)}%`,
                  backgroundColor: withAlpha(sleepColor, 0.28),
                },
              ]}
            />
          )}

          {/* Current time needle */}
          <View style={[styles.nowNeedle, { left: `${nowPct}%`, backgroundColor: '#FFFFFF' }]} />

          {/* Armed alarm pins */}
          {enabledAlarms.map((alm) => {
            const pct = ((alm.hour * 60 + alm.minute) / 1440) * 100;
            return (
              <Pressable
                key={alm.id}
                hitSlop={8}
                onPress={() => onSelectAlarm?.(alm.id)}
                accessibilityLabel={`Edit ${alm.label || 'Alarm'}`}
                style={[
                  styles.pin,
                  {
                    left: `${Math.max(2, Math.min(98, pct))}%`,
                    backgroundColor: accent,
                    borderColor: isDark ? '#0B0B10' : '#FFFFFF',
                  },
                ]}
              />
            );
          })}
        </View>

        <View style={styles.axisRow}>
          {['00', '06', '12', '18', '24'].map((tick) => (
            <Text key={tick} style={[styles.axisText, { color: textMuted }]}>
              {tick}
            </Text>
          ))}
        </View>

        <View style={styles.legendRow}>
          {enabledAlarms.slice(0, 4).map((alm) => {
            const p = formatTimeParts(alm.hour, alm.minute, settings.use24Hour);
            return (
              <Pressable
                key={alm.id}
                onPress={() => onSelectAlarm?.(alm.id)}
                style={[styles.chip, { backgroundColor: withAlpha(accent, isDark ? 0.16 : 0.1) }]}
              >
                <Text style={[styles.chipText, { color: accent }]}>
                  {p.time}{p.period ? ` ${p.period}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </LiquidGlass>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 13, gap: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  title: { fontFamily: 'Ubuntu_700Bold', fontSize: 12.5 },
  sub: { fontFamily: 'Ubuntu_500Medium', fontSize: 11 },
  track: { height: 22, borderRadius: 999, position: 'relative', justifyContent: 'center', overflow: 'visible' },
  sleepBand: { position: 'absolute', top: 0, bottom: 0, borderRadius: 999 },
  nowNeedle: { position: 'absolute', top: -2, bottom: -2, width: 2, marginLeft: -1, borderRadius: 1, opacity: 0.85 },
  pin: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    borderWidth: 2,
    shadowColor: '#0A84FF',
    shadowOpacity: 0.55,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 1 },
    elevation: 4,
  },
  axisRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2 },
  axisText: { fontFamily: 'Ubuntu_500Medium', fontSize: 10, fontVariant: ['tabular-nums'] },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  chipText: { fontFamily: 'Ubuntu_700Bold', fontSize: 11, fontVariant: ['tabular-nums'] },
});
