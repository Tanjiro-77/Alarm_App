import {
  WIDGET_DEFINITIONS,
  LOCK_SCREEN_COMPLICATIONS,
  LIVE_ACTIVITIES,
  STANDBY_WIDGETS,
  ANDROID_WIDGETS,
  IOS_WIDGETS,
  TIMER_PRESETS,
  getNextAlarmWidgetData,
  getTimerWidgetData,
  getFocusWidgetData,
  getNextAlarmComplicationData,
  getTimerLiveActivityData,
  getFocusLiveActivityData,
  getAlarmLiveActivityData,
  getStandByData,
  buildWidgetSnapshot,
  publishWidgetSnapshot,
  loadWidgetSnapshot,
  registerWidgets,
} from '../WidgetConfig';

const now = new Date(2026, 0, 5, 6, 0, 0); // Monday 06:00 local

const alarms = [
  { id: 'a1', hour: 7, minute: 30, label: 'Work', enabled: true, repeatDays: [] },
  { id: 'a2', hour: 8, minute: 0, label: 'Gym', enabled: true, repeatDays: [1, 3, 5] },
  { id: 'a3', hour: 9, minute: 0, label: 'Off', enabled: false, repeatDays: [] },
];

describe('widget configuration and data providers', () => {
  test('defines Android/iOS widgets, complications, live activities and StandBy', () => {
    expect(WIDGET_DEFINITIONS).toHaveLength(6);
    expect(ANDROID_WIDGETS).toHaveLength(3);
    expect(IOS_WIDGETS).toHaveLength(3);
    expect(WIDGET_DEFINITIONS.every((w) => w.previewImage.startsWith('assets/widgets/'))).toBe(true);
    expect(LOCK_SCREEN_COMPLICATIONS).toHaveLength(1);
    expect(LIVE_ACTIVITIES).toHaveLength(3);
    expect(STANDBY_WIDGETS).toHaveLength(1);
    expect(TIMER_PRESETS).toHaveLength(6);
  });

  test('getNextAlarmWidgetData returns next alarm, countdown and upcoming', () => {
    const data = getNextAlarmWidgetData({ alarms, settings: { use24Hour: true }, now });
    expect(data.nextAlarm.id).toBe('a1');
    expect(data.timeFormat).toBe('24h');
    expect(data.countdown).toBe('in 1h 30m');
    expect(data.nextAlarmAt).toBe(new Date(2026, 0, 5, 7, 30, 0).getTime());
    expect(data.upcomingAlarms).toHaveLength(1);
    expect(data.upcomingAlarms[0].id).toBe('a2');
    expect(data.lastUpdated).toBe(now.getTime());

    const empty = getNextAlarmWidgetData({ alarms: [], now });
    expect(empty.nextAlarm).toBeNull();
    expect(empty.countdown).toBeNull();
  });

  test('getTimerWidgetData handles running, paused and missing timers', () => {
    const running = getTimerWidgetData({
      timers: [
        { id: 't1', label: 'Tea', running: true, endAt: now.getTime() + 65000, totalSeconds: 300 },
        { id: 't2', label: 'Eggs', running: false, remainingSeconds: 120, totalSeconds: 240 },
      ],
      now,
    });
    expect(running.activeTimer).toMatchObject({
      id: 't1',
      label: 'Tea',
      remainingSeconds: 65,
      running: true,
    });

    const paused = getTimerWidgetData({
      timers: [{ id: 't2', running: false, remainingSeconds: 120, totalSeconds: 240 }],
      now,
    });
    expect(paused.activeTimer).toMatchObject({ remainingSeconds: 120, label: 'Timer', running: false });

    const none = getTimerWidgetData({ timers: [], now });
    expect(none.activeTimer).toBeNull();
    expect(none.presets).toEqual(TIMER_PRESETS);
  });

  test('getFocusWidgetData aggregates today and total sessions', () => {
    const sessions = [
      { duration: 25, completedAt: new Date(2026, 0, 5, 8, 0, 0).getTime() },
      { duration: 15, completedAt: new Date(2026, 0, 5, 9, 0, 0).getTime() },
      { duration: 50, completedAt: new Date(2026, 0, 4, 9, 0, 0).getTime() },
    ];
    const preset = { name: 'Classic', work: 25, break: 5, longBreak: 15, sessions: 4, color: '#f00' };
    const data = getFocusWidgetData({
      focusSessions: sessions,
      activeSession: { sessionId: 's1', phase: 'work' },
      preset,
      now,
    });
    expect(data.stats).toEqual({ todaySessions: 2, todayTime: 40, totalSessions: 3 });
    expect(data.activeSession).toEqual({ sessionId: 's1', phase: 'work' });
    expect(data.preset).toEqual({ name: 'Classic', work: 25, break: 5, longBreak: 15, sessions: 4 });
  });

  test('complication, live activity and StandBy providers', () => {
    const complication = getNextAlarmComplicationData({ alarms, settings: {}, now });
    expect(complication.nextAlarm.id).toBe('a1');
    expect(complication.timeFormat).toBe('12h');

    expect(getTimerLiveActivityData(null, now)).toBeNull();
    expect(
      getTimerLiveActivityData({ id: 't1', label: 'Tea', running: true, endAt: 123 }, now)
    ).toEqual({ timerId: 't1', label: 'Tea', endTime: 123, isPaused: false });
    expect(
      getTimerLiveActivityData({ id: 't1', label: 'Tea', running: false, remainingSeconds: 30 }, now)
    ).toEqual({ timerId: 't1', label: 'Tea', endTime: now.getTime() + 30000, isPaused: true });

    expect(getFocusLiveActivityData()).toMatchObject({
      sessionId: 'focus-current',
      phase: 'work',
      sessionNumber: 1,
      totalSessions: 4,
    });

    expect(getAlarmLiveActivityData(null)).toBeNull();
    expect(getAlarmLiveActivityData({ id: 'a1', label: 'Work', challengeId: 'math' })).toEqual({
      alarmId: 'a1',
      label: 'Work',
      challengeType: 'math',
    });

    const standby = getStandByData({ alarms, settings: { use24Hour: false }, now });
    expect(standby.time).toBe('06:00 AM');
    expect(standby.date).toContain('Monday');
    expect(standby.nextAlarm.id).toBe('a1');
  });

  test('builds and persists widget snapshot', async () => {
    const snapshot = buildWidgetSnapshot({
      alarms,
      settings: {},
      timers: [{ id: 't1', running: true, endAt: now.getTime() + 10000 }],
      focusSessions: [],
      now,
    });
    expect(snapshot.version).toBe(1);
    expect(snapshot.nextAlarm.nextAlarm.id).toBe('a1');
    expect(snapshot.timer.activeTimer.id).toBe('t1');
    expect(snapshot.liveActivities.timer.isPaused).toBe(false);
    expect(snapshot.liveActivities.focus).toBeNull();
    expect(snapshot.liveActivities.alarm).toBeNull();

    const published = await publishWidgetSnapshot({ alarms, settings: {}, timers: [], now });
    expect(published.nextAlarm.nextAlarm.id).toBe('a1');
    const loaded = await loadWidgetSnapshot();
    expect(loaded.nextAlarm.nextAlarm.id).toBe('a1');

    expect(typeof registerWidgets).toBe('function');
    expect(() => registerWidgets()).not.toThrow();
  });
});
