import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { formatTimeParts, getNextOccurrence } from '../utils/time';
import { GlassPress, LiquidGlass, isLightSurface, withAlpha } from './LiquidGlass';

const WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Apple iOS 26 Liquid Glass 24-Hour Timeline Pill.
 * Smooth gradient sweep track with luminous circular alarm & bedtime droplet pins.
 */
function WakeTimelineCard({ alarms, now, use24Hour, theme, bedtime, onSelectAlarm }) {
  const markers = useMemo(() => {
    const startMs = now.getTime();
    const endMs = startMs + WINDOW_MS;
    const list = [];

    for (const alarm of alarms) {
      if (!alarm?.enabled) continue;
      const nextDate = getNextOccurrence(alarm, now);
      if (!nextDate) continue;
      const ms = nextDate.getTime();
      if (ms < startMs || ms > endMs) continue;
      const ratio = Math.max(0.04, Math.min(0.96, (ms - startMs) / WINDOW_MS));
      const p = formatTimeParts(alarm.hour, alarm.minute, use24Hour);
      list.push({
        id: alarm.id,
        ratio,
        label: alarm.label || 'Alarm',
        time: `${p.time}${p.period ? ` ${p.period}` : ''}`,
        hasChallenge: Boolean(alarm.challengeId && alarm.challengeId !== 'none'),
        kind: 'alarm',
      });
    }

    if (bedtime && typeof bedtime.hour === 'number' && typeof bedtime.minute === 'number') {
      const candidate = new Date(now);
      candidate.setHours(bedtime.hour, bedtime.minute, 0, 0);
      if (candidate.getTime() <= startMs) {
        candidate.setDate(candidate.getDate() + 1);
      }
      const ms = candidate.getTime();
      if (ms >= startMs && ms <= endMs) {
        const ratio = Math.max(0.05, Math.min(0.95, (ms - startMs) / WINDOW_MS));
        list.push({
          id: '__bedtime__',
          ratio,
          label: 'Bedtime',
          time: formatTimeParts(bedtime.hour, bedtime.minute, use24Hour).time,
          kind: 'bedtime',
        });
      }
    }

    return list.sort((a, b) => a.ratio - b.ratio);
  }, [alarms, now, use24Hour, bedtime]);

  const alarmMarkers = markers.filter((m) => m.kind === 'alarm');
  if (alarmMarkers.length === 0) return null;

  const endHour = new Date(now.getTime() + WINDOW_MS);
  const midHour = new Date(now.getTime() + WINDOW_MS / 2);
  const nowLabel = formatTimeParts(now.getHours(), now.getMinutes(), use24Hour).time;
  const midLabel = formatTimeParts(midHour.getHours(), midHour.getMinutes(), use24Hour).time;
  const endLabel = formatTimeParts(endHour.getHours(), endHour.getMinutes(), use24Hour).time;
  const nextAlarmRatio = alarmMarkers[0]?.ratio ?? 0;

  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);
  const accent = theme?.accent || '#0A84FF';
  const accentEnd = theme?.accentGradEnd || '#64D2FF';
  const secondary = theme?.secondary || '#FF9F0A';
  const textColor = theme?.text || (isLight ? '#000000' : '#FFFFFF');
  const textSecondary =
    theme?.textSecondary || (isLight ? '#2C2C30' : 'rgba(235,235,245,0.82)');
  const textMuted =
    theme?.textMuted || (isLight ? '#63636A' : 'rgba(235,235,245,0.54)');
  const onAccent = theme?.textOnAccent || '#FFFFFF';
  const trackBg = isLight
    ? 'rgba(118,118,128,0.14)'
    : 'rgba(255,255,255,0.10)';

  return (
    <LiquidGlass
      tint={isLight ? '#FFFFFF' : theme?.card || '#1C1C1E'}
      intensity="regular"
      radius={24}
      accentColor={accent}
      style={styles.outer}
    >
      <View style={styles.inner}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Ionicons name="time-outline" size={14} color={accent} />
            <Text style={[styles.title, { color: textSecondary }]}>
              Next 24 Hours
            </Text>
          </View>
          <View style={[styles.countPill, { backgroundColor: withAlpha(accent, isLight ? 0.12 : 0.18) }]}>
            <Text style={[styles.countText, { color: accent }]}>
              {alarmMarkers.length} {alarmMarkers.length === 1 ? 'alarm' : 'alarms'}
            </Text>
          </View>
        </View>

        {/* Smooth Capsule Track */}
        <View style={styles.trackArea}>
          <View style={[styles.trackBase, { backgroundColor: trackBg }]}>
            <LinearGradient
              colors={[accent, accentEnd]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[
                styles.trackFill,
                { width: `${Math.max(nextAlarmRatio * 100, 8)}%` },
              ]}
            />
          </View>

          {/* Now Marker */}
          <View
            style={[
              styles.nowDot,
              {
                backgroundColor: textColor,
                borderColor: isLight ? '#FFFFFF' : '#1C1C1E',
              },
            ]}
          />

          {/* Luminous Droplet Pins */}
          {markers.map((marker) => {
            const isBed = marker.kind === 'bedtime';
            const pinColor = isBed
              ? secondary
              : marker.hasChallenge
                ? accentEnd
                : accent;
            return (
              <GlassPress
                key={marker.id}
                onPress={() => {
                  if (!isBed) onSelectAlarm?.(marker.id);
                }}
                hitSlop={10}
                disabled={isBed}
                activeScale={0.84}
                accessibilityRole={isBed ? undefined : 'button'}
                accessibilityLabel={`${marker.label} at ${marker.time}`}
                containerStyle={[styles.pinPos, { left: `${marker.ratio * 100}%` }]}
              >
                <View
                  style={[
                    styles.pinDot,
                    {
                      backgroundColor: pinColor,
                      borderColor: isLight ? '#FFFFFF' : 'rgba(28,28,30,0.9)',
                      shadowColor: pinColor,
                    },
                  ]}
                >
                  <Ionicons
                    name={isBed ? 'moon' : marker.hasChallenge ? 'flash' : 'alarm'}
                    size={9.5}
                    color={onAccent}
                  />
                </View>
              </GlassPress>
            );
          })}
        </View>

        <View style={styles.axisRow}>
          <Text style={[styles.axisText, { color: textColor }]}>Now · {nowLabel}</Text>
          <Text style={[styles.axisText, { color: textMuted }]}>{midLabel}</Text>
          <Text style={[styles.axisText, { color: textMuted }]}>{endLabel}</Text>
        </View>
      </View>
    </LiquidGlass>
  );
}

export default React.memo(WakeTimelineCard);

const styles = StyleSheet.create({
  outer: {
    marginBottom: 14,
  },
  inner: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  trackArea: {
    height: 26,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBase: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 999,
  },
  nowDot: {
    position: 'absolute',
    left: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  pinPos: {
    position: 'absolute',
    marginLeft: -10,
  },
  pinDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.5,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 7,
  },
  axisText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
});
