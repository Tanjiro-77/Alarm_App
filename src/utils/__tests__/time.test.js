import {
  pad2,
  formatTimeParts,
  formatRepeatDays,
  getNextOccurrence,
  getUpcomingOccurrences,
  formatCountdown,
  getNextEnabledAlarm,
  computeSleepCycles,
  formatStopwatch,
  formatTimerRemaining,
  getCityTimeInfo,
  smartAlarmOffsetMs,
  applySmartAlarmTime,
} from '../time';

describe('time utilities', () => {
  test('pad2 pads and floors numbers', () => {
    expect(pad2(5)).toBe('05');
    expect(pad2(12)).toBe('12');
    expect(pad2(-7)).toBe('07');
  });

  test('formatTimeParts supports 12h and 24h clocks', () => {
    expect(formatTimeParts(0, 5)).toEqual({
      time: '12:05',
      period: 'AM',
      hourDisplay: '12',
      minuteDisplay: '05',
    });
    expect(formatTimeParts(13, 45).time).toBe('01:45');
    expect(formatTimeParts(13, 45).period).toBe('PM');
    expect(formatTimeParts(13, 45, true)).toEqual({
      time: '13:45',
      period: '',
      hourDisplay: '13',
      minuteDisplay: '45',
    });
  });

  test('formatRepeatDays formats common repeat patterns', () => {
    expect(formatRepeatDays()).toBe('Once');
    expect(formatRepeatDays([])).toBe('Once');
    expect(formatRepeatDays([1, 2, 3, 4, 5])).toBe('Weekdays');
    expect(formatRepeatDays([0, 6])).toBe('Weekends');
    expect(formatRepeatDays([0, 1, 2, 3, 4, 5, 6])).toBe('Every day');
    expect(formatRepeatDays([3, 1])).toBe('Mon, Wed');
  });

  test('getNextOccurrence returns today or tomorrow for one-time alarms', () => {
    const now = new Date(2026, 0, 5, 6, 0, 0); // Monday 06:00 local
    const sameDay = getNextOccurrence({ hour: 7, minute: 30, repeatDays: [] }, now);
    expect(sameDay).not.toBeNull();
    expect(sameDay.getTime()).toBe(new Date(2026, 0, 5, 7, 30, 0).getTime());

    const tomorrow = getNextOccurrence({ hour: 5, minute: 0, repeatDays: [] }, now);
    expect(tomorrow.getTime()).toBe(new Date(2026, 0, 6, 5, 0, 0).getTime());
    expect(getNextOccurrence(null, now)).toBeNull();
  });

  test('getNextOccurrence respects repeat days and skipNext', () => {
    const mondayMorning = new Date(2026, 0, 5, 8, 0, 0); // Monday after 7:00
    const weekly = getNextOccurrence(
      { hour: 7, minute: 0, repeatDays: [1] },
      mondayMorning
    );
    expect(weekly.getTime()).toBe(new Date(2026, 0, 12, 7, 0, 0).getTime());

    const skippedOneTime = getNextOccurrence(
      { hour: 9, minute: 0, repeatDays: [], skipNext: true },
      new Date(2026, 0, 5, 6, 0, 0)
    );
    expect(skippedOneTime).toBeNull();

    const skippedWeekly = getNextOccurrence(
      { hour: 7, minute: 0, repeatDays: [1, 3], skipNext: true },
      new Date(2026, 0, 5, 6, 0, 0)
    );
    expect(skippedWeekly.getTime()).toBe(new Date(2026, 0, 7, 7, 0, 0).getTime());
  });

  test('getUpcomingOccurrences returns scheduled dates', () => {
    const now = new Date(2026, 0, 5, 6, 0, 0);
    expect(getUpcomingOccurrences({ hour: 7, minute: 0, enabled: false }, 3, now)).toEqual([]);
    const oneTime = getUpcomingOccurrences(
      { hour: 7, minute: 0, repeatDays: [], enabled: true },
      3,
      now
    );
    expect(oneTime).toHaveLength(1);

    const weekdays = getUpcomingOccurrences(
      { hour: 7, minute: 0, repeatDays: [1, 2, 3, 4, 5], enabled: true },
      5,
      now
    );
    expect(weekdays).toHaveLength(5);
    expect(weekdays[0].getTime()).toBe(new Date(2026, 0, 5, 7, 0, 0).getTime());
    expect(weekdays.every((date) => date.getTime() > now.getTime())).toBe(true);

    const skipped = getUpcomingOccurrences(
      { hour: 7, minute: 0, repeatDays: [1, 2], enabled: true, skipNext: true },
      2,
      now
    );
    expect(skipped[0].getDate()).toBe(6);
  });

  test('formatCountdown handles all ranges', () => {
    const now = new Date(2026, 0, 5, 6, 0, 0);
    expect(formatCountdown(null, now)).toBe('No upcoming ring');
    expect(formatCountdown(new Date(now.getTime() + 30000), now)).toBe('in less than a min');
    expect(formatCountdown(new Date(now.getTime() + 90000), now)).toBe('in 2m');
    const target = new Date(now.getTime() + (2 * 24 * 60 + 3 * 60 + 15) * 60000);
    expect(formatCountdown(target, now)).toBe('in 2d 3h 15m');
  });

  test('getNextEnabledAlarm picks the earliest enabled alarm', () => {
    const now = new Date(2026, 0, 5, 6, 0, 0);
    const alarms = [
      { id: 'a', hour: 9, minute: 0, enabled: true, repeatDays: [] },
      { id: 'b', hour: 7, minute: 0, enabled: true, repeatDays: [] },
      { id: 'c', hour: 5, minute: 0, enabled: false, repeatDays: [] },
    ];
    const next = getNextEnabledAlarm(alarms, now);
    expect(next.alarm.id).toBe('b');
    expect(next.nextDate.getTime()).toBe(new Date(2026, 0, 5, 7, 0, 0).getTime());
    expect(getNextEnabledAlarm([], now)).toBeNull();
  });

  test('computeSleepCycles returns 4 bedtimes', () => {
    const cycles = computeSleepCycles(7, 0, false);
    expect(cycles).toHaveLength(4);
    expect(cycles[0]).toMatchObject({ cycles: 6, quality: 'Optimal', sleepHours: '9h' });
    expect(cycles[3]).toMatchObject({ cycles: 3, quality: 'Power', sleepHours: '4.5h' });
    expect(cycles[0].label).toMatch(/^(0?\d|1[0-2]):\d{2} (AM|PM)$/);
    expect(computeSleepCycles(7, 0, true)[0].label).toMatch(/^\d{2}:\d{2}$/);
  });

  test('formatStopwatch and formatTimerRemaining format elapsed time', () => {
    expect(formatStopwatch(65123)).toEqual({
      main: '01:05',
      centis: '12',
      full: '01:05.12',
    });
    expect(formatStopwatch(-10).full).toBe('00:00.00');
    expect(formatTimerRemaining(3661)).toBe('01:01:01');
    expect(formatTimerRemaining(65)).toBe('01:05');
    expect(formatTimerRemaining(0)).toBe('00:00');
  });

  test('getCityTimeInfo formats valid zones and fails gracefully', () => {
    const base = new Date(Date.UTC(2026, 0, 5, 10, 30, 15));
    const info = getCityTimeInfo('UTC', base, true);
    expect(info.time).toBe('10:30');
    expect(info.seconds).toBe('15');
    expect(info.hour24).toBe(10);
    expect(info.dateLabel).toContain('Jan');
    expect(info.isDaytime).toBe(true);

    const invalid = getCityTimeInfo('Invalid/Zone', base);
    expect(invalid.time).toBe('--:--');
    expect(invalid.dayLabel).toBe('Today');

    // New Year rollover: 2026-12-31 23:30 UTC is already 2027-01-01 in Asia/Tokyo (+9h)
    const nyeUtc = new Date(Date.UTC(2026, 11, 31, 23, 30, 0));
    const tokyo = getCityTimeInfo('Asia/Tokyo', nyeUtc, true);
    expect(tokyo.dateLabel).toContain('Jan 1');
    expect(tokyo.time).toBe('08:30');
  });
});

describe('smart alarm wake window', () => {
  const occurrence = new Date(2026, 0, 5, 7, 0, 0);

  test('returns 0 offset when smart alarm is disabled or absent', () => {
    expect(smartAlarmOffsetMs({ id: 'a' }, occurrence)).toBe(0);
    expect(smartAlarmOffsetMs({ id: 'a', smartAlarm: { enabled: false, windowMinutes: 30 } }, occurrence)).toBe(0);
    expect(applySmartAlarmTime({ id: 'a' }, occurrence)).toBe(occurrence);
  });

  test('offset is within the window and never negative', () => {
    const alarm = { id: 'alarm-1', smartAlarm: { enabled: true, windowMinutes: 30 } };
    for (let day = 0; day < 20; day += 1) {
      const occ = new Date(2026, 0, day + 1, 7, 0, 0);
      const offset = smartAlarmOffsetMs(alarm, occ);
      expect(offset).toBeGreaterThanOrEqual(0);
      expect(offset).toBeLessThan(30 * 60 * 1000);
    }
  });

  test('offset is stable for the same alarm + day and varies across days', () => {
    const alarm = { id: 'alarm-1', smartAlarm: { enabled: true, windowMinutes: 30 } };
    const dayA = new Date(2026, 0, 5, 7, 0, 0);
    const dayAAgain = new Date(2026, 0, 5, 7, 0, 0);
    expect(smartAlarmOffsetMs(alarm, dayA)).toBe(smartAlarmOffsetMs(alarm, dayAAgain));
    // Different alarms should generally get different offsets (not a hard guarantee,
    // but with two distinct ids the hash should differ).
    const other = { id: 'alarm-2', smartAlarm: { enabled: true, windowMinutes: 30 } };
    expect(smartAlarmOffsetMs(alarm, dayA)).not.toBe(smartAlarmOffsetMs(other, dayA));
  });

  test('applySmartAlarmTime rings earlier by the offset', () => {
    const alarm = { id: 'alarm-1', smartAlarm: { enabled: true, windowMinutes: 30 } };
    const effective = applySmartAlarmTime(alarm, occurrence);
    const offset = smartAlarmOffsetMs(alarm, occurrence);
    expect(occurrence.getTime() - effective.getTime()).toBe(offset);
    expect(effective.getTime()).toBeLessThanOrEqual(occurrence.getTime());
  });
});
