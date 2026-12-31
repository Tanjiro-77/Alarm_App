import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgLinearGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import EmptyState from '../../components/EmptyState';
import StreakShareModal from '../../components/StreakShareModal';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import {
  AppleLargeHeader,
  GlassIconButton,
  GlassScreenEnter,
  GlassSegmentedControl,
  GlassSeparator,
  GlassStagger,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from '../../components/LiquidGlass';
import { getAnalyticsSummary } from '../../utils/wakeAnalytics';

const RANGE_OPTIONS = [
  { key: 'week', label: 'Week', subtitle: 'Last 7 days' },
  { key: 'month', label: 'Month', subtitle: 'Last 30 days' },
  { key: 'year', label: 'Year', subtitle: 'Last 12 months' },
];

const getWakeGrade = (score, palette) => {
  if (score >= 92) return { grade: 'A+', label: 'Elite', color: palette.success };
  if (score >= 82) return { grade: 'A', label: 'Strong', color: palette.success };
  if (score >= 70) return { grade: 'B', label: 'Steady', color: palette.accent };
  if (score >= 55) return { grade: 'C', label: 'Building', color: palette.warning };
  return { grade: 'D', label: 'Needs focus', color: palette.danger };
};

function formatLogTimestamp(rawTs) {
  const ts = Number(rawTs);
  if (!Number.isFinite(ts) || ts <= 0) return null;
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return null;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return { time: `${hh}:${mm}`, date: `${day} ${monthNames[d.getMonth()] || ''}` };
}

function ScoreRing({ size = 112, strokeWidth = 11, progress = 0, color, endColor, trackColor, children }) {
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const dashOffset = c * (1 - clamped);
  const cx = size / 2;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgLinearGradient id="appleScoreRingGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="1" />
            <Stop offset="100%" stopColor={endColor} stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>
        <Circle
          cx={cx}
          cy={cx}
          r={r}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {clamped > 0 && (
          <Circle
            cx={cx}
            cy={cx}
            r={r}
            stroke="url(#appleScoreRingGrad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={dashOffset}
            fill="none"
            transform={`rotate(-90 ${cx} ${cx})`}
          />
        )}
      </Svg>
      <View style={StyleSheet.absoluteFill}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {children}
        </View>
      </View>
    </View>
  );
}

function StatsTabContent() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const { history, alarms, settings, theme = {}, haptic } = useAlarmStore();
  const { t, lang } = useTranslation();
  const [timeRange, setTimeRange] = useState('week');
  const [shareModalVisible, setShareModalVisible] = useState(false);

  const isDark = theme.isDark !== false;
  const accent = theme.accent || '#0A84FF';
  const accentEnd = theme.accentGradEnd || '#64D2FF';
  const success = theme.success || '#30D158';
  const warning = theme.warning || theme.secondary || '#FF9F0A';
  const danger = theme.danger || '#FF453A';
  const info = theme.info || '#64D2FF';
  const textColor = theme.text || (isDark ? '#FFFFFF' : '#000000');
  const textSecondary = theme.textSecondary || (isDark ? 'rgba(235,235,245,0.82)' : '#2C2C30');
  const textMuted = theme.textMuted || (isDark ? 'rgba(235,235,245,0.56)' : '#63636A');
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';
  const guideColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(60,60,67,0.08)';

  const toneColor = (tone) => {
    if (tone === 'success') return success;
    if (tone === 'warning') return warning;
    if (tone === 'danger') return danger;
    if (tone === 'info') return info;
    return accent;
  };

  const snoozeColor = (key) => {
    if (key === '0') return success;
    if (key === '1') return accent;
    if (key === '2') return warning;
    return danger;
  };

  const safeHistory = useMemo(() => (Array.isArray(history) ? history : []), [history]);
  const safeAlarms = useMemo(() => (Array.isArray(alarms) ? alarms : []), [alarms]);

  const analytics = useMemo(
    () => getAnalyticsSummary(safeHistory, { range: timeRange, alarms: safeAlarms, now: Date.now() }),
    [safeHistory, safeAlarms, timeRange]
  );

  const filteredHistory = useMemo(
    () => (Array.isArray(analytics.filteredHistory) ? analytics.filteredHistory : []),
    [analytics.filteredHistory]
  );

  const stats = useMemo(() => {
    const s = analytics.stats || {};
    return {
      total: Number(s.total) || 0,
      onTime: Number(s.onTime) || 0,
      snoozed: Number(s.snoozed) || 0,
      onTimeRate: Number(s.onTimeRate) || 0,
      avgSnoozes: (Number(s.avgSnoozes) || 0).toFixed(1),
      wakeConsistency: s.wakeConsistency == null ? 0 : Number(s.wakeConsistency) || 0,
      streak: Number(s.currentStreak) || 0,
      bestStreak: Number(s.bestStreak) || 0,
      avgWakeTime: s.avgWakeTime || '--:--',
      trend: analytics.trend || { previousCount: 0, direction: 'flat', delta: 0 },
      snoozeBreakdown: Array.isArray(analytics.snoozeBreakdown) ? analytics.snoozeBreakdown : [],
    };
  }, [analytics]);

  const dailyData = useMemo(
    () => (Array.isArray(analytics.dailySeries) ? analytics.dailySeries : []),
    [analytics.dailySeries]
  );
  const weekdayBreakdown = useMemo(
    () => (Array.isArray(analytics.weekdayBreakdown) ? analytics.weekdayBreakdown : []),
    [analytics.weekdayBreakdown]
  );
  const alarmStats = useMemo(
    () => (Array.isArray(analytics.alarmEffectiveness) ? analytics.alarmEffectiveness : []),
    [analytics.alarmEffectiveness]
  );
  const insights = useMemo(
    () => (Array.isArray(analytics.insights) ? analytics.insights : []),
    [analytics.insights]
  );

  const recentLog = useMemo(() => {
    const valid = [];
    for (let i = 0; i < filteredHistory.length; i += 1) {
      const entry = filteredHistory[i];
      if (!entry || typeof entry !== 'object') continue;
      const ts = Number(entry.dismissedAt);
      const formatted = formatLogTimestamp(ts);
      if (!formatted) continue;
      valid.push({
        id: String(entry.id ?? `${ts}-${i}`),
        ts,
        time: formatted.time,
        date: formatted.date,
        label: typeof entry.label === 'string' && entry.label.trim() ? entry.label.trim() : 'Alarm',
        snoozeCount: Math.max(0, Math.round(Number(entry.snoozeCount) || 0)),
        onTime: Boolean(entry.onTime),
      });
    }
    valid.sort((a, b) => b.ts - a.ts);
    return valid.slice(0, 8);
  }, [filteredHistory]);

  const wakeScore = Math.max(
    0,
    Math.min(100, Math.round((stats.onTimeRate + stats.wakeConsistency) / 2))
  );
  const gradeMeta = getWakeGrade(wakeScore, { success, accent, warning, danger });
  const activeRangeMeta = RANGE_OPTIONS.find((r) => r.key === timeRange) || RANGE_OPTIONS[0];

  const chartWidth = Math.min(
    Math.max(220, windowWidth - contentPadding * 2 - 40),
    typeof maxContentWidth === 'number' ? maxContentWidth - 40 : 600
  );
  const hasChartData = dailyData.some((d) => (Number(d?.total) || 0) > 0);
  const hasWeekdayData = weekdayBreakdown.some((d) => (Number(d?.total) || 0) > 0);
  const maxBar = Math.max(1, ...dailyData.map((d) => Number(d?.total) || 0));

  const rangeOptions = RANGE_OPTIONS.map((r) => ({
    key: r.key,
    label: t(`stats.${r.key}`, r.label),
  }));
  const floatingBottomPad = Math.max(insets.bottom, 12) + 104;

  const isDenseSeries = dailyData.length > 10;
  const labelStride = isDenseSeries ? Math.ceil(dailyData.length / 6) : 1;

  const kpiTopRow = [
    {
      id: 'on-time',
      label: 'On Time',
      value: `${Math.round(stats.onTimeRate)}%`,
      sub: `${stats.onTime} of ${stats.total}`,
      icon: 'checkmark-circle',
      color: success,
    },
    {
      id: 'streak',
      label: 'Streak',
      value: `${stats.streak}d`,
      sub: `Best ${stats.bestStreak}d`,
      icon: 'flame',
      color: warning,
    },
  ];
  const sleepTargetInfo = useMemo(() => {
    const bedH = settings?.bedtimeHour ?? 23;
    const bedM = settings?.bedtimeMinute ?? 0;
    const wakeH = settings?.wakeTargetHour ?? 7;
    const wakeM = settings?.wakeTargetMinute ?? 0;
    const targetMins = ((wakeH * 60 + wakeM) - (bedH * 60 + bedM) + 1440) % 1440 || 480;
    const targetHours = (targetMins / 60).toFixed(targetMins % 60 === 0 ? 0 : 1);
    const pad = (n) => String(n).padStart(2, '0');
    const goalWakeLabel = `${pad(wakeH)}:${pad(wakeM)}`;
    const avgMatch = /^(\d{1,2}):(\d{2})/.exec(stats.avgWakeTime || '');
    let driftMins = null;
    if (avgMatch) {
      const avgTotal = Number(avgMatch[1]) * 60 + Number(avgMatch[2]);
      const targetTotal = wakeH * 60 + wakeM;
      let d = avgTotal - targetTotal;
      if (d > 720) d -= 1440;
      if (d < -720) d += 1440;
      driftMins = d;
    }
    const weeklyTargetHours = ((targetMins * 7) / 60).toFixed(0);
    return { targetHours, goalWakeLabel, driftMins, weeklyTargetHours };
  }, [settings?.bedtimeHour, settings?.bedtimeMinute, settings?.wakeTargetHour, settings?.wakeTargetMinute, stats.avgWakeTime]);

  const kpiBottomRow = [
    {
      id: 'consistency',
      label: 'Consistency',
      value: `${Math.round(stats.wakeConsistency)}%`,
      sub: stats.wakeConsistency >= 80 ? 'Very steady' : 'Room to grow',
      icon: 'pulse',
      color: accent,
    },
    {
      id: 'avg snoozes',
      label: 'Avg Snoozes',
      value: stats.avgSnoozes,
      sub: `${stats.snoozed} snoozed`,
      icon: 'bed',
      color: danger,
    },
  ];

  const renderKpiTile = (metric) => (
    <LiquidGlass
      key={metric.id}
      testID={`stat-card-${metric.id}`}
      tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
      intensity="regular"
      radius={24}
      accentColor={metric.color}
      style={styles.kpiTileWrap}
    >
      <View style={styles.kpiInner}>
        <View style={styles.kpiHeader}>
          <View
            style={[
              styles.kpiIconCircle,
              { backgroundColor: withAlpha(metric.color, isDark ? 0.2 : 0.14) },
            ]}
          >
            <Ionicons name={metric.icon} size={15} color={metric.color} />
          </View>
          <Text style={[styles.kpiLabel, { color: textMuted }]} numberOfLines={1}>
            {metric.label}
          </Text>
        </View>
        <Text style={[styles.kpiVal, { color: textColor }]} numberOfLines={1}>
          {metric.value}
        </Text>
        <Text style={[styles.kpiSub, { color: textMuted }]} numberOfLines={1}>
          {metric.sub}
        </Text>
      </View>
    </LiquidGlass>
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: theme.bg || '#000000' }]}>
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
        <AppleLargeHeader
          title={t('stats.title', 'Stats')}
          subtitle={`${activeRangeMeta.subtitle} · ${stats.total} ${stats.total === 1 ? 'log' : 'logs'}`}
          theme={theme}
          trailing={
            <GlassIconButton
              icon="share-outline"
              size={19}
              diameter={40}
              theme={theme}
              color={accent}
              onPress={() => {
                haptic?.('light');
                setShareModalVisible(true);
              }}
              accessibilityLabel={t('stats.shareStreak', 'Share Streak')}
            />
          }
        />

        <GlassStagger index={0}>
          <GlassSegmentedControl
            options={rangeOptions}
            value={timeRange}
            onChange={(key) => {
              haptic?.('light');
              setTimeRange(key);
            }}
            theme={theme}
            height={42}
          />
        </GlassStagger>

        {safeHistory.length === 0 ? (
          <GlassStagger index={1}>
            <EmptyState
              icon="analytics-outline"
              title={t('stats.emptyTitle', 'No wake data yet')}
              description={t('stats.emptyDesc', 'Dismiss a few alarms to unlock your streak and wake insights.')}
              theme={theme}
              testID="stats-empty-state"
            />
          </GlassStagger>
        ) : (
          <GlassScreenEnter triggerKey={timeRange} style={{ gap: 14 }}>
            {/* Hero Apple Health Wake-Up Score Card */}
            <GlassStagger index={1}>
              <LiquidGlass
                tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
                intensity="elevated"
                radius={30}
                accentColor={gradeMeta.color}
                useBlur
                testID="wake-summary-card"
              >
                <View style={styles.heroInner}>
                  <ScoreRing
                    size={112}
                    strokeWidth={11}
                    progress={wakeScore / 100}
                    color={gradeMeta.color}
                    endColor={accentEnd}
                    trackColor={pillSurface}
                  >
                    <Text style={[styles.scoreValue, { color: textColor }]}>{wakeScore}</Text>
                    <Text style={[styles.scoreGrade, { color: gradeMeta.color }]}>
                      {gradeMeta.grade}
                    </Text>
                  </ScoreRing>

                  <View style={styles.heroMeta}>
                    <View style={styles.heroTopRow}>
                      <Text style={[styles.scoreEyebrow, { color: gradeMeta.color }]}>
                        {lang === 'en' || !lang
                          ? 'WAKE-UP SCORE'
                          : t('stats.wakeUpScore', 'Wake-Up Score').toUpperCase()}
                      </Text>
                      {stats.trend.previousCount > 0 && stats.trend.direction !== 'flat' && (
                        <View
                          style={[
                            styles.trendPill,
                            {
                              backgroundColor: withAlpha(
                                stats.trend.direction === 'up' ? success : danger,
                                isDark ? 0.2 : 0.14
                              ),
                            },
                          ]}
                        >
                          <Ionicons
                            name={stats.trend.direction === 'up' ? 'arrow-up' : 'arrow-down'}
                            size={11}
                            color={stats.trend.direction === 'up' ? success : danger}
                          />
                          <Text
                            style={[
                              styles.trendText,
                              { color: stats.trend.direction === 'up' ? success : danger },
                            ]}
                          >
                            {Math.abs(stats.trend.delta)}%
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text style={[styles.heroHeadline, { color: textColor }]} numberOfLines={1}>
                      {gradeMeta.label} · {stats.avgWakeTime}
                    </Text>
                    <Text style={[styles.heroDesc, { color: textMuted }]}>
                      Average wake time · {stats.onTime} on time, {stats.snoozed} snoozed
                    </Text>
                  </View>
                </View>
              </LiquidGlass>
            </GlassStagger>

            {/* Symmetric 2x2 Apple Health KPI Grid */}
            <GlassStagger index={2} style={styles.kpiSection}>
              <View style={styles.kpiRow}>{kpiTopRow.map(renderKpiTile)}</View>
              <View style={styles.kpiRow}>{kpiBottomRow.map(renderKpiTile)}</View>
            </GlassStagger>

            {/* Sleep Target & Wake Drift Card */}
            <GlassStagger index={2}>
              {(() => {
                const moodLogs = (Array.isArray(history) ? history : []).filter((h) => h && h.mood);
                if (moodLogs.length === 0) return null;
                const countFresh = moodLogs.filter((h) => h.mood === 'fresh').length;
                const countOkay = moodLogs.filter((h) => h.mood === 'okay').length;
                const countTired = moodLogs.filter((h) => h.mood === 'tired').length;
                const totalMood = moodLogs.length;
                return (
                  <LiquidGlass
                    tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
                    intensity="regular"
                    radius={26}
                    accentColor={success}
                    style={{ marginBottom: 14 }}
                  >
                    <View style={styles.cardBody}>
                      <View style={styles.cardHeaderRow}>
                        <Text style={[styles.cardTitle, { color: textColor }]}>Morning Mood</Text>
                        <Text style={[styles.itemVal, { color: success }]}>
                          {totalMood} check-in{totalMood === 1 ? '' : 's'}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                        {[
                          { label: 'Fresh', count: countFresh, color: success },
                          { label: 'Okay', count: countOkay, color: accent },
                          { label: 'Tired', count: countTired, color: warning },
                        ].map((m) => (
                          <View
                            key={m.label}
                            style={{
                              flex: 1,
                              backgroundColor: withAlpha(m.color, isDark ? 0.16 : 0.1),
                              borderRadius: 16,
                              padding: 12,
                              alignItems: 'center',
                              gap: 2,
                            }}
                          >
                            <Text
                              style={{
                                fontFamily: 'Ubuntu_700Bold',
                                fontSize: 20,
                                color: m.color,
                                fontVariant: ['tabular-nums'],
                              }}
                            >
                              {Math.round((m.count / totalMood) * 100)}%
                            </Text>
                            <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 11.5, color: textMuted }}>
                              {m.label}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </LiquidGlass>
                );
              })()}
              <LiquidGlass
                tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
                intensity="regular"
                radius={26}
                accentColor={info}
              >
                <View style={styles.cardBody}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={[styles.cardTitle, { color: textColor }]}>Sleep Target</Text>
                    <Text style={[styles.itemVal, { color: info }]}>
                      {sleepTargetInfo.targetHours}h / night
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                    <View style={{ flex: 1, backgroundColor: pillSurface, borderRadius: 16, padding: 12, gap: 2 }}>
                      <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 11.5, color: textMuted }}>Goal Wake</Text>
                      <Text style={{ fontFamily: 'Ubuntu_700Bold', fontSize: 20, color: textColor, fontVariant: ['tabular-nums'] }}>
                        {sleepTargetInfo.goalWakeLabel}
                      </Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: pillSurface, borderRadius: 16, padding: 12, gap: 2 }}>
                      <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 11.5, color: textMuted }}>Wake Drift</Text>
                      <Text
                        style={{
                          fontFamily: 'Ubuntu_700Bold',
                          fontSize: 20,
                          color:
                            sleepTargetInfo.driftMins == null
                              ? textMuted
                              : Math.abs(sleepTargetInfo.driftMins) <= 15
                                ? success
                                : warning,
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        {sleepTargetInfo.driftMins == null
                          ? '--'
                          : sleepTargetInfo.driftMins === 0
                            ? 'Exact'
                            : `${sleepTargetInfo.driftMins > 0 ? '+' : ''}${sleepTargetInfo.driftMins}m`}
                      </Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: pillSurface, borderRadius: 16, padding: 12, gap: 2 }}>
                      <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 11.5, color: textMuted }}>Weekly Goal</Text>
                      <Text style={{ fontFamily: 'Ubuntu_700Bold', fontSize: 20, color: textColor, fontVariant: ['tabular-nums'] }}>
                        {sleepTargetInfo.weeklyTargetHours}h
                      </Text>
                    </View>
                  </View>
                </View>
              </LiquidGlass>
            </GlassStagger>

            {/* Wake Activity Stacked Capsule Bar Chart */}
            {hasChartData && (
              <GlassStagger index={3}>
                <LiquidGlass
                  tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
                  intensity="regular"
                  radius={26}
                >
                  <View style={styles.cardBody}>
                    <View style={styles.cardHeaderRow}>
                      <Text style={[styles.cardTitle, { color: textColor }]}>Wake Activity</Text>
                      <View style={styles.legendRow}>
                        <View style={styles.legendItem}>
                          <View style={[styles.legendDot, { backgroundColor: success }]} />
                          <Text style={[styles.legendText, { color: textMuted }]}>On time</Text>
                        </View>
                        <View style={styles.legendItem}>
                          <View style={[styles.legendDot, { backgroundColor: warning }]} />
                          <Text style={[styles.legendText, { color: textMuted }]}>Snoozed</Text>
                        </View>
                      </View>
                    </View>

                    <Svg width={chartWidth} height={148} style={{ marginTop: 14 }}>
                      <Defs>
                        <SvgLinearGradient id="onTimeBarGrad" x1="0" y1="0" x2="0" y2="1">
                          <Stop offset="0%" stopColor={success} stopOpacity="1" />
                          <Stop offset="100%" stopColor={accent} stopOpacity="0.85" />
                        </SvgLinearGradient>
                      </Defs>

                      {/* Clean subtle baseline & mid guide */}
                      <Line x1="0" y1="16" x2={chartWidth} y2="16" stroke={guideColor} strokeWidth="1" strokeDasharray="3 4" />
                      <Line x1="0" y1="66" x2={chartWidth} y2="66" stroke={guideColor} strokeWidth="1" strokeDasharray="3 4" />
                      <Line x1="0" y1="116" x2={chartWidth} y2="116" stroke={guideColor} strokeWidth="1" />

                      {dailyData.map((d, i) => {
                        const slot = chartWidth / Math.max(1, dailyData.length);
                        const barW = Math.min(26, Math.max(5, slot * (isDenseSeries ? 0.62 : 0.48)));
                        const total = Number(d?.total) || 0;
                        const onTime = Number(d?.onTime) || 0;
                        const snoozed = Number(d?.snoozed) || 0;
                        const maxH = 98;
                        const totalH = total > 0 ? Math.max(10, (total / maxBar) * maxH) : 5;
                        const onTimeH = total > 0 ? (onTime / total) * totalH : 0;
                        const snoozedH = total > 0 ? (snoozed / total) * totalH : 0;
                        const x = i * slot + (slot - barW) / 2;
                        const yBase = 116;

                        const showLabel =
                          !isDenseSeries || i === 0 || i === dailyData.length - 1 || i % labelStride === 0;
                        const xLabel = isDenseSeries
                          ? String(d?.dateKey || '').slice(8)
                          : String(d?.shortDate || '').slice(0, 3);

                        return (
                          <React.Fragment key={d?.dateKey || i}>
                            {total === 0 ? (
                              <Rect
                                x={x}
                                y={yBase - 4}
                                width={barW}
                                height={4}
                                rx={2}
                                fill={pillSurface}
                              />
                            ) : (
                              <>
                                {snoozedH > 0 && (
                                  <Rect
                                    x={x}
                                    y={yBase - onTimeH - snoozedH}
                                    width={barW}
                                    height={Math.max(4, snoozedH)}
                                    rx={barW / 2}
                                    fill={warning}
                                    fillOpacity="0.88"
                                  />
                                )}
                                {onTimeH > 0 && (
                                  <Rect
                                    x={x}
                                    y={yBase - onTimeH}
                                    width={barW}
                                    height={Math.max(4, onTimeH)}
                                    rx={barW / 2}
                                    fill="url(#onTimeBarGrad)"
                                  />
                                )}
                              </>
                            )}

                            {showLabel && (
                              <SvgText
                                x={i * slot + slot / 2}
                                y={136}
                                fill={textMuted}
                                fontSize="10.5"
                                fontWeight="500"
                                textAnchor="middle"
                              >
                                {xLabel}
                              </SvgText>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </Svg>
                  </View>
                </LiquidGlass>
              </GlassStagger>
            )}

            {/* Weekday Consistency Pills */}
            {hasWeekdayData && (
              <GlassStagger index={3}>
                <LiquidGlass
                  tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
                  intensity="regular"
                  radius={26}
                >
                  <View style={styles.cardBody}>
                    <Text style={[styles.cardTitle, { color: textColor, marginBottom: 14 }]}>
                      By Weekday
                    </Text>
                    <View style={styles.weekdayRow}>
                      {weekdayBreakdown.map((day) => {
                        const rate = Number(day.rate) || 0;
                        const hasData = (Number(day.total) || 0) > 0;
                        const barColor = !hasData
                          ? pillSurface
                          : rate >= 80
                            ? success
                            : rate >= 55
                              ? accent
                              : warning;
                        return (
                          <View key={day.dayIndex} style={styles.weekdayCol}>
                            <Text
                              style={[
                                styles.weekdayPct,
                                { color: hasData ? textSecondary : textMuted },
                              ]}
                            >
                              {hasData ? `${rate}%` : '–'}
                            </Text>
                            <View style={[styles.weekdayTrack, { backgroundColor: pillSurface }]}>
                              {hasData && (
                                <View
                                  style={[
                                    styles.weekdayFill,
                                    {
                                      height: `${Math.max(10, rate)}%`,
                                      backgroundColor: barColor,
                                    },
                                  ]}
                                />
                              )}
                            </View>
                            <Text style={[styles.weekdayLabel, { color: textMuted }]}>
                              {String(day.dayLabel || '').slice(0, 3)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                </LiquidGlass>
              </GlassStagger>
            )}

            {/* Snooze Breakdown (fixed: uses item.percentage!) */}
            {stats.snoozeBreakdown.length > 0 && (
              <GlassStagger index={4}>
                <LiquidGlass
                  tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
                  intensity="regular"
                  radius={26}
                  testID="snooze-breakdown"
                >
                  <View style={styles.cardBody}>
                    <Text style={[styles.cardTitle, { color: textColor, marginBottom: 14 }]}>
                      Snooze Breakdown
                    </Text>
                    <View style={{ gap: 12 }}>
                      {stats.snoozeBreakdown.map((item) => {
                        const pct = Math.max(0, Math.min(100, Number(item.percentage) || 0));
                        const color = snoozeColor(item.key);
                        return (
                          <View key={item.key} style={{ gap: 5 }}>
                            <View style={styles.rowBetween}>
                              <Text style={[styles.itemLabel, { color: textSecondary }]}>
                                {item.label}
                              </Text>
                              <Text style={[styles.itemVal, { color: textColor }]}>
                                {item.count}
                                <Text style={{ color: textMuted, fontFamily: 'Ubuntu_500Medium' }}>
                                  {`  ·  ${pct}%`}
                                </Text>
                              </Text>
                            </View>
                            <View style={[styles.barTrack, { backgroundColor: pillSurface }]}>
                              {pct > 0 && (
                                <LinearGradient
                                  colors={[color, withAlpha(color, 0.7)]}
                                  start={{ x: 0, y: 0.5 }}
                                  end={{ x: 1, y: 0.5 }}
                                  style={[styles.barFill, { width: `${Math.max(4, pct)}%` }]}
                                />
                              )}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                </LiquidGlass>
              </GlassStagger>
            )}

            {/* Insights */}
            {insights.length > 0 && (
              <GlassStagger index={4}>
                <LiquidGlass
                  tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
                  intensity="regular"
                  radius={26}
                >
                  <Text style={[styles.sectionCardHeader, { color: textColor }]}>Insights</Text>
                  {insights.slice(0, 4).map((ins, idx) => {
                    const color = toneColor(ins.tone);
                    return (
                      <View key={idx}>
                        <View style={styles.insightRow}>
                          <View
                            style={[
                              styles.insightIcon,
                              { backgroundColor: withAlpha(color, isDark ? 0.2 : 0.14) },
                            ]}
                          >
                            <Ionicons name={ins.icon || 'sparkles-outline'} size={18} color={color} />
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={[styles.insightTitle, { color: textColor }]}>{ins.title}</Text>
                            <Text style={[styles.insightDesc, { color: textMuted }]}>{ins.description}</Text>
                          </View>
                        </View>
                        {idx < Math.min(3, insights.length - 1) && (
                          <GlassSeparator insetLeft={64} theme={theme} />
                        )}
                      </View>
                    );
                  })}
                </LiquidGlass>
              </GlassStagger>
            )}

            {/* Alarm Effectiveness (fixed: uses alarm.total!) */}
            {alarmStats.length > 0 && (
              <GlassStagger index={5}>
                <LiquidGlass
                  tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
                  intensity="regular"
                  radius={26}
                >
                  <Text style={[styles.sectionCardHeader, { color: textColor }]}>
                    Alarm Performance
                  </Text>
                  {alarmStats.slice(0, 5).map((alarm, idx) => {
                    const total = Number(alarm.total) || 0;
                    const rate = Math.max(0, Math.min(100, Math.round(Number(alarm.rate) || 0)));
                    const color = rate >= 80 ? success : rate >= 55 ? accent : warning;
                    return (
                      <View key={alarm.id || idx}>
                        <View style={styles.alarmPerfRow}>
                          <View style={{ flex: 1, gap: 5 }}>
                            <View style={styles.rowBetween}>
                              <Text style={[styles.logTitle, { color: textColor }]} numberOfLines={1}>
                                {alarm.label}
                              </Text>
                              <Text style={[styles.logRate, { color }]}>{rate}%</Text>
                            </View>
                            <View style={[styles.barTrackThin, { backgroundColor: pillSurface }]}>
                              {rate > 0 && (
                                <View
                                  style={[
                                    styles.barFill,
                                    { width: `${Math.max(4, rate)}%`, backgroundColor: color },
                                  ]}
                                />
                              )}
                            </View>
                            <Text style={[styles.logSub, { color: textMuted }]}>
                              {alarm.onTime}/{total} on time · {(Number(alarm.avgSnoozes) || 0).toFixed(1)} avg snoozes
                            </Text>
                          </View>
                        </View>
                        {idx < Math.min(4, alarmStats.length - 1) && (
                          <GlassSeparator insetLeft={18} theme={theme} />
                        )}
                      </View>
                    );
                  })}
                </LiquidGlass>
              </GlassStagger>
            )}

            {/* Recent Wake Log */}
            {recentLog.length > 0 && (
              <GlassStagger index={5}>
                <LiquidGlass
                  tint={isDark ? theme.card || '#1C1C1E' : '#FFFFFF'}
                  intensity="regular"
                  radius={26}
                >
                  <Text style={[styles.sectionCardHeader, { color: textColor }]}>
                    Recent Wake Log
                  </Text>
                  {recentLog.map((entry, idx) => {
                    const color = entry.onTime ? success : warning;
                    return (
                      <View key={entry.id}>
                        <View style={styles.logRow}>
                          <View style={[styles.statusDot, { backgroundColor: color }]} />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={[styles.logTitle, { color: textColor }]} numberOfLines={1}>
                              {entry.label}
                            </Text>
                            <Text style={[styles.logSub, { color: textMuted }]}>
                              {entry.date} · {entry.snoozeCount > 0 ? `${entry.snoozeCount}× snooze` : 'On time'}
                            </Text>
                          </View>
                          <View style={[styles.timePill, { backgroundColor: pillSurface }]}>
                            <Text style={[styles.logTime, { color: textColor }]}>{entry.time}</Text>
                          </View>
                        </View>
                        {idx < recentLog.length - 1 && (
                          <GlassSeparator insetLeft={38} theme={theme} />
                        )}
                      </View>
                    );
                  })}
                </LiquidGlass>
              </GlassStagger>
            )}
          </GlassScreenEnter>
        )}
      </ScrollView>

      <StreakShareModal
        visible={shareModalVisible}
        onClose={() => setShareModalVisible(false)}
        theme={theme}
        streak={stats.streak}
        bestStreak={stats.bestStreak}
        onTimeRate={Math.round(stats.onTimeRate)}
        total={stats.total}
        dailyData={dailyData}
        haptic={haptic}
      />
    </SafeAreaView>
  );
}

export default function StatsTabScreen() {
  return (
    <ErrorBoundary>
      <StatsTabContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { gap: 14 },
  heroInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    padding: 20,
  },
  scoreValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 30,
    lineHeight: 33,
    fontVariant: ['tabular-nums'],
  },
  scoreGrade: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    marginTop: 1,
  },
  heroMeta: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  scoreEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 0.6,
  },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  trendText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  heroHeadline: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 21,
    letterSpacing: -0.45,
  },
  heroDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 18,
  },
  kpiSection: {
    gap: 12,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 12,
  },
  kpiTileWrap: {
    flex: 1,
    minWidth: 0,
  },
  kpiInner: {
    padding: 16,
    gap: 6,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kpiIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    flexShrink: 1,
  },
  kpiVal: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 29,
    letterSpacing: -0.9,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  kpiSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  cardBody: {
    padding: 18,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.35,
  },
  sectionCardHeader: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.35,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 8,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  weekdayRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  weekdayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  weekdayPct: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  weekdayTrack: {
    width: 14,
    height: 68,
    borderRadius: 999,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  weekdayFill: {
    width: '100%',
    borderRadius: 999,
  },
  weekdayLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  itemLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  itemVal: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barTrackThin: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  insightIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
  },
  insightDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 18,
  },
  alarmPerfRow: {
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  logTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    flexShrink: 1,
  },
  logSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    marginTop: 1,
  },
  timePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  logTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  logRate: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
});
