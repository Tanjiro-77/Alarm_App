import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import { formatStopwatch } from '../../utils/time';

const LapRow = React.memo(function LapRow({
  lap,
  isFastest,
  isSlowest,
  isLast,
  theme,
  t,
}) {
  const splitFmt = formatStopwatch(lap.splitMs);
  const totalFmt = formatStopwatch(lap.totalMs);
  const isDark = theme.isDark !== false;
  const rowColor = isFastest ? theme.success : isSlowest ? theme.danger : theme.text;
  const rowTint = isFastest
    ? `${theme.success}${isDark ? '12' : '0D'}`
    : isSlowest
    ? `${theme.danger}${isDark ? '12' : '0D'}`
    : 'transparent';

  return (
    <View
      style={[
        styles.lapRow,
        { backgroundColor: rowTint },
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
          {t('stopwatch.lap')} {lap.id}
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
  t,
}) {
  const isDark = theme.isDark !== false;
  const specularSoft = isDark ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.92)';
  const cards = [
    { id: 'fastest', label: t('stopwatch.fastest').toUpperCase(), val: bestSplitMs, color: theme.success },
    { id: 'average', label: t('stopwatch.average').toUpperCase(), val: avgSplitMs, color: theme.accent },
    { id: 'slowest', label: t('stopwatch.slowest').toUpperCase(), val: slowSplitMs, color: theme.danger },
  ];

  return (
    <View style={styles.splitBentoRow}>
      {cards.map((c) => (
        <View
          key={c.id}
          style={[
            styles.splitBentoCard,
            {
              backgroundColor: theme.card,
              borderColor: `${c.color}4A`,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${c.color}${isDark ? '1C' : '12'}`, 'transparent']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.85 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', specularSoft, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.bentoTopSpecular}
          />
          <Text style={[styles.splitBentoLabel, { color: c.color }]}>{c.label}</Text>
          <Text style={[styles.splitBentoVal, { color: theme.text }]}>
            {formatStopwatch(c.val).full}
          </Text>
        </View>
      ))}
    </View>
  );
});

const StaticDialFace = React.memo(function StaticDialFace({
  size,
  cx,
  cy,
  radius,
  borderColor,
  innerRingColor,
  majorColor,
  minorColor,
}) {
  const ticks = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => {
        const deg = i * 6;
        const isMajor = deg % 30 === 0;
        const rad = ((deg - 90) * Math.PI) / 180;
        const inner = radius - (isMajor ? 11 : 5);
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
      <Circle cx={cx} cy={cy} r={radius} stroke={borderColor} strokeWidth={1.25} fill="none" />
      <Circle
        cx={cx}
        cy={cy}
        r={radius - 16}
        stroke={innerRingColor}
        strokeWidth={1}
        fill="none"
      />
      {ticks.map((t) => (
        <Line
          key={t.deg}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={t.isMajor ? majorColor : minorColor}
          strokeOpacity={t.isMajor ? 0.72 : 0.32}
          strokeWidth={t.isMajor ? 1.8 : 1}
          strokeLinecap="round"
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
  const { t } = useTranslation();

  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState([]); // { id, splitMs, totalMs }

  const startEpochRef = useRef(0);
  const baseElapsedRef = useRef(0);

  const isDark = theme.isDark !== false;
  const specularPeak = isDark ? 'rgba(255,255,255,0.46)' : 'rgba(255,255,255,0.98)';
  const specularSoft = isDark ? 'rgba(255,255,255,0.30)' : 'rgba(255,255,255,0.90)';
  const innerRefraction = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.88)';
  const glassSheenTop = isDark ? 'rgba(255,255,255,0.085)' : 'rgba(255,255,255,0.86)';
  const glassSheenMid = isDark ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.28)';
  const glassPillBg = isDark ? 'rgba(255,255,255,0.065)' : 'rgba(255,255,255,0.78)';
  const glassBorder = theme.rim || theme.cardBorder;
  const primaryGlowEnd = theme.accentGradEnd || theme.accent;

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
      {/* Lightweight atmospheric glass wash */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          `${theme.accent}${isDark ? '24' : '14'}`,
          `${primaryGlowEnd}${isDark ? '0E' : '08'}`,
          'transparent',
        ]}
        start={{ x: 0.85, y: 0 }}
        end={{ x: 0.15, y: 1 }}
        style={styles.ambientTop}
      />
      <View
        pointerEvents="none"
        style={[
          styles.ambientOrb,
          {
            backgroundColor: theme.accent,
            opacity: isDark ? 0.09 : 0.06,
          },
        ]}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 14,
            paddingBottom: 28,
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
          <View style={styles.headerLeft}>
            <Pressable
              onPress={() => {
                haptic('light');
                if (router.canGoBack()) router.back();
                else router.replace('/(tabs)/timer');
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              style={({ pressed }) => [
                styles.backGlassBtn,
                {
                  borderColor: glassBorder,
                  backgroundColor: glassPillBg,
                  opacity: pressed ? 0.6 : 1,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[glassSheenTop, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="chevron-back" size={19} color={theme.text} />
            </Pressable>
            <View>
              <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>
                {t('stopwatch.title')}
              </Text>
              <View style={styles.statusInline}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: running ? theme.accent : elapsedMs > 0 ? theme.warning : theme.textMuted },
                  ]}
                />
                <Text
                  style={[
                    styles.headerSub,
                    { color: running ? theme.accent : theme.textMuted },
                  ]}
                >
                  {statusText}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Liquid Glass Dial + Readout Hero Card */}
        <View
          style={[
            styles.dialSection,
            {
              backgroundColor: theme.card,
              borderColor: running ? `${theme.accent}56` : glassBorder,
              shadowColor: running ? theme.accent : '#000000',
              shadowOpacity: isDark ? (running ? 0.24 : 0.3) : 0.09,
              shadowRadius: running ? 24 : 18,
              shadowOffset: { width: 0, height: 12 },
              elevation: 8,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[
              `${theme.accent}${isDark ? '24' : '10'}`,
              `${primaryGlowEnd}${isDark ? '0E' : '06'}`,
              'transparent',
            ]}
            start={{ x: 0.8, y: 0 }}
            end={{ x: 0.2, y: 0.9 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[glassSheenTop, glassSheenMid, 'transparent']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 0.6 }}
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="none"
            style={[styles.innerFrame28, { borderColor: innerRefraction }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', specularPeak, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.topSpecular}
          />
          <View
            pointerEvents="none"
            style={[
              styles.heroGlowOrb,
              {
                backgroundColor: theme.accent,
                opacity: isDark ? (running ? 0.18 : 0.11) : 0.07,
              },
            ]}
          />

          {/* Glass Bezel Dial */}
          <View
            style={[
              styles.dialOuterBezel,
              {
                width: liveDialSize + 16,
                height: liveDialSize + 16,
                borderRadius: (liveDialSize + 16) / 2,
                backgroundColor: isDark ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.65)',
                borderColor: running ? `${theme.accent}42` : glassBorder,
              },
            ]}
          >
            <View style={[styles.dialWrap, { width: liveDialSize, height: liveDialSize }]}>
              <StaticDialFace
                size={liveDialSize}
                cx={liveCx}
                cy={liveCy}
                radius={liveRadius}
                borderColor={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)'}
                innerRingColor={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}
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
          </View>

          {/* Digital Tabular Readout */}
          <View style={styles.digitsRow}>
            <Text style={[styles.mainDigits, { color: theme.text, fontSize: ui.stopwatchDigits }]}>
              {formatted.main}
            </Text>
            <View
              style={[
                styles.centisPill,
                {
                  backgroundColor: `${theme.accent}${isDark ? '1C' : '12'}`,
                  borderColor: `${theme.accent}42`,
                },
              ]}
            >
              <Text style={[styles.centis, { color: theme.accent }]}>
                .{formatted.centis}
              </Text>
            </View>
          </View>

          {/* Liquid Glass Pill Controls */}
          <View style={styles.controlsRow}>
            <Pressable
              onPress={running ? recordLap : reset}
              disabled={secondaryDisabled}
              accessibilityRole="button"
              accessibilityLabel={running ? t('stopwatch.lap') : t('stopwatch.reset')}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  backgroundColor: glassPillBg,
                  borderColor: glassBorder,
                  opacity: secondaryDisabled ? 0.38 : pressed ? 0.65 : 1,
                  transform: [{ scale: pressed && !secondaryDisabled ? 0.96 : 1 }],
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[glassSheenTop, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.6 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', specularSoft, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.pillTopSpecular}
              />
              <Ionicons
                name={running ? 'flag-outline' : 'refresh'}
                size={17}
                color={theme.text}
              />
              <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                {running ? t('stopwatch.lap') : t('stopwatch.reset')}
              </Text>
            </Pressable>

            <Pressable
              onPress={toggle}
              accessibilityRole="button"
              accessibilityLabel={
                running
                  ? t('stopwatch.pause')
                  : elapsedMs > 0
                  ? t('stopwatch.resume')
                  : t('stopwatch.start')
              }
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: running ? theme.danger : theme.accent,
                  borderColor: 'rgba(255,255,255,0.28)',
                  shadowColor: running ? theme.danger : theme.accent,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                  opacity: pressed ? 0.92 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={
                  running
                    ? [theme.danger, '#D94F64']
                    : [theme.accent, primaryGlowEnd]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0.34)', 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.55 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', 'rgba(255,255,255,0.6)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.pillTopSpecular}
              />
              <Ionicons name={running ? 'pause' : 'play'} size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {running
                  ? t('stopwatch.pause')
                  : elapsedMs > 0
                  ? t('stopwatch.resume')
                  : t('stopwatch.start')}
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
            t={t}
          />
        )}

        {/* Frosted Laps Table */}
        {(laps.length > 0 || elapsedMs > 0) && (
          <View style={styles.lapsSection}>
            <View style={styles.lapsHeaderRow}>
              <Text style={[styles.lapsLabel, { color: theme.textMuted }]}>
                {`${t('stopwatch.laps').toUpperCase()} (${laps.length})`}
              </Text>
              {laps.length >= 2 && (
                <View style={styles.lapLegend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: theme.success }]} />
                    <Text style={[styles.legendText, { color: theme.textMuted }]}>
                      {t('stopwatch.fastest')}
                    </Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: theme.danger }]} />
                    <Text style={[styles.legendText, { color: theme.textMuted }]}>
                      {t('stopwatch.slowest')}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            <View
              style={[
                styles.lapsCard,
                {
                  backgroundColor: theme.card,
                  borderColor: glassBorder,
                  shadowColor: '#000000',
                  shadowOpacity: isDark ? 0.25 : 0.06,
                  shadowRadius: 16,
                  shadowOffset: { width: 0, height: 8 },
                  elevation: 5,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', specularSoft, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.cardTopSpecular}
              />

              {/* Column Header */}
              <View
                style={[
                  styles.lapColHeader,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.035)'
                      : 'rgba(15,23,42,0.03)',
                    borderBottomColor: theme.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.colHeaderText, styles.lapNum, { color: theme.textMuted }]}>
                  {t('stopwatch.lap').toUpperCase()}
                </Text>
                <Text style={[styles.colHeaderText, { color: theme.textMuted }]}>SPLIT</Text>
                <Text style={[styles.colHeaderText, { color: theme.textMuted }]}>TOTAL</Text>
              </View>

              {/* Live In-Progress Lap */}
              {elapsedMs > 0 && (
                <View
                  style={[
                    styles.lapRow,
                    {
                      backgroundColor: `${theme.accent}${isDark ? '14' : '0D'}`,
                    },
                    laps.length > 0 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: theme.cardBorder,
                    },
                  ]}
                >
                  <View style={[styles.lapNumWrap, styles.lapNum]}>
                    <View style={[styles.liveDot, { backgroundColor: theme.accent }]} />
                    <Text style={[styles.lapNumText, { color: theme.accent }]}>
                      {t('stopwatch.lap')} {laps.length + 1}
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

              {/* Recorded Laps (memoized so ticking doesn't re-render rows) */}
              {laps.map((lap, idx) => (
                <LapRow
                  key={lap.id}
                  lap={lap}
                  isFastest={lap.id === fastestId}
                  isSlowest={lap.id === slowestId}
                  isLast={idx === laps.length - 1}
                  theme={theme}
                  t={t}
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
  ambientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 260,
  },
  ambientOrb: {
    position: 'absolute',
    top: -60,
    left: -50,
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  content: { paddingHorizontal: 18, gap: 18 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backGlassBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
    letterSpacing: -0.8,
  },
  statusInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  headerSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    opacity: 0.88,
    fontVariant: ['tabular-nums'],
  },
  dialSection: {
    borderWidth: 1,
    borderRadius: 28,
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  innerFrame28: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderRadius: 27,
    borderWidth: StyleSheet.hairlineWidth,
  },
  topSpecular: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  cardTopSpecular: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    zIndex: 2,
  },
  bentoTopSpecular: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1,
  },
  pillTopSpecular: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1,
  },
  heroGlowOrb: {
    position: 'absolute',
    top: -54,
    right: -46,
    width: 164,
    height: 164,
    borderRadius: 82,
  },
  dialOuterBezel: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 22,
  },
  mainDigits: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 46,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  centisPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  centis: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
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
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    overflow: 'hidden',
    position: 'relative',
  },
  secondaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  primaryBtn: {
    flex: 1.35,
    height: 48,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    overflow: 'hidden',
    shadowOpacity: 0.48,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 8,
  },
  primaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },
  splitBentoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  splitBentoCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 3,
    overflow: 'hidden',
    position: 'relative',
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
    gap: 9,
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
    letterSpacing: 0.9,
    opacity: 0.72,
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
    opacity: 0.78,
  },
  lapsCard: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  lapColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  colHeaderText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
    letterSpacing: 0.8,
    opacity: 0.72,
  },
  lapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  lapNumWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lapNum: {
    width: 74,
  },
  lapNumText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  lapTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  lapTotal: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    opacity: 0.78,
    fontVariant: ['tabular-nums'],
  },
});
