export const WEEKDAYS = [
  { index: 0, short: 'S', label: 'Sun' },
  { index: 1, short: 'M', label: 'Mon' },
  { index: 2, short: 'T', label: 'Tue' },
  { index: 3, short: 'W', label: 'Wed' },
  { index: 4, short: 'T', label: 'Thu' },
  { index: 5, short: 'F', label: 'Fri' },
  { index: 6, short: 'S', label: 'Sat' },
];

export function pad2(n) {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function formatTimeParts(hour24, minute, use24Hour = false) {
  if (use24Hour) {
    return {
      time: `${pad2(hour24)}:${pad2(minute)}`,
      period: '',
      hourDisplay: pad2(hour24),
      minuteDisplay: pad2(minute),
    };
  }
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return {
    time: `${pad2(h12)}:${pad2(minute)}`,
    period,
    hourDisplay: pad2(h12),
    minuteDisplay: pad2(minute),
  };
}

export function formatRepeatDays(repeatDays = []) {
  if (!repeatDays || repeatDays.length === 0) return 'Once';
  const sorted = [...new Set(repeatDays)].sort((a, b) => a - b);
  if (sorted.length === 7) return 'Every day';
  if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') return 'Weekdays';
  if (sorted.length === 2 && sorted.join(',') === '0,6') return 'Weekends';
  return sorted.map((d) => WEEKDAYS[d]?.label).filter(Boolean).join(', ');
}

/**
 * Returns the next Date when this alarm should ring.
 * If skipNext is true, skips the very first upcoming occurrence and returns the one after.
 */
let GLOBAL_HOLIDAY_DATES = new Set();

export function setGlobalHolidayDates(dates = []) {
  GLOBAL_HOLIDAY_DATES = new Set(
    (Array.isArray(dates) ? dates : []).map((d) => String(d).trim()).filter(Boolean)
  );
}

export function getDateKey(date) {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}-${m}-${d}`;
}

export function getNextOccurrence(alarm, now = new Date(), extraHolidays = null) {
  if (!alarm) return null;
  const repeat = Array.isArray(alarm.repeatDays) ? alarm.repeatDays : [];
  const skipUntilMs = alarm.skipUntil ? Number(alarm.skipUntil) : 0;
  const holidaySet = extraHolidays
    ? new Set([...GLOBAL_HOLIDAY_DATES, ...extraHolidays])
    : GLOBAL_HOLIDAY_DATES;
  let skippedFirst = false;

  // Search up to 45 days forward so holiday/vacation skips still show next real ring
  for (let offsetDays = 0; offsetDays <= 45; offsetDays++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offsetDays);
    candidate.setHours(alarm.hour, alarm.minute, 0, 0);

    if (candidate.getTime() <= now.getTime()) {
      continue;
    }
    if (skipUntilMs > 0 && candidate.getTime() <= skipUntilMs) {
      continue;
    }
    if (holidaySet.size > 0 && repeat.length > 0 && holidaySet.has(getDateKey(candidate))) {
      continue;
    }

    const dayMatches = repeat.length === 0 || repeat.includes(candidate.getDay());
    if (!dayMatches) continue;

    if (alarm.skipNext && !skippedFirst) {
      skippedFirst = true;
      if (repeat.length === 0) {
        // One-time alarm skipped: still show tomorrow as fallback or null
        return null;
      }
      continue;
    }

    return candidate;
  }
  return null;
}

/**
 * Returns upcoming occurrences (Date[]) within the next `daysAhead` days
 * so the OS scheduler can pre-schedule exact alarm dates cleanly.
 */
export function getUpcomingOccurrences(alarm, count = 7, now = new Date(), extraHolidays = null) {
  if (!alarm || !alarm.enabled) return [];
  const repeat = Array.isArray(alarm.repeatDays) ? alarm.repeatDays : [];

  if (repeat.length === 0) {
    const next = getNextOccurrence(alarm, now, extraHolidays);
    return next ? [next] : [];
  }

  const dates = [];
  const skipUntilMs = alarm.skipUntil ? Number(alarm.skipUntil) : 0;
  const holidaySet = extraHolidays
    ? new Set([...GLOBAL_HOLIDAY_DATES, ...extraHolidays])
    : GLOBAL_HOLIDAY_DATES;
  let skippedFirst = false;
  for (let offsetDays = 0; offsetDays <= 45 && dates.length < count; offsetDays++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offsetDays);
    candidate.setHours(alarm.hour, alarm.minute, 0, 0);
    if (candidate.getTime() <= now.getTime()) continue;
    if (skipUntilMs > 0 && candidate.getTime() <= skipUntilMs) continue;
    if (holidaySet.size > 0 && holidaySet.has(getDateKey(candidate))) continue;
    if (!repeat.includes(candidate.getDay())) continue;
    if (alarm.skipNext && !skippedFirst) {
      skippedFirst = true;
      continue;
    }
    dates.push(candidate);
  }
  return dates;
}

/**
 * Smart Alarm (wake window).
 *
 * When an alarm has `smartAlarm.enabled`, it should ring at a stable,
 * pseudo-random moment inside the window just before the nominal alarm time
 * (e.g. anywhere in the 30 minutes before 7:00). The offset is derived from a
 * hash of the alarm id + occurrence date, so it stays the same across app
 * restarts and re-syncs (the alarm does not "move" every time the app opens),
 * but differs between alarms and days.
 *
 * Returns the number of milliseconds to ring *before* the nominal time.
 */
export function smartAlarmOffsetMs(alarm, occurrenceTime) {
  const windowMinutes = Number(alarm?.smartAlarm?.windowMinutes) || 0;
  if (!alarm?.smartAlarm?.enabled || windowMinutes <= 0 || !occurrenceTime) return 0;

  const d = new Date(occurrenceTime);
  const seed = `${alarm.id || 'alarm'}-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const fraction = (hash % 1000) / 1000; // 0 .. 0.999
  const minutesEarly = Math.floor(fraction * windowMinutes); // 0 .. windowMinutes-1
  return minutesEarly * 60 * 1000;
}

/**
 * Returns the effective ring time for an occurrence, accounting for the smart
 * wake window. Identical to the occurrence when smart alarm is off.
 */
export function applySmartAlarmTime(alarm, occurrence) {
  if (!occurrence) return occurrence;
  const offset = smartAlarmOffsetMs(alarm, occurrence.getTime());
  return offset > 0 ? new Date(occurrence.getTime() - offset) : occurrence;
}

export function formatCountdown(targetDate, now = new Date()) {
  if (!targetDate) return 'No upcoming ring';
  const diffMs = Math.max(0, targetDate.getTime() - now.getTime());
  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes <= 1) return 'in less than a min';
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);
  return `in ${parts.join(' ')}`;
}

export function getNextEnabledAlarm(alarms, now = new Date()) {
  let best = null;
  for (const alarm of alarms) {
    if (!alarm.enabled) continue;
    const nextDate = getNextOccurrence(alarm, now);
    if (!nextDate) continue;
    if (!best || nextDate.getTime() < best.nextDate.getTime()) {
      best = { alarm, nextDate };
    }
  }
  return best;
}

/**
 * Computes optimal bedtimes using 90-minute sleep cycles + 15 min sleep latency.
 */
export function computeSleepCycles(wakeHour, wakeMinute, use24Hour = false) {
  const wakeMinutesTotal = wakeHour * 60 + wakeMinute;
  const cyclesList = [6, 5, 4, 3];
  return cyclesList.map((cycles) => {
    const sleepDurationMins = cycles * 90;
    const totalOffset = sleepDurationMins + 15; // 15 min to fall asleep
    let bedTotal = (wakeMinutesTotal - totalOffset) % (24 * 60);
    if (bedTotal < 0) bedTotal += 24 * 60;
    const bedHour = Math.floor(bedTotal / 60);
    const bedMinute = bedTotal % 60;
    const parts = formatTimeParts(bedHour, bedMinute, use24Hour);
    const hoursStr = `${(sleepDurationMins / 60).toFixed(sleepDurationMins % 60 === 0 ? 0 : 1)}h`;
    return {
      cycles,
      bedHour,
      bedMinute,
      label: use24Hour ? parts.time : `${parts.time} ${parts.period}`,
      sleepHours: hoursStr,
      quality: cycles >= 5 ? 'Optimal' : cycles === 4 ? 'Good' : 'Power',
    };
  });
}

export function formatStopwatch(ms) {
  const safe = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(safe / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const centis = Math.floor((safe % 1000) / 10);
  return {
    main: `${pad2(minutes)}:${pad2(seconds)}`,
    centis: pad2(centis),
    full: `${pad2(minutes)}:${pad2(seconds)}.${pad2(centis)}`,
  };
}

export function formatTimerRemaining(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
  }
  return `${pad2(mins)}:${pad2(secs)}`;
}

export function getCityTimeInfo(tz, baseDate = new Date(), use24Hour = false) {
  try {
    const partsFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour12: false,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const parts = partsFmt.formatToParts(baseDate);
    const map = {};
    for (const p of parts) {
      map[p.type] = p.value;
    }
    const hour24 = parseInt(map.hour, 10) % 24;
    const minute = parseInt(map.minute, 10);
    const second = parseInt(map.second, 10);
    const formatted = formatTimeParts(hour24, minute, use24Hour);

    // Local vs city offset comparison using exact calendar dates in both zones
    const cityYear = parseInt(map.year, 10);
    const cityMonth = new Date(`${map.month} 1, ${cityYear}`).getMonth();
    const cityDay = parseInt(map.day, 10);
    const cityDateKey = Date.UTC(cityYear, cityMonth, cityDay);
    const localDateKey = Date.UTC(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
    let dayLabel = 'Today';
    if (cityDateKey > localDateKey) dayLabel = 'Tomorrow';
    else if (cityDateKey < localDateKey) dayLabel = 'Yesterday';

    const isDaytime = hour24 >= 6 && hour24 < 19;

    // Exact hour offset string derived from formatted wall-clock parts (no locale reparsing)
    const cityWallUtcMs = Date.UTC(cityYear, cityMonth, cityDay, hour24, minute, second);
    const localWallUtcMs = Date.UTC(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate(),
      baseDate.getHours(),
      baseDate.getMinutes(),
      baseDate.getSeconds()
    );
    const diffMins = Math.round((cityWallUtcMs - localWallUtcMs) / 60000);
    const sign = diffMins >= 0 ? '+' : '-';
    const absMins = Math.abs(diffMins);
    const offH = Math.floor(absMins / 60);
    const offM = absMins % 60;
    const offsetLabel =
      diffMins === 0
        ? 'Local time'
        : `${sign}${offH}h${offM > 0 ? ` ${offM}m` : ''}`;

    return {
      time: formatted.time,
      period: formatted.period,
      seconds: pad2(second),
      dateLabel: `${map.weekday}, ${map.month} ${map.day}`,
      dayLabel,
      offsetLabel,
      isDaytime,
      hour24,
    };
  } catch {
    return {
      time: '--:--',
      period: '',
      seconds: '00',
      dateLabel: '',
      dayLabel: 'Today',
      offsetLabel: '',
      isDaytime: true,
      hour24: 12,
    };
  }
}
