import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Line, Text as SvgText, Rect, G } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useResponsiveLayout } from '../../hooks/useResponsive';
import EmptyState from '../../components/EmptyState';
import GlassCard from '../../components/GlassCard';
import { getAnalyticsSummary } from '../../utils/wakeAnalytics';

const TONE_COLORS = {
  success: (theme) => theme.success,
  warning: (theme) => theme.warning || theme.secondary,
  accent: (theme) => theme.accent,
  info: (theme) => theme.secondary,
};

export default function StatsTabScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { contentPadding, maxContentWidth, columns } = useResponsiveLayout();
  const { history, alarms, theme, haptic } = useAlarmStore();
  const [timeRange, setTimeRange] = useState('week'); // week, month, year

  const analytics = useMemo(
    () =>
      getAnalyticsSummary(history, {
        range: timeRange,
        alarms,
        now: Date.now(),
      }),
    [history, alarms, timeRange]
  );

  const filteredHistory = analytics.filteredHistory;

  const stats = useMemo(() => {
    const s = analytics.stats;
    return {
      total: s.total,
      onTime: s.onTime,
      snoozed: s.snoozed,
      totalSnoozes: s.totalSnoozes,
      onTimeRate: String(s.onTimeRate),
      avgSnoozes: s.avgSnoozes.toFixed(1),
      wakeConsistency: s.wakeConsistency == null ? '0' : String(s.wakeConsistency),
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
      analytics.alarmEffectiveness.map((alarm) => ({
        ...alarm,
        rate: String(alarm.rate),
        avgSnoozes: alarm.avgSnoozes.toFixed(1),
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

  const chartWidth = Math.min(
    Math.max(240, windowWidth - contentPadding * 2 - 68),
    typeof maxContentWidth === 'number' ? maxContentWidth - 68 : 640
  );
  const statMinWidth = columns >= 3 ? '30%' : columns === 2 ? '46%' : '46%';

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 16,
            paddingBottom: 36,
            paddingHorizontal: contentPadding,
            width: '100%',
            maxWidth: typeof maxContentWidth === 'number' ? maxContentWidth : undefined,
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Floating Header */}
        <View style={styles.header}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Statistics</Text>

          <View
            style={[
              styles.rangeSelector,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            {['week', 'month', 'year'].map((range) => {
              const active = timeRange === range;
              return (
                <Pressable
                  key={range}
                  onPress={() => { haptic('light'); setTimeRange(range); }}
                  style={({ pressed }) => [
                    styles.rangeBtn,
                    {
                      backgroundColor: active ? theme.accent : 'transparent',
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.rangeBtnText,
                      { color: active ? '#FFFFFF' : theme.textMuted },
                    ]}
                  >
                    {range.charAt(0).toUpperCase() + range.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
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
            subtitle={stats.wakeConsistency >= 80 ? 'Consistent' : stats.wakeConsistency >= 50 ? 'Moderate' : 'Irregular'}
            icon="analytics-outline"
            color={theme.accent}
            trend={stats.wakeConsistency >= 80 ? 'up' : stats.wakeConsistency >= 50 ? 'neutral' : 'down'}
            theme={theme}
            minWidth={statMinWidth}
          />
          <StatCard
            title="Avg Snoozes"
            value={stats.avgSnoozes}
            subtitle={`${stats.snoozed} snoozed`}
            icon="bed-outline"
            color={theme.secondary}
            trend={parseFloat(stats.avgSnoozes) <= 1 ? 'up' : parseFloat(stats.avgSnoozes) <= 2 ? 'neutral' : 'down'}
            theme={theme}
            minWidth={statMinWidth}
          />
        </View>

        {/* Wake Time Summary */}
        {stats.total > 0 && (
          <GlassCard theme={theme} padding={16} radius={16} testID="wake-summary-card">
            <View style={styles.summaryRow}>
              <View style={styles.summaryBlock}>
                <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>AVERAGE WAKE</Text>
                <Text style={[styles.summaryValue, { color: theme.text }]}>{stats.avgWakeTime}</Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: theme.cardBorder }]} />
              <View style={styles.summaryBlock}>
                <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>MOST COMMON HOUR</Text>
                <Text style={[styles.summaryValue, { color: theme.text }]}>
                  {stats.mostCommonWakeHour == null
                    ? '--'
                    : `${String(stats.mostCommonWakeHour).padStart(2, '0')}:00`}
                </Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: theme.cardBorder }]} />
              <View style={styles.summaryBlock}>
                <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>SNOOZES</Text>
                <Text style={[styles.summaryValue, { color: theme.text }]}>{stats.totalSnoozes}</Text>
              </View>
            </View>
          </GlassCard>
        )}

        {/* Daily Chart */}
        {dailyData.some((d) => d.total > 0) && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>DAILY ACTIVITY</Text>
            <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              <DailyChart data={dailyData} theme={theme} width={chartWidth} />
            </View>
          </View>
        )}

        {/* Snooze Pattern */}
        {stats.total > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>SNOOZE PATTERN</Text>
            <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              <SnoozeBreakdown buckets={stats.snoozeBreakdown} theme={theme} />
            </View>
          </View>
        )}

        {/* Alarm Effectiveness */}
        {alarmStats.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>ALARM EFFECTIVENESS</Text>
            <View style={[styles.listCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              {alarmStats.slice(0, 5).map((alarm, idx, arr) => (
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
                  <View style={styles.alarmStatInfo}>
                    <View style={[styles.alarmColorDot, { backgroundColor: theme.accent }]} />
                    <Text style={[styles.alarmStatLabel, { color: theme.text }]} numberOfLines={1}>
                      {alarm.label}
                    </Text>
                  </View>
                  <View style={styles.alarmStatMetrics}>
                    <Text style={[styles.alarmStatRate, { color: theme.success }]}>{alarm.rate}%</Text>
                    <Text style={[styles.alarmStatDetail, { color: theme.textMuted }]}>
                      {alarm.total} rings • {alarm.avgSnoozes} avg
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Weekly Pattern */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>WAKE TIME PATTERN</Text>
          <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <WakeTimeHeatmap history={filteredHistory} theme={theme} />
          </View>
        </View>

        {/* Insights */}
        {insights.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>INSIGHTS</Text>
            <View style={[styles.listCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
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
                    <Ionicons
                      name={insight.icon}
                      size={17}
                      color={resolvedColor}
                      style={{ marginTop: 2 }}
                    />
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

        {history.length === 0 && (
          <EmptyState
            icon="analytics-outline"
            title="No wake-up data yet"
            description="Dismiss a few alarms and your wake-up patterns, streaks, and insights will appear here."
            theme={theme}
            testID="stats-empty-state"
          />
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({ title, value, subtitle, icon, color, trend, theme, minWidth }) {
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
}

function SnoozeBreakdown({ buckets, theme }) {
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
}

function DailyChart({ data, theme, width = 320 }) {
  const height = 132;
  const padding = 18;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const barWidth = Math.max(4, Math.min(18, (chartWidth / data.length) * 0.55));
  const maxVal = Math.max(1, ...data.map((d) => d.total));

  return (
    <View style={styles.chartContainer}>
      <Svg width={width} height={height}>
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

        {/* Bars */}
        <G>
          {data.map((d, i) => {
            const barHeight = (d.total / maxVal) * chartHeight;
            const x = padding + i * (plotWidth / data.length) + (plotWidth / data.length - barWidth) / 2;
            const y = padding + chartHeight - barHeight;

            return (
              <G key={i}>
                <Rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  fill={d.onTime > 0 ? theme.success : theme.danger}
                  fillOpacity={0.75}
                  rx={4}
                  ry={4}
                />
                {d.total > 0 && data.length <= 14 && (
                  <SvgText
                    x={x + barWidth / 2}
                    y={y - 5}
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
                x={padding + i * (chartWidth / data.length) + chartWidth / data.length / 2}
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
          <View style={[styles.legendDot, { backgroundColor: theme.success, opacity: 0.75 }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>On Time</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.danger, opacity: 0.75 }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>Snoozed</Text>
        </View>
      </View>
    </View>
  );
}

function WakeTimeHeatmap({ history, theme }) {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Calculate wake time frequency per day/hour
  const frequency = {};
  history.forEach((h) => {
    const date = new Date(h.dismissedAt);
    const day = date.getDay();
    const hour = date.getHours();
    const key = `${day}-${hour}`;
    frequency[key] = (frequency[key] || 0) + 1;
  });

  const maxFreq = Math.max(1, ...Object.values(frequency));

  const getColor = (day, hour) => {
    const freq = frequency[`${day}-${hour}`] || 0;
    const intensity = freq / maxFreq;
    if (freq === 0) return theme.cardBorder;
    const r = Math.round(255 * intensity);
    const g = Math.round(255 * (1 - intensity * 0.5));
    return `rgba(${r}, ${g}, 59, ${0.3 + intensity * 0.7})`;
  };

  return (
    <View style={styles.heatmapContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ gap: 6 }}>
          <View style={styles.heatmapHeader}>
            {hours.map((h) => (
              <Text key={h} style={[styles.heatmapHourLabel, { color: theme.textMuted }]}>
                {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
              </Text>
            ))}
          </View>
          <View style={styles.heatmapGrid}>
            {days.map((day, dayIdx) => (
              <View key={day} style={styles.heatmapRow}>
                <Text style={[styles.heatmapDayLabel, { color: theme.textMuted }]}>
                  {day}
                </Text>
                <View style={styles.heatmapCells}>
                  {hours.map((hour) => (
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
                      ? theme.cardBorder
                      : `rgba(${Math.round(255 * v)}, ${Math.round(255 * (1 - v * 0.5))}, 59, ${0.3 + v * 0.7})`,
                },
              ]}
            />
          ))}
        </View>
        <Text style={[styles.legendText, { color: theme.textMuted }]}>More</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18, gap: 20 },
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
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 12,
  },
  listCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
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
    fontFamily: 'Ubuntu_400Regular',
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
  emptyState: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    marginTop: 4,
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.75,
    textAlign: 'center',
  },
});