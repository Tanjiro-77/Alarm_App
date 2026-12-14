import { DEFAULT_WORLD_CITY_IDS } from '../constants/worldCities';

let AsyncStorage = null;
try {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch {
  AsyncStorage = null;
}

const MEMORY_STORE = {};

async function getItem(key) {
  try {
    if (AsyncStorage) {
      return await AsyncStorage.getItem(key);
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // fallback to memory
  }
  return MEMORY_STORE[key] ?? null;
}

async function setItem(key, value) {
  MEMORY_STORE[key] = value;
  try {
    if (AsyncStorage) {
      await AsyncStorage.setItem(key, value);
      return;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // memory fallback already updated
  }
}

const KEYS = {
  ALARMS: '@bydrop_alarms_v2',
  SETTINGS: '@bydrop_settings_v2',
  HISTORY: '@bydrop_history_v2',
  WORLD_CITIES: '@bydrop_world_cities_v2',
  TIMERS: '@bydrop_timers_v2',
};

export function generateId(prefix = 'alm') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_ALARMS = [
  {
    id: 'alm_morning_daily',
    hour: 7,
    minute: 0,
    label: 'Daily Start • Rise & Shine',
    category: 'Schedule',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5],
    skipNext: false,
    soundId: 'morning_clock',
    volume: 0.9,
    crescendo: true,
    vibrate: true,
    vibrationPattern: 'pulse',
    sunriseGlow: true,
    snoozeMinutes: 5,
    maxSnoozes: 3,
    flipToSnooze: true,
    challenge: { type: 'random', difficulty: 'medium' },
    createdAt: 1700000001000,
  },
  {
    id: 'alm_standup_meet',
    hour: 16,
    minute: 32,
    label: 'Evening Deep Work Sync',
    category: 'Meetings',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5],
    skipNext: false,
    soundId: 'radar',
    volume: 0.85,
    crescendo: false,
    vibrate: true,
    vibrationPattern: 'heartbeat',
    sunriseGlow: false,
    snoozeMinutes: 5,
    maxSnoozes: 2,
    flipToSnooze: false,
    challenge: { type: 'random', difficulty: 'medium' },
    createdAt: 1700000002000,
  },
  {
    id: 'alm_run_early',
    hour: 6,
    minute: 30,
    label: 'Morning Run & Cold Shower',
    category: 'Fitness',
    enabled: false,
    repeatDays: [0, 6],
    skipNext: false,
    soundId: 'cyber',
    volume: 1.0,
    crescendo: true,
    vibrate: true,
    vibrationPattern: 'intense',
    sunriseGlow: true,
    snoozeMinutes: 5,
    maxSnoozes: 1,
    flipToSnooze: false,
    challenge: { type: 'shake30', difficulty: 'medium' },
    createdAt: 1700000003000,
  },
  {
    id: 'alm_lunch_break',
    hour: 13,
    minute: 20,
    label: 'Lunch & Hydration Break',
    category: 'Schedule',
    enabled: true,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    skipNext: false,
    soundId: 'zen',
    volume: 0.75,
    crescendo: true,
    vibrate: true,
    vibrationPattern: 'pulse',
    sunriseGlow: false,
    snoozeMinutes: 10,
    maxSnoozes: 3,
    flipToSnooze: true,
    challenge: { type: 'reflex30', difficulty: 'easy' },
    createdAt: 1700000004000,
  },
];

export const DEFAULT_SETTINGS = {
  themeId: 'obsidian',
  use24Hour: false,
  defaultSnooze: 5,
  defaultSound: 'morning_clock',
  defaultCrescendo: true,
  hapticsEnabled: true,
  bedtimeReminderEnabled: false,
  bedtimeHour: 22,
  bedtimeMinute: 45,
  wakeTargetHour: 6,
  wakeTargetMinute: 45,
  sleepGoalHours: 8,
};

export const DEFAULT_TIMERS = [
  {
    id: 'tmr_pomodoro',
    label: 'Deep Focus (Pomodoro)',
    totalSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    running: false,
    endAt: null,
  },
  {
    id: 'tmr_tea',
    label: 'Tea Steep',
    totalSeconds: 3 * 60,
    remainingSeconds: 3 * 60,
    running: false,
    endAt: null,
  },
];

export async function loadAlarms() {
  const raw = await getItem(KEYS.ALARMS);
  if (!raw) {
    await setItem(KEYS.ALARMS, JSON.stringify(DEFAULT_ALARMS));
    return DEFAULT_ALARMS;
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_ALARMS;
  } catch {
    return DEFAULT_ALARMS;
  }
}

export async function saveAlarms(alarms) {
  await setItem(KEYS.ALARMS, JSON.stringify(alarms));
}

export async function loadSettings() {
  const raw = await getItem(KEYS.SETTINGS);
  if (!raw) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings) {
  await setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export async function loadHistory() {
  const raw = await getItem(KEYS.HISTORY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveHistory(history) {
  await setItem(KEYS.HISTORY, JSON.stringify(history.slice(0, 50)));
}

export async function loadWorldCityIds() {
  const raw = await getItem(KEYS.WORLD_CITIES);
  if (!raw) return DEFAULT_WORLD_CITY_IDS;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_WORLD_CITY_IDS;
  } catch {
    return DEFAULT_WORLD_CITY_IDS;
  }
}

export async function saveWorldCityIds(ids) {
  await setItem(KEYS.WORLD_CITIES, JSON.stringify(ids));
}

export async function loadTimers() {
  const raw = await getItem(KEYS.TIMERS);
  if (!raw) return DEFAULT_TIMERS;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_TIMERS;
  } catch {
    return DEFAULT_TIMERS;
  }
}

export async function saveTimers(timers) {
  await setItem(KEYS.TIMERS, JSON.stringify(timers));
}
