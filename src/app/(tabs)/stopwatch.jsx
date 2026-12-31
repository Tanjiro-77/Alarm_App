import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import { formatStopwatch } from '../../utils/time';
import PrecisionRing from '../../components/PrecisionRing';
import {
  GlassHeaderBar,
  GlassPress,
  GlassSeparator,
  GlassStagger,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from '../../components/LiquidGlass';

const padIdx = (n) => String(n).padStart(2, '0');

export default function StopwatchTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const { theme, haptic } = useAlarmStore();
  const { t } = useTranslation();

  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState([]);

  const startEpochRef = useRef(0);
  const baseElapsedRef = useRef(0);

  const isDark = theme.isDark !== false;
  const accentEnd = theme.accentGradEnd || theme.accent;
  const onAccent = theme.textOnAccent || '#FFFFFF';
  const ringTrack = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(60, 60, 67, 0.08)';
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';

  useEffect(() => {
    if (!running) return;
    startEpochRef.current = Date.now();
    let lastEmit = 0;
    let frameId = null;
    const tick = (ts) => {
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
  const secProgress = ((elapsedMs % 60000) / 60000);
  const secondaryDisabled = !running && elapsedMs === 0;
  const ringSize = Math.min(ui.ringSize + 24, 272);
  const floatingBottomPad = Math.max(insets.bottom, 12) + 104;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: 4,
            paddingBottom: floatingBottomPad,
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <GlassHeaderBar
          title={t('stopwatch.title')}
          subtitle={running ? 'Running' : elapsedMs > 0 ? 'Paused' : 'Ready'}
          theme={theme}
          onBack={() => {
            haptic('light');
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/timer');
          }}
        />

        {/* Hero Liquid Glass Chronograph Dial */}
        <GlassStagger index={0}>
          <LiquidGlass
            tint={isDark ? theme.card : '#FFFFFF'}
            intensity="elevated"
            radius={32}
            accentColor={running ? theme.accent : undefined}
            useBlur
          >
            <View style={styles.dialInner}>
              <PrecisionRing
                size={ringSize}
                strokeWidth={ui.ringStroke}
                progress={elapsedMs === 0 ? 0 : secProgress}
                color={running ? theme.accent : theme.warning}
                secondaryColor={running ? accentEnd : theme.accent}
                trackColor={ringTrack}
                tickColor={theme.textMuted}
                majorTickColor={theme.textSecondary}
                active={running}
                gradientId="stopwatchRingGrad"
              >
                <View style={styles.dialCenter}>
                  <Text
                    style={[
                      styles.mainDigits,
                      {
                        color: theme.text,
                        fontSize: ui.isSmall ? 40 : 48,
                      },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatted.main}
                  </Text>
                  <Text style={[styles.centiDigits, { color: theme.accent }]}>
                    .{formatted.centis}
                  </Text>
                  {elapsedMs > 0 && (
                    <Text style={[styles.currentLapText, { color: theme.textMuted }]}>
                      Lap {padIdx(laps.length + 1)} · {currentLapFmt.full}
                    </Text>
                  )}
                </View>
              </PrecisionRing>

              {/* Iconic Apple Clock Circular Glass Controls */}
              <View style={styles.controlsRow}>
                <GlassPress
                  onPress={running ? recordLap : reset}
                  disabled={secondaryDisabled}
                  activeScale={0.92}
                  accessibilityLabel={running ? t('stopwatch.lap') : t('stopwatch.reset')}
                  style={[
                    styles.controlCircle,
                    {
                      backgroundColor: pillSurface,
                      borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.06)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.controlText,
                      { color: secondaryDisabled ? theme.textMuted : theme.text },
                    ]}
                  >
                    {running ? t('stopwatch.lap') : t('stopwatch.reset')}
                  </Text>
                </GlassPress>

                <GlassPress
                  onPress={toggle}
                  activeScale={0.92}
                  accessibilityLabel={
                    running
                      ? t('stopwatch.pause')
                      : elapsedMs > 0
                        ? t('stopwatch.resume')
                        : t('stopwatch.start')
                  }
                  style={[
                    styles.controlCirclePrimary,
                    {
                      shadowColor: running ? theme.danger : theme.accent,
                    },
                  ]}
                >
                  <LinearGradient
                    colors={
                      running
                        ? [theme.danger, '#FF6961']
                        : [theme.accent, accentEnd]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <LinearGradient
                    pointerEvents="none"
                    colors={['rgba(255,255,255,0.34)', 'transparent']}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 0.6 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Ionicons
                    name={running ? 'pause' : 'play'}
                    size={26}
                    color={running ? '#FFFFFF' : onAccent}
                    style={!running ? { marginLeft: 3 } : undefined}
                  />
                </GlassPress>
              </View>
            </View>
          </LiquidGlass>
        </GlassStagger>

        {/* Clean Split Summary */}
        {laps.length >= 2 && (
          <GlassStagger index={1}>
            <LiquidGlass
              tint={isDark ? theme.card : '#FFFFFF'}
              intensity="regular"
              radius={24}
              borderColor={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(60,60,67,0.07)'}
            >
              <View style={styles.summaryRow}>
                {[
                  { label: t('stopwatch.fastest'), val: bestSplitMs, color: theme.success },
                  { label: t('stopwatch.average'), val: avgSplitMs, color: theme.accent },
                  { label: t('stopwatch.slowest'), val: slowSplitMs, color: theme.danger },
                ].map((col, idx) => (
                  <React.Fragment key={col.label}>
                    {idx > 0 && (
                      <View
                        style={[
                          styles.summaryDivider,
                          {
                            backgroundColor: isDark
                              ? 'rgba(255,255,255,0.08)'
                              : 'rgba(60,60,67,0.10)',
                          },
                        ]}
                      />
                    )}
                    <View style={styles.summaryCell}>
                      <Text style={[styles.summaryLabel, { color: col.color }]}>
                        {col.label}
                      </Text>
                      <Text
                        style={[styles.summaryValue, { color: theme.text }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {formatStopwatch(col.val).full}
                      </Text>
                    </View>
                  </React.Fragment>
                ))}
              </View>
            </LiquidGlass>
          </GlassStagger>
        )}

        {/* Inset Grouped Laps List */}
        {(laps.length > 0 || elapsedMs > 0) && (
          <GlassStagger index={2}>
            <View style={{ gap: 10 }}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('stopwatch.laps')}
                <Text style={[styles.sectionCount, { color: theme.textMuted }]}>
                  {`  ${laps.length}`}
                </Text>
              </Text>

              <LiquidGlass
                tint={isDark ? theme.card : '#FFFFFF'}
                intensity="regular"
                radius={24}
                borderColor={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(60,60,67,0.07)'}
              >
                {elapsedMs > 0 && (
                  <View>
                    <View
                      style={[
                        styles.lapRow,
                        { backgroundColor: withAlpha(theme.accent, isDark ? 0.10 : 0.06) },
                      ]}
                    >
                      <Text style={[styles.lapLabel, { color: theme.accent }]}>
                        Lap {padIdx(laps.length + 1)}
                      </Text>
                      <Text style={[styles.lapSplit, { color: theme.accent }]}>
                        {currentLapFmt.full}
                      </Text>
                      <Text style={[styles.lapTotal, { color: theme.textSecondary }]}>
                        {formatted.full}
                      </Text>
                    </View>
                    {laps.length > 0 && <GlassSeparator insetLeft={18} theme={theme} />}
                  </View>
                )}

                {laps.map((lap, idx) => {
                  const isFastest = lap.id === fastestId;
                  const isSlowest = lap.id === slowestId;
                  const rowColor = isFastest
                    ? theme.success
                    : isSlowest
                      ? theme.danger
                      : theme.text;
                  return (
                    <View key={lap.id}>
                      <View style={styles.lapRow}>
                        <View style={styles.lapLeft}>
                          {(isFastest || isSlowest) && (
                            <View style={[styles.lapDot, { backgroundColor: rowColor }]} />
                          )}
                          <Text style={[styles.lapLabel, { color: rowColor }]}>
                            Lap {padIdx(lap.id)}
                          </Text>
                        </View>
                        <Text style={[styles.lapSplit, { color: rowColor }]}>
                          {formatStopwatch(lap.splitMs).full}
                        </Text>
                        <Text style={[styles.lapTotal, { color: theme.textMuted }]}>
                          {formatStopwatch(lap.totalMs).full}
                        </Text>
                      </View>
                      {idx < laps.length - 1 && (
                        <GlassSeparator insetLeft={18} theme={theme} />
                      )}
                    </View>
                  );
                })}
              </LiquidGlass>
            </View>
          </GlassStagger>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { gap: 16 },
  dialInner: {
    paddingVertical: 28,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 24,
  },
  dialCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  mainDigits: {
    fontFamily: 'Ubuntu_700Bold',
    fontVariant: ['tabular-nums'],
    letterSpacing: -2,
  },
  centiDigits: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  currentLapText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    marginTop: 6,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 32,
  },
  controlCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlCirclePrimary: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    shadowOpacity: 0.42,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 9,
  },
  controlText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  summaryCell: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
  summaryLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
  },
  summaryValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15.5,
    fontVariant: ['tabular-nums'],
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    letterSpacing: -0.4,
    marginLeft: 4,
  },
  sectionCount: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  lapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 8,
  },
  lapLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  lapDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  lapLabel: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  lapSplit: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15.5,
    fontVariant: ['tabular-nums'],
  },
  lapTotal: {
    flex: 1,
    textAlign: 'right',
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
});
