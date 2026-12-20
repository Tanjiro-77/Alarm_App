import {
  normalizeHistoryEntry,
  normalizeHistory,
  formatWakeMinutes,
  circularMeanMinutes,
  filterHistoryByRange,
  computeWakeStats,
  getDailySeries,
  getWeekdayBreakdown,
  getSnoozeBreakdown,
  getWakeTrend,
  getAlarmEffectiveness,
  generateWakeInsights,
  getAnalyticsSummary,
} from '../wakeAnalytics';

const at = (year, month, day, hour, minute = 0) =>
  new Date(year, month, day, hour, minute, 0, 0).getTime();

const now = at(2026, 0, 10, 12);

const entries = [
  { id: '1', alarmId: 'a1', label: 'Work', dismissedAt: at(2026, 0, 9, 6, 30), snoozeCount: 0, onTime: true },
  { id: '2', alarmId: 'a1', label: 'Work', dismissedAt: at(2026, 0, 8, 6, 45), snoozeCount: 2, onTime: false },
  { id: '3', alarmId: 'a2', label: 'Weekend', dismissedAt: at(2026, 0, 4, 8, 15), snoozeCount: 0, onTime: true },
];

describe('wake analytics', () => {
  test('normalizes legacy and current history entries', () => {
    expect(normalizeHistoryEntry(null)).toBeNull();
    expect(
      normalizeHistoryEntry({ timestamp: at(2026, 0, 5, 7, 0), action: 'dismissed' })
    ).toMatchObject({ dismissedAt: at(2026, 0, 5, 7, 0), onTime: true, snoozeCount: 0 });
    expect(
      normalizeHistoryEntry({
        id: 'x',
        dismissedAt: at(2026, 0, 5, 7, 0),
        action: 'snoozed',
        snoozeCount: 1,
      })
    ).toMatchObject({ onTime: false, snoozeCount: 1 });

    expect(normalizeHistory([null, { dismissedAt: 0 }, entries[0]])).toHaveLength(1);
    expect(normalizeHistory('bad')).toEqual([]);
  });

  test('formats and averages wake minute values', () => {
    expect(formatWakeMinutes(null)).toBe('--:--');
    expect(formatWakeMinutes(0)).toBe('00:00');
    expect(formatWakeMinutes(1439)).toBe('23:59');
    expect(formatWakeMinutes(1445)).toBe('00:05');
    expect(circularMeanMinutes([])).toBeNull();
    expect(formatWakeMinutes(circularMeanMinutes([23 * 60 + 50, 10]))).toBe('00:00');
    expect(formatWakeMinutes(circularMeanMinutes([6 * 60, 6 * 60 + 20]))).toBe('06:10');
  });

  test('filters history by range', () => {
    expect(filterHistoryByRange(entries, 'all', now)).toHaveLength(3);
    expect(filterHistoryByRange(entries, 'week', now)).toHaveLength(3);
    const future = at(2026, 2, 1, 0);
    expect(filterHistoryByRange(entries, 'week', future)).toHaveLength(0);
  });

  test('computes aggregate wake stats, streaks and hourly distribution', () => {
    const stats = computeWakeStats(entries, now);
    expect(stats.total).toBe(3);
    expect(stats.onTime).toBe(2);
    expect(stats.snoozed).toBe(1);
    expect(stats.totalSnoozes).toBe(2);
    expect(stats.onTimeRate).toBe(67);
    expect(stats.avgSnoozes).toBe(0.7);
    expect(stats.avgWakeTime).toMatch(/^\d{2}:\d{2}$/);
    expect(stats.bestStreak).toBe(1);
    expect(stats.currentStreak).toBe(1);
    expect(stats.mostCommonWakeHour).toBe(6);
    expect(stats.hourlyDistribution[6]).toBe(2);
    expect(stats.hourlyDistribution[8]).toBe(1);
    expect(stats.hourlyDistribution).toHaveLength(24);

    const empty = computeWakeStats([], now);
    expect(empty).toMatchObject({ total: 0, onTimeRate: 0, avgWakeMinutes: null, wakeConsistency: null });
  });

  test('builds daily series and weekday/snooze breakdowns', () => {
    const series = getDailySeries(entries, 7, now);
    expect(series).toHaveLength(7);
    expect(series[6].dateKey).toBe('2026-01-10');
    expect(series.some((day) => day.total === 1 && day.onTime === 1)).toBe(true);
    expect(series.some((day) => day.snoozed === 1 && day.rate === 0)).toBe(true);

    const weekday = getWeekdayBreakdown(entries);
    expect(weekday).toHaveLength(7);
    expect(weekday[5].total).toBe(1); // Friday Jan 9
    expect(weekday[4].total).toBe(1); // Thursday Jan 8
    expect(weekday[0].total).toBe(1); // Sunday Jan 4

    const snooze = getSnoozeBreakdown(entries);
    expect(snooze.map((bucket) => bucket.count)).toEqual([2, 0, 1, 0]);
    expect(snooze[0].percentage).toBe(67);
    expect(getSnoozeBreakdown([{ dismissedAt: at(2026, 0, 9, 6), snoozeCount: 3 }])[3].count).toBe(1);
  });

  test('computes trend and alarm effectiveness', () => {
    const older = {
      id: 'old',
      dismissedAt: at(2026, 0, 1, 6, 50),
      snoozeCount: 1,
      onTime: false,
    };
    const trend = getWakeTrend([...entries, older], 'week', now);
    expect(trend.currentCount).toBe(3);
    expect(trend.previousCount).toBe(1);
    expect(trend.direction).toBe('up');
    expect(trend.delta).toBe(67);

    const flat = getWakeTrend(entries, 'week', now);
    expect(flat.previousCount).toBe(0);
    expect(flat.direction).toBe('flat');

    const effectiveness = getAlarmEffectiveness(
      [
        { id: 'a1', label: 'Work', hour: 6, minute: 30 },
        { id: 'a2', label: 'Weekend', hour: 8, minute: 15 },
        { id: 'a3', label: 'Unused', hour: 9, minute: 0 },
      ],
      entries
    );
    expect(effectiveness).toHaveLength(2);
    expect(effectiveness[0].id).toBe('a1');
    expect(effectiveness[0].rate).toBe(50);
    expect(effectiveness[0].avgSnoozes).toBe(1);
  });

  test('generates insights based on stats', () => {
    expect(generateWakeInsights({ stats: { total: 0 } })).toEqual([]);
    const stats = computeWakeStats(entries, now);
    const insights = generateWakeInsights({
      stats,
      trend: { previousCount: 1, direction: 'up', delta: 20 },
      weekdayBreakdown: getWeekdayBreakdown(entries),
      snoozeBreakdown: getSnoozeBreakdown(entries),
    });
    expect(insights.length).toBeGreaterThan(0);
    expect(insights.length).toBeLessThanOrEqual(5);
    expect(insights.every((insight) => insight.title && insight.description)).toBe(true);
  });

  test('getAnalyticsSummary composes all sections', () => {
    const summary = getAnalyticsSummary(entries, {
      range: 'week',
      alarms: [{ id: 'a1', label: 'Work', hour: 6, minute: 30 }],
      now,
    });
    expect(summary.filteredHistory).toHaveLength(3);
    expect(summary.stats.total).toBe(3);
    expect(summary.dailySeries).toHaveLength(7);
    expect(summary.weekdayBreakdown).toHaveLength(7);
    expect(summary.snoozeBreakdown).toHaveLength(4);
    expect(summary.alarmEffectiveness).toHaveLength(1);
    expect(Array.isArray(summary.insights)).toBe(true);
  });
});
