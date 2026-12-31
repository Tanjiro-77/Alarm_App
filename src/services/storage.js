import { DEFAULT_WORLD_CITY_IDS } from '../constants/worldCities';

let AsyncStorage = null;
try {
  const asyncStorageModule = require('@react-native-async-storage/async-storage');
  AsyncStorage = asyncStorageModule.default || asyncStorageModule;
} catch {
  AsyncStorage = null;
}

const MEMORY_STORE = {};

export async function getItem(key) {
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

export async function setItem(key, value) {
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
  ALARMS: '@mornix_alarms_v3',
  SETTINGS: '@mornix_settings_v3',
  HISTORY: '@mornix_history_v3',
  WORLD_CITIES: '@mornix_world_cities_v3',
  TIMERS: '@mornix_timers_v3',
};

export function generateId(prefix = 'alm') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_ALARMS = [];

export const DEFAULT_MORNING_ROUTINE = [
  { id: 'water', title: 'Drink Water', seconds: 120, icon: 'water-outline', color: '#32ADE6' },
  { id: 'wash', title: 'Wash Face & Brush', seconds: 180, icon: 'sparkles-outline', color: '#64D2FF' },
  { id: 'stretch', title: 'Light Stretch', seconds: 300, icon: 'body-outline', color: '#30D158' },
  { id: 'plan', title: 'Plan Top 3 Tasks', seconds: 120, icon: 'checkbox-outline', color: '#FF9F0A' },
];

export const DEFAULT_SETTINGS = {
  themeId: 'obsidian',
  autoTheme: false,
  autoSunTheme: false,
  morningBriefingEnabled: true,
  morningRoutineAutoStart: false,
  morningRoutineSteps: DEFAULT_MORNING_ROUTINE,
  volumeButtonAction: 'snooze',
  flipToSnoozeGlobal: true,
  smartSnoozeShrink: true,
  multiStageAudio: false,
  wakeUpCheckGlobal: false,
  wakeUpCheckDelayMins: 5,
  bypassDnd: true,
  autoDimBedside: true,
  holidayDates: [],
  mixerVolumes: {
    sleep_rain: 0.55,
    brown_noise: 0.3,
    wind_chimes: 0,
    fireplace: 0,
  },
  language: 'en',
  use24Hour: false,
  defaultSnooze: 3,
  snoozeOnStop: true,
  defaultSound: 'morning_clock',
  defaultCrescendo: true,
  hapticsEnabled: true,
  bedtimeReminderEnabled: false,
  bedtimeHour: 22,
  bedtimeMinute: 45,
  wakeTargetHour: 6,
  wakeTargetMinute: 45,
  sleepGoalHours: 8,
  analyticsEnabled: false,
  // Selected alarm profile (object with id/days) used to filter the alarm list.
  activeProfile: null,
  // Bedtime routine steps + optional daily reminder notification.
  bedtimeRoutine: null,
};

export const DEFAULT_TIMERS = [];

export async function loadAlarms() {
  const raw = await getItem(KEYS.ALARMS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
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
    return Array.isArray(parsed) ? parsed : DEFAULT_WORLD_CITY_IDS;
  } catch {
    return DEFAULT_WORLD_CITY_IDS;
  }
}

export async function saveWorldCityIds(ids) {
  await setItem(KEYS.WORLD_CITIES, JSON.stringify(ids));
}

export async function loadTimers() {
  const raw = await getItem(KEYS.TIMERS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveTimers(timers) {
  await setItem(KEYS.TIMERS, JSON.stringify(timers));
}
