import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { formatStopwatch } from '../../utils/time';

const LapRow = React.memo(function LapRow({
  lap,
  isFastest,
  isSlowest,
  isLast,
  theme,
}) {
  const splitFmt = formatStopwatch(lap.splitMs);
  const totalFmt = formatStopwatch(lap.totalMs);
  const rowColor = isFastest ? theme.success : isSlowest ? theme.danger : theme.text;

  return (
    <View
      style={[
        styles.lapRow,
        !isLast && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.cardBorder,
        },
      ]}
    >
      <View style={[styles.lapNumWrap, styles.lapNum]}>
        {(isFastest || isSlowest) && (
          <View style={[styles.legendDot, { backgroundColor: rowColor }]} />
        )}
        <Text style={[styles.lapNumText, { color: rowColor }]}>
          Lap {lap.id}
        </Text>
      </View>
      <Text style={[styles.lapTime, { color: rowColor }]}>{splitFmt.full}</Text>
      <Text style={[styles.lapTotal, { color: theme.textMuted }]}>{totalFmt.full}</Text>
    </View>
  );
});

const SplitSummaryBento = React.memo(function SplitSummaryBento({
  bestSplitMs,
  avgSplitMs,
  slowSplitMs,
  theme,
}) {
  return (
    <View style={styles.splitBentoRow}>
      <View
        style={[
          styles.splitBentoCard,
          { backgroundColor: theme.card, borderColor: `${theme.success}40` },
        ]}
      >
        <Text style={[styles.splitBentoLabel, { color: theme.success }]}>FASTEST</Text>
        <Text style={[styles.splitBentoVal, { color: theme.text }]}>
          {formatStopwatch(bestSplitMs).full}
        </Text>
      </View>
      <View
        style={[
          styles.splitBentoCard,
          { backgroundColor: theme.card, borderColor: `${theme.accent}40` },
        ]}
      >
        <Text style={[styles.splitBentoLabel, { color: theme.accent }]}>AVERAGE</Text>
        <Text style={[styles.splitBentoVal, { color: theme.text }]}>
          {formatStopwatch(avgSplitMs).full}
        </Text>
      </View>
      <View
        style={[
          styles.splitBentoCard,
          { backgroundColor: theme.card, borderColor: `${theme.danger}40` },
        ]}
      >
        <Text style={[styles.splitBentoLabel, { color: theme.danger }]}>SLOWEST</Text>
        <Text style={[styles.splitBentoVal, { color: theme.text }]}>
          {formatStopwatch(slowSplitMs).full}
        </Text>
      </View>
    </View>
  );
});

const StaticDialFace = React.memo(function StaticDialFace({
  size,
  cx,
  cy,
  radius,
  borderColor,
  majorColor,
  minorColor,
}) {
  const ticks = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => {
        const deg = i * 6;
        const isMajor = deg % 30 === 0;
        const rad = ((deg - 90) * Math.PI) / 180;
        const inner = radius - (isMajor ? 10 : 5);
        const outer = radius - 2;
        return {
          deg,
          isMajor,
          x1: cx + Math.cos(rad) * inner,
          y1: cy + Math.sin(rad) * inner,
          x2: cx + Math.cos(rad) * outer,
          y2: cy + Math.sin(rad) * outer,
        };
      }),
    [cx, cy, radius]
  );

  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Circle cx={cx} cy={cy} r={radius} stroke={borderColor} strokeWidth={1} fill="none" />
      {ticks.map((t) => (
        <Line
          key={t.deg}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={t.isMajor ? majorColor : minorColor}
          strokeOpacity={t.isMajor ? 0.65 : 0.3}
          strokeWidth={t.isMajor ? 1.5 : 1}
        />
      ))}
    </Svg>
  );
});

export default function StopwatchTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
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
    let lastEmit = 0;
    let frameId = null;
    const tick = (ts) => {
      // Throttle state updates to ~30fps so JS/touch response stays instant.
      if (ts - lastEmit >= 33) {
        lastEmit = ts;
        setElapsedMs(baseElapsedRef.current + (Date.now() - startEpochRef.current));
      }
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId != null) cancelAnimationFrame(frameId);
    };
  }, [running]);

  const getLiveElapsedMs = () =>
    running
      ? baseElapsedRef.current + (Date.now() - startEpochRef.current)
      : elapsedMs;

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
    if (elapsedMs === 0 && laps.length === 0) return;
    haptic('light');
    setRunning(false);
    baseElapsedRef.current = 0;
    setElapsedMs(0);
    setLaps([]);
  };

  const recordLap = () => {
    const currentMs = getLiveElapsedMs();
    if (currentMs === 0) return;
    haptic('light');
    const prevTotal = laps[0]?.totalMs || 0;
    const splitMs = Math.max(0, currentMs - prevTotal);
    setElapsedMs(currentMs);
    setLaps((prev) => [
      { id: prev.length + 1, splitMs, totalMs: currentMs },
      ...prev,
    ]);
  };

  const { fastestId, slowestId, avgSplitMs, bestSplitMs, slowSplitMs } = useMemo(() => {
    if (laps.length === 0) {
      return { fastestId: null, slowestId: null, avgSplitMs: 0, bestSplitMs: 0, slowSplitMs: 0 };
    }
    const sum = laps.reduce((acc, l) => acc + l.splitMs, 0);
    if (laps.length < 2) {
      return {
        fastestId: null,
        slowestId: null,
        avgSplitMs: sum / laps.length,
        bestSplitMs: laps[0].splitMs,
        slowSplitMs: laps[0].splitMs,
      };
    }
    let min = laps[0];
    let max = laps[0];
    for (const l of laps) {
      if (l.splitMs < min.splitMs) min = l;
      if (l.splitMs > max.splitMs) max = l;
    }
    return {
      fastestId: min.id,
      slowestId: max.id,
      avgSplitMs: sum / laps.length,
      bestSplitMs: min.splitMs,
      slowSplitMs: max.splitMs,
    };
  }, [laps]);

  const formatted = formatStopwatch(elapsedMs);
  const currentLapSplitMs = Math.max(0, elapsedMs - (laps[0]?.totalMs || 0));
  const currentLapFmt = formatStopwatch(currentLapSplitMs);

  const secondAngle = ((elapsedMs % 60000) / 60000) * 360;
  const secondaryDisabled = !running && elapsedMs === 0;

  const statusText = running
    ? laps.length > 0
      ? `Running · ${laps.length} ${laps.length === 1 ? 'lap' : 'laps'}`
      : 'Running'
    : elapsedMs > 0
    ? `Paused · ${laps.length} ${laps.length === 1 ? 'lap' : 'laps'}`
    : 'Ready';

  const dockHeight = Math.max(insets.bottom, 10) + ui.dockHeight;
  const liveDialSize = ui.dialSize;
  const liveCx = liveDialSize / 2;
  const liveCy = liveDialSize / 2;
  const liveRadius = liveDialSize / 2 - 10;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.accent}1C`, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 14,
            paddingBottom: dockHeight + 28,
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              onPress={() => {
                haptic('light');
                if (router.canGoBack()) router.back();
                else router.replace('/(tabs)/timer');
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={({ pressed }) => [
                {
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: theme.cardBorder,
                  backgroundColor: theme.card,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
              <Ionicons name="chevron-back" size={19} color={theme.text} />
            </Pressable>
            <View>
              <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>Chronograph</Text>
              <Text style={[styles.headerSub, { color: running ? theme.accent : theme.textMuted }]}>
                {statusText}
              </Text>
            </View>
          </View>
        </View>

        {/* Dial + Digital Readout Hero Card */}
        <View
          style={[
            styles.dialSection,
            {
              backgroundColor: theme.card,
              borderColor: running ? `${theme.accent}44` : theme.cardBorder,
              borderWidth: 1,
              borderRadius: 26,
              paddingVertical: 24,
              paddingHorizontal: 18,
              overflow: 'hidden',
              position: 'relative',
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}24`, `${theme.accentGradEnd || theme.secondary}0E`, 'transparent']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.9 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}36`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1 }}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -50,
              right: -44,
              width: 146,
              height: 146,
              borderRadius: 73,
              backgroundColor: theme.accent,
              opacity: 0.14,
            }}
          />
          <View style={[styles.dialWrap, { width: liveDialSize, height: liveDialSize }]}>
            <StaticDialFace
              size={liveDialSize}
              cx={liveCx}
              cy={liveCy}
              radius={liveRadius}
              borderColor={theme.cardBorder}
              majorColor={theme.textSecondary}
              minorColor={theme.textMuted}
            />
            <Svg width={liveDialSize} height={liveDialSize}>
              <G transform={`rotate(${secondAngle} ${liveCx} ${liveCy})`}>
                <Line
                  x1={liveCx}
                  y1={liveCy + 14}
                  x2={liveCx}
                  y2={liveCy - liveRadius + 12}
                  stroke={theme.accent}
                  strokeOpacity={0.28}
                  strokeWidth={6}
                  strokeLinecap="round"
                />
                <Line
                  x1={liveCx}
                  y1={liveCy + 14}
                  x2={liveCx}
                  y2={liveCy - liveRadius + 12}
                  stroke={theme.accent}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <Circle
                  cx={liveCx}
                  cy={liveCy - liveRadius + 12}
                  r={4.5}
                  fill="#FFFFFF"
                  stroke={theme.accent}
                  strokeWidth={2}
                />
              </G>
              <Circle cx={liveCx} cy={liveCy} r={6} fill={theme.accent} />
              <Circle cx={liveCx} cy={liveCy} r={2.5} fill="#FFFFFF" />
            </Svg>
          </View>

          <View style={styles.digitsRow}>
            <Text style={[styles.mainDigits, { color: theme.text, fontSize: ui.stopwatchDigits }]}>
              {formatted.main}
            </Text>
            <Text style={[styles.centis, { color: theme.accent }]}>
              .{formatted.centis}
            </Text>
          </View>

          {/* Controls */}
          <View style={styles.controlsRow}>
            <Pressable
              onPress={running ? recordLap : reset}
              disabled={secondaryDisabled}
              accessibilityRole="button"
              accessibilityLabel={running ? 'Record lap' : 'Reset stopwatch'}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: secondaryDisabled ? 0.4 : pressed ? 0.6 : 1,
                },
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
              accessibilityRole="button"
              accessibilityLabel={running ? 'Pause stopwatch' : 'Start stopwatch'}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.22)',
                  backgroundColor: running ? theme.danger : theme.accent,
                  shadowColor: running ? theme.danger : theme.accent,
                  shadowOpacity: 0.52,
                  shadowRadius: 16,
                  shadowOffset: { width: 0, height: 7 },
                  elevation: 8,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={
                  running
                    ? [theme.danger, '#D94F64']
                    : [theme.accent, theme.accentGradEnd || theme.accent]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name={running ? 'pause' : 'play'} size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {running ? 'Pause' : elapsedMs > 0 ? 'Resume' : 'Start'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Live Lap Split Bento Summary */}
        {laps.length >= 2 && (
          <SplitSummaryBento
            bestSplitMs={bestSplitMs}
            avgSplitMs={avgSplitMs}
            slowSplitMs={slowSplitMs}
            theme={theme}
          />
        )}

        {/* Laps List */}
        {(laps.length > 0 || elapsedMs > 0) && (
          <View style={styles.lapsSection}>
            <View style={styles.lapsHeaderRow}>
              <Text style={[styles.lapsLabel, { color: theme.textMuted }]}>
                LAPS ({laps.length})
              </Text>
              {laps.length >= 2 && (
                <View style={styles.lapLegend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: theme.success }]} />
                    <Text style={[styles.legendText, { color: theme.textMuted }]}>Best</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: theme.danger }]} />
                    <Text style={[styles.legendText, { color: theme.textMuted }]}>Slowest</Text>
                  </View>
                </View>
              )}
            </View>

            <View
              style={[
                styles.lapsCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  borderWidth: 1,
                  borderRadius: 22,
                },
              ]}
            >
              {/* Column Header */}
              <View style={[styles.lapColHeader, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.colHeaderText, styles.lapNum, { color: theme.textMuted }]}>
                  LAP
                </Text>
                <Text style={[styles.colHeaderText, { color: theme.textMuted }]}>SPLIT</Text>
                <Text style={[styles.colHeaderText, { color: theme.textMuted }]}>TOTAL</Text>
              </View>

              {/* Live In-Progress Lap */}
              {elapsedMs > 0 && (
                <View
                  style={[
                    styles.lapRow,
                    laps.length > 0 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: theme.cardBorder,
                    },
                  ]}
                >
                  <View style={[styles.lapNumWrap, styles.lapNum]}>
                    <View style={[styles.liveDot, { backgroundColor: theme.accent }]} />
                    <Text style={[styles.lapNumText, { color: theme.accent }]}>
                      Lap {laps.length + 1}
                    </Text>
                  </View>
                  <Text style={[styles.lapTime, { color: theme.accent }]}>
                    {currentLapFmt.full}
                  </Text>
                  <Text style={[styles.lapTotal, { color: theme.textMuted }]}>
                    {formatted.full}
                  </Text>
                </View>
              )}

              {/* Recorded Laps (memoized so 60fps ticking doesn't re-render rows) */}
              {laps.map((lap, idx) => (
                <LapRow
                  key={lap.id}
                  lap={lap}
                  isFastest={lap.id === fastestId}
                  isSlowest={lap.id === slowestId}
                  isLast={idx === laps.length - 1}
                  theme={theme}
                />
              ))}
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
  headerSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.8,
  },
  dialSection: {
    alignItems: 'center',
    paddingVertical: 6,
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
    fontSize: 46,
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
  splitBentoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  splitBentoCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 3,
  },
  splitBentoLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
  },
  splitBentoVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  lapsSection: {
    gap: 8,
  },
  lapsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  lapsLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    opacity: 0.7,
  },
  lapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.75,
  },
  lapsCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
  },
  lapColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  colHeaderText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
    letterSpacing: 0.7,
    opacity: 0.65,
  },
  lapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
  },
  lapNumWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lapNum: {
    width: 72,
  },
  lapNumText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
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