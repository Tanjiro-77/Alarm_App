/**
 * Widget, Live Activity and StandBy configuration + data providers.
 *
 * The JS side builds a serialisable snapshot from app state and publishes it
 * to AsyncStorage under WIDGET_SNAPSHOT_KEY. Native widget extensions
 * (WidgetKit / Android AppWidgetProvider) read the same structure from the
 * shared App Group / SharedPreferences container. That keeps all widget
 * formatting logic in one tested place even before the native extensions are
 * wired into a development build.
 */

import {
  formatTimeParts,
  formatCountdown,
  getNextEnabledAlarm,
  getNextOccurrence,
} from '../../utils/time';
import { getItem, setItem } from '../../services/storage';

export const WIDGET_SNAPSHOT_KEY = '@bydrop_widget_snapshot_v1';

export const TIMER_PRESETS = [
  { label: '1m', seconds: 60 },
  { label: '3m', seconds: 180 },
  { label: '5m', seconds: 300 },
  { label: '10m', seconds: 600 },
  { label: '25m', seconds: 1500 },
  { label: '45m', seconds: 2700 },
];

// ============================================
// Widget Definitions
// ============================================

export const WIDGET_DEFINITIONS = [
  {
    name: 'NextAlarmWidgetSmall',
    label: 'Next Alarm (Small)',
    description: 'Shows your next upcoming alarm',
    platform: 'android',
    sizes: ['small', 'medium'],
    minWidth: 1,
    minHeight: 1,
    updateInterval: 30, // minutes
    dataProvider: 'getNextAlarmWidgetData',
    previewImage: 'assets/widgets/next-alarm-small.png',
  },
  {
    name: 'TimerWidgetSmall',
    label: 'Timer (Small)',
    description: 'Quick access to timer presets and active timer',
    platform: 'android',
    sizes: ['small', 'medium'],
    minWidth: 1,
    minHeight: 1,
    updateInterval: 1,
    dataProvider: 'getTimerWidgetData',
    previewImage: 'assets/widgets/timer-small.png',
  },
  {
    name: 'FocusWidgetMedium',
    label: 'Focus Timer (Medium)',
    description: 'Pomodoro session control and stats',
    platform: 'android',
    sizes: ['medium'],
    minWidth: 2,
    minHeight: 2,
    updateInterval: 1,
    dataProvider: 'getFocusWidgetData',
    previewImage: 'assets/widgets/focus-medium.png',
  },
  {
    name: 'NextAlarmWidgetIOS',
    label: 'Next Alarm',
    description: 'Shows your next upcoming alarm',
    platform: 'ios',
    sizes: ['small', 'medium', 'large'],
    kind: 'static',
    updateInterval: 30,
    dataProvider: 'getNextAlarmWidgetData',
    previewImage: 'assets/widgets/next-alarm-ios.png',
  },
  {
    name: 'TimerWidgetIOS',
    label: 'Timer',
    description: 'Quick timer access',
    platform: 'ios',
    sizes: ['small', 'medium'],
    kind: 'static',
    updateInterval: 1,
    dataProvider: 'getTimerWidgetData',
    previewImage: 'assets/widgets/timer-ios.png',
  },
  {
    name: 'FocusWidgetIOS',
    label: 'Focus Timer',
    description: 'Pomodoro session control',
    platform: 'ios',
    sizes: ['medium', 'large'],
    kind: 'static',
    updateInterval: 1,
    dataProvider: 'getFocusWidgetData',
    previewImage: 'assets/widgets/focus-ios.png',
  },
];

// ============================================
// Lock Screen Complications (iOS 16+)
// ============================================

export const LOCK_SCREEN_COMPLICATIONS = [
  {
    name: 'NextAlarmComplication',
    label: 'Next Alarm',
    description: 'Shows next alarm time',
    families: [
      'circularSmall',
      'rectangularSmall',
      'inline',
      'graphicCorner',
      'graphicRectangular',
      'graphicBezel',
    ],
    dataProvider: 'getNextAlarmComplicationData',
  },
];

// ============================================
// Live Activities (iOS 16.1+)
// ============================================

export const LIVE_ACTIVITIES = [
  {
    name: 'TimerLiveActivity',
    label: 'Timer',
    description: 'Shows active timer on Dynamic Island',
    dataProvider: 'getTimerLiveActivityData',
    attributes: {
      timerId: 'string',
      label: 'string',
      endTime: 'number',
      isPaused: 'boolean',
    },
  },
  {
    name: 'FocusLiveActivity',
    label: 'Focus Session',
    description: 'Shows active focus session on Dynamic Island',
    dataProvider: 'getFocusLiveActivityData',
    attributes: {
      sessionId: 'string',
      phase: 'string',
      endTime: 'number',
      sessionNumber: 'number',
      totalSessions: 'number',
    },
  },
  {
    name: 'AlarmLiveActivity',
    label: 'Alarm Ringing',
    description: 'Shows when alarm is actively ringing',
    dataProvider: 'getAlarmLiveActivityData',
    attributes: {
      alarmId: 'string',
      label: 'string',
      challengeType: 'string',
    },
  },
];

// ============================================
// StandBy Mode (iOS 17+)
// ============================================

export const STANDBY_WIDGETS = [
  {
    name: 'StandByClock',
    label: 'ByDrop Clock',
    description: 'Nightstand clock with next alarm',
    size: 'large',
    dataProvider: 'getStandByData',
  },
];

// ============================================
// Data Providers
// ============================================

function normalizeAlarm(alarm) {
  if (!alarm) return null;
  return {
    id: alarm.id,
    hour: alarm.hour,
    minute: alarm.minute,
    label: alarm.label || 'Alarm',
    repeatDays: Array.isArray(alarm.repeatDays) ? alarm.repeatDays : [],
    enabled: alarm.enabled !== false,
  };
}

export function getNextAlarmWidgetData({ alarms = [], settings = {}, now = new Date() } = {}) {
  const next = getNextEnabledAlarm(alarms, now);
  const upcoming = alarms
    .filter((alarm) => alarm.enabled)
    .map((alarm) => ({ alarm, nextDate: getNextOccurrence(alarm, now) }))
    .filter((entry) => entry.nextDate)
    .sort((a, b) => a.nextDate.getTime() - b.nextDate.getTime())
    .slice(1, 3)
    .map((entry) => normalizeAlarm(entry.alarm));

  return {
    nextAlarm: next ? normalizeAlarm(next.alarm) : null,
    nextAlarmAt: next ? next.nextDate.getTime() : null,
    countdown: next ? formatCountdown(next.nextDate, now) : null,
    timeFormat: settings.use24Hour ? '24h' : '12h',
    upcomingAlarms: upcoming,
    lastUpdated: now.getTime(),
  };
}

export function getTimerWidgetData({ timers = [], now = new Date() } = {}) {
  const candidate = timers.find((timer) => timer.running) || timers[0] || null;
  let activeTimer = null;
  if (candidate) {
    const remainingSeconds =
      candidate.running && candidate.endAt
        ? Math.max(0, Math.ceil((candidate.endAt - now.getTime()) / 1000))
        : Math.max(0, candidate.remainingSeconds || 0);
    activeTimer = {
      id: candidate.id,
      label: candidate.label || 'Timer',
      remainingSeconds,
      totalSeconds: candidate.totalSeconds || remainingSeconds,
      running: !!candidate.running,
      completed: !!candidate.completed,
    };
  }

  return {
    activeTimer,
    presets: TIMER_PRESETS,
    lastUpdated: now.getTime(),
  };
}

export function getFocusWidgetData({
  focusSessions = [],
  activeSession = null,
  preset = null,
  now = new Date(),
} = {}) {
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const today = focusSessions.filter((session) => session.completedAt >= todayStart.getTime());
  const todayTime = today.reduce((sum, session) => sum + (session.duration || 0), 0);

  return {
    activeSession: activeSession || null,
    preset: preset
      ? {
          name: preset.name,
          work: preset.work,
          break: preset.break,
          longBreak: preset.longBreak,
          sessions: preset.sessions,
        }
      : null,
    stats: {
      todaySessions: today.length,
      todayTime,
      totalSessions: focusSessions.length,
    },
    lastUpdated: now.getTime(),
  };
}

export function getNextAlarmComplicationData({ alarms = [], settings = {}, now = new Date() } = {}) {
  const next = getNextEnabledAlarm(alarms, now);
  return {
    nextAlarm: next ? normalizeAlarm(next.alarm) : null,
    timeFormat: settings.use24Hour ? '24h' : '12h',
    lastUpdated: now.getTime(),
  };
}

export function getTimerLiveActivityData(timer, now = new Date()) {
  if (!timer) return null;
  const endTime =
    timer.running && timer.endAt
      ? timer.endAt
      : now.getTime() + Math.max(0, timer.remainingSeconds || 0) * 1000;
  return {
    timerId: timer.id,
    label: timer.label || 'Timer',
    endTime,
    isPaused: !timer.running,
  };
}

export function getFocusLiveActivityData({
  sessionId = 'focus-current',
  phase = 'work',
  endTime = Date.now(),
  sessionNumber = 1,
  totalSessions = 4,
} = {}) {
  return { sessionId, phase, endTime, sessionNumber, totalSessions };
}

export function getAlarmLiveActivityData(alarm) {
  if (!alarm) return null;
  return {
    alarmId: alarm.id,
    label: alarm.label || 'Alarm',
    challengeType: alarm.challengeId || 'none',
  };
}

export function getStandByData({ alarms = [], settings = {}, now = new Date() } = {}) {
  const parts = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);
  const next = getNextEnabledAlarm(alarms, now);
  return {
    time: settings.use24Hour ? parts.time : `${parts.time} ${parts.period}`.trim(),
    date: now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }),
    nextAlarm: next ? normalizeAlarm(next.alarm) : null,
    lastUpdated: now.getTime(),
  };
}

export function buildWidgetSnapshot({
  alarms = [],
  settings = {},
  timers = [],
  focusSessions = [],
  activeFocusSession = null,
  focusPreset = null,
  now = new Date(),
} = {}) {
  return {
    version: 1,
    nextAlarm: getNextAlarmWidgetData({ alarms, settings, now }),
    timer: getTimerWidgetData({ timers, now }),
    focus: getFocusWidgetData({
      focusSessions,
      activeSession: activeFocusSession,
      preset: focusPreset,
      now,
    }),
    complication: getNextAlarmComplicationData({ alarms, settings, now }),
    standby: getStandByData({ alarms, settings, now }),
    liveActivities: {
      timer: getTimerLiveActivityData(timers.find((timer) => timer.running) || null, now),
      focus: activeFocusSession ? getFocusLiveActivityData(activeFocusSession) : null,
      alarm: null,
    },
    lastUpdated: now.getTime(),
  };
}

export async function publishWidgetSnapshot(state) {
  const snapshot = buildWidgetSnapshot(state);
  try {
    await setItem(WIDGET_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Widget sync failures must never break alarm handling.
  }
  return snapshot;
}

export async function loadWidgetSnapshot() {
  try {
    const raw = await getItem(WIDGET_SNAPSHOT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function registerWidgets() {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.log('Widget definitions registered:', WIDGET_DEFINITIONS.length);
    console.log('Lock screen complications:', LOCK_SCREEN_COMPLICATIONS.length);
    console.log('Live activities:', LIVE_ACTIVITIES.length);
    console.log('StandBy widgets:', STANDBY_WIDGETS.length);
  }
}

// ============================================
// Platform-Specific Exports
// ============================================

export const ANDROID_WIDGETS = WIDGET_DEFINITIONS.filter((widget) => widget.platform === 'android');
export const IOS_WIDGETS = WIDGET_DEFINITIONS.filter((widget) => widget.platform === 'ios');
export const ALL_WIDGETS = WIDGET_DEFINITIONS;
