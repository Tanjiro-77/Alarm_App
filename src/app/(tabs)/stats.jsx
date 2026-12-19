import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path, Line, Circle, Text as SvgText, Rect, G } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { formatStopwatch } from '../../utils/time';

export default function StatsTabScreen() {
  const insets = useSafeAreaInsets();
  const { history, alarms, theme, haptic } = useAlarmStore();
  const [timeRange, setTimeRange] = useState('week'); // week, month, year

  const filteredHistory = useMemo(() => {
    const now = Date.now();
    let cutoff;
    switch (timeRange) {
      case 'week': cutoff = now - 7 * 24 * 60 * 60 * 1000; break;
      case 'month': cutoff = now - 30 * 24 * 60 * 60 * 1000; break;
      case 'year': cutoff = now - 365 * 24 * 60 * 60 * 1000; break;
      default: cutoff = 0;
    }
    return history.filter((h) => h.dismissedAt >= cutoff);
  }, [history, timeRange]);

  const stats = useMemo(() => {
    const total = filteredHistory.length;
    const onTime = filteredHistory.filter((h) => h.onTime).length;
    const snoozed = filteredHistory.filter((h) => !h.onTime).length;
    const totalSnoozes = filteredHistory.reduce((sum, h) => sum + (h.snoozeCount || 0), 0);
    const avgSnoozes = total > 0 ? (totalSnoozes / total).toFixed(1) : '0';
    
    // Calculate wake consistency (standard deviation of wake times)
    const wakeTimes = filteredHistory
      .filter((h) => h.onTime)
      .map((h) => new Date(h.dismissedAt).getHours() * 60 + new Date(h.dismissedAt).getMinutes());
    const avgWake = wakeTimes.length > 0 
      ? wakeTimes.reduce((a, b) => a + b, 0) / wakeTimes.length 
      : 0;
    const wakeVariance = wakeTimes.length > 0
      ? wakeTimes.reduce((sum, t) => sum + Math.pow(t - avgWake, 2), 0) / wakeTimes.length
      : 0;
    const wakeConsistency = Math.max(0, 100 - Math.sqrt(wakeVariance) * 2).toFixed(0);

    // Current streak
    let streak = 0;
    const sortedHistory = [...filteredHistory].sort((a, b) => b.dismissedAt - a.dismissedAt);
    for (const h of sortedHistory) {
      if (h.onTime) streak++;
      else break;
    }

    // Best streak
    let bestStreak = 0;
    let currentStreak = 0;
    for (const h of [...history].sort((a, b) => a.dismissedAt - b.dismissedAt)) {
      if (h.onTime) {
        currentStreak++;
        bestStreak = Math.max(bestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }

    return {
      total,
      onTime,
      snoozed,
      onTimeRate: total > 0 ? ((onTime / total) * 100).toFixed(0) : '0',
      avgSnoozes,
      wakeConsistency,
      streak,
      bestStreak,
    };
  }, [filteredHistory, history]);

  // Daily data for chart
  const dailyData = useMemo(() => {
    const days = timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 365;
    const now = new Date();
    const data = [];
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + 1);
      
      const dayHistory = filteredHistory.filter((h) => 
        h.dismissedAt >= date.getTime() && h.dismissedAt < nextDate.getTime()
      );
      
      data.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        shortDate: date.toLocaleDateString('en-US', { weekday: 'short' }),
        total: dayHistory.length,
        onTime: dayHistory.filter((h) => h.onTime).length,
        snoozed: dayHistory.filter((h) => !h.onTime).length,
        avgSnoozes: dayHistory.length > 0 
          ? (dayHistory.reduce((sum, h) => sum + (h.snoozeCount || 0), 0) / dayHistory.length).toFixed(1)
          : 0,
      });
    }
    return data;
  }, [filteredHistory, timeRange]);

  // Alarm effectiveness
  const alarmStats = useMemo(() => {
    return alarms.map((alarm) => {
      const alarmHistory = history.filter((h) => h.alarmId === alarm.id);
      const total = alarmHistory.length;
      const onTime = alarmHistory.filter((h) => h.onTime).length;
      const avgSnoozes = total > 0 
        ? (alarmHistory.reduce((sum, h) => sum + (h.snoozeCount || 0), 0) / total).toFixed(1)
        : 0;
      return {
        ...alarm,
        total,
        onTime,
        rate: total > 0 ? ((onTime / total) * 100).toFixed(0) : '0',
        avgSnoozes,
      };
    }).filter((a) => a.total > 0).sort((a, b) => b.total - a.total);
  }, [alarms, history]);

  const insights = generateInsights(stats, dailyData, alarmStats);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 12) + 16, paddingBottom: 36 },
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
            subtitle={`${stats.onTime} of ${stats.total}`}
            icon="checkmark-circle-outline"
            color={theme.success}
            trend={stats.onTimeRate >= 80 ? 'up' : stats.onTimeRate >= 50 ? 'neutral' : 'down'}
            theme={theme}
          />
          <StatCard
            title="Streak"
            value={`${stats.streak}d`}
            subtitle={`Best ${stats.bestStreak}d`}
            icon="flame-outline"
            color={theme.secondary}
            trend={stats.streak >= 7 ? 'up' : 'neutral'}
            theme={theme}
          />
          <StatCard
            title="Consistency"
            value={`${stats.wakeConsistency}%`}
            subtitle={stats.wakeConsistency >= 80 ? 'Consistent' : stats.wakeConsistency >= 50 ? 'Moderate' : 'Irregular'}
            icon="analytics-outline"
            color={theme.accent}
            trend={stats.wakeConsistency >= 80 ? 'up' : stats.wakeConsistency >= 50 ? 'neutral' : 'down'}
            theme={theme}
          />
          <StatCard
            title="Avg Snoozes"
            value={stats.avgSnoozes}
            subtitle={`${stats.snoozed} snoozed`}
            icon="bed-outline"
            color={theme.secondary}
            trend={parseFloat(stats.avgSnoozes) <= 1 ? 'up' : parseFloat(stats.avgSnoozes) <= 2 ? 'neutral' : 'down'}
            theme={theme}
          />
        </View>

        {/* Daily Chart */}
        {dailyData.some((d) => d.total > 0) && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>DAILY ACTIVITY</Text>
            <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              <DailyChart data={dailyData} theme={theme} />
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
          <View style={styles.emptyState}>
            <Ionicons
              name="analytics-outline"
              size={28}
              color={theme.textMuted}
              style={{ opacity: 0.45 }}
            />
            <Text style={[styles.emptyTitle, { color: theme.textSecondary }]}>No data yet</Text>
            <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
              Dismiss some alarms to see your wake-up patterns
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({ title, value, subtitle, icon, color, trend, theme }) {
  const trendColor =
    trend === 'up' ? theme.success : trend === 'down' ? theme.danger : theme.textMuted;

  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}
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
      <Text style={[styles.statSubtitle, { color: theme.textMuted }]}>{subtitle}</Text>
    </View>
  );
}

function DailyChart({ data, theme }) {
  const width = 320;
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
            const x = padding + i * (chartWidth / data.length) + (chartWidth / data.length - barWidth) / 2;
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

function generateInsights(stats, dailyData, alarmStats) {
  const insights = [];
  
  if (stats.onTimeRate >= 90) {
    insights.push({
      icon: 'trophy-outline',
      color: theme => theme.secondary,
      title: 'Wake-Up Champion!',
      desc: 'You\'re waking up on time 90%+ of the time. Incredible consistency!',
    });
  } else if (stats.onTimeRate >= 70) {
    insights.push({
      icon: 'thumbs-up-outline',
      color: theme => theme.success,
      title: 'Great Progress',
      desc: 'You\'re waking up on time most days. Keep building that streak!',
    });
  } else if (stats.total > 0) {
    insights.push({
      icon: 'alert-circle-outline',
      color: theme => theme.danger,
      title: 'Room for Improvement',
      desc: `Only ${stats.onTimeRate}% on-time rate. Try a wake-up challenge or earlier bedtime.`,
    });
  }
  
  if (stats.streak >= 7) {
    insights.push({
      icon: 'flame-outline',
      color: theme => theme.secondary,
      title: `${stats.streak}-Day Streak!`,
      desc: 'You\'re on fire! This is your longest streak in a while.',
    });
  }
  
  if (parseFloat(stats.avgSnoozes) > 2) {
    insights.push({
      icon: 'bed-outline',
      color: theme => theme.warning || theme.secondary,
      title: 'Heavy Snoozer',
      desc: `Averaging ${stats.avgSnoozes} snoozes per alarm. Try placing phone across the room.`,
    });
  }
  
  // Find best alarm
  if (alarmStats.length > 0) {
    const best = alarmStats[0];
    if (parseFloat(best.rate) >= 90) {
      insights.push({
        icon: 'star-outline',
        color: theme => theme.secondary,
        title: `"${best.label}" is your best alarm`,
        desc: `${best.rate}% on-time rate with only ${best.avgSnoozes} avg snoozes.`,
      });
    }
  }
  
  // Weekend vs weekday
  const weekdayData = dailyData.filter((d, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (dailyData.length - 1 - i));
    const day = date.getDay();
    return day >= 1 && day <= 5;
  });
  const weekendData = dailyData.filter((d, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (dailyData.length - 1 - i));
    const day = date.getDay();
    return day === 0 || day === 6;
  });
  
  const weekdayRate = weekdayData.length > 0
    ? weekdayData.reduce((sum, d) => sum + (d.total > 0 ? (d.onTime / d.total) * 100 : 0), 0) / weekdayData.length
    : 0;
  const weekendRate = weekendData.length > 0
    ? weekendData.reduce((sum, d) => sum + (d.total > 0 ? (d.onTime / d.total) * 100 : 0), 0) / weekendData.length
    : 0;
  
  if (weekdayRate > 0 && weekendRate > 0 && Math.abs(weekdayRate - weekendRate) > 20) {
    insights.push({
      icon: 'calendar-outline',
      color: theme => theme.accent,
      title: weekdayRate > weekendRate ? 'Weekday Warrior' : 'Weekend Sleeper',
      desc: `You wake up ${weekdayRate > weekendRate ? 'better on weekdays' : 'better on weekends'} by ${Math.abs(weekdayRate - weekendRate).toFixed(0)}%.`,
    });
  }
  
  return insights.slice(0, 4);
}

// Need theme for insights - pass it via closure or context
// For now, we'll use a simple approach
const theme = { success: '#10B981', danger: '#EF4444', secondary: '#F59E0B', accent: '#FF3B5C', warning: '#F59E0B' };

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