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

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 12) + 12, paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Statistics</Text>
            <Text style={[styles.pageSub, { color: theme.textSecondary }]}>
              Your wake-up patterns & habits
            </Text>
          </View>
          <View style={styles.rangeSelector}>
            {['week', 'month', 'year'].map((range) => (
              <Pressable
                key={range}
                onPress={() => { haptic('light'); setTimeRange(range); }}
                style={[
                  styles.rangeBtn,
                  { 
                    backgroundColor: timeRange === range ? theme.accent : theme.card,
                    borderColor: timeRange === range ? theme.accent : theme.cardBorder,
                  },
                ]}
              >
                <Text style={[
                  styles.rangeBtnText,
                  { color: timeRange === range ? '#FFFFFF' : theme.text },
                ]}>
                  {range.charAt(0).toUpperCase() + range.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Key Metrics Cards */}
        <View style={styles.metricsGrid}>
          <StatCard
            title="On-Time Rate"
            value={`${stats.onTimeRate}%`}
            subtitle={`${stats.onTime} of ${stats.total} alarms`}
            icon="checkmark-circle"
            color={theme.success}
            trend={stats.onTimeRate >= 80 ? 'up' : stats.onTimeRate >= 50 ? 'neutral' : 'down'}
            theme={theme}
          />
          <StatCard
            title="Current Streak"
            value={`${stats.streak} days`}
            subtitle={`Best: ${stats.bestStreak} days`}
            icon="flame"
            color={theme.secondary}
            trend={stats.streak >= 7 ? 'up' : 'neutral'}
            theme={theme}
          />
          <StatCard
            title="Wake Consistency"
            value={`${stats.wakeConsistency}%`}
            subtitle={stats.wakeConsistency >= 80 ? 'Very consistent' : stats.wakeConsistency >= 50 ? 'Moderate' : 'Irregular'}
            icon="analytics"
            color={theme.accent}
            trend={stats.wakeConsistency >= 80 ? 'up' : stats.wakeConsistency >= 50 ? 'neutral' : 'down'}
            theme={theme}
          />
          <StatCard
            title="Avg Snoozes"
            value={stats.avgSnoozes}
            subtitle={`${stats.snoozed} snoozed alarms`}
            icon="bed"
            color={theme.secondary}
            trend={parseFloat(stats.avgSnoozes) <= 1 ? 'up' : parseFloat(stats.avgSnoozes) <= 2 ? 'neutral' : 'down'}
            theme={theme}
          />
        </View>

        {/* Daily Chart */}
        {dailyData.some((d) => d.total > 0) && (
          <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[styles.chartTitle, { color: theme.text }]}>Daily Activity</Text>
            <DailyChart data={dailyData} theme={theme} />
          </View>
        )}

        {/* Alarm Effectiveness */}
        {alarmStats.length > 0 && (
          <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[styles.chartTitle, { color: theme.text }]}>Alarm Effectiveness</Text>
            {alarmStats.slice(0, 5).map((alarm, idx) => (
              <View key={alarm.id} style={[
                styles.alarmStatRow,
                idx < alarmStats.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.cardBorder },
              ]}>
                <View style={styles.alarmStatInfo}>
                  <View style={[
                    styles.alarmColorDot,
                    { backgroundColor: theme.accent },
                  ]} />
                  <Text style={[styles.alarmStatLabel, { color: theme.text }]}>{alarm.label}</Text>
                </View>
                <View style={styles.alarmStatMetrics}>
                  <Text style={[styles.alarmStatRate, { color: theme.success }]}>{alarm.rate}%</Text>
                  <Text style={[styles.alarmStatDetail, { color: theme.textSecondary }]}>
                    {alarm.total} rings • {alarm.avgSnoozes} avg snoozes
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Weekly Pattern */}
        <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.chartTitle, { color: theme.text }]}>Wake Time Pattern</Text>
          <WakeTimeHeatmap history={filteredHistory} theme={theme} />
        </View>

        {/* Insights */}
        <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.chartTitle, { color: theme.text }]}>Insights</Text>
          <View style={styles.insightsList}>
            {generateInsights(stats, dailyData, alarmStats).map((insight, idx) => (
              <View key={idx} style={styles.insightItem}>
                <View style={[
                  styles.insightIcon,
                  { backgroundColor: insight.color + '20' },
                ]}>
                  <Ionicons name={insight.icon} size={18} color={insight.color} />
                </View>
                <View style={styles.insightContent}>
                  <Text style={[styles.insightTitle, { color: theme.text }]}>{insight.title}</Text>
                  <Text style={[styles.insightDesc, { color: theme.textSecondary }]}>{insight.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {history.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Ionicons name="analytics-outline" size={48} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No Data Yet</Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              Dismiss some alarms to see your wake-up statistics and patterns.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function StatCard({ title, value, subtitle, icon, color, trend, theme }) {
  return (
    <Pressable style={[
      styles.statCard,
      { backgroundColor: theme.card, borderColor: theme.cardBorder },
    ]}>
      <View style={styles.statHeader}>
        <View style={[
          styles.statIcon,
          { backgroundColor: color + '20' },
        ]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <View style={[
          styles.trendBadge,
          { backgroundColor: 
            trend === 'up' ? theme.success + '20' :
            trend === 'down' ? theme.danger + '20' :
            theme.secondary + '20'
          },
        ]}>
          <Ionicons 
            name={trend === 'up' ? 'trending-up' : trend === 'down' ? 'trending-down' : 'remove'} 
            size={12} 
            color={trend === 'up' ? theme.success : trend === 'down' ? theme.danger : theme.secondary}
          />
        </View>
      </View>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.statTitle, { color: theme.textSecondary }]}>{title}</Text>
      <Text style={[styles.statSubtitle, { color: theme.textMuted }]}>{subtitle}</Text>
    </Pressable>
  );
}

function DailyChart({ data, theme }) {
  const width = 330;
  const height = 140;
  const padding = 20;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const barWidth = chartWidth / data.length * 0.6;
  const maxVal = Math.max(1, ...data.map((d) => d.total));

  return (
    <View style={styles.chartContainer}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
          <Line
            key={ratio}
            x1={padding}
            y1={padding + chartHeight * (1 - ratio)}
            x2={width - padding}
            y2={padding + chartHeight * (1 - ratio)}
            stroke={theme.cardBorder}
            strokeWidth={StyleSheet.hairlineWidth}
            strokeDasharray="4,4"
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
                  fill={d.onTime > 0 ? theme.success + '80' : theme.danger + '80'}
                  rx={3}
                  ry={3}
                />
                {d.total > 0 && (
                  <SvgText
                    x={x + barWidth / 2}
                    y={y - 4}
                    textAnchor="middle"
                    fontFamily="Ubuntu_500Medium"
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
        <G>
          {data.map((d, i) => (
            <SvgText
              key={i}
              x={padding + i * (chartWidth / data.length) + (chartWidth / data.length) / 2}
              y={height - padding + 16}
              textAnchor="middle"
              fontFamily="Ubuntu_400Regular"
              fontSize={8}
              fill={theme.textMuted}
            >
              {d.shortDate}
            </SvgText>
          ))}
        </G>
      </Svg>
      
      {/* Legend */}
      <View style={styles.chartLegend}>
        <View style={styles.legendItem}>
          <View style={[
            styles.legendDot,
            { backgroundColor: theme.success + '80' },
          ]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>On Time</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[
            styles.legendDot,
            { backgroundColor: theme.danger + '80' },
          ]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Snoozed</Text>
        </View>
      </View>
    </View>
  );
}

function WakeTimeHeatmap({ history, theme }) {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const cellSize = 28;
  const gap = 4;
  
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
    // Green to yellow to red based on frequency
    const r = Math.round(255 * intensity);
    const g = Math.round(255 * (1 - intensity * 0.5));
    return `rgba(${r}, ${g}, 59, ${0.3 + intensity * 0.7})`;
  };
  
  return (
    <View style={styles.heatmapContainer}>
      <View style={styles.heatmapHeader}>
        {hours.map((h) => (
          <Text key={h} style={[
            styles.heatmapHourLabel,
            { color: theme.textMuted },
          ]}>
            {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
          </Text>
        ))}
      </View>
      <View style={styles.heatmapGrid}>
        {days.map((day, dayIdx) => (
          <View key={day} style={styles.heatmapRow}>
            <Text style={[
              styles.heatmapDayLabel,
              { color: theme.textSecondary },
            ]}>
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
      <View style={styles.heatmapLegend}>
        <Text style={[styles.legendText, { color: theme.textMuted }]}>Less</Text>
        <View style={styles.legendGradient}>
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <View
              key={v}
              style={[
                styles.legendColor,
                { backgroundColor: `rgba(${Math.round(255*v)}, ${Math.round(255*(1-v*0.5))}, 59, ${0.3+v*0.7})` },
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
      icon: 'trophy',
      color: theme => theme.secondary,
      title: 'Wake-Up Champion!',
      desc: 'You\'re waking up on time 90%+ of the time. Incredible consistency!',
    });
  } else if (stats.onTimeRate >= 70) {
    insights.push({
      icon: 'thumbs-up',
      color: theme => theme.success,
      title: 'Great Progress',
      desc: 'You\'re waking up on time most days. Keep building that streak!',
    });
  } else if (stats.total > 0) {
    insights.push({
      icon: 'alert-circle',
      color: theme => theme.danger,
      title: 'Room for Improvement',
      desc: `Only ${stats.onTimeRate}% on-time rate. Try a wake-up challenge or earlier bedtime.`,
    });
  }
  
  if (stats.streak >= 7) {
    insights.push({
      icon: 'flame',
      color: theme => theme.secondary,
      title: `${stats.streak}-Day Streak!`,
      desc: 'You\'re on fire! This is your longest streak in a while.',
    });
  }
  
  if (parseFloat(stats.avgSnoozes) > 2) {
    insights.push({
      icon: 'bed',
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
        icon: 'star',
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
      icon: 'calendar',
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
  content: { paddingHorizontal: 18, gap: 18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 30,
    letterSpacing: -0.6,
  },
  pageSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 3,
  },
  rangeSelector: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#151924',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  rangeBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  rangeBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '47%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trendBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 28,
    letterSpacing: -0.5,
  },
  statTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    letterSpacing: 0.5,
  },
  statSubtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    marginTop: 2,
  },
  chartCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  chartTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  chartContainer: { width: '100%' },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  alarmStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  alarmStatInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  alarmColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  alarmStatLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  alarmStatMetrics: {
    alignItems: 'flex-end',
  },
  alarmStatRate: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  alarmStatDetail: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  heatmapContainer: { gap: 8 },
  heatmapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 40,
    gap: 4,
  },
  heatmapHourLabel: {
    width: 32,
    textAlign: 'center',
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 8,
  },
  heatmapGrid: { gap: 4 },
  heatmapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heatmapDayLabel: {
    width: 32,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  heatmapCells: {
    flexDirection: 'row',
    gap: 4,
  },
  heatmapCell: {
    width: 32,
    height: 32,
    borderRadius: 6,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingLeft: 40,
  },
  legendGradient: {
    flexDirection: 'row',
    gap: 2,
  },
  legendColor: {
    flex: 1,
    height: 12,
    borderRadius: 4,
  },
  insightsList: { gap: 12 },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  insightIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  insightContent: { flex: 1 },
  insightTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  insightDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 18,
  },
  emptyCard: {
    marginTop: 28,
    borderRadius: 22,
    borderWidth: 1,
    padding: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginTop: 16,
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
  },
});