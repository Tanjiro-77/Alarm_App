/**
 * Widget Configuration for Expo Widgets
 * This defines the widget definitions and their data providers
 */

import { Widget } from 'expo-widget';

// ============================================
// Widget Definitions
// ============================================

export const WIDGET_DEFINITIONS = [
  // Android Widgets
  {
    name: 'NextAlarmWidgetSmall',
    label: 'Next Alarm (Small)',
    description: 'Shows your next upcoming alarm',
    sizes: ['small', 'medium'],
    minWidth: 1,
    minHeight: 1,
    updateInterval: 30, // minutes
    dataProvider: 'getNextAlarmWidgetData',
    previewImage: './assets/widgets/next-alarm-small.png',
  },
  {
    name: 'TimerWidgetSmall',
    label: 'Timer (Small)',
    description: 'Quick access to timer presets and active timer',
    sizes: ['small', 'medium'],
    minWidth: 1,
    minHeight: 1,
    updateInterval: 1, // minute (for active timer)
    dataProvider: 'getTimerWidgetData',
    previewImage: './assets/widgets/timer-small.png',
  },
  {
    name: 'FocusWidgetMedium',
    label: 'Focus Timer (Medium)',
    description: 'Pomodoro session control and stats',
    sizes: ['medium'],
    minWidth: 2,
    minHeight: 2,
    updateInterval: 1,
    dataProvider: 'getFocusWidgetData',
    previewImage: './assets/widgets/focus-medium.png',
  },
  // iOS Widgets
  {
    name: 'NextAlarmWidgetIOS',
    label: 'Next Alarm',
    description: 'Shows your next upcoming alarm',
    sizes: ['small', 'medium', 'large'],
    kind: 'static',
    updateInterval: 30,
    dataProvider: 'getNextAlarmWidgetData',
    previewImage: './assets/widgets/next-alarm-ios.png',
  },
  {
    name: 'TimerWidgetIOS',
    label: 'Timer',
    description: 'Quick timer access',
    sizes: ['small', 'medium'],
    kind: 'static',
    updateInterval: 1,
    dataProvider: 'getTimerWidgetData',
    previewImage: './assets/widgets/timer-ios.png',
  },
  {
    name: 'FocusWidgetIOS',
    label: 'Focus Timer',
    description: 'Pomodoro session control',
    sizes: ['medium', 'large'],
    kind: 'static',
    updateInterval: 1,
    dataProvider: 'getFocusWidgetData',
    previewImage: './assets/widgets/focus-ios.png',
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
    families: ['circularSmall', 'rectangularSmall', 'inline', 'graphicCorner', 'graphicRectangular', 'graphicBezel'],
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
      endTime: 'number', // timestamp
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
      phase: 'string', // 'work' | 'break' | 'longBreak'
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
// Data Provider Functions (to be implemented in native)
// ============================================

/**
 * Data structure for Next Alarm Widget
 */
export function getNextAlarmWidgetDataSchema() {
  return {
    nextAlarm: {
      id: 'string',
      hour: 'number',
      minute: 'number',
      label: 'string',
      repeatDays: 'number[]',
      enabled: 'boolean',
    },
    timeFormat: 'string', // '12h' | '24h'
    upcomingAlarms: 'array', // next 3 alarms
    lastUpdated: 'number',
  };
}

/**
 * Data structure for Timer Widget
 */
export function getTimerWidgetDataSchema() {
  return {
    activeTimer: {
      id: 'string',
      label: 'string',
      remainingSeconds: 'number',
      totalSeconds: 'number',
      running: 'boolean',
    },
    presets: 'array', // [{ label: string, seconds: number }]
    lastUpdated: 'number',
  };
}

/**
 * Data structure for Focus Widget
 */
export function getFocusWidgetDataSchema() {
  return {
    activeSession: {
      sessionId: 'string',
      phase: 'string', // 'work' | 'break' | 'longBreak'
      timeRemaining: 'number',
      sessionNumber: 'number',
      progress: 'number', // 0-100
    },
    preset: {
      name: 'string',
      work: 'number',
      break: 'number',
      longBreak: 'number',
      sessions: 'number',
    },
    stats: {
      todaySessions: 'number',
      todayTime: 'number', // minutes
      totalSessions: 'number',
    },
    lastUpdated: 'number',
  };
}

/**
 * Data structure for Lock Screen Complication
 */
export function getNextAlarmComplicationDataSchema() {
  return {
    nextAlarm: {
      hour: 'number',
      minute: 'number',
      label: 'string',
    },
    timeFormat: 'string',
  };
}

/**
 * Data structure for Timer Live Activity
 */
export function getTimerLiveActivityDataSchema() {
  return {
    timerId: 'string',
    label: 'string',
    endTime: 'number', // Unix timestamp in ms
    isPaused: 'boolean',
  };
}

/**
 * Data structure for Focus Live Activity
 */
export function getFocusLiveActivityDataSchema() {
  return {
    sessionId: 'string',
    phase: 'string',
    endTime: 'number',
    sessionNumber: 'number',
    totalSessions: 'number',
  };
}

/**
 * Data structure for Alarm Live Activity
 */
export function getAlarmLiveActivityDataSchema() {
  return {
    alarmId: 'string',
    label: 'string',
    challengeType: 'string',
  };
}

/**
 * Data structure for StandBy Mode
 */
export function getStandByDataSchema() {
  return {
    time: 'string', // formatted time
    date: 'string', // formatted date
    nextAlarm: {
      hour: 'number',
      minute: 'number',
      label: 'string',
    },
  };
}

// ============================================
// Widget Registration Helper
// ============================================

export function registerWidgets() {
  // This would be called during app initialization
  // to register all widget definitions with the system
  
  if (__DEV__) {
    console.log('Widget definitions registered:', WIDGET_DEFINITIONS.length);
    console.log('Lock screen complications:', LOCK_SCREEN_COMPLICATIONS.length);
    console.log('Live activities:', LIVE_ACTIVITIES.length);
    console.log('StandBy widgets:', STANDBY_WIDGETS.length);
  }
}

// ============================================
// Platform-Specific Exports
// ============================================

export const ANDROID_WIDGETS = WIDGET_DEFINITIONS.filter(w => !w.kind);
export const IOS_WIDGETS = WIDGET_DEFINITIONS.filter(w => w.kind === 'static');
export const ALL_WIDGETS = WIDGET_DEFINITIONS;