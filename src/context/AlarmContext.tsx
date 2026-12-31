import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { THEMES, Theme } from '../constants/themes';
import {
  generateId,
  getItem,
  loadAlarms,
  loadHistory,
  loadSettings,
  loadTimers,
  loadWorldCityIds,
  saveAlarms,
  saveHistory,
  saveSettings,
  saveTimers,
  saveWorldCityIds,
  setItem,
  DEFAULT_ALARMS,
  DEFAULT_SETTINGS,
  DEFAULT_TIMERS,
} from '../services/storage';
import {
  cancelAlarmBackupNotifications,
  cancelAlarmNotifications,
  cancelNativeAlarm,
  cancelNativeWakeUpCheck,
  cancelSnoozeNotifications,
  cancelTimerNotification,
  cancelWakeUpCheckNotifications,
  clearLastNotificationResponseSafely,
  consumeNativeNeedsResync,
  dismissPresentedAlarmNotifications,
  initializeAlarmScheduler,
  requestAlarmPermissions,
  scheduleNativeWakeUpCheck,
  scheduleSnoozeNotification,
  scheduleTimerNotification,
  scheduleWakeUpCheckNotification,
  setNativeVolumeButtonAction,
  stopNativeAlarm,
  syncAllAlarms,
  syncBedtimeReminder,
  syncRoutineReminder,
} from '../services/alarmScheduler';
import { maybeRequestStoreReview } from '../services/reviewAndShare';
import { audioEngine } from '../services/audioEngine';
import { DEFAULT_WORLD_CITY_IDS } from '../constants/worldCities';
import { applySmartAlarmTime, getUpcomingOccurrences, setGlobalHolidayDates } from '../utils/time';
import { initTelemetry, setTelemetryEnabled, trackEvent } from '../services/telemetry';
import { consumePendingNativeNap, syncWidgetsLive } from '../services/widgetSync';

let Notifications: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications');
} catch {
  Notifications = null;
}

// Type definitions
export type Alarm = typeof DEFAULT_ALARMS[0];
export type Settings = typeof DEFAULT_SETTINGS;
export type HistoryItem = {
  id: string;
  alarmId: string;
  label?: string;
  dismissedAt: number;
  snoozeCount: number;
  onTime: boolean;
  mood?: 'fresh' | 'okay' | 'tired' | null;
  // Legacy fields kept for data saved by older app versions.
  timestamp?: number;
  action?: 'dismissed' | 'snoozed' | 'stopped';
};
export type WorldCityId = string;
export type Timer = typeof DEFAULT_TIMERS[0];

interface AlarmContextValue {
  ready: boolean;
  alarms: Alarm[];
  settings: Settings;
  history: HistoryItem[];
  worldCityIds: WorldCityId[];
  timers: Timer[];
  activeRingingAlarm: Alarm | null;
  activeSnooze: { alarm: Alarm; targetAt: number } | null;
  snoozeTracker: Record<string, number>;
  theme: Theme;
  haptic: (type?: 'tick' | 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error') => void;
  addAlarm: (alarm: Omit<Alarm, 'id'>) => Promise<Alarm>;
  updateAlarm: (id: string, updates: Partial<Alarm>) => Promise<void>;
  toggleAlarm: (id: string) => Promise<void>;
  toggleSkipNext: (id: string) => Promise<void>;
  duplicateAlarm: (id: string) => Promise<void>;
  deleteAlarm: (id: string) => Promise<void>;
  createQuickNap: (minutes: number) => Promise<void | Alarm>;
  triggerRinging: (alarmOrId: Alarm | string) => void;
  dismissActiveAlarm: (alarm: Alarm, mood?: 'fresh' | 'okay' | 'tired' | null) => Promise<void>;
  snoozeActiveAlarm: (alarm: Alarm, minutes: number) => Promise<void>;
  cancelSnooze: () => Promise<void>;
  updateSettings: (updates: Partial<Settings>) => Promise<void>;
  toggleWorldCity: (cityId: string) => Promise<void>;
  addTimer: (label: string, totalSeconds: number) => Promise<void>;
  toggleTimer: (id: string) => Promise<void>;
  resetTimer: (id: string) => Promise<void>;
  addMinuteToTimer: (id: string, minutes?: number) => Promise<void>;
  deleteTimer: (id: string) => Promise<void>;
  reloadFromStorage: () => Promise<void>;
  setAllAlarmsEnabled: (enabled: boolean) => Promise<void>;
  clearHistory: () => Promise<void>;
  resetAllData: () => Promise<void>;
}

const SNOOZE_TRACKER_KEY = '@mornix_snooze_tracker_v1';

const AlarmContext = createContext<AlarmContextValue | null>(null);
const ClockContext = createContext<Date>(new Date());
const MinuteClockContext = createContext<Date>(new Date());

// Track alarms that have been triggered by notification in the current minute to avoid duplicate foreground triggering
const triggeredByNotificationRef = { current: new Set() };

interface AlarmProviderProps {
  children: React.ReactNode;
}

// Isolated 1-second clock provider so ticking never re-renders AlarmProvider.
const ClockProvider = React.memo(function ClockProvider({
  appForeground,
  children,
}: {
  appForeground: boolean;
  children: React.ReactNode;
}) {
  const [clockNow, setClockNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!appForeground) return;
    setClockNow(new Date());
    const id = setInterval(() => {
      setClockNow(new Date());
    }, 1000);
    return () => clearInterval(id);
  }, [appForeground]);

  const minuteBucket = Math.floor(clockNow.getTime() / 60000);
  const minuteNow = useMemo(() => new Date(minuteBucket * 60000), [minuteBucket]);

  return (
    <MinuteClockContext.Provider value={minuteNow}>
      <ClockContext.Provider value={clockNow}>{children}</ClockContext.Provider>
    </MinuteClockContext.Provider>
  );
});

export function AlarmProvider({ children }: AlarmProviderProps) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [alarms, setAlarms] = useState<Alarm[]>(DEFAULT_ALARMS);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [worldCityIds, setWorldCityIds] = useState<WorldCityId[]>(DEFAULT_WORLD_CITY_IDS);
  const [timers, setTimers] = useState<Timer[]>(DEFAULT_TIMERS);
  const [activeRingingAlarm, setActiveRingingAlarm] = useState<Alarm | null>(null);
  const [activeSnooze, setActiveSnooze] = useState<{ alarm: Alarm; targetAt: number } | null>(null);
  const [snoozeTracker, setSnoozeTracker] = useState<Record<string, number>>({});
  const [appForeground, setAppForeground] = useState(true);

  const lastFiredMinuteRef = useRef('');
  const activeRingingRef = useRef<Alarm | null>(null);
  activeRingingRef.current = activeRingingAlarm;
  const activeSnoozeRef = useRef<{ alarm: Alarm; targetAt: number } | null>(null);
  activeSnoozeRef.current = activeSnooze;
  const alarmsRef = useRef<Alarm[]>(alarms);
  alarmsRef.current = alarms;
  const settingsRef = useRef<Settings>(settings);
  settingsRef.current = settings;
  const historyRef = useRef<HistoryItem[]>(history);
  historyRef.current = history;
  const snoozeTrackerRef = useRef<Record<string, number>>(snoozeTracker);
  snoozeTrackerRef.current = snoozeTracker;
  const timersRef = useRef<Timer[]>(timers);
  timersRef.current = timers;
  const worldCityIdsRef = useRef<WorldCityId[]>(worldCityIds);
  worldCityIdsRef.current = worldCityIds;
  const dismissActiveAlarmRef = useRef<((alarm: Alarm) => Promise<void>) | null>(null);

  const updateSnoozeTracker = useCallback((updater: (prev: Record<string, number>) => Record<string, number>) => {
    setSnoozeTracker((prev) => {
      const next = updater(prev);
      snoozeTrackerRef.current = next;
      setItem(SNOOZE_TRACKER_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const expireSkippedOneTimeAlarms = useCallback(async (list: Alarm[]) => {
    const current = new Date();
    let changed = false;
    const next = list.map((a) => {
      if (!a.enabled || !a.skipNext) return a;
      if (Array.isArray(a.repeatDays) && a.repeatDays.length > 0) return a;
      // If a one-time skipped alarm's time has already passed today (within last 12h),
      // consume skipNext and disable it so it does not stay stuck enabled forever.
      const candidate = new Date(current);
      candidate.setHours(a.hour, a.minute, 0, 0);
      if (candidate.getTime() <= current.getTime() && current.getTime() - candidate.getTime() <= 12 * 3600 * 1000) {
        changed = true;
        return { ...a, enabled: false, skipNext: false };
      }
      return a;
    });
    if (changed) {
      await saveAlarms(next);
    }
    return next;
  }, []);

  const systemScheme = useColorScheme();
  const [sunDarkOverride, setSunDarkOverride] = useState<boolean | null>(null);
  useEffect(() => {
    if (!settings.autoSunTheme) {
      setSunDarkOverride(null);
      return;
    }
    let active = true;
    const evaluate = async () => {
      try {
        const raw = await getItem('@mornix_widget_weather_cache_v1');
        const parsed = raw ? JSON.parse(raw) : null;
        const nowMs = Date.now();
        if (parsed?.sunrise && parsed?.sunset && parsed.sunset > parsed.sunrise) {
          if (active) setSunDarkOverride(nowMs < parsed.sunrise || nowMs >= parsed.sunset);
          return;
        }
      } catch {
        // Fallback to local clock twilight window
      }
      const h = new Date().getHours();
      if (active) setSunDarkOverride(h < 6 || h >= 18);
    };
    evaluate();
    const id = setInterval(evaluate, 5 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [settings.autoSunTheme]);

  const theme = useMemo(() => {
    if (settings.autoSunTheme && sunDarkOverride !== null) {
      return sunDarkOverride ? THEMES.obsidian : THEMES.daylight;
    }
    if (settings.autoTheme) {
      return systemScheme === 'light' ? THEMES.daylight : THEMES.obsidian;
    }
    return (THEMES as Record<string, Theme>)[settings.themeId] || THEMES.obsidian;
  }, [settings.autoSunTheme, settings.autoTheme, settings.themeId, sunDarkOverride, systemScheme]);

  const haptic = useCallback(
    (type = 'light') => {
      audioEngine.triggerHaptic(type, settings.hapticsEnabled !== false);
    },
    [settings.hapticsEnabled]
  );

  // Track app foreground state and defer notification re-sync so resume stays instant.
  useEffect(() => {
    let resumeSyncTimer: ReturnType<typeof setTimeout> | null = null;
    const sub = AppState.addEventListener('change', (state) => {
      const isActive = state === 'active';
      setAppForeground(isActive);
      if (isActive) {
        triggeredByNotificationRef.current.clear();
        if (resumeSyncTimer) clearTimeout(resumeSyncTimer);
        resumeSyncTimer = setTimeout(async () => {
          syncAllAlarms(alarmsRef.current);
          const pendingNapAt = await consumePendingNativeNap();
          if (pendingNapAt > Date.now()) {
            const d = new Date(pendingNapAt);
            const napAlarm = {
              id: generateId('nap'),
              hour: d.getHours(),
              minute: d.getMinutes(),
              label: '20m Power Nap',
              category: 'Nap',
              enabled: true,
              repeatDays: [],
              skipNext: false,
              soundId: settingsRef.current.defaultSound || 'morning_clock',
              volume: 0.9,
              crescendo: true,
              vibrate: true,
              sunriseGlow: true,
              snoozeMinutes: 3,
              snoozeOnStop: true,
              challengeId: 'none',
            };
            const merged = [napAlarm, ...alarmsRef.current];
            alarmsRef.current = merged;
            setAlarms(merged);
            await saveAlarms(merged);
          }
          syncWidgetsLive({
            alarms: alarmsRef.current,
            history: historyRef.current,
            settings: settingsRef.current,
          });
        }, 250);
      }
    });
    return () => {
      if (resumeSyncTimer) clearTimeout(resumeSyncTimer);
      sub.remove();
    };
  }, []);

  const reloadFromStorage = useCallback(async () => {
    const [loadedAlarms, loadedSettings, loadedHistory, loadedCities, loadedTimers, rawTracker] =
      await Promise.all([
        loadAlarms(),
        loadSettings(),
        loadHistory(),
        loadWorldCityIds(),
        loadTimers(),
        getItem(SNOOZE_TRACKER_KEY),
      ]);

    const cleanedAlarms = await expireSkippedOneTimeAlarms(loadedAlarms);
    setAlarms(cleanedAlarms);
    alarmsRef.current = cleanedAlarms;
    setSettings(loadedSettings);
    settingsRef.current = loadedSettings;
    setHistory(loadedHistory);
    historyRef.current = loadedHistory;
    setWorldCityIds(loadedCities);
    worldCityIdsRef.current = loadedCities;
    setTimers(loadedTimers);
    timersRef.current = loadedTimers;

    initTelemetry({ analyticsEnabled: Boolean(loadedSettings.analyticsEnabled) });
    setGlobalHolidayDates(loadedSettings.holidayDates || []);

    if (rawTracker) {
      try {
        const parsed = JSON.parse(rawTracker);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          setSnoozeTracker(parsed);
          snoozeTrackerRef.current = parsed;
        }
      } catch {
        // ignore malformed tracker
      }
    }

    await initializeAlarmScheduler();
    await requestAlarmPermissions();
    await consumeNativeNeedsResync();
    setNativeVolumeButtonAction(loadedSettings.volumeButtonAction || 'snooze');
    await syncAllAlarms(cleanedAlarms);
    syncWidgetsLive({
      alarms: cleanedAlarms,
      history: loadedHistory,
      settings: loadedSettings,
    });
    await syncBedtimeReminder(
      loadedSettings.bedtimeReminderEnabled,
      loadedSettings.bedtimeHour,
      loadedSettings.bedtimeMinute
    );
    const routine = loadedSettings.bedtimeRoutine;
    const t = routine?.reminderTime || { hour: 21, minute: 30 };
    await syncRoutineReminder(Boolean(routine?.reminderEnabled), t.hour, t.minute);
  }, [expireSkippedOneTimeAlarms]);

  // Initial load from AsyncStorage + scheduler setup
  useEffect(() => {
    let mounted = true;
    (async () => {
      await reloadFromStorage();
      if (mounted) setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, [reloadFromStorage]);

  const triggerRinging = useCallback(
    (alarmOrId: Alarm | string) => {
      const resolveAndOpen = (target: Alarm) => {
        if (!target) return;
        // Stop overlapping follow-up notification chimes once the in-app screen takes over.
        if (target.id) {
          cancelAlarmBackupNotifications(target.id);
        }
        const alreadyRinging = activeRingingRef.current?.id === target.id;
        setActiveRingingAlarm(target);
        if (!alreadyRinging) {
          router.push('/alarm-ringing');
        }
      };

      if (typeof alarmOrId !== 'string') {
        resolveAndOpen(alarmOrId);
        return;
      }

      const found = alarmsRef.current.find((a) => a.id === alarmOrId);
      if (found) {
        resolveAndOpen(found);
        return;
      }

      // Cold-launch race: alarms may not have finished loading into memory yet.
      loadAlarms().then((stored) => {
        const match = stored.find((a) => a.id === alarmOrId);
        resolveAndOpen(
          match || {
            id: alarmOrId,
            hour: new Date().getHours(),
            minute: new Date().getMinutes(),
            label: 'Mornix',
            soundId: settingsRef.current.defaultSound || 'morning_clock',
            volume: 0.9,
            crescendo: true,
            vibrate: true,
            vibrationPattern: 'pulse',
            sunriseGlow: true,
            snoozeMinutes: settingsRef.current.defaultSnooze || 3,
            snoozeOnStop: true,
            maxSnoozes: 5,
            flipToSnooze: true,
            challengeId: 'none',
            challengeDifficulty: null,
            smartAlarm: null,
          }
        );
      });
    },
    [router]
  );

  // Foreground exact-minute alarm trigger + snooze + running timer ticking
  // (decoupled from UI clock state so idle ticks cause zero React re-renders).
  useEffect(() => {
    const interval = setInterval(() => {
      const current = new Date();

      // Check pending 3-minute snooze completion while foregrounded
      if (!activeRingingRef.current && activeSnoozeRef.current) {
        if (current.getTime() >= activeSnoozeRef.current.targetAt) {
          const snoozedAlarm = activeSnoozeRef.current.alarm;
          setActiveSnooze(null);
          triggerRinging(snoozedAlarm);
        }
      }

      // Foreground alarm match check (once per minute key)
      // Only run if app is in foreground and no alarm is currently ringing
      if (appForeground && !activeRingingRef.current) {
        const minuteKey = `${current.getFullYear()}-${current.getMonth()}-${current.getDate()}-${current.getHours()}:${current.getMinutes()}`;
        if (lastFiredMinuteRef.current !== minuteKey) {
          // Match against the alarm's effective ring time (Smart Alarm rings at a
          // stable earlier moment inside its wake window). skipNext is handled
          // below, so occurrences are computed as if it were not set.
          const windowStart = new Date(current.getTime() - 60 * 1000);
          const matched = alarmsRef.current.find((a) => {
            if (!a.enabled) return false;
            const occurrences = getUpcomingOccurrences({ ...a, skipNext: false }, 2, windowStart);
            return occurrences.some((occ) => {
              const effective = applySmartAlarmTime(a, occ);
              return (
                effective.getFullYear() === current.getFullYear() &&
                effective.getMonth() === current.getMonth() &&
                effective.getDate() === current.getDate() &&
                effective.getHours() === current.getHours() &&
                effective.getMinutes() === current.getMinutes()
              );
            });
          });

          if (matched) {
            // Check if this alarm was already triggered by a notification in this minute
            const notificationKey = `${matched.id}-${minuteKey}`;
            if (!triggeredByNotificationRef.current.has(notificationKey)) {
              lastFiredMinuteRef.current = minuteKey;
              if (matched.skipNext) {
                // Consume skipNext without ringing
                const nextAlarms = alarmsRef.current.map((item) => {
                  if (item.id === matched.id) {
                    const updated = { ...item, skipNext: false };
                    // For one-time alarms, disable after skipNext is consumed
                    if (!updated.repeatDays || updated.repeatDays.length === 0) {
                      updated.enabled = false;
                    }
                    return updated;
                  }
                  return item;
                });
                setAlarms(nextAlarms);
                saveAlarms(nextAlarms);
                syncAllAlarms(nextAlarms);
              } else {
                triggerRinging(matched);
              }
            } else {
              // Alarm was already triggered by notification, just mark the minute as processed
              lastFiredMinuteRef.current = minuteKey;
              // Clean up the set for this alarm
              triggeredByNotificationRef.current.delete(notificationKey);
            }
          }
        }
      }

      // Update running timers (skip state cycle completely when idle)
      if (timersRef.current.some((t) => t.running)) {
        setTimers((prev) => {
          let changed = false;
          let completedAny = false;
          const next = prev.map((t) => {
            if (!t.running || !t.endAt) return t;
            const rem = Math.max(0, Math.ceil((t.endAt - current.getTime()) / 1000));
            if (rem !== t.remainingSeconds) changed = true;
            if (rem <= 0) {
              changed = true;
              completedAny = true;
              // Timer completed - mark as completed, stop running
              // Only play sound if app is in background (TimerTabScreen handles foreground)
              if (!appForeground) {
                audioEngine.startAlarmSound({
                  soundId: settingsRef.current.defaultSound || 'morning_clock',
                  volume: 0.85,
                  crescendo: false,
                  vibrate: true,
                  vibrationPattern: 'pulse',
                  loop: true,
                });
              }
              return { ...t, remainingSeconds: 0, running: false, endAt: null, completed: true };
            }
            return { ...t, remainingSeconds: rem };
          });
          if (completedAny) {
            saveTimers(next);
          }
          return changed ? next : prev;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [triggerRinging, appForeground]);

  // Notification listeners for foreground, background tap, and cold launch from closed app
  const handledResponseIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (Platform.OS === 'web' || !Notifications) return;

    const handleNotificationResponse = async (response: any) => {
      if (!response) return;
      const responseId = response.notification?.request?.identifier;
      const actionId = response.actionIdentifier;
      const dedupKey = `${responseId || ''}:${actionId || ''}`;
      if (responseId && handledResponseIdsRef.current.has(dedupKey)) return;
      if (responseId) handledResponseIdsRef.current.add(dedupKey);
      // Clear cached last response so remounts / foregrounding never replay the same tap.
      await clearLastNotificationResponseSafely();

      const data = response.notification?.request?.content?.data || {};
      if (!data.alarmId) return;

      if (actionId === 'SNOOZE') {
        await cancelAlarmBackupNotifications(data.alarmId);
        await dismissPresentedAlarmNotifications(data.alarmId);
        const mins = Number(data.snoozeMinutes) || settingsRef.current.defaultSnooze || 3;
        await scheduleSnoozeNotification(
          {
            id: data.alarmId,
            label: data.label || 'Alarm',
            soundId: data.soundId || settingsRef.current.defaultSound || 'morning_clock',
            snoozeMinutes: mins,
          },
          mins
        );
        return;
      }

      if (actionId === 'DISMISS') {
        const storedAlarms = alarmsRef.current.length ? alarmsRef.current : await loadAlarms();
        const match = storedAlarms.find((a) => a.id === data.alarmId);
        // Never allow bypassing a wake-up challenge or combo directly from the notification shade.
        const hasMission =
          Boolean(match?.challengeId && match.challengeId !== 'none') ||
          (Array.isArray(match?.comboMissions) && match.comboMissions.length > 0);
        if (hasMission) {
          triggerRinging(match);
          return;
        }
        await dismissActiveAlarmRef.current?.(
          match || ({
            id: data.alarmId,
            label: data.label || 'Alarm',
            repeatDays: [],
          } as Alarm)
        );
        return;
      }

      // Default tap: open ringing screen (backups are cancelled immediately by triggerRinging).
      if (data.kind === 'alarm' || data.kind === 'snooze' || data.kind === 'test-alarm') {
        triggerRinging(data.alarmId);
      }
    };

    const subReceive = Notifications.addNotificationReceivedListener?.((notification: any) => {
      const data = notification?.request?.content?.data || {};
      if (
        (data.kind === 'alarm' || data.kind === 'snooze' || data.kind === 'test-alarm') &&
        data.alarmId &&
        !activeRingingRef.current
      ) {
        // Mark this alarm as triggered by notification to avoid duplicate foreground triggering
        const now = new Date();
        const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}:${now.getMinutes()}`;
        triggeredByNotificationRef.current.add(`${data.alarmId}-${minuteKey}`);
        triggerRinging(data.alarmId);
      }
    });

    const subResponse = Notifications.addNotificationResponseReceivedListener?.(
      handleNotificationResponse
    );

    // Check if app was cold-launched by tapping an alarm notification while killed
    Notifications.getLastNotificationResponseAsync?.().then((resp: any) => {
      if (resp) handleNotificationResponse(resp);
    });

    return () => {
      subReceive?.remove?.();
      subResponse?.remove?.();
    };
  }, [triggerRinging]);

  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const persistAlarms = useCallback(async (next) => {
    // Update ref & state synchronously so rapid taps never read stale state.
    alarmsRef.current = next;
    setAlarms(next);
    await saveAlarms(next);
    // Coalesce OS notification rescheduling slightly so toggle feels instant on 1st tap.
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      syncAllAlarms(alarmsRef.current);
      syncWidgetsLive({
        alarms: alarmsRef.current,
        history: historyRef.current,
        settings: settingsRef.current,
      });
    }, 60);
  }, []);

  const addAlarm = useCallback(
    async (alarmInput) => {
      const newAlarm = {
        id: generateId('alm'),
        hour: alarmInput.hour ?? 7,
        minute: alarmInput.minute ?? 0,
        label: alarmInput.label?.trim() || 'Alarm',
        category: alarmInput.category || 'Schedule',
        enabled: alarmInput.enabled ?? true,
        repeatDays: alarmInput.repeatDays || [],
        skipNext: false,
        soundId: alarmInput.soundId || settingsRef.current.defaultSound || 'radar',
        volume: alarmInput.volume ?? 0.9,
        crescendo: alarmInput.crescendo ?? settingsRef.current.defaultCrescendo,
        vibrate: alarmInput.vibrate ?? true,
        vibrationPattern: alarmInput.vibrationPattern || 'pulse',
        sunriseGlow: alarmInput.sunriseGlow ?? true,
        snoozeMinutes: alarmInput.snoozeMinutes ?? settingsRef.current.defaultSnooze ?? 3,
        snoozeOnStop: alarmInput.snoozeOnStop ?? settingsRef.current.snoozeOnStop ?? true,
        maxSnoozes: alarmInput.maxSnoozes ?? 5,
        flipToSnooze: alarmInput.flipToSnooze ?? true,
        challengeId: alarmInput.challengeId ?? 'none',
        challengeDifficulty: alarmInput.challengeDifficulty ?? null,
        smartAlarm: alarmInput.smartAlarm ?? null,
        createdAt: Date.now(),
      };
      const next = [newAlarm, ...alarmsRef.current];
      await persistAlarms(next);
      trackEvent('alarm_created', { challenge: newAlarm.challengeId });
      return newAlarm;
    },
    [persistAlarms]
  );

  const updateAlarm = useCallback(
    async (id, updates) => {
      const next = alarmsRef.current.map((a) => (a.id === id ? { ...a, ...updates } : a));
      await persistAlarms(next);
    },
    [persistAlarms]
  );

  const toggleAlarm = useCallback(
    async (id) => {
      haptic('medium');
      const next = alarmsRef.current.map((a) =>
        a.id === id ? { ...a, enabled: !a.enabled, skipNext: false } : a
      );
      await persistAlarms(next);
    },
    [haptic, persistAlarms]
  );

  const toggleSkipNext = useCallback(
    async (id) => {
      haptic('light');
      const next = alarmsRef.current.map((a) =>
        a.id === id ? { ...a, skipNext: !a.skipNext } : a
      );
      await persistAlarms(next);
    },
    [haptic, persistAlarms]
  );

  const duplicateAlarm = useCallback(
    async (id) => {
      const src = alarmsRef.current.find((a) => a.id === id);
      if (!src) return;
      haptic('medium');
      await addAlarm({
        ...src,
        label: `${src.label} (Copy)`,
        enabled: true,
      });
    },
    [addAlarm, haptic]
  );

  const deleteAlarm = useCallback(
    async (id) => {
      haptic('warning');
      await cancelAlarmNotifications(id);
      const next = alarmsRef.current.filter((a) => a.id !== id);
      await persistAlarms(next);
    },
    [haptic, persistAlarms]
  );

  const createQuickNap = useCallback(
    async (minutes) => {
      haptic('success');
      const target = new Date(Date.now() + minutes * 60 * 1000);
      return await addAlarm({
        hour: target.getHours(),
        minute: target.getMinutes(),
        label: `${minutes}m Power Nap`,
        category: 'Nap',
        enabled: true,
        repeatDays: [],
        soundId: 'sunrise',
        crescendo: true,
        sunriseGlow: true,
        snoozeMinutes: 3,
        snoozeOnStop: true,
        challengeId: 'none',
        challengeDifficulty: null,
      });
    },
    [addAlarm, haptic]
  );

  const dismissActiveAlarm = useCallback(
    async (alarm, mood = null) => {
      stopNativeAlarm();
      await audioEngine.stopAlarmSound();
      await cancelSnoozeNotifications();
      await clearLastNotificationResponseSafely();
      setActiveSnooze(null);
      if (alarm?.id) {
        cancelNativeAlarm(alarm.id);
        await cancelAlarmBackupNotifications(alarm.id);
        await dismissPresentedAlarmNotifications(alarm.id);
        const count = snoozeTrackerRef.current[alarm.id] || 0;
        const entry = {
          id: generateId('log'),
          alarmId: alarm.id,
          label: alarm.label || 'Alarm',
          dismissedAt: Date.now(),
          snoozeCount: count,
          onTime: count === 0,
          mood: mood || null,
        };
        const nextHistory = [entry, ...historyRef.current].slice(0, 50);
        historyRef.current = nextHistory;
        setHistory(nextHistory);
        await saveHistory(nextHistory);
        syncWidgetsLive({
          alarms: alarmsRef.current,
          history: nextHistory,
          settings: settingsRef.current,
        });
        trackEvent('alarm_dismissed', { snoozed: count > 0 });

        // Schedule Wake-Up Check follow-up when enabled per-alarm or globally
        const exists = alarmsRef.current.find((a) => a.id === alarm.id);
        const shouldWakeCheck =
          !alarm.isWakeUpCheck &&
          (exists?.wakeUpCheck || settingsRef.current.wakeUpCheckGlobal);
        if (shouldWakeCheck) {
          const delayMins =
            exists?.wakeUpCheckMinutes || settingsRef.current.wakeUpCheckDelayMins || 5;
          const nativeScheduled = scheduleNativeWakeUpCheck(exists || alarm, delayMins);
          if (!nativeScheduled) {
            await scheduleWakeUpCheckNotification(exists || alarm, delayMins);
          }
        } else if (alarm.isWakeUpCheck) {
          cancelNativeWakeUpCheck(alarm.id);
          await cancelWakeUpCheckNotifications(alarm.id);
        }

        // Disable one-time alarms automatically after ringing
        if (exists && (!exists.repeatDays || exists.repeatDays.length === 0)) {
          await updateAlarm(alarm.id, { enabled: false });
        }
        updateSnoozeTracker((prev) => ({ ...prev, [alarm.id]: 0 }));

        // Prompt store review politely on on-time wake milestones
        if (count === 0) {
          const onTimeTotal = historyRef.current.filter((h) => h.onTime).length;
          maybeRequestStoreReview(onTimeTotal);
        }
      }
      setActiveRingingAlarm(null);
    },
    [updateAlarm, updateSnoozeTracker]
  );
  dismissActiveAlarmRef.current = dismissActiveAlarm;

  const snoozeActiveAlarm = useCallback(
    async (alarm, customMinutes) => {
      stopNativeAlarm();
      await audioEngine.stopAlarmSound();
      if (!alarm) return;
      const mins = customMinutes || alarm.snoozeMinutes || settingsRef.current.defaultSnooze || 3;
      if (alarm.id) {
        await cancelAlarmBackupNotifications(alarm.id);
        await dismissPresentedAlarmNotifications(alarm.id);
        updateSnoozeTracker((prev) => ({
          ...prev,
          [alarm.id]: (prev[alarm.id] || 0) + 1,
        }));
      }
      const targetAt = Date.now() + mins * 60 * 1000;
      setActiveSnooze({ alarm, targetAt });
      await scheduleSnoozeNotification(alarm, mins);
      setActiveRingingAlarm(null);
      trackEvent('alarm_snoozed', { minutes: mins });
    },
    [updateSnoozeTracker]
  );

  const cancelSnooze = useCallback(async () => {
    haptic('light');
    stopNativeAlarm();
    await cancelSnoozeNotifications();
    setActiveSnooze(null);
  }, [haptic]);

  const updateSettings = useCallback(
    async (partial) => {
      const next = { ...settingsRef.current, ...partial };
      settingsRef.current = next;
      setSettings(next);
      await saveSettings(next);
      if (partial.analyticsEnabled !== undefined) {
        setTelemetryEnabled(Boolean(next.analyticsEnabled));
      }
      if (partial.volumeButtonAction !== undefined) {
        setNativeVolumeButtonAction(next.volumeButtonAction);
      }
      if (partial.holidayDates !== undefined) {
        setGlobalHolidayDates(next.holidayDates || []);
        await syncAllAlarms(alarmsRef.current);
      }
      if (
        partial.bedtimeReminderEnabled !== undefined ||
        partial.bedtimeHour !== undefined ||
        partial.bedtimeMinute !== undefined
      ) {
        await syncBedtimeReminder(
          next.bedtimeReminderEnabled,
          next.bedtimeHour,
          next.bedtimeMinute
        );
      }
      if (partial.bedtimeRoutine !== undefined) {
        const routine = next.bedtimeRoutine || {};
        const t = routine.reminderTime || { hour: 21, minute: 30 };
        await syncRoutineReminder(
          Boolean(routine.reminderEnabled),
          t.hour,
          t.minute
        );
      }
    },
    []
  );

  const toggleWorldCity = useCallback(
    async (cityId) => {
      haptic('light');
      const currentCities = worldCityIdsRef.current;
      const exists = currentCities.includes(cityId);
      const next = exists
        ? currentCities.filter((id) => id !== cityId)
        : [...currentCities, cityId];
      worldCityIdsRef.current = next;
      setWorldCityIds(next);
      await saveWorldCityIds(next);
    },
    [haptic]
  );

  // Timers CRUD
  const persistTimers = useCallback(async (next) => {
    timersRef.current = next;
    setTimers(next);
    await saveTimers(next);
  }, []);

  const addTimer = useCallback(
    async (label, totalSeconds) => {
      haptic('medium');
      const newTimer = {
        id: generateId('tmr'),
        label: label || 'Timer',
        totalSeconds,
        remainingSeconds: totalSeconds,
        running: false,
        endAt: null,
        completed: false,
      };
      await persistTimers([newTimer, ...timersRef.current]);
    },
    [haptic, persistTimers]
  );

  const toggleTimer = useCallback(
    async (id) => {
      haptic('medium');
      await audioEngine.stopAlarmSound();
      const nowMs = Date.now();
      const next = await Promise.all(
        timersRef.current.map(async (t) => {
          if (t.id !== id) return t;
          if (t.running) {
            await cancelTimerNotification(t.id);
            const rem = t.endAt ? Math.max(0, Math.ceil((t.endAt - nowMs) / 1000)) : t.remainingSeconds;
            return { ...t, running: false, endAt: null, remainingSeconds: rem };
          }
          const startSecs = t.remainingSeconds > 0 ? t.remainingSeconds : t.totalSeconds;
          await scheduleTimerNotification(t.id, t.label, startSecs);
          return {
            ...t,
            running: true,
            completed: false,
            remainingSeconds: startSecs,
            endAt: nowMs + startSecs * 1000,
          };
        })
      );
      await persistTimers(next);
    },
    [haptic, persistTimers]
  );

  const resetTimer = useCallback(
    async (id) => {
      haptic('light');
      await audioEngine.stopAlarmSound();
      await cancelTimerNotification(id);
      const next = timersRef.current.map((t) =>
        t.id === id
          ? { ...t, running: false, endAt: null, completed: false, remainingSeconds: t.totalSeconds }
          : t
      );
      await persistTimers(next);
    },
    [haptic, persistTimers]
  );

  const addMinuteToTimer = useCallback(
    async (id, minutes = 1) => {
      haptic('light');
      const deltaSecs = Math.max(1, Number(minutes) || 1) * 60;
      const nowMs = Date.now();
      const next = await Promise.all(
        timersRef.current.map(async (t) => {
          if (t.id !== id) return t;
          const nextRem = t.remainingSeconds + deltaSecs;
          const nextTotal = Math.max(t.totalSeconds, nextRem);
          const nextEnd = t.running ? nowMs + nextRem * 1000 : null;
          if (t.running) {
            await scheduleTimerNotification(t.id, t.label, nextRem);
          }
          return {
            ...t,
            totalSeconds: nextTotal,
            remainingSeconds: nextRem,
            endAt: nextEnd,
            completed: false,
          };
        })
      );
      await persistTimers(next);
    },
    [haptic, persistTimers]
  );

  const deleteTimer = useCallback(
    async (id) => {
      haptic('warning');
      await cancelTimerNotification(id);
      await persistTimers(timersRef.current.filter((t) => t.id !== id));
    },
    [haptic, persistTimers]
  );

  const setAllAlarmsEnabled = useCallback(
    async (enabled: boolean) => {
      haptic('medium');
      const next = alarmsRef.current.map((a) => ({
        ...a,
        enabled,
        skipNext: false,
      }));
      await persistAlarms(next);
    },
    [haptic, persistAlarms]
  );

  const clearHistory = useCallback(async () => {
    haptic('warning');
    historyRef.current = [];
    setHistory([]);
    await saveHistory([]);
  }, [haptic]);

  const resetAllData = useCallback(async () => {
    haptic('warning');
    await audioEngine.stopAlarmSound();
    await audioEngine.stopSleepAmbience();
    await cancelSnoozeNotifications();
    await Promise.all([
      ...alarmsRef.current.map((a) => cancelAlarmNotifications(a.id)),
      ...timersRef.current.map((t) => cancelTimerNotification(t.id)),
    ]);
    await Promise.all([
      saveAlarms([]),
      saveSettings(DEFAULT_SETTINGS),
      saveHistory([]),
      saveTimers([]),
      saveWorldCityIds(DEFAULT_WORLD_CITY_IDS),
      setItem(SNOOZE_TRACKER_KEY, JSON.stringify({})),
    ]);
    alarmsRef.current = [];
    setAlarms([]);
    settingsRef.current = DEFAULT_SETTINGS;
    setSettings(DEFAULT_SETTINGS);
    historyRef.current = [];
    setHistory([]);
    timersRef.current = [];
    setTimers([]);
    worldCityIdsRef.current = DEFAULT_WORLD_CITY_IDS;
    setWorldCityIds(DEFAULT_WORLD_CITY_IDS);
    setTelemetryEnabled(false);
    setActiveSnooze(null);
    setActiveRingingAlarm(null);
    snoozeTrackerRef.current = {};
    setSnoozeTracker({});
    await syncBedtimeReminder(false, DEFAULT_SETTINGS.bedtimeHour, DEFAULT_SETTINGS.bedtimeMinute);
    await syncRoutineReminder(false, 21, 30);
  }, [haptic]);

  const value = useMemo(
    () => ({
      ready,
      alarms,
      settings,
      theme,
      history,
      worldCityIds,
      timers,
      activeRingingAlarm,
      activeSnooze,
      snoozeTracker,
      haptic,
      addAlarm,
      updateAlarm,
      toggleAlarm,
      toggleSkipNext,
      duplicateAlarm,
      deleteAlarm,
      createQuickNap,
      triggerRinging,
      dismissActiveAlarm,
      snoozeActiveAlarm,
      cancelSnooze,
      updateSettings,
      toggleWorldCity,
      addTimer,
      toggleTimer,
      resetTimer,
      addMinuteToTimer,
      deleteTimer,
      reloadFromStorage,
      setAllAlarmsEnabled,
      clearHistory,
      resetAllData,
    }),
    [
      ready,
      alarms,
      settings,
      theme,
      history,
      worldCityIds,
      timers,
      activeRingingAlarm,
      activeSnooze,
      snoozeTracker,
      haptic,
      addAlarm,
      updateAlarm,
      toggleAlarm,
      toggleSkipNext,
      duplicateAlarm,
      deleteAlarm,
      createQuickNap,
      triggerRinging,
      dismissActiveAlarm,
      snoozeActiveAlarm,
      cancelSnooze,
      updateSettings,
      toggleWorldCity,
      addTimer,
      toggleTimer,
      resetTimer,
      addMinuteToTimer,
      deleteTimer,
      reloadFromStorage,
      setAllAlarmsEnabled,
      clearHistory,
      resetAllData,
    ]
  );

  return (
    <AlarmContext.Provider value={value}>
      <ClockProvider appForeground={appForeground}>{children}</ClockProvider>
    </AlarmContext.Provider>
  );
}

export function useClock(): Date {
  return useContext(ClockContext);
}

export function useMinuteClock(): Date {
  return useContext(MinuteClockContext);
}

export function useAlarmStore(): AlarmContextValue {
  const ctx = useContext(AlarmContext);
  if (!ctx) {
    throw new Error('useAlarmStore must be used inside AlarmProvider');
  }
  return ctx;
}
