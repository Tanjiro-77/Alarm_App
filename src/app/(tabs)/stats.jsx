import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Defs,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import EmptyState from '../../components/EmptyState';
import GlassCard from '../../components/GlassCard';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { getAnalyticsSummary } from '../../utils/wakeAnalytics';

const TONE_COLORS = {
  success: (theme) => theme.success,
  warning: (theme) => theme.warning || theme.secondary,
  accent: (theme) => theme.accent,
  info: (theme) => theme.secondary,
};

const RANGE_OPTIONS = [
  { key: 'week', label: 'Week', subtitle: 'Last 7 days' },
  { key: 'month', label: 'Month', subtitle: 'Last 30 days' },
  { key: 'year', label: 'Year', subtitle: 'Last 12 months' },
];

const HEATMAP_HOURS = Array.from({ length: 24 }, (_, i) => i);
const HEATMAP_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function StatsTabContent() {
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { width: windowWidth } = useWindowDimensions();
  const { contentPadding, maxContentWidth, columns } = useResponsiveLayout();
  const { history, alarms, theme, haptic } = useAlarmStore();
  const [timeRange, setTimeRange] = useState('week');

  const safeHistory = useMemo(() => (Array.isArray(history) ? history : []), [history]);
  const safeAlarms = useMemo(() => (Array.isArray(alarms) ? alarms : []), [alarms]);

  const analytics = useMemo(
    () =>
      getAnalyticsSummary(safeHistory, {
        range: timeRange,
        alarms: safeAlarms,
        now: Date.now(),
      }),
    [safeHistory, safeAlarms, timeRange]
  );

  const filteredHistory = analytics.filteredHistory;

  const stats = useMemo(() => {
    const s = analytics.stats;
    const onTimeRateNum = Number(s.onTimeRate) || 0;
    const consistencyNum = s.wakeConsistency == null ? 0 : Number(s.wakeConsistency) || 0;
    const avgSnoozesNum = Number(s.avgSnoozes) || 0;

    return {
      total: s.total,
      onTime: s.onTime,
      snoozed: s.snoozed,
      totalSnoozes: s.totalSnoozes,
      onTimeRate: onTimeRateNum,
      avgSnoozesNum,
      avgSnoozes: avgSnoozesNum.toFixed(1),
      wakeConsistency: consistencyNum,
      streak: s.currentStreak,
      bestStreak: s.bestStreak,
      avgWakeTime: s.avgWakeTime,
      mostCommonWakeHour: s.mostCommonWakeHour,
      trend: analytics.trend,
      snoozeBreakdown: analytics.snoozeBreakdown,
    };
  }, [analytics]);

  const dailyData = analytics.dailySeries;

  const alarmStats = useMemo(
    () =>
      (Array.isArray(analytics.alarmEffectiveness) ? analytics.alarmEffectiveness : []).map((alarm) => ({
        ...alarm,
        rateNum: Number(alarm.rate) || 0,
        rate: String(Number(alarm.rate) || 0),
        avgSnoozes: (Number(alarm.avgSnoozes) || 0).toFixed(1),
      })),
    [analytics.alarmEffectiveness]
  );

  const insights = useMemo(
    () =>
      analytics.insights.map((insight) => ({
        icon: insight.icon,
        color: TONE_COLORS[insight.tone] || ((t) => t.accent),
        title: insight.title,
        desc: insight.description,
      })),
    [analytics.insights]
  );

  const activeRangeMeta =
    RANGE_OPTIONS.find((r) => r.key === timeRange) || RANGE_OPTIONS[0];

  const chartWidth = Math.min(
    Math.max(240, windowWidth - contentPadding * 2 - 68),
    typeof maxContentWidth === 'number' ? maxContentWidth - 68 : 640
  );
  const statMinWidth = columns >= 3 ? '30%' : '46%';

  const dockHeight = Math.max(insets.bottom, 10) + ui.dockHeight;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.success}16`, `${theme.accent}0E`, 'transparent']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 240 }}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 14,
            paddingBottom: dockHeight + 28,
            paddingHorizontal: contentPadding,
            width: '100%',
            maxWidth: typeof maxContentWidth === 'number' ? maxContentWidth : undefined,
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>Statistics</Text>
            <Text style={[styles.headerSub, { color: theme.textMuted }]}>
              {activeRangeMeta.subtitle} · {stats.total}{' '}
              {stats.total === 1 ? 'wake-up' : 'wake-ups'}
            </Text>
          </View>

          <View
            style={[
              styles.rangeSelector,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            {RANGE_OPTIONS.map((range) => {
              const active = timeRange === range.key;
              return (
                <Pressable
                  key={range.key}
                  onPress={() => {
                    haptic('light');
                    setTimeRange(range.key);
                  }}
                  style={({ pressed }) => [
                    styles.rangeBtn,
                    {
                      overflow: 'hidden',
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  {active && (
                    <LinearGradient
                      colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                  )}
                  <Text
                    style={[
                      styles.rangeBtnText,
                      { color: active ? '#FFFFFF' : theme.textMuted },
                    ]}
                  >
                    {range.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {safeHistory.length === 0 ? (
          <EmptyState
            icon="analytics-outline"
            title="No wake-up data yet"
            description="Dismiss a few alarms and your wake-up patterns, streaks, and insights will appear here."
            theme={theme}
            testID="stats-empty-state"
          />
        ) : (
          <>
            {/* Flagship Wake Score Hero Card */}
            <View
              style={{
                borderRadius: 24,
                borderWidth: 1,
                borderColor: `${theme.accent}42`,
                backgroundColor: theme.card,
                paddingHorizontal: 20,
                paddingVertical: 18,
                overflow: 'hidden',
                position: 'relative',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
              }}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[`${theme.accent}30`, `${theme.accentGradEnd || theme.secondary}16`, 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', `${theme.text}36`, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 18,
                  right: 18,
                  height: 1,
                }}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: -54,
                  right: -40,
                  width: 146,
                  height: 146,
                  borderRadius: 73,
                  backgroundColor: theme.accentGradEnd || theme.accent,
                  opacity: 0.16,
                }}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: 'Ubuntu_700Bold',
                    fontSize: 10,
                    letterSpacing: 1.4,
                    color: theme.accent,
                  }}
                >
                  WAKE-UP SCORE
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
                  <Text
                    style={{
                      fontFamily: 'Ubuntu_500Medium',
                      fontSize: ui.scoreSize,
                      lineHeight: ui.scoreSize + 4,
                      letterSpacing: -2,
                      color: theme.text,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {Math.max(0, Math.min(100, Math.round(((Number(stats.onTimeRate) || 0) + (Number(stats.wakeConsistency) || 0)) / 2)))}
                  </Text>
                  <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 16, color: theme.textMuted }}>
                    / 100
                  </Text>
                </View>
                <Text style={{ fontFamily: 'Ubuntu_400Regular', fontSize: 12.5, color: theme.textSecondary, marginTop: 2 }}>
                  {stats.streak > 0
                    ? `${stats.streak}-day streak active · Best ${stats.bestStreak}d`
                    : `Dismiss on time to start a streak`}
                </Text>
              </View>
              <View
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 18,
                  backgroundColor: `${theme.secondary}22`,
                  borderWidth: 1,
                  borderColor: `${theme.secondary}48`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="flame" size={28} color={theme.secondary} />
              </View>
            </View>

            {/* Key Metrics Grid */}
            <View style={styles.metricsGrid}>
              <StatCard
                title="On-Time"
                value={`${stats.onTimeRate}%`}
                subtitle={
                  stats.trend.previousCount > 0 && stats.trend.direction !== 'flat'
                    ? `${stats.onTime} of ${stats.total} · ${stats.trend.delta > 0 ? '+' : ''}${stats.trend.delta}% vs prev`
                    : `${stats.onTime} of ${stats.total}`
                }
                icon="checkmark-circle-outline"
                color={theme.success}
                trend={stats.onTimeRate >= 80 ? 'up' : stats.onTimeRate >= 50 ? 'neutral' : 'down'}
                theme={theme}
                minWidth={statMinWidth}
              />
              <StatCard
                title="Streak"
                value={`${stats.streak}d`}
                subtitle={`Best ${stats.bestStreak}d`}
                icon="flame-outline"
                color={theme.secondary}
                trend={stats.streak >= 7 ? 'up' : 'neutral'}
                theme={theme}
                minWidth={statMinWidth}
              />
              <StatCard
                title="Consistency"
                value={`${stats.wakeConsistency}%`}
                subtitle={
                  stats.wakeConsistency >= 80
                    ? 'Consistent'
                    : stats.wakeConsistency >= 50
                    ? 'Moderate'
                    : 'Irregular'
                }
                icon="analytics-outline"
                color={theme.accent}
                trend={
                  stats.wakeConsistency >= 80
                    ? 'up'
                    : stats.wakeConsistency >= 50
                    ? 'neutral'
                    : 'down'
                }
                theme={theme}
                minWidth={statMinWidth}
              />
              <StatCard
                title="Avg Snoozes"
                value={stats.avgSnoozes}
                subtitle={`${stats.snoozed} snoozed`}
                icon="bed-outline"
                color={theme.secondary}
                trend={
                  stats.avgSnoozesNum <= 1
                    ? 'up'
                    : stats.avgSnoozesNum <= 2
                    ? 'neutral'
                    : 'down'
                }
                theme={theme}
                minWidth={statMinWidth}
              />
            </View>

            {/* Wake Time Summary */}
            {stats.total > 0 && (
              <GlassCard theme={theme} padding={16} radius={16} testID="wake-summary-card">
                <View style={styles.summaryRow}>
                  <View style={styles.summaryBlock}>
                    <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>
                      AVERAGE WAKE
                    </Text>
                    <Text style={[styles.summaryValue, { color: theme.text }]}>
                      {stats.avgWakeTime}
                    </Text>
                  </View>
                  <View style={[styles.summaryDivider, { backgroundColor: theme.cardBorder }]} />
                  <View style={styles.summaryBlock}>
                    <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>
                      PEAK HOUR
                    </Text>
                    <Text style={[styles.summaryValue, { color: theme.text }]}>
                      {stats.mostCommonWakeHour == null
                        ? '--'
                        : `${String(stats.mostCommonWakeHour).padStart(2, '0')}:00`}
                    </Text>
                  </View>
                  <View style={[styles.summaryDivider, { backgroundColor: theme.cardBorder }]} />
                  <View style={styles.summaryBlock}>
                    <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>
                      SNOOZES
                    </Text>
                    <Text style={[styles.summaryValue, { color: theme.text }]}>
                      {stats.totalSnoozes}
                    </Text>
                  </View>
                </View>
              </GlassCard>
            )}

            {/* Daily Activity Chart */}
            {dailyData.some((d) => d.total > 0) && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  DAILY ACTIVITY
                </Text>
                <View
                  style={[
                    styles.chartCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}
                >
                  <DailyChart data={dailyData} theme={theme} width={chartWidth} />
                </View>
              </View>
            )}

            {/* Snooze Pattern */}
            {stats.total > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  SNOOZE PATTERN
                </Text>
                <View
                  style={[
                    styles.chartCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}
                >
                  <SnoozeBreakdown buckets={stats.snoozeBreakdown} theme={theme} />
                </View>
              </View>
            )}

            {/* Alarm Effectiveness */}
            {alarmStats.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  ALARM EFFECTIVENESS
                </Text>
                <View
                  style={[
                    styles.listCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}
                >
                  {alarmStats.slice(0, 5).map((alarm, idx, arr) => {
                    const rateColor =
                      alarm.rateNum >= 80
                        ? theme.success
                        : alarm.rateNum >= 50
                        ? theme.accent
                        : theme.danger;
                    return (
                      <View
                        key={alarm.id}
                        style={[
                          styles.alarmStatRow,
                          idx < arr.length - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: theme.cardBorder,
                          },
                        ]}
                      >
                        <View style={styles.alarmStatMain}>
                          <View style={styles.alarmStatTop}>
                            <View style={styles.alarmStatInfo}>
                              <View style={[styles.alarmColorDot, { backgroundColor: rateColor }]} />
                              <Text
                                style={[styles.alarmStatLabel, { color: theme.text }]}
                                numberOfLines={1}
                              >
                                {alarm.label}
                              </Text>
                            </View>
                            <View style={styles.alarmStatMetrics}>
                              <Text style={[styles.alarmStatRate, { color: rateColor }]}>
                                {alarm.rate}%
                              </Text>
                              <Text style={[styles.alarmStatDetail, { color: theme.textMuted }]}>
                                {alarm.total} rings • {alarm.avgSnoozes} avg
                              </Text>
                            </View>
                          </View>
                          <View style={[styles.alarmBarTrack, { backgroundColor: theme.cardBorder }]}>
                            <View
                              style={[
                                styles.alarmBarFill,
                                {
                                  width: `${Math.max(4, Math.min(100, alarm.rateNum))}%`,
                                  backgroundColor: rateColor,
                                },
                              ]}
                            />
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Wake Time Pattern Heatmap */}
            {filteredHistory.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  WAKE TIME PATTERN
                </Text>
                <View
                  style={[
                    styles.chartCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}
                >
                  <WakeTimeHeatmap history={filteredHistory} theme={theme} />
                </View>
              </View>
            )}

            {/* Insights */}
            {insights.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>INSIGHTS</Text>
                <View
                  style={[
                    styles.listCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}
                >
                  {insights.map((insight, idx) => {
                    const resolvedColor =
                      typeof insight.color === 'function' ? insight.color(theme) : insight.color;
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.insightItem,
                          idx < insights.length - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: theme.cardBorder,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.insightIconBadge,
                            { backgroundColor: `${resolvedColor}1A` },
                          ]}
                        >
                          <Ionicons name={insight.icon} size={16} color={resolvedColor} />
                        </View>
                        <View style={styles.insightContent}>
                          <Text style={[styles.insightTitle, { color: theme.text }]}>
                            {insight.title}
                          </Text>
                          <Text style={[styles.insightDesc, { color: theme.textMuted }]}>
                            {insight.desc}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

export default function StatsTabScreen() {
  const { theme } = useAlarmStore();
  return (
    <ErrorBoundary theme={theme}>
      <StatsTabContent />
    </ErrorBoundary>
  );
}

const StatCard = React.memo(function StatCard({ title, value, subtitle, icon, color, trend, theme, minWidth }) {
  const trendColor =
    trend === 'up' ? theme.success : trend === 'down' ? theme.danger : theme.textMuted;

  return (
    <GlassCard
      theme={theme}
      padding={14}
      radius={16}
      glowColor={color}
      style={[styles.statCard, minWidth ? { minWidth } : null]}
      testID={`stat-card-${title.toLowerCase()}`}
    >
      <View style={styles.statHeader}>
        <Text style={[styles.statTitle, { color: theme.textMuted }]}>{title}</Text>
        <Ionicons
          name={trend === 'up' ? 'trending-up' : trend === 'down' ? 'trending-down' : icon}
          size={14}
          color={trend === 'neutral' ? color : trendColor}
          style={{ opacity: 0.85 }}
        />
      </View>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.statSubtitle, { color: theme.textMuted }]} numberOfLines={2}>
        {subtitle}
      </Text>
    </GlassCard>
  );
});

const SnoozeBreakdown = React.memo(function SnoozeBreakdown({ buckets, theme }) {
  const maxCount = Math.max(1, ...buckets.map((bucket) => bucket.count));
  return (
    <View style={styles.snoozeBreakdown} testID="snooze-breakdown">
      {buckets.map((bucket) => (
        <View key={bucket.key} style={styles.snoozeRow}>
          <Text style={[styles.snoozeLabel, { color: theme.textSecondary }]}>{bucket.label}</Text>
          <View style={[styles.snoozeTrack, { backgroundColor: theme.cardBorder }]}>
            <View
              style={[
                styles.snoozeFill,
                {
                  width: `${Math.round((bucket.count / maxCount) * 100)}%`,
                  backgroundColor: bucket.key === '0' ? theme.success : theme.accent,
                },
              ]}
            />
          </View>
          <Text style={[styles.snoozeCount, { color: theme.textMuted }]}>
            {bucket.count} · {bucket.percentage}%
          </Text>
        </View>
      ))}
    </View>
  );
});

const DailyChart = React.memo(function DailyChart({ data, theme, width = 320 }) {
  if (!data || data.length === 0) return null;

  const height = 136;
  const padding = 18;
  const plotWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const slotWidth = plotWidth / data.length;
  const barWidth = Math.max(4, Math.min(18, slotWidth * 0.55));
  const maxVal = Math.max(1, ...data.map((d) => d.total));

  return (
    <View style={styles.chartContainer}>
      <Svg width={width} height={height}>
        <Defs>
          <SvgLinearGradient id="statBarOnTime" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={theme.success} stopOpacity="1" />
            <Stop offset="100%" stopColor={theme.success} stopOpacity="0.45" />
          </SvgLinearGradient>
          <SvgLinearGradient id="statBarSnoozed" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={theme.accent} stopOpacity="1" />
            <Stop offset="100%" stopColor={theme.danger} stopOpacity="0.55" />
          </SvgLinearGradient>
        </Defs>
        {/* Grid lines */}
        {[0, 0.5, 1].map((ratio) => (
          <Line
            key={ratio}
            x1={padding}
            y1={padding + chartHeight * (1 - ratio)}
            x2={width - padding}
            y2={padding + chartHeight * (1 - ratio)}
            stroke={theme.cardBorder}
            strokeWidth={StyleSheet.hairlineWidth}
            strokeDasharray="3,3"
          />
        ))}

        {/* Stacked Bars: On-Time (bottom) + Snoozed (top) */}
        <G>
          {data.map((d, i) => {
            const totalHeight = (d.total / maxVal) * chartHeight;
            const onTimeCount = Math.max(0, d.onTime || 0);
            const snoozedCount = Math.max(0, d.total - onTimeCount);
            const onTimeHeight = (onTimeCount / maxVal) * chartHeight;
            const snoozedHeight = (snoozedCount / maxVal) * chartHeight;

            const x = padding + i * slotWidth + (slotWidth - barWidth) / 2;
            const baseY = padding + chartHeight;
            const topY = baseY - totalHeight;

            return (
              <G key={i}>
                {onTimeHeight > 0 && (
                  <Rect
                    x={x}
                    y={baseY - onTimeHeight}
                    width={barWidth}
                    height={onTimeHeight}
                    fill="url(#statBarOnTime)"
                    rx={4}
                    ry={4}
                  />
                )}
                {snoozedHeight > 0 && (
                  <Rect
                    x={x}
                    y={topY}
                    width={barWidth}
                    height={Math.max(3, snoozedHeight - (onTimeHeight > 0 ? 2 : 0))}
                    fill="url(#statBarSnoozed)"
                    rx={4}
                    ry={4}
                  />
                )}
                {d.total > 0 && data.length <= 14 && (
                  <SvgText
                    x={x + barWidth / 2}
                    y={topY - 5}
                    textAnchor="middle"
                    fontFamily="Ubuntu_400Regular"
                    fontSize={9}
                    fill={theme.textMuted}
                  >
                    {d.total}
                  </SvgText>
                )}
              </G>
            );
          })}
        </G>

        {/* X-axis labels */}
        {data.length <= 14 && (
          <G>
            {data.map((d, i) => (
              <SvgText
                key={i}
                x={padding + i * slotWidth + slotWidth / 2}
                y={height - padding + 14}
                textAnchor="middle"
                fontFamily="Ubuntu_400Regular"
                fontSize={9}
                fill={theme.textMuted}
              >
                {d.shortDate}
              </SvgText>
            ))}
          </G>
        )}
      </Svg>

      {/* Legend */}
      <View style={styles.chartLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.success, opacity: 0.85 }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>On Time</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.danger, opacity: 0.85 }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>Snoozed</Text>
        </View>
      </View>
    </View>
  );
});

const WakeTimeHeatmap = React.memo(function WakeTimeHeatmap({ history, theme }) {
  const { frequency, maxFreq } = useMemo(() => {
    const freq = {};
    history.forEach((h) => {
      const date = new Date(h.dismissedAt);
      const key = `${date.getDay()}-${date.getHours()}`;
      freq[key] = (freq[key] || 0) + 1;
    });
    return {
      frequency: freq,
      maxFreq: Math.max(1, ...Object.values(freq)),
    };
  }, [history]);

  const hex = /^#[0-9A-Fa-f]{6}$/.test(theme.accent || '') ? theme.accent : '#5B8DEF';
  const accentR = parseInt(hex.slice(1, 3), 16);
  const accentG = parseInt(hex.slice(3, 5), 16);
  const accentB = parseInt(hex.slice(5, 7), 16);

  const getColor = (day, hour) => {
    const freq = frequency[`${day}-${hour}`] || 0;
    if (freq === 0) return theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    const intensity = freq / maxFreq;
    return `rgba(${accentR}, ${accentG}, ${accentB}, ${(0.24 + intensity * 0.76).toFixed(2)})`;
  };

  return (
    <View style={styles.heatmapContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ gap: 6 }}>
          <View style={styles.heatmapHeader}>
            {HEATMAP_HOURS.map((h) => (
              <Text key={h} style={[styles.heatmapHourLabel, { color: theme.textMuted }]}>
                {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
              </Text>
            ))}
          </View>
          <View style={styles.heatmapGrid}>
            {HEATMAP_DAYS.map((day, dayIdx) => (
              <View key={day} style={styles.heatmapRow}>
                <Text style={[styles.heatmapDayLabel, { color: theme.textMuted }]}>{day}</Text>
                <View style={styles.heatmapCells}>
                  {HEATMAP_HOURS.map((hour) => (
                    <View
                      key={hour}
                      style={[
                        styles.heatmapCell,
                        { backgroundColor: getColor(dayIdx, hour) },
                      ]}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.heatmapLegend}>
        <Text style={[styles.legendText, { color: theme.textMuted }]}>Less</Text>
        <View style={styles.legendGradient}>
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <View
              key={v}
              style={[
                styles.legendColor,
                {
                  backgroundColor:
                    v === 0
                      ? theme.isDark
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(15,23,42,0.06)'
                      : `rgba(${accentR}, ${accentG}, ${accentB}, ${(0.24 + v * 0.76).toFixed(2)})`,
                },
              ]}
            />
          ))}
        </View>
        <Text style={[styles.legendText, { color: theme.textMuted }]}>More</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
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
    opacity: 0.75,
  },
  rangeSelector: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 3,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rangeBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  rangeBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: '46%',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 4,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 28,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  statTitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  statSubtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.7,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    marginLeft: 4,
    opacity: 0.7,
  },
  chartCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  listCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  chartContainer: {
    width: '100%',
    alignItems: 'center',
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    marginTop: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.75,
  },
  alarmStatRow: {
    paddingVertical: 13,
  },
  alarmStatMain: {
    gap: 8,
  },
  alarmStatTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  alarmStatInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 10,
  },
  alarmColorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  alarmStatLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    flexShrink: 1,
  },
  alarmStatMetrics: {
    alignItems: 'flex-end',
  },
  alarmStatRate: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  alarmStatDetail: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 1,
    opacity: 0.75,
  },
  alarmBarTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  alarmBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  heatmapContainer: {
    gap: 10,
  },
  heatmapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 36,
    gap: 3,
  },
  heatmapHourLabel: {
    width: 14,
    textAlign: 'center',
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 8,
    opacity: 0.7,
  },
  heatmapGrid: {
    gap: 3,
  },
  heatmapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heatmapDayLabel: {
    width: 30,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    opacity: 0.75,
  },
  heatmapCells: {
    flexDirection: 'row',
    gap: 3,
  },
  heatmapCell: {
    width: 14,
    height: 14,
    borderRadius: 3,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 2,
  },
  legendGradient: {
    flexDirection: 'row',
    gap: 3,
  },
  legendColor: {
    width: 12,
    height: 10,
    borderRadius: 2,
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 13,
  },
  insightIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  insightContent: {
    flex: 1,
  },
  insightTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  insightDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 18,
    opacity: 0.8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryBlock: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
  },
  summaryLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 9,
    letterSpacing: 0.6,
    textAlign: 'center',
    opacity: 0.75,
  },
  summaryValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 19,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
  snoozeBreakdown: {
    gap: 10,
  },
  snoozeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  snoozeLabel: {
    width: 76,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  snoozeTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  snoozeFill: {
    height: '100%',
    borderRadius: 4,
  },
  snoozeCount: {
    width: 76,
    textAlign: 'right',
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});