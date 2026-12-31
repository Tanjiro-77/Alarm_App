import { NativeModules, Platform } from 'react-native';
import { getItem, loadAlarms, loadHistory, loadSettings, setItem } from './storage';
import { formatCountdown, formatTimeParts, getNextEnabledAlarm } from '../utils/time';
import { getAnalyticsSummary } from '../utils/wakeAnalytics';

const NativeAlarm = Platform.OS === 'android' ? NativeModules?.MornixAlarmModule || null : null;

export const WIDGET_CONFIG_KEY = '@mornix_widget_config_v1';
export const WIDGET_WEATHER_CACHE_KEY = '@mornix_widget_weather_cache_v1';

export const WIDGET_THEMES = [
  { key: 'obsidian', name: 'Obsidian', start: '#121622', end: '#07090F', border: 'rgba(255,255,255,0.28)' },
  { key: 'aurora', name: 'Aurora', start: '#102044', end: '#070D20', border: 'rgba(120,184,255,0.42)' },
  { key: 'sunset', name: 'Sunset', start: '#331B12', end: '#140A08', border: 'rgba(255,176,116,0.42)' },
  { key: 'emerald', name: 'Emerald', start: '#0E2B22', end: '#061310', border: 'rgba(104,227,181,0.40)' },
  { key: 'midnight', name: 'OLED', start: '#060608', end: '#000000', border: 'rgba(255,255,255,0.18)' },
];

export const WIDGET_ACCENTS = [
  { hex: '#5B9DFF', name: 'Blue' },
  { hex: '#64D2FF', name: 'Cyan' },
  { hex: '#FF9F0A', name: 'Amber' },
  { hex: '#30D158', name: 'Green' },
  { hex: '#BF5AF2', name: 'Purple' },
  { hex: '#FF453A', name: 'Red' },
];

export const WIDGET_QUICK_ACTIONS = [
  { key: 'add_alarm', label: '+ Alarm', url: 'mornix://set-alarm', icon: 'add-circle-outline' },
  { key: 'nap20', label: '20m Nap', url: 'action://nap20', icon: 'bed-outline' },
  { key: 'focus', label: 'Focus', url: 'mornix://focus', icon: 'timer-outline' },
  { key: 'timer', label: 'Timer', url: 'mornix://timer', icon: 'hourglass-outline' },
  { key: 'stats', label: 'Stats', url: 'mornix://stats', icon: 'analytics-outline' },
];

export const WIDGET_CATALOG = [
  {
    key: 'clock',
    title: 'Liquid Clock & Next Alarm',
    size: '4×2',
    desc: 'Live clock, next alarm countdown, weather, streak & instant + Alarm / 20m Nap buttons.',
  },
  {
    key: 'quick',
    title: 'Quick Dock Capsule',
    size: '4×1',
    desc: 'Compact live clock bar with your custom 1-tap action pill.',
  },
  {
    key: 'weather',
    title: 'Weather & Alarm Tile',
    size: '2×2',
    desc: 'Live temperature, condition, city, wake streak & next ring time.',
  },
  {
    key: 'actions',
    title: 'Quick Actions Bar',
    size: '4×1',
    desc: 'Three real home screen shortcuts: Focus, instant 20m Nap & + Alarm.',
  },
  {
    key: 'streak',
    title: 'Wake Streak & Stats',
    size: '2×2',
    desc: 'Track your active streak, on-time percentage & armed alarms at a glance.',
  },
];

export const DEFAULT_WIDGET_CONFIG = {
  bgTheme: 'obsidian',
  accentHex: '#5B9DFF',
  showWeather: true,
  showStreak: true,
  showCountdown: true,
  quickActionKey: 'add_alarm',
};

export async function loadWidgetConfig() {
  try {
    const raw = await getItem(WIDGET_CONFIG_KEY);
    if (!raw) return DEFAULT_WIDGET_CONFIG;
    return { ...DEFAULT_WIDGET_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_WIDGET_CONFIG;
  }
}

export async function saveWidgetConfig(config) {
  const merged = { ...DEFAULT_WIDGET_CONFIG, ...(config || {}) };
  await setItem(WIDGET_CONFIG_KEY, JSON.stringify(merged));
  return merged;
}

export async function saveWidgetWeatherCache(weather) {
  if (!weather || typeof weather.temperature !== 'number') return;
  const payload = {
    temp: `${Math.round(weather.temperature)}°`,
    condition: String(weather.description || '').trim(),
    city: String(weather.city || '').trim(),
    sunrise: weather.sunrise || null,
    sunset: weather.sunset || null,
    updatedAt: Date.now(),
  };
  await setItem(WIDGET_WEATHER_CACHE_KEY, JSON.stringify(payload));
}

export async function loadWidgetWeatherCache() {
  try {
    const raw = await getItem(WIDGET_WEATHER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function hasNativeWidgetBridge() {
  return Boolean(NativeAlarm && typeof NativeAlarm.syncWidgetConfig === 'function');
}

export async function pinHomeWidget(widgetKey) {
  if (Platform.OS !== 'android' || typeof NativeAlarm?.pinWidget !== 'function') {
    return false;
  }
  try {
    return Boolean(await NativeAlarm.pinWidget(String(widgetKey)));
  } catch {
    return false;
  }
}

export async function getPlacedWidgetCounts() {
  if (Platform.OS !== 'android' || typeof NativeAlarm?.getInstalledWidgetCounts !== 'function') {
    return {};
  }
  try {
    const res = await NativeAlarm.getInstalledWidgetCounts();
    return res && typeof res === 'object' ? res : {};
  } catch {
    return {};
  }
}

export async function consumePendingNativeNap() {
  if (Platform.OS !== 'android' || typeof NativeAlarm?.consumePendingNativeNap !== 'function') {
    return 0;
  }
  try {
    const ts = Number(await NativeAlarm.consumePendingNativeNap());
    return Number.isFinite(ts) && ts > Date.now() ? ts : 0;
  } catch {
    return 0;
  }
}

/**
 * Builds and pushes the full live snapshot + user customization straight to
 * all 5 Android home-screen widgets.
 *
 * @param {object} [opts]
 * @param {Array<any>} [opts.alarms]
 * @param {Array<any>} [opts.history]
 * @param {Record<string, any>} [opts.settings]
 * @param {Record<string, any> | null} [opts.configOverride]
 * @param {Record<string, any> | null} [opts.weatherOverride]
 */
export async function syncWidgetsLive({
  alarms = undefined,
  history = undefined,
  settings = undefined,
  configOverride = null,
  weatherOverride = null,
} = {}) {
  const [resolvedAlarms, resolvedHistory, resolvedSettings, cfg, weather] = await Promise.all([
    Array.isArray(alarms) ? alarms : loadAlarms(),
    Array.isArray(history) ? history : loadHistory(),
    settings && typeof settings === 'object' ? settings : loadSettings(),
    configOverride ? configOverride : loadWidgetConfig(),
    weatherOverride ? weatherOverride : loadWidgetWeatherCache(),
  ]);
  const nextInfo = getNextEnabledAlarm(Array.isArray(resolvedAlarms) ? resolvedAlarms : []);
  const activeCount = (Array.isArray(resolvedAlarms) ? resolvedAlarms : []).filter((a) => a.enabled).length;
  const quickAction =
    WIDGET_QUICK_ACTIONS.find((a) => a.key === cfg.quickActionKey) || WIDGET_QUICK_ACTIONS[0];

  let nextAlarmTime = '';
  let nextAlarmLabel = '';
  let nextAlarmSub = '';
  if (nextInfo) {
    const parts = formatTimeParts(
      nextInfo.alarm.hour,
      nextInfo.alarm.minute,
      Boolean(resolvedSettings?.use24Hour)
    );
    nextAlarmTime = `${parts.time}${parts.period ? ` ${parts.period}` : ''}`;
    const name = nextInfo.alarm.label?.trim() || 'Alarm';
    nextAlarmLabel = `${nextAlarmTime} · ${name}`;
    nextAlarmSub = `${nextAlarmTime} · ${formatCountdown(nextInfo.nextDate)}`;
  }

  let streakLabel = '0d streak';
  let onTimeRate = '—';
  try {
    const summary = getAnalyticsSummary(Array.isArray(resolvedHistory) ? resolvedHistory : [], {
      range: 'week',
    });
    const st = Number(summary?.stats?.currentStreak) || 0;
    const rate = summary?.stats?.onTimeRate;
    streakLabel = `${st}d streak`;
    onTimeRate =
      Array.isArray(resolvedHistory) && resolvedHistory.length > 0 && Number.isFinite(rate)
        ? `${Math.round(rate)}%`
        : '—';
  } catch {
    // ignore
  }

  const payload = {
    bg_theme: cfg.bgTheme || 'obsidian',
    accent_hex: cfg.accentHex || '#5B9DFF',
    show_weather: Boolean(cfg.showWeather),
    show_streak: Boolean(cfg.showStreak),
    show_countdown: Boolean(cfg.showCountdown),
    quick_action_label: quickAction.label,
    quick_action_url: quickAction.url,
    active_count: activeCount,
    next_alarm_time: nextAlarmTime,
    next_alarm_label: nextAlarmLabel,
    next_alarm_sub: nextAlarmSub,
    weather_temp: weather?.temp || '',
    weather_condition: weather?.condition || '',
    weather_city: weather?.city || '',
    streak_label: streakLabel,
    on_time_rate: onTimeRate,
  };

  if (typeof NativeAlarm?.syncWidgetConfig === 'function') {
    try {
      NativeAlarm.syncWidgetConfig(JSON.stringify(payload));
      return { synced: true, payload };
    } catch {
      // fall through
    }
  } else if (typeof NativeAlarm?.syncWidgetRichSnapshot === 'function') {
    try {
      NativeAlarm.syncWidgetRichSnapshot(
        nextAlarmLabel,
        payload.weather_temp,
        payload.weather_condition,
        payload.streak_label
      );
      return { synced: true, payload };
    } catch {
      // fall through
    }
  }
  return { synced: false, payload };
}
