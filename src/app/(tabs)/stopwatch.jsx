import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useResponsiveLayout } from '../../hooks/useResponsive';
import { formatStopwatch } from '../../utils/time';

export default function StopwatchTabScreen() {
  const insets = useSafeAreaInsets();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const { theme, haptic } = useAlarmStore();

  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState([]); // { id, splitMs, totalMs }

  const startEpochRef = useRef(0);
  const baseElapsedRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    startEpochRef.current = Date.now();
    const id = setInterval(() => {
      setElapsedMs(baseElapsedRef.current + (Date.now() - startEpochRef.current));
    }, 45);
    return () => clearInterval(id);
  }, [running]);

  const toggle = () => {
    haptic('medium');
    if (running) {
      const total = baseElapsedRef.current + (Date.now() - startEpochRef.current);
      baseElapsedRef.current = total;
      setElapsedMs(total);
      setRunning(false);
    } else {
      setRunning(true);
    }
  };

  const reset = () => {
    haptic('light');
    setRunning(false);
    baseElapsedRef.current = 0;
    setElapsedMs(0);
    setLaps([]);
  };

  const recordLap = () => {
    if (elapsedMs === 0) return;
    haptic('light');
    const prevTotal = laps[0]?.totalMs || 0;
    const splitMs = Math.max(0, elapsedMs - prevTotal);
    setLaps((prev) => [
      { id: prev.length + 1, splitMs, totalMs: elapsedMs },
      ...prev,
    ]);
  };

  const { fastestId, slowestId } = useMemo(() => {
    if (laps.length < 2) return { fastestId: null, slowestId: null };
    let min = laps[0];
    let max = laps[0];
    for (const l of laps) {
      if (l.splitMs < min.splitMs) min = l;
      if (l.splitMs > max.splitMs) max = l;
    }
    return { fastestId: min.id, slowestId: max.id };
  }, [laps]);

  const formatted = formatStopwatch(elapsedMs);
  const size = 224;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 10;
  const secondAngle = ((elapsedMs % 60000) / 60000) * 360;
  const ticks = Array.from({ length: 60 }, (_, i) => i * 6);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 16,
            paddingBottom: 36,
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Floating Header */}
        <View style={styles.headerRow}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Chronograph</Text>
        </View>

        {/* Borderless Floating Dial + Crisp Digital Readout */}
        <View style={styles.dialSection}>
          <View style={styles.dialWrap}>
            <Svg width={size} height={size}>
              <Circle
                cx={cx}
                cy={cy}
                r={r}
                stroke={theme.cardBorder}
                strokeWidth={1}
                fill="none"
              />
              {ticks.map((deg) => {
                const isMajor = deg % 30 === 0;
                const rad = ((deg - 90) * Math.PI) / 180;
                const inner = r - (isMajor ? 10 : 5);
                return (
                  <Line
                    key={deg}
                    x1={cx + Math.cos(rad) * inner}
                    y1={cy + Math.sin(rad) * inner}
                    x2={cx + Math.cos(rad) * (r - 2)}
                    y2={cy + Math.sin(rad) * (r - 2)}
                    stroke={isMajor ? theme.textSecondary : theme.textMuted}
                    strokeOpacity={isMajor ? 0.65 : 0.3}
                    strokeWidth={isMajor ? 1.5 : 1}
                  />
                );
              })}
              <G transform={`rotate(${secondAngle} ${cx} ${cy})`}>
                <Line
                  x1={cx}
                  y1={cy + 14}
                  x2={cx}
                  y2={cy - r + 14}
                  stroke={theme.accent}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />
              </G>
              <Circle cx={cx} cy={cy} r={3.5} fill={theme.accent} />
            </Svg>
          </View>

          <View style={styles.digitsRow}>
            <Text style={[styles.mainDigits, { color: theme.text }]}>
              {formatted.main}
            </Text>
            <Text style={[styles.centis, { color: theme.accent }]}>
              .{formatted.centis}
            </Text>
          </View>

          <View style={styles.controlsRow}>
            <Pressable
              onPress={running ? recordLap : reset}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { borderColor: theme.cardBorder, opacity: pressed ? 0.55 : 1 },
              ]}
            >
              <Ionicons
                name={running ? 'flag-outline' : 'refresh'}
                size={17}
                color={theme.textSecondary}
              />
              <Text style={[styles.secondaryBtnText, { color: theme.textSecondary }]}>
                {running ? 'Lap' : 'Reset'}
              </Text>
            </Pressable>

            <Pressable
              onPress={toggle}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: running ? theme.danger : theme.accent,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Ionicons name={running ? 'pause' : 'play'} size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {running ? 'Pause' : elapsedMs > 0 ? 'Resume' : 'Start'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Clean Hairline Laps List */}
        {laps.length > 0 && (
          <View style={styles.lapsSection}>
            <Text style={[styles.lapsLabel, { color: theme.textMuted }]}>
              LAPS ({laps.length})
            </Text>
            <View
              style={[
                styles.lapsCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              {laps.map((lap, idx) => {
                const splitFmt = formatStopwatch(lap.splitMs);
                const totalFmt = formatStopwatch(lap.totalMs);
                const isFastest = lap.id === fastestId;
                const isSlowest = lap.id === slowestId;
                const isLast = idx === laps.length - 1;
                const rowColor = isFastest
                  ? theme.success
                  : isSlowest
                  ? theme.danger
                  : theme.text;

                return (
                  <View
                    key={lap.id}
                    style={[
                      styles.lapRow,
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.cardBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.lapNum, { color: rowColor }]}>
                      Lap {lap.id}
                    </Text>
                    <Text style={[styles.lapTime, { color: rowColor }]}>
                      {splitFmt.full}
                    </Text>
                    <Text style={[styles.lapTotal, { color: theme.textMuted }]}>
                      {totalFmt.full}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 20 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
    letterSpacing: -0.8,
  },
  dialSection: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  dialWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 22,
  },
  mainDigits: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 44,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  centis: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    width: '100%',
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secondaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  primaryBtn: {
    flex: 1.35,
    height: 48,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  lapsSection: {
    gap: 8,
  },
  lapsLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    marginLeft: 4,
    opacity: 0.7,
  },
  lapsCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
  },
  lapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
  },
  lapNum: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    width: 68,
  },
  lapTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  lapTotal: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.75,
    fontVariant: ['tabular-nums'],
  },
});