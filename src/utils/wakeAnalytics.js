/**
 * Pure wake-history analytics helpers.
 *
 * Wake history entries are produced by AlarmContext.dismissActiveAlarm():
 *   { id, alarmId, label, dismissedAt, snoozeCount, onTime }
 * Legacy entries ({ timestamp, action }) are normalised too.
 */

export const RANGE_DAYS = {
  week: 7,
  month: 30,
  year: 365,
};

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTES_PER_DAY = 24 * 60;

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function normalizeHistoryEntry(entry) {
  if (!entry) return null;
  const dismissedAt = Number(entry.dismissedAt ?? entry.timestamp ?? 0);
  const snoozeCount = Math.max(0, Number(entry.snoozeCount ?? 0) || 0);
  const onTime =
    typeof entry.onTime === 'boolean'
      ? entry.onTime
      : entry.action
      ? entry.action === 'dismissed'
      : snoozeCount === 0;

  return {
    id: String(entry.id ?? `${dismissedAt}-${entry.alarmId ?? 'alarm'}`),
    alarmId: entry.alarmId ?? 'unknown',
    label: entry.label || 'Alarm',
    dismissedAt,
    snoozeCount,
    onTime,
  };
}

export function normalizeHistory(history = []) {
  if (!Array.isArray(history)) return [];
  return history.map(normalizeHistoryEntry).filter((entry) => entry && entry.dismissedAt > 0);
}

export function toWakeMinutes(timestamp) {
  const date = new Date(timestamp);
  return date.getHours() * 60 + date.getMinutes();
}

export function formatWakeMinutes(minutes) {
  if (minutes == null || Number.isNaN(Number(minutes))) return '--:--';
  const total = ((Math.round(Number(minutes)) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function circularMeanMinutes(minutesList = []) {
  if (!minutesList.length) return null;
  let sinSum = 0;
  let cosSum = 0;
  for (const minutes of minutesList) {
    const angle = (minutes / MINUTES_PER_DAY) * Math.PI * 2;
    sinSum += Math.sin(angle);
    cosSum += Math.cos(angle);
  }
  const meanAngle = Math.atan2(sinSum / minutesList.length, cosSum / minutesList.length);
  const normalized = meanAngle < 0 ? meanAngle + Math.PI * 2 : meanAngle;
  return (normalized / (Math.PI * 2)) * MINUTES_PER_DAY;
}

function minuteDistance(a, b) {
  const raw = Math.abs(a - b) % MINUTES_PER_DAY;
  return Math.min(raw, MINUTES_PER_DAY - raw);
}

export function filterHistoryByRange(history = [], range = 'week', now = Date.now()) {
  const normalized = normalizeHistory(history);
  if (range === 'all') return normalized;
  const days = RANGE_DAYS[range] ?? RANGE_DAYS.week;
  const cutoff = now - days * DAY_MS;
  return normalized.filter((entry) => entry.dismissedAt >= cutoff && entry.dismissedAt <= now);
}

export function computeWakeStats(history = [], now = Date.now()) {
  const entries = normalizeHistory(history).filter((entry) => entry.dismissedAt <= now);
  const total = entries.length;
  const onTimeEntries = entries.filter((entry) => entry.onTime);
  const onTime = onTimeEntries.length;
  const snoozed = total - onTime;
  const totalSnoozes = entries.reduce((sum, entry) => sum + entry.snoozeCount, 0);

  const wakeMinutes = onTimeEntries.map((entry) => toWakeMinutes(entry.dismissedAt));
  const avgWakeMinutes = circularMeanMinutes(wakeMinutes);
  const wakeVariation =
    avgWakeMinutes == null || wakeMinutes.length === 0
      ? null
      : Math.sqrt(
          wakeMinutes.reduce(
            (sum, minutes) => sum + Math.pow(minuteDistance(minutes, avgWakeMinutes), 2),
            0
          ) / wakeMinutes.length
        );
  const wakeConsistency =
    wakeVariation == null ? null : Math.max(0, Math.min(100, Math.round(100 - wakeVariation * 2)));

  const chronological = [...entries].sort((a, b) => a.dismissedAt - b.dismissedAt);
  let bestStreak = 0;
  let running = 0;
  for (const entry of chronological) {
    if (entry.onTime) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }

  const newestFirst = [...entries].sort((a, b) => b.dismissedAt - a.dismissedAt);
  let currentStreak = 0;
  for (const entry of newestFirst) {
    if (!entry.onTime) break;
    currentStreak += 1;
  }

  const hourly = new Array(24).fill(0);
  for (const entry of entries) {
    hourly[new Date(entry.dismissedAt).getHours()] += 1;
  }
  const mostCommonWakeHour = hourly.some((count) => count > 0)
    ? hourly.indexOf(Math.max(...hourly))
    : null;

  return {
    total,
    onTime,
    snoozed,
    totalSnoozes,
    onTimeRate: total > 0 ? Math.round((onTime / total) * 100) : 0,
    avgSnoozes: total > 0 ? Number((totalSnoozes / total).toFixed(1)) : 0,
    avgWakeMinutes,
    avgWakeTime: formatWakeMinutes(avgWakeMinutes),
    wakeConsistency,
    currentStreak,
    bestStreak,
    mostCommonWakeHour: mostCommonWakeHour == null ? null : mostCommonWakeHour,
    hourlyDistribution: hourly,
  };
}

export function getDailySeries(history = [], days = 7, now = Date.now()) {
  const entries = normalizeHistory(history);
  const end = new Date(now);
  const series = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(end);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);
    const nextDay = new Date(date);
    nextDay.setDate(date.getDate() + 1);
    const startMs = date.getTime();
    const endMs = nextDay.getTime();

    const dayEntries = entries.filter(
      (entry) => entry.dismissedAt >= startMs && entry.dismissedAt < endMs
    );
    const onTime = dayEntries.filter((entry) => entry.onTime).length;
    const total = dayEntries.length;
    series.push({
      dateKey: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate()
      ).padStart(2, '0')}`,
      date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      shortDate: date.toLocaleDateString('en-US', { weekday: 'short' }),
      weekday: date.getDay(),
      total,
      onTime,
      snoozed: total - onTime,
      rate: total > 0 ? Math.round((onTime / total) * 100) : 0,
      avgSnoozes:
        total > 0
          ? Number(
              (
                dayEntries.reduce((sum, entry) => sum + entry.snoozeCount, 0) / total
              ).toFixed(1)
            )
          : 0,
    });
  }

  return series;
}

export function getWeekdayBreakdown(history = []) {
  const entries = normalizeHistory(history);
  return WEEKDAY_LABELS.map((label, dayIndex) => {
    const dayEntries = entries.filter(
      (entry) => new Date(entry.dismissedAt).getDay() === dayIndex
    );
    const onTimeEntries = dayEntries.filter((entry) => entry.onTime);
    const total = dayEntries.length;
    const onTime = onTimeEntries.length;
    return {
      dayIndex,
      dayLabel: label,
      total,
      onTime,
      rate: total > 0 ? Math.round((onTime / total) * 100) : 0,
      avgWakeMinutes: circularMeanMinutes(
        onTimeEntries.map((entry) => toWakeMinutes(entry.dismissedAt))
      ),
    };
  });
}

export function getSnoozeBreakdown(history = []) {
  const entries = normalizeHistory(history);
  const buckets = [
    { key: '0', label: 'No snooze', count: 0 },
    { key: '1', label: '1 snooze', count: 0 },
    { key: '2', label: '2 snoozes', count: 0 },
    { key: '3+', label: '3+ snoozes', count: 0 },
  ];
  for (const entry of entries) {
    if (entry.snoozeCount <= 0) buckets[0].count += 1;
    else if (entry.snoozeCount === 1) buckets[1].count += 1;
    else if (entry.snoozeCount === 2) buckets[2].count += 1;
    else buckets[3].count += 1;
  }
  const total = entries.length;
  return buckets.map((bucket) => ({
    ...bucket,
    percentage: total > 0 ? Math.round((bucket.count / total) * 100) : 0,
  }));
}

export function getWakeTrend(history = [], range = 'week', now = Date.now()) {
  const days = RANGE_DAYS[range] ?? RANGE_DAYS.week;
  const current = filterHistoryByRange(history, range, now);
  const previousCutoff = now - days * DAY_MS;
  const previousStart = previousCutoff - days * DAY_MS;
  const previous = normalizeHistory(history).filter(
    (entry) => entry.dismissedAt >= previousStart && entry.dismissedAt < previousCutoff
  );

  const currentRate = computeWakeStats(current, now).onTimeRate;
  const previousRate = computeWakeStats(previous, now).onTimeRate;
  const delta = previous.length > 0 ? currentRate - previousRate : 0;

  return {
    currentRate,
    previousRate,
    delta,
    direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
    currentCount: current.length,
    previousCount: previous.length,
  };
}

export function getAlarmEffectiveness(alarms = [], history = []) {
  const entries = normalizeHistory(history);
  return alarms
    .map((alarm) => {
      const alarmEntries = entries.filter((entry) => entry.alarmId === alarm.id);
      const total = alarmEntries.length;
      const onTime = alarmEntries.filter((entry) => entry.onTime).length;
      const totalSnoozes = alarmEntries.reduce((sum, entry) => sum + entry.snoozeCount, 0);
      return {
        id: alarm.id,
        label: alarm.label || 'Alarm',
        hour: alarm.hour,
        minute: alarm.minute,
        total,
        onTime,
        rate: total > 0 ? Math.round((onTime / total) * 100) : 0,
        avgSnoozes: total > 0 ? Number((totalSnoozes / total).toFixed(1)) : 0,
      };
    })
    .filter((alarm) => alarm.total > 0)
    .sort((a, b) => b.total - a.total || b.rate - a.rate);
}

export function generateWakeInsights({
  stats,
  trend,
  weekdayBreakdown = [],
  snoozeBreakdown = [],
} = {}) {
  const insights = [];
  if (!stats || stats.total === 0) return insights;

  if (stats.onTimeRate >= 90) {
    insights.push({
      icon: 'trophy-outline',
      tone: 'success',
      title: 'Wake-Up Champion',
      description: `You have a ${stats.onTimeRate}% on-time rate. Outstanding consistency!`,
    });
  } else if (stats.onTimeRate >= 70) {
    insights.push({
      icon: 'thumbs-up-outline',
      tone: 'success',
      title: 'Great Progress',
      description: 'You are waking up on time most days. Keep building that streak!',
    });
  } else {
    insights.push({
      icon: 'alert-circle-outline',
      tone: 'warning',
      title: 'Room for Improvement',
      description: `Only ${stats.onTimeRate}% on-time rate. Try a wake-up challenge or an earlier bedtime.`,
    });
  }

  if (trend && trend.previousCount > 0 && trend.direction !== 'flat') {
    insights.push({
      icon: trend.direction === 'up' ? 'trending-up-outline' : 'trending-down-outline',
      tone: trend.direction === 'up' ? 'success' : 'warning',
      title: trend.direction === 'up' ? 'Trending Better' : 'Slipping a Little',
      description: `On-time rate ${trend.direction === 'up' ? 'improved' : 'dropped'} by ${Math.abs(
        trend.delta
      )}% compared with the previous period.`,
    });
  }

  if (stats.avgSnoozes > 2) {
    insights.push({
      icon: 'bed-outline',
      tone: 'warning',
      title: 'Heavy Snoozer',
      description: `Averaging ${stats.avgSnoozes} snoozes per alarm. Try placing your phone across the room.`,
    });
  }

  if (stats.currentStreak >= 7) {
    insights.push({
      icon: 'flame-outline',
      tone: 'accent',
      title: `${stats.currentStreak}-Day Streak`,
      description: 'You are on fire! Keep the streak alive.',
    });
  }

  const dayStats = weekdayBreakdown.filter((day) => day.total > 0);
  const weekday = dayStats.filter((day) => day.dayIndex >= 1 && day.dayIndex <= 5);
  const weekend = dayStats.filter((day) => day.dayIndex === 0 || day.dayIndex === 6);
  if (weekday.length > 0 && weekend.length > 0) {
    const avg = (list) => list.reduce((sum, item) => sum + item.rate, 0) / list.length;
    const diff = avg(weekday) - avg(weekend);
    if (Math.abs(diff) > 20) {
      insights.push({
        icon: 'calendar-outline',
        tone: 'info',
        title: diff > 0 ? 'Weekday Warrior' : 'Weekend Sleeper',
        description: `You wake up ${diff > 0 ? 'better on weekdays' : 'better on weekends'} by ${Math.abs(
          Math.round(diff)
        )}%.`,
      });
    }
  }

  const heavySnooze = snoozeBreakdown.find((bucket) => bucket.key === '3+' && bucket.count > 0);
  if (heavySnooze && heavySnooze.percentage >= 30) {
    insights.push({
      icon: 'alarm-outline',
      tone: 'warning',
      title: 'Snooze Habit',
      description: `${heavySnooze.percentage}% of wake-ups needed 3 or more snoozes.`,
    });
  }

  return insights.slice(0, 5);
}

export function getAnalyticsSummary(history, { range = 'week', alarms = [], now = Date.now() } = {}) {
  const normalized = normalizeHistory(history);
  const filtered = filterHistoryByRange(normalized, range, now);
  const stats = computeWakeStats(filtered, now);
  const days = RANGE_DAYS[range] ?? RANGE_DAYS.week;
  const dailySeries = getDailySeries(normalized, Math.min(days, 30), now);
  const weekdayBreakdown = getWeekdayBreakdown(filtered);
  const snoozeBreakdown = getSnoozeBreakdown(filtered);
  const trend = getWakeTrend(normalized, range, now);
  const alarmEffectiveness = getAlarmEffectiveness(alarms, normalized);
  const insights = generateWakeInsights({ stats, trend, weekdayBreakdown, snoozeBreakdown });

  return {
    filteredHistory: filtered,
    stats,
    dailySeries,
    weekdayBreakdown,
    snoozeBreakdown,
    trend,
    alarmEffectiveness,
    insights,
  };
}
