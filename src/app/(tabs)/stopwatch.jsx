import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { formatStopwatch } from '../../utils/time';

export default function StopwatchTabScreen() {
  const insets = useSafeAreaInsets();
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
  const size = 236;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 12;
  const secondAngle = ((elapsedMs % 60000) / 60000) * 360;
  const ticks = Array.from({ length: 60 }, (_, i) => i * 6);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 14) + 10, paddingBottom: 112 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: theme.text }]}>Chronograph</Text>
        <Text style={[styles.pageSub, { color: theme.textSecondary }]}>
          Precision millisecond stopwatch with fastest/slowest lap analysis
        </Text>

        {/* Hybrid SVG Dial */}
        <View
          style={[
            styles.dialCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.dialWrap}>
            <Svg width={size} height={size}>
              <Circle
                cx={cx}
                cy={cy}
                r={r}
                stroke={theme.cardBorder}
                strokeWidth={1.5}
                fill={theme.cardElevated}
              />
              {ticks.map((deg) => {
                const isMajor = deg % 30 === 0;
                const rad = ((deg - 90) * Math.PI) / 180;
                const inner = r - (isMajor ? 12 : 6);
                return (
                  <Line
                    key={deg}
                    x1={cx + Math.cos(rad) * inner}
                    y1={cy + Math.sin(rad) * inner}
                    x2={cx + Math.cos(rad) * (r - 2)}
                    y2={cy + Math.sin(rad) * (r - 2)}
                    stroke={isMajor ? theme.textSecondary : theme.textMuted}
                    strokeWidth={isMajor ? 2 : 1}
                  />
                );
              })}
              <G transform={`rotate(${secondAngle} ${cx} ${cy})`}>
                <Line
                  x1={cx}
                  y1={cy + 16}
                  x2={cx}
                  y2={cy - r + 14}
                  stroke={theme.accent}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                />
              </G>
              <Circle cx={cx} cy={cy} r={5} fill={theme.accent} />
            </Svg>

            <View style={styles.digitsOverlay}>
              <Text style={[styles.mainDigits, { color: theme.text }]}>
                {formatted.main}
              </Text>
              <Text style={[styles.centis, { color: theme.accent }]}>
                .{formatted.centis}
              </Text>
            </View>
          </View>

          <View style={styles.controlsRow}>
            <Pressable
              onPress={running ? recordLap : reset}
              style={[styles.secondaryBtn, { backgroundColor: theme.cardElevated }]}
            >
              <Ionicons
                name={running ? 'flag-outline' : 'refresh'}
                size={20}
                color={theme.text}
              />
              <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                {running ? 'Lap' : 'Reset'}
              </Text>
            </Pressable>

            <Pressable
              onPress={toggle}
              style={[
                styles.primaryBtn,
                { backgroundColor: running ? theme.danger : theme.accent },
              ]}
            >
              <Ionicons name={running ? 'pause' : 'play'} size={22} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {running ? 'Pause' : elapsedMs > 0 ? 'Resume' : 'Start'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Laps Table */}
        {laps.length > 0 && (
          <View
            style={[
              styles.lapsCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <Text style={[styles.lapsTitle, { color: theme.text }]}>
              Laps ({laps.length})
            </Text>
            {laps.map((lap) => {
              const splitFmt = formatStopwatch(lap.splitMs);
              const totalFmt = formatStopwatch(lap.totalMs);
              const isFastest = lap.id === fastestId;
              const isSlowest = lap.id === slowestId;
              const rowColor = isFastest
                ? theme.success
                : isSlowest
                ? theme.danger
                : theme.text;

              return (
                <View
                  key={lap.id}
                  style={[styles.lapRow, { borderBottomColor: theme.cardBorder }]}
                >
                  <Text style={[styles.lapNum, { color: rowColor }]}>
                    Lap {lap.id}
                    {isFastest ? ' ★' : isSlowest ? ' •' : ''}
                  </Text>
                  <Text style={[styles.lapTime, { color: rowColor }]}>{splitFmt.full}</Text>
                  <Text style={[styles.lapTotal, { color: theme.textSecondary }]}>
                    {totalFmt.full}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18 },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 26,
    letterSpacing: -0.4,
  },
  pageSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  dialCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  dialWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitsOverlay: {
    position: 'absolute',
    top: 136,
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  mainDigits: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 26,
    fontVariant: ['tabular-nums'],
  },
  centis: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    width: '100%',
  },
  secondaryBtn: {
    flex: 1,
    height: 52,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  primaryBtn: {
    flex: 1.4,
    height: 52,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  lapsCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
  },
  lapsTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    marginBottom: 8,
  },
  lapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  lapNum: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    width: 82,
  },
  lapTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  lapTotal: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
});
