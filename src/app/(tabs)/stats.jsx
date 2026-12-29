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
import { useTranslation } from '../../hooks/useTranslation';
import EmptyState from '../../components/EmptyState';
import GlassCard from '../../components/GlassCard';
import StreakShareModal from '../../components/StreakShareModal';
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
  const { t, lang } = useTranslation();
  const [timeRange, setTimeRange] = useState('week');
  const [shareModalVisible, setShareModalVisible] = useState(false);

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

  const isDark = theme.isDark !== false;
  const dockHeight = Math.max(insets.bottom, 10) + ui.dockHeight;
  const wakeScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(((Number(stats.onTimeRate) || 0) + (Number(stats.wakeConsistency) || 0)) / 2)
    )
  );
  const rimColors = isDark
    ? ['transparent', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0.12)', 'transparent']
    : ['transparent', 'rgba(255,255,255,0.96)', 'rgba(255,255,255,0.58)', 'transparent'];
  const pillTrackBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)';
  const pillTrackBorder = isDark ? 'rgba(210,226,255,0.16)' : 'rgba(255,255,255,0.88)';

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Ambient liquid refraction backdrop (no BlurView overhead) */}
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.success}1C`, `${theme.accent}12`, 'transparent']}
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.88, y: 0.9 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 300 }}
      />
      <View
        pointerEvents="none"
        style={[
          styles.ambientOrb,
          {
            top: -70,
            right: -60,
            width: 240,
            height: 240,
            borderRadius: 120,
            backgroundColor: theme.accentGradEnd || theme.accent,
            opacity: isDark ? 0.11 : 0.08,
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.ambientOrb,
          {
            top: 190,
            left: -95,
            width: 220,
            height: 220,
            borderRadius: 110,
            backgroundColor: theme.success,
            opacity: isDark ? 0.07 : 0.05,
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
            width: '100%',
            maxWidth: typeof maxContentWidth === 'number' ? maxContentWidth : undefined,
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Flagship Header */}
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>
                {t('stats.title', 'Stats')}
              </Text>
              <Text style={[styles.headerSub, { color: theme.textMuted }]}>
                {activeRangeMeta.subtitle} · {stats.total}{' '}
                {stats.total === 1 ? 'wake-up' : 'wake-ups'}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                haptic('light');
                setShareModalVisible(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('stats.shareStreak', 'Share Streak')}
              style={({ pressed }) => [
                styles.shareBtn,
                {
                  borderColor: `${theme.accent}52`,
                  backgroundColor: isDark ? `${theme.accent}1C` : `${theme.accent}14`,
                  shadowColor: theme.accent,
                  shadowOpacity: isDark ? 0.28 : 0.14,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 4 },
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={
                  isDark
                    ? ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.02)', 'transparent']
                    : ['rgba(255,255,255,0.82)', 'rgba(255,255,255,0.15)', 'transparent']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={rimColors}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.pillTopRim}
              />
              <Ionicons name="share-social-outline" size={14} color={theme.accent} />
              <Text style={[styles.shareBtnText, { color: theme.accent }]}>
                {t('stats.shareStreak', 'Share Streak')}
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.rangeSelector,
              {
                backgroundColor: pillTrackBg,
                borderColor: pillTrackBorder,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={rimColors}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.trackTopRim}
            />
            {RANGE_OPTIONS.map((range) => {
              const active = timeRange === range.key;
              const rangeLabel = t(`stats.${range.key}`, range.label);
              return (
                <Pressable
                  key={range.key}
                  onPress={() => {
                    haptic('light');
                    setTimeRange(range.key);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Show ${rangeLabel} statistics`}
                  style={({ pressed }) => [
                    styles.rangeBtn,
                    active && {
                      borderWidth: 1,
                      borderColor: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.5)',
                      shadowColor: theme.accent,
                      shadowOpacity: isDark ? 0.42 : 0.24,
                      shadowRadius: 10,
                      shadowOffset: { width: 0, height: 3 },
                      elevation: 3,
                    },
                    { opacity: pressed ? 0.72 : 1 },
                  ]}
                >
                  {active && (
                    <>
                      <LinearGradient
                        colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                      <LinearGradient
                        pointerEvents="none"
                        colors={['transparent', 'rgba(255,255,255,0.45)', 'transparent']}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={styles.pillTopRim}
                      />
                    </>
                  )}
                  <Text
                    style={[
                      styles.rangeBtnText,
                      { color: active ? '#FFFFFF' : theme.textSecondary },
                    ]}
                  >
                    {rangeLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {safeHistory.length === 0 ? (
          <EmptyState
            icon="analytics-outline"
            title={t('stats.emptyTitle', 'No wake data yet')}
            description={t('stats.emptyDesc', 'Dismiss a few alarms to unlock your streak and wake insights.')}
            theme={theme}
            testID="stats-empty-state"
          />
        ) : (
          <>
            {/* Flagship Wake Score Hero Card */}
            <View
              style={[
                styles.heroCard,
                {
                  borderColor: isDark ? `${theme.accent}52` : `${theme.accent}38`,
                  backgroundColor: theme.card,
                  shadowColor: theme.accent,
                  shadowOpacity: isDark ? 0.28 : 0.14,
                  shadowRadius: 22,
                  shadowOffset: { width: 0, height: 10 },
                  elevation: 6,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={
                  isDark
                    ? [`${theme.accent}32`, `${theme.accentGradEnd || theme.secondary}1A`, 'rgba(255,255,255,0.02)']
                    : [`${theme.accent}1A`, `${theme.accentGradEnd || theme.secondary}0F`, 'rgba(255,255,255,0.65)']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={
                  isDark
                    ? ['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.02)', 'transparent']
                    : ['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.2)', 'transparent']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 0.7, y: 0.85 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={rimColors}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.heroTopRim}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: -58,
                  right: -42,
                  width: 158,
                  height: 158,
                  borderRadius: 79,
                  backgroundColor: theme.accentGradEnd || theme.accent,
                  opacity: isDark ? 0.18 : 0.1,
                }}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  bottom: -64,
                  left: -46,
                  width: 136,
                  height: 136,
                  borderRadius: 68,
                  backgroundColor: theme.secondary,
                  opacity: isDark ? 0.1 : 0.06,
                }}
              />
              <View style={{ flex: 1 }}>
                <View style={styles.heroEyebrowRow}>
                  <View style={[styles.heroEyebrowDot, { backgroundColor: theme.accent }]} />
                  <Text
                    style={{
                      fontFamily: 'Ubuntu_700Bold',
                      fontSize: 10,
                      letterSpacing: 1.4,
                      color: theme.accent,
                    }}
                  >
                    {lang === 'en' ? 'WAKE-UP SCORE' : t('stats.wakeUpScore', 'Wake-Up Score').toUpperCase()}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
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
                    {wakeScore}
                  </Text>
                  <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 16, color: theme.textMuted }}>
                    / 100
                  </Text>
                </View>
                <View style={[styles.heroProgressTrack, { backgroundColor: pillTrackBg }]}>
                  <LinearGradient
                    colors={[theme.accent, theme.accentGradEnd || theme.secondary]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[
                      styles.heroProgressFill,
                      { width: `${Math.max(4, wakeScore)}%` },
                    ]}
                  />
                </View>
                <Text style={{ fontFamily: 'Ubuntu_400Regular', fontSize: 12.5, color: theme.textSecondary, marginTop: 8 }}>
                  {stats.streak > 0
                    ? `${stats.streak}-day streak active · Best ${stats.bestStreak}d`
                    : `Dismiss on time to start a streak`}
                </Text>
              </View>
              <View
                style={[
                  styles.heroEmblem,
                  {
                    backgroundColor: isDark ? `${theme.secondary}26` : `${theme.secondary}1E`,
                    borderColor: isDark ? `${theme.secondary}5C` : `${theme.secondary}44`,
                    shadowColor: theme.secondary,
                    shadowOpacity: isDark ? 0.34 : 0.16,
                    shadowRadius: 14,
                    shadowOffset: { width: 0, height: 6 },
                  },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0.02)', 'transparent']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Ionicons name="flame" size={28} color={theme.secondary} />
              </View>
            </View>

            {/* Key Metrics Grid */}
            <View style={styles.metricsGrid}>
              <StatCard
                title={t('stats.onTimeRate', 'On-Time Rate')}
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
                testID="stat-card-on-time"
              />
              <StatCard
                title={t('stats.currentStreak', 'Current Streak')}
                value={`${stats.streak}d`}
                subtitle={`${t('streakModal.best', 'Best')} ${stats.bestStreak}d`}
                icon="flame-outline"
                color={theme.secondary}
                trend={stats.streak >= 7 ? 'up' : 'neutral'}
                theme={theme}
                minWidth={statMinWidth}
                testID="stat-card-streak"
              />
              <StatCard
                title={t('stats.consistency', 'Consistency')}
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
                testID="stat-card-consistency"
              />
              <StatCard
                title={t('stats.avgSnoozes', 'Avg Snoozes')}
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
                testID="stat-card-avg snoozes"
              />
            </View>

            {/* Wake Time Summary */}
            {stats.total > 0 && (
              <GlassCard theme={theme} padding={16} radius={22} testID="wake-summary-card">
                <View style={styles.summaryRow}>
                  <View style={styles.summaryBlock}>
                    <Ionicons name="time-outline" size={14} color={theme.accent} style={{ opacity: 0.9 }} />
                    <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>
                      AVERAGE WAKE
                    </Text>
                    <Text style={[styles.summaryValue, { color: theme.text }]}>
                      {stats.avgWakeTime}
                    </Text>
                  </View>
                  <View style={[styles.summaryDivider, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)' }]} />
                  <View style={styles.summaryBlock}>
                    <Ionicons name="sunny-outline" size={14} color={theme.secondary} style={{ opacity: 0.9 }} />
                    <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>
                      PEAK HOUR
                    </Text>
                    <Text style={[styles.summaryValue, { color: theme.text }]}>
                      {stats.mostCommonWakeHour == null
                        ? '--'
                        : `${String(stats.mostCommonWakeHour).padStart(2, '0')}:00`}
                    </Text>
                  </View>
                  <View style={[styles.summaryDivider, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)' }]} />
                  <View style={styles.summaryBlock}>
                    <Ionicons name="bed-outline" size={14} color={theme.success} style={{ opacity: 0.9 }} />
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
                  {t('stats.dailyActivity', 'Daily Activity').toUpperCase()}
                </Text>
                <GlassCard theme={theme} padding={18} radius={22} accent={false}>
                  <DailyChart
                    data={dailyData}
                    theme={theme}
                    width={chartWidth}
                    onTimeLabel={t('streakModal.onTime', 'On Time')}
                  />
                </GlassCard>
              </View>
            )}

            {/* Snooze Pattern */}
            {stats.total > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  {t('stats.snoozePattern', 'Snooze Pattern').toUpperCase()}
                </Text>
                <GlassCard theme={theme} padding={18} radius={22} accent={false}>
                  <SnoozeBreakdown buckets={stats.snoozeBreakdown} theme={theme} />
                </GlassCard>
              </View>
            )}

            {/* Alarm Effectiveness */}
            {alarmStats.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  {t('stats.alarmEffectiveness', 'Alarm Effectiveness').toUpperCase()}
                </Text>
                <GlassCard theme={theme} padding={0} radius={22} accent={false} contentStyle={{ paddingHorizontal: 16 }}>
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
                            borderBottomColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
                          },
                        ]}
                      >
                        <View style={styles.alarmStatMain}>
                          <View style={styles.alarmStatTop}>
                            <View style={styles.alarmStatInfo}>
                              <View style={[styles.alarmColorDot, { backgroundColor: rateColor, shadowColor: rateColor, shadowOpacity: 0.65, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }]} />
                              <Text
                                style={[styles.alarmStatLabel, { color: theme.text }]}
                                numberOfLines={1}
                              >
                                {alarm.label}
                              </Text>
                            </View>
                            <View style={styles.alarmStatMetrics}>
                              <View
                                style={[
                                  styles.ratePill,
                                  {
                                    backgroundColor: `${rateColor}1C`,
                                    borderColor: `${rateColor}45`,
                                  },
                                ]}
                              >
                                <Text style={[styles.alarmStatRate, { color: rateColor }]}>
                                  {alarm.rate}%
                                </Text>
                              </View>
                              <Text style={[styles.alarmStatDetail, { color: theme.textMuted }]}>
                                {alarm.total} rings • {alarm.avgSnoozes} avg
                              </Text>
                            </View>
                          </View>
                          <View style={[styles.alarmBarTrack, { backgroundColor: pillTrackBg }]}>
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
                </GlassCard>
              </View>
            )}

            {/* Wake Time Pattern Heatmap */}
            {filteredHistory.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  WAKE TIME PATTERN
                </Text>
                <GlassCard theme={theme} padding={18} radius={22} accent={false}>
                  <WakeTimeHeatmap history={filteredHistory} theme={theme} />
                </GlassCard>
              </View>
            )}

            {/* Insights */}
            {insights.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  {t('stats.insights', 'Insights').toUpperCase()}
                </Text>
                <GlassCard theme={theme} padding={0} radius={22} accent={false} contentStyle={{ paddingHorizontal: 16 }}>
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
                            borderBottomColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.insightIconBadge,
                            {
                              backgroundColor: `${resolvedColor}1E`,
                              borderColor: `${resolvedColor}48`,
                            },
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
                </GlassCard>
              </View>
            )}
          </>
        )}
      </ScrollView>

      <StreakShareModal
        visible={shareModalVisible}
        onClose={() => setShareModalVisible(false)}
        theme={theme}
        streak={stats.streak}
        bestStreak={stats.bestStreak}
        onTimeRate={stats.onTimeRate}
        total={stats.total}
        dailyData={dailyData}
        haptic={haptic}
      />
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

const StatCard = React.memo(function StatCard({ title, value, subtitle, icon, color, trend, theme, minWidth, testID }) {
  const trendColor =
    trend === 'up' ? theme.success : trend === 'down' ? theme.danger : theme.textMuted;
  const badgeColor = trend === 'neutral' ? color : trendColor;

  return (
    <GlassCard
      theme={theme}
      padding={15}
      radius={20}
      glowColor={color}
      style={[styles.statCard, minWidth ? { minWidth } : null]}
      testID={testID || `stat-card-${title.toLowerCase()}`}
    >
      <View style={styles.statHeader}>
        <Text style={[styles.statTitle, { color: theme.textMuted }]}>{title}</Text>
        <View
          style={[
            styles.statIconBadge,
            {
              backgroundColor: `${badgeColor}1F`,
              borderColor: `${badgeColor}42`,
            },
          ]}
        >
          <Ionicons
            name={trend === 'up' ? 'trending-up' : trend === 'down' ? 'trending-down' : icon}
            size={13}
            color={badgeColor}
          />
        </View>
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
  const trackBg = theme.isDark === false ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.06)';
  return (
    <View style={styles.snoozeBreakdown} testID="snooze-breakdown">
      {buckets.map((bucket) => (
        <View key={bucket.key} style={styles.snoozeRow}>
          <Text style={[styles.snoozeLabel, { color: theme.textSecondary }]}>{bucket.label}</Text>
          <View style={[styles.snoozeTrack, { backgroundColor: trackBg }]}>
            <LinearGradient
              colors={
                bucket.key === '0'
                  ? [theme.success, `${theme.success}AA`]
                  : [theme.accent, theme.accentGradEnd || theme.accent]
              }
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[
                styles.snoozeFill,
                {
                  width: `${Math.round((bucket.count / maxCount) * 100)}%`,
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

const DailyChart = React.memo(function DailyChart({ data, theme, width = 320, onTimeLabel = 'On Time' }) {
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
          <Text style={[styles.legendText, { color: theme.textMuted }]}>{onTimeLabel}</Text>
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
  ambientOrb: {
    position: 'absolute',
  },
  content: { paddingHorizontal: 18, gap: 18 },
  headerBlock: {
    gap: 12,
  },
  headerTopRow: {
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
    fontSize: 12.5,
    marginTop: 2,
    opacity: 0.78,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  shareBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    letterSpacing: 0.2,
  },
  rangeSelector: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    gap: 4,
  },
  rangeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 999,
    overflow: 'hidden',
    position: 'relative',
  },
  rangeBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    letterSpacing: 0.1,
  },
  pillTopRim: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  trackTopRim: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1,
  },
  heroCard: {
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 20,
    overflow: 'hidden',
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  heroTopRim: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  heroEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroEyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  heroProgressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 8,
    maxWidth: 190,
  },
  heroProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  heroEmblem: {
    width: 62,
    height: 62,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '46%',
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statIconBadge: {
    width: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 28,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  statTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    letterSpacing: 0.2,
  },
  statSubtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.74,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.9,
    marginLeft: 6,
    opacity: 0.72,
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
    paddingVertical: 14,
  },
  alarmStatMain: {
    gap: 9,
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
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  alarmStatLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    flexShrink: 1,
  },
  alarmStatMetrics: {
    alignItems: 'flex-end',
    gap: 3,
  },
  ratePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  alarmStatRate: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  alarmStatDetail: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.75,
  },
  alarmBarTrack: {
    height: 6,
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
    borderRadius: 4,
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
    borderRadius: 3,
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 14,
  },
  insightIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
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
    letterSpacing: 0.7,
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
    height: 38,
  },
  snoozeBreakdown: {
    gap: 11,
  },
  snoozeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  snoozeLabel: {
    width: 76,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  snoozeTrack: {
    flex: 1,
    height: 9,
    borderRadius: 4.5,
    overflow: 'hidden',
  },
  snoozeFill: {
    height: '100%',
    borderRadius: 4.5,
  },
  snoozeCount: {
    width: 76,
    textAlign: 'right',
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});