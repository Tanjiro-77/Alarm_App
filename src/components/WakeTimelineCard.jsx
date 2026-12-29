import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { formatTimeParts, getNextOccurrence } from '../utils/time';
import { isLightSurface, withAlpha } from './LiquidGlass';

const WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Compact 24-hour wake timeline strip showing upcoming armed alarms from Now → +24h.
 * Tapping any pin opens that alarm directly for fast editing.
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
      const ratio = Math.max(0.03, Math.min(0.97, (ms - startMs) / WINDOW_MS));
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
        const ratio = Math.max(0.04, Math.min(0.96, (ms - startMs) / WINDOW_MS));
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

  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);
  const glassBg = isLight
    ? 'rgba(255,255,255,0.72)'
    : withAlpha(theme.card, 0.72, 'rgba(18,24,40,0.72)');
  const glassBorder = isLight
    ? 'rgba(255,255,255,0.85)'
    : withAlpha(theme.accent, 0.24, 'rgba(180,204,255,0.22)');
  const specularPeak = isLight ? 'rgba(255,255,255,0.96)' : 'rgba(232,242,255,0.42)';
  const bottomRimPeak = isLight ? 'rgba(255,255,255,0.58)' : withAlpha(theme.accent, 0.26);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: glassBg,
          borderColor: glassBorder,
          shadowColor: isLight ? '#1E293B' : '#000000',
          shadowOpacity: isLight ? 0.08 : 0.28,
        },
      ]}
    >
      {/* Liquid Glass primary body sheen */}
      <LinearGradient
        pointerEvents="none"
        colors={
          isLight
            ? ['rgba(255,255,255,0.72)', 'rgba(244,248,255,0.22)', 'rgba(218,228,252,0.06)']
            : ['rgba(218,232,255,0.13)', 'rgba(156,184,240,0.03)', 'rgba(8,12,24,0.02)']
        }
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Delicate chromatic caustic sweep */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          withAlpha(theme.accent, isLight ? 0.08 : 0.14),
          'transparent',
          withAlpha(theme.secondary || theme.accentGradEnd || theme.accent, isLight ? 0.05 : 0.09),
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />
      {/* 1px optical inner bevel */}
      <View
        pointerEvents="none"
        style={[
          styles.innerBevel,
          {
            borderColor: isLight ? 'rgba(255,255,255,0.7)' : 'rgba(220,234,255,0.1)',
          },
        ]}
      />
      {/* 1px specular top rim */}
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', specularPeak, 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.specularTop}
      />
      {/* Specular bottom bounce hairline */}
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', bottomRimPeak, 'transparent']}
        start={{ x: 0.05, y: 0.5 }}
        end={{ x: 0.95, y: 0.5 }}
        style={styles.specularBottom}
      />
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="pulse-outline" size={13} color={theme.accent} />
          <Text style={[styles.title, { color: theme.textSecondary }]}>
            NEXT 24H TIMELINE
          </Text>
        </View>
        <Text style={[styles.countText, { color: theme.accent }]}>
          {alarmMarkers.length} {alarmMarkers.length === 1 ? 'ring' : 'rings'}
        </Text>
      </View>

      {/* Track */}
      <View style={styles.trackWrap}>
        <View style={[styles.trackBase, { backgroundColor: `${theme.text}14` }]}>
          <LinearGradient
            colors={[theme.accent, theme.accentGradEnd || theme.secondary, `${theme.text}28`]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.trackFill}
          />
        </View>

        {/* Current time indicator */}
        <View style={[styles.nowDot, { backgroundColor: theme.text, shadowColor: theme.text }]} />

        {/* Alarm & Bedtime Pins */}
        {markers.map((marker) => {
          const isBed = marker.kind === 'bedtime';
          const pinColor = isBed
            ? theme.secondary
            : marker.hasChallenge
            ? theme.accentGradEnd || theme.accent
            : theme.accent;

          return (
            <Pressable
              key={marker.id}
              onPress={() => {
                if (!isBed) onSelectAlarm?.(marker.id);
              }}
              hitSlop={10}
              disabled={isBed}
              accessibilityRole={isBed ? undefined : 'button'}
              accessibilityLabel={`${marker.label} at ${marker.time}`}
              style={({ pressed }) => [
                styles.pinWrap,
                {
                  left: `${marker.ratio * 100}%`,
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.pinDot,
                  {
                    backgroundColor: pinColor,
                    borderColor: theme.card,
                    shadowColor: pinColor,
                  },
                ]}
              >
                <Ionicons
                  name={isBed ? 'moon' : marker.hasChallenge ? 'flash' : 'alarm'}
                  size={8}
                  color="#FFFFFF"
                />
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Labels */}
      <View style={styles.axisRow}>
        <Text style={[styles.axisText, { color: theme.textMuted }]}>Now · {nowLabel}</Text>
        <Text style={[styles.axisText, { color: theme.textMuted }]}>{midLabel}</Text>
        <Text style={[styles.axisText, { color: theme.textMuted }]}>+24h · {endLabel}</Text>
      </View>
    </View>
  );
}

export default React.memo(WakeTimelineCard);

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginBottom: 14,
    overflow: 'hidden',
    position: 'relative',
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  innerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1.2,
  },
  specularBottom: {
    position: 'absolute',
    bottom: 0,
    left: 20,
    right: 20,
    height: StyleSheet.hairlineWidth,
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
    fontSize: 10,
    letterSpacing: 1.1,
  },
  countText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  trackWrap: {
    height: 24,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBase: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  trackFill: {
    width: '100%',
    height: '100%',
    opacity: 0.72,
  },
  nowDot: {
    position: 'absolute',
    left: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    shadowOpacity: 0.85,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  pinWrap: {
    position: 'absolute',
    marginLeft: -9,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.7,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 4,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  axisText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
    opacity: 0.75,
  },
});
