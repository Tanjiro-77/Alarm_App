import { NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';
import { ALARM_SOUNDS, getAlarmSound } from '../constants/sounds';
import { applySmartAlarmTime, getUpcomingOccurrences } from '../utils/time';

const NativeAlarm = Platform.OS === 'android' ? NativeModules?.MornixAlarmModule || null : null;

export function hasNativeAlarmEngine() {
  return Boolean(NativeAlarm && typeof NativeAlarm.scheduleAlarm === 'function');
}

export function stopNativeAlarm() {
  try {
    NativeAlarm?.stopRinging?.();
  } catch {
    // ignore
  }
}

export function cancelNativeAlarm(alarmId) {
  if (!alarmId) return;
  try {
    NativeAlarm?.cancelAlarm?.(String(alarmId));
  } catch {
    // ignore
  }
}

export function cancelAllNativeAlarms() {
  try {
    NativeAlarm?.cancelAllAlarms?.();
  } catch {
    // ignore
  }
}

export function setNativeVolumeButtonAction(mode = 'snooze') {
  try {
    NativeAlarm?.setVolumeButtonAction?.(String(mode));
  } catch {
    // ignore
  }
}

export function syncNativeWidget(nextAlarmLabel = '', extra = {}) {
  try {
    if (
      typeof NativeAlarm?.syncWidgetRichSnapshot === 'function' &&
      (extra.weatherTemp || extra.weatherCondition || extra.streakLabel)
    ) {
      NativeAlarm.syncWidgetRichSnapshot(
        String(nextAlarmLabel || ''),
        String(extra.weatherTemp || ''),
        String(extra.weatherCondition || ''),
        String(extra.streakLabel || '')
      );
      return;
    }
    NativeAlarm?.syncWidgetSnapshot?.(String(nextAlarmLabel || ''));
  } catch {
    // ignore
  }
}

export function scheduleNativeWakeUpCheck(alarm, delayMinutes = 5) {
  if (!alarm?.id || typeof NativeAlarm?.scheduleWakeUpCheck !== 'function') return false;
  try {
    const soundDef = getAlarmSound(alarm.soundId || 'alert_alarm');
    const soundRes = (soundDef?.fileName || 'mixkit_alert_alarm_1005.wav').replace(/\.[^.]+$/, '').toLowerCase();
    NativeAlarm.scheduleWakeUpCheck(
      String(alarm.id),
      String(alarm.label || 'Mornix Alarm'),
      soundRes,
      Math.max(60, Math.round(delayMinutes * 60))
    );
    return true;
  } catch {
    return false;
  }
}

export function cancelNativeWakeUpCheck(alarmId) {
  if (!alarmId) return;
  try {
    NativeAlarm?.cancelWakeUpCheck?.(String(alarmId));
  } catch {
    // ignore
  }
}

export async function consumeNativeNeedsResync() {
  try {
    if (typeof NativeAlarm?.consumeNeedsResync === 'function') {
      return Boolean(await NativeAlarm.consumeNeedsResync());
    }
  } catch {
    // ignore
  }
  return false;
}

let Notifications = null;
try {
  Notifications = require('expo-notifications');
} catch {
  Notifications = null;
}

let Device = null;
try {
  Device = require('expo-device');
} catch {
  Device = null;
}

let TaskManager = null;
try {
  TaskManager = require('expo-task-manager');
} catch {
  TaskManager = null;
}

export const ALARM_CATEGORY_ID = 'MORNIX_ALARM_ACTIONS';
export const TIMER_CHANNEL_ID = 'mornix-timers-v1';
export const BEDTIME_CHANNEL_ID = 'mornix-bedtime-v1';
export const BACKGROUND_NOTIFICATION_TASK = 'MORNIX_NOTIFICATION_TASK';

export function getChannelIdForSound(soundId) {
  const valid = ALARM_SOUNDS.find((s) => s.id === soundId);
  return `mornix-${valid ? valid.id : 'radar'}-v2`;
}

export function isExpoGoRuntime() {
  return (
    Constants?.executionEnvironment === 'storeClient' ||
    Constants?.appOwnership === 'expo'
  );
}

// Configure foreground handler once at module load
if (Notifications?.setNotificationHandler) {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = notification?.request?.content?.data || {};
      // When the app is foregrounded, our in-app ringing screen handles alarm audio/UI.
      if (data.kind === 'alarm' || data.kind === 'snooze' || data.kind === 'test-alarm') {
        return {
          shouldShowBanner: !data.isBackup,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }
      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });
}

// Define background notification task at top-level so closed-app actions work in native builds
if (TaskManager?.defineTask && Notifications?.registerTaskAsync && Platform.OS !== 'web') {
  try {
    if (!TaskManager.isTaskDefined?.(BACKGROUND_NOTIFICATION_TASK)) {
      TaskManager.defineTask(BACKGROUND_NOTIFICATION_TASK, async ({ data, error }) => {
        if (error || !data) return;
        const actionId = data.actionIdentifier;
        const contentData = data.notification?.request?.content?.data || {};
        if (!contentData.alarmId) return;

        if (actionId === 'SNOOZE') {
          const mins = Number(contentData.snoozeMinutes) || 3;
          await cancelAlarmBackupNotifications(contentData.alarmId);
          await scheduleSnoozeNotification(
            {
              id: contentData.alarmId,
              label: contentData.label || 'Alarm',
              soundId: contentData.soundId || 'morning_clock',
              snoozeMinutes: mins,
            },
            mins
          );
        } else if (actionId === 'DISMISS') {
          // Never allow notification-shade dismissal to bypass an active wake-up challenge.
          if (contentData.hasChallenge) {
            return;
          }
          await cancelAlarmBackupNotifications(contentData.alarmId);
        }
      });
    }
  } catch {
    // Ignore in environments where task definition is unavailable
  }
}

let initialized = false;

export async function initializeAlarmScheduler() {
  if (initialized || Platform.OS === 'web' || !Notifications) return;
  initialized = true;

  try {
    if (Platform.OS === 'android') {
      const importanceMax = Notifications.AndroidImportance?.MAX ?? 5;
      const importanceHigh = Notifications.AndroidImportance?.HIGH ?? 4;
      const publicVis = Notifications.AndroidNotificationVisibility?.PUBLIC ?? 1;

      for (const sound of ALARM_SOUNDS) {
        const channelId = getChannelIdForSound(sound.id);
        await Notifications.setNotificationChannelAsync(channelId, {
          name: `Alarm • ${sound.name}`,
          description: 'High-priority wake-up alarms that ring over lock screen',
          importance: importanceMax,
          bypassDnd: true,
          lockscreenVisibility: publicVis,
          enableVibrate: true,
          vibrationPattern: [0, 550, 300, 550, 300, 800],
          sound: sound.fileName ? sound.fileName : null,
          audioAttributes: {
            usage: Notifications.AndroidAudioUsage?.ALARM ?? 4,
            contentType: Notifications.AndroidAudioContentType?.SONIFICATION ?? 4,
            flags: {
              enforceAudibility: true,
              requestAudioFocus: true,
            },
          },
        });
      }

      await Notifications.setNotificationChannelAsync(TIMER_CHANNEL_ID, {
        name: 'Timers & Focus',
        importance: importanceMax,
        bypassDnd: true,
        lockscreenVisibility: publicVis,
        enableVibrate: true,
        vibrationPattern: [0, 400, 200, 400],
        sound: 'mixkit_morning_clock_alarm_1003.wav',
      });

      await Notifications.setNotificationChannelAsync(BEDTIME_CHANNEL_ID, {
        name: 'Bedtime Wind-Down',
        importance: importanceHigh,
        lockscreenVisibility: publicVis,
        enableVibrate: true,
        sound: 'alarm_zen.wav',
      });
    }

    await Notifications.setNotificationCategoryAsync(ALARM_CATEGORY_ID, [
      {
        identifier: 'SNOOZE',
        buttonTitle: 'Snooze',
        options: { opensAppToForeground: false },
      },
      {
        identifier: 'DISMISS',
        buttonTitle: 'Turn Off',
        options: { opensAppToForeground: true, isDestructive: true },
      },
    ]);

    if (TaskManager && Notifications.registerTaskAsync && !isExpoGoRuntime()) {
      try {
        await Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK);
      } catch {
        // Requires native build; gracefully skipped in Expo Go
      }
    }
  } catch {
    // Graceful degradation
  }
}

export async function requestAlarmPermissions() {
  if (Platform.OS === 'web' || !Notifications) {
    return { granted: false, status: 'web' };
  }
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) {
      return { granted: true, status: existing.status };
    }
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
        allowCriticalAlerts: true,
      },
    });
    return { granted: !!requested.granted, status: requested.status };
  } catch {
    return { granted: false, status: 'unavailable' };
  }
}

export async function cancelAlarmNotifications(alarmId) {
  cancelNativeAlarm(alarmId);
  if (Platform.OS === 'web' || !Notifications) return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      const data = item?.content?.data || {};
      if (data.alarmId === alarmId && (data.kind === 'alarm' || data.kind === 'snooze')) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch {
    // ignore
  }
}

export async function cancelSnoozeNotifications() {
  if (Platform.OS === 'web' || !Notifications) return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item?.content?.data?.kind === 'snooze') {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch {
    // ignore
  }
}

export async function cancelAlarmBackupNotifications(alarmId) {
  if (Platform.OS === 'web' || !Notifications) return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      const data = item?.content?.data || {};
      if (data.alarmId === alarmId && data.isBackup) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch {
    // ignore
  }
}

export async function dismissPresentedAlarmNotifications(alarmId) {
  if (Platform.OS === 'web' || !Notifications) return;
  try {
    if (typeof Notifications.getPresentedNotificationsAsync === 'function') {
      const presented = await Notifications.getPresentedNotificationsAsync();
      for (const notif of presented || []) {
        const data = notif?.request?.content?.data || {};
        if (!alarmId || data.alarmId === alarmId) {
          if (
            data.kind === 'alarm' ||
            data.kind === 'snooze' ||
            data.kind === 'test-alarm'
          ) {
            await Notifications.dismissNotificationAsync?.(notif.request.identifier);
          }
        }
      }
    } else if (!alarmId) {
      await Notifications.dismissAllNotificationsAsync?.();
    }
  } catch {
    // ignore
  }
}

export async function clearLastNotificationResponseSafely() {
  if (Platform.OS === 'web' || !Notifications) return;
  try {
    await Notifications.clearLastNotificationResponseAsync?.();
  } catch {
    // ignore
  }
}

function buildDateTrigger(date, channelId) {
  const dateType = Notifications?.SchedulableTriggerInputTypes?.DATE ?? 'date';
  if (Platform.OS === 'android') {
    return {
      type: dateType,
      date,
      channelId,
    };
  }
  return {
    type: dateType,
    date,
  };
}

export async function syncAllAlarms(alarms) {
  if (Platform.OS === 'web' || !Notifications) return { scheduledCount: 0 };
  await initializeAlarmScheduler();

  try {
    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) return { scheduledCount: 0 };

    // Cancel only alarm notifications (keep timers, snoozes, bedtime intact)
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      const data = item?.content?.data || {};
      if (data.kind === 'alarm' || data.kind === 'test-alarm') {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }

    let scheduledCount = 0;
    const now = new Date();
    const useNative = hasNativeAlarmEngine();
    if (useNative) {
      cancelAllNativeAlarms();
    }

    for (const alarm of alarms) {
      if (!alarm.enabled) continue;
      const occurrences = getUpcomingOccurrences(alarm, 6, now);
      const soundDef = getAlarmSound(alarm.soundId);
      const channelId = getChannelIdForSound(alarm.soundId);
      const soundProp = isExpoGoRuntime()
        ? alarm.soundId === 'silent'
          ? false
          : true
        : soundDef.fileName || false;

      const hasAnyChallenge =
        Boolean(alarm.challengeId && alarm.challengeId !== 'none') ||
        (Array.isArray(alarm.comboMissions) && alarm.comboMissions.length > 0);

      for (let i = 0; i < occurrences.length; i++) {
        // Smart Alarm rings at a stable earlier moment inside its wake window.
        const triggerDate = applySmartAlarmTime(alarm, occurrences[i]);

        // On native Android builds, schedule the real AlarmManager.setAlarmClock →
        // MornixAlarmService foreground looping engine on the nearest occurrence so
        // the alarm rings CONTINUOUSLY on STREAM_ALARM until Snooze or Stop.
        if (i === 0 && useNative && alarm.soundId !== 'silent') {
          try {
            const rawName = (soundDef.fileName || 'mixkit_morning_clock_alarm_1003.wav')
              .replace(/\.[^.]+$/, '')
              .toLowerCase();
            NativeAlarm.scheduleAlarm(
              String(alarm.id),
              triggerDate.getTime(),
              String(alarm.label || 'Mornix Alarm'),
              rawName,
              Number(alarm.snoozeMinutes) || 5,
              hasAnyChallenge
            );
            scheduledCount += 1;
            continue;
          } catch {
            // Fall through to expo-notifications backup
          }
        }

        await Notifications.scheduleNotificationAsync({
          content: {
            title: `⏰ ${alarm.label || 'Mornix'}`,
            body: hasAnyChallenge
              ? 'Open Mornix to complete your wake-up mission'
              : 'Tap "Turn Off" to silence, or tap to open alarm screen',
            sound: soundProp,
            categoryIdentifier: ALARM_CATEGORY_ID,
            priority: Notifications.AndroidNotificationPriority?.MAX ?? 'max',
            interruptionLevel: 'timeSensitive',
            data: {
              kind: 'alarm',
              alarmId: alarm.id,
              label: alarm.label,
              soundId: alarm.soundId,
              snoozeMinutes: alarm.snoozeMinutes || 3,
              hasChallenge: hasAnyChallenge,
              isBackup: false,
            },
          },
          trigger: buildDateTrigger(triggerDate, channelId),
        });
        scheduledCount += 1;

        // Fallback (Expo Go / iOS / non-native builds): schedule a dense rolling queue
        // of follow-up chimes on the nearest occurrence so it keeps re-ringing for minutes
        // until the user taps Snooze or Stop (all cancelled immediately on dismiss/snooze).
        if (i === 0) {
          const backupOffsetsSec =
            Platform.OS === 'android' && alarm.soundId !== 'silent'
              ? [4, 8, 12, 16, 22, 28, 36, 45, 55, 65, 80, 95, 110, 125, 145, 165, 190, 215, 240, 270, 300, 360, 420, 480]
              : [35];
          for (const offsetSec of backupOffsetsSec) {
            const backupDate = new Date(triggerDate.getTime() + offsetSec * 1000);
            await Notifications.scheduleNotificationAsync({
              content: {
                title: `🔔 Still Ringing: ${alarm.label || 'Alarm'}`,
                body: hasAnyChallenge
                  ? 'Complete your wake-up mission to stop this alarm'
                  : 'Follow-up alarm ring — tap to dismiss or snooze',
                sound: soundProp,
                categoryIdentifier: ALARM_CATEGORY_ID,
                priority: Notifications.AndroidNotificationPriority?.MAX ?? 'max',
                interruptionLevel: 'timeSensitive',
                data: {
                  kind: 'alarm',
                  alarmId: alarm.id,
                  label: alarm.label,
                  soundId: alarm.soundId,
                  snoozeMinutes: alarm.snoozeMinutes || 3,
                  hasChallenge: hasAnyChallenge,
                  isBackup: true,
                },
              },
              trigger: buildDateTrigger(backupDate, channelId),
            });
            scheduledCount += 1;
          }
        }
      }
    }

    // Update Android Home Screen Clock Widget with the nearest enabled alarm
    if (useNative) {
      let earliest = null;
      for (const a of alarms) {
        if (!a.enabled) continue;
        const occs = getUpcomingOccurrences(a, 1, now);
        if (!occs.length) continue;
        const eff = applySmartAlarmTime(a, occs[0]);
        if (!earliest || eff.getTime() < earliest.date.getTime()) {
          earliest = { date: eff, label: a.label || 'Alarm' };
        }
      }
      if (earliest) {
        const hh = earliest.date.getHours();
        const mm = String(earliest.date.getMinutes()).padStart(2, '0');
        const period = hh >= 12 ? 'PM' : 'AM';
        const h12 = hh % 12 === 0 ? 12 : hh % 12;
        syncNativeWidget(`${h12}:${mm} ${period} · ${earliest.label}`);
      } else {
        syncNativeWidget('');
      }
    }

    return { scheduledCount };
  } catch {
    return { scheduledCount: 0 };
  }
}

export async function scheduleSnoozeNotification(alarm, snoozeMinutes = 3) {
  if (Platform.OS === 'web' || !Notifications) return null;
  await initializeAlarmScheduler();

  try {
    const triggerDate = new Date(Date.now() + snoozeMinutes * 60 * 1000);
    const soundDef = getAlarmSound(alarm.soundId);
    const channelId = getChannelIdForSound(alarm.soundId);
    const hasChallenge =
      Boolean(alarm.challengeId && alarm.challengeId !== 'none') ||
      (Array.isArray(alarm.comboMissions) && alarm.comboMissions.length > 0);

    if (hasNativeAlarmEngine() && alarm.soundId !== 'silent') {
      try {
        const rawName = (soundDef.fileName || 'mixkit_morning_clock_alarm_1003.wav')
          .replace(/\.[^.]+$/, '')
          .toLowerCase();
        NativeAlarm.scheduleAlarm(
          `${alarm.id}_snooze_fire`,
          triggerDate.getTime(),
          `Snooze Ended • ${alarm.label || 'Alarm'}`,
          rawName,
          Number(snoozeMinutes) || 3,
          hasChallenge
        );
        return `native_${alarm.id}_snooze`;
      } catch {
        // Fall through to notification snooze
      }
    }
    const soundProp = isExpoGoRuntime()
      ? alarm.soundId === 'silent'
        ? false
        : true
      : soundDef.fileName || false;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `💤 Snooze Ended • ${alarm.label || 'Alarm'}`,
        body: 'Time to wake up now!',
        sound: soundProp,
        categoryIdentifier: ALARM_CATEGORY_ID,
        priority: Notifications.AndroidNotificationPriority?.MAX ?? 'max',
        interruptionLevel: 'timeSensitive',
        data: {
          kind: 'snooze',
          alarmId: alarm.id,
          label: alarm.label,
          soundId: alarm.soundId,
          snoozeMinutes,
        },
      },
      trigger: buildDateTrigger(triggerDate, channelId),
    });
  } catch {
    return null;
  }
}

export async function scheduleTestAlarmInSeconds(seconds = 5, soundId = 'morning_clock') {
  if (Platform.OS === 'web' || !Notifications) return null;
  await initializeAlarmScheduler();
  const perms = await requestAlarmPermissions();
  if (!perms.granted) return null;

  const triggerDate = new Date(Date.now() + seconds * 1000);
  const soundDef = getAlarmSound(soundId);
  const channelId = getChannelIdForSound(soundId);
  const soundProp = isExpoGoRuntime() ? true : soundDef.fileName || true;

  return await Notifications.scheduleNotificationAsync({
    content: {
      title: '🚀 Test Background Alarm',
      body: 'Fired cleanly while app was closed/backgrounded!',
      sound: soundProp,
      categoryIdentifier: ALARM_CATEGORY_ID,
      priority: Notifications.AndroidNotificationPriority?.MAX ?? 'max',
      interruptionLevel: 'timeSensitive',
      data: {
        kind: 'test-alarm',
        alarmId: 'test_alarm_demo',
        label: 'Test Background Alarm',
        soundId,
        snoozeMinutes: 5,
      },
    },
    trigger: buildDateTrigger(triggerDate, channelId),
  });
}

export async function scheduleTimerNotification(timerId, label, secondsRemaining) {
  if (Platform.OS === 'web' || !Notifications || secondsRemaining <= 0) return null;
  await initializeAlarmScheduler();

  try {
    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) return null;

    await cancelTimerNotification(timerId);
    const triggerDate = new Date(Date.now() + secondsRemaining * 1000);
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `⏱️ Timer Finished • ${label || 'Countdown'}`,
        body: 'Your countdown timer has completed.',
        sound: isExpoGoRuntime() ? true : 'mixkit_morning_clock_alarm_1003.wav',
        priority: Notifications.AndroidNotificationPriority?.MAX ?? 'max',
        data: { kind: 'timer', timerId },
      },
      trigger: buildDateTrigger(triggerDate, TIMER_CHANNEL_ID),
    });
  } catch {
    return null;
  }
}

export async function cancelTimerNotification(timerId) {
  if (Platform.OS === 'web' || !Notifications) return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item?.content?.data?.kind === 'timer' && item?.content?.data?.timerId === timerId) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch {
    // ignore
  }
}

export async function syncBedtimeReminder(enabled, hour, minute) {
  if (Platform.OS === 'web' || !Notifications) return;
  await initializeAlarmScheduler();
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item?.content?.data?.kind === 'bedtime') {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
    if (!enabled) return;

    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) return;

    const dailyType = Notifications?.SchedulableTriggerInputTypes?.DAILY ?? 'daily';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🌙 Time to Wind Down',
        body: 'Your target bedtime is here. Dim lights and rest well.',
        sound: isExpoGoRuntime() ? true : 'alarm_zen.wav',
        data: { kind: 'bedtime' },
      },
      trigger:
        Platform.OS === 'android'
          ? { type: dailyType, hour, minute, channelId: BEDTIME_CHANNEL_ID }
          : { type: dailyType, hour, minute },
    });
  } catch {
    // ignore
  }
}

export async function syncRoutineReminder(enabled, hour, minute) {
  if (Platform.OS === 'web' || !Notifications) return;
  await initializeAlarmScheduler();
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item?.content?.data?.kind === 'routine') {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
    if (!enabled) return;

    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) return;

    const dailyType = Notifications?.SchedulableTriggerInputTypes?.DAILY ?? 'daily';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🌙 Bedtime Routine',
        body: 'Time to start winding down.',
        sound: isExpoGoRuntime() ? true : 'alarm_zen.wav',
        data: { kind: 'routine' },
      },
      trigger:
        Platform.OS === 'android'
          ? { type: dailyType, hour, minute, channelId: BEDTIME_CHANNEL_ID }
          : { type: dailyType, hour, minute },
    });
  } catch {
    // ignore
  }
}

export async function scheduleWakeUpCheckNotification(alarm, minutes = 3) {
  if (Platform.OS === 'web' || !Notifications || !alarm?.id) return null;
  await initializeAlarmScheduler();

  try {
    await cancelWakeUpCheckNotifications(alarm.id);
    const delayMins = Math.max(1, Math.min(30, Number(minutes) || 3));
    const triggerDate = new Date(Date.now() + delayMins * 60 * 1000);
    const channelId = getChannelIdForSound(alarm.soundId || 'morning_clock');
    const soundDef = getAlarmSound(alarm.soundId || 'morning_clock');
    const soundProp = isExpoGoRuntime() ? true : soundDef.fileName || true;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `👀 Wake-Up Check • ${alarm.label || 'Alarm'}`,
        body: 'Are you still awake? Tap to confirm you are out of bed.',
        sound: soundProp,
        categoryIdentifier: ALARM_CATEGORY_ID,
        priority: Notifications.AndroidNotificationPriority?.MAX ?? 'max',
        interruptionLevel: 'timeSensitive',
        data: {
          kind: 'alarm',
          isWakeUpCheck: true,
          alarmId: alarm.id,
          label: `Wake-Up Check · ${alarm.label || 'Alarm'}`,
          soundId: alarm.soundId || 'morning_clock',
          snoozeMinutes: 2,
          hasChallenge: false,
        },
      },
      trigger: buildDateTrigger(triggerDate, channelId),
    });
  } catch {
    return null;
  }
}

export async function cancelWakeUpCheckNotifications(alarmId) {
  if (Platform.OS === 'web' || !Notifications) return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      const data = item?.content?.data || {};
      if (data.isWakeUpCheck && (!alarmId || data.alarmId === alarmId)) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch {
    // ignore
  }
}

export async function getSchedulerDiagnostics() {
  const isDevice = Device ? !!Device.isDevice : Platform.OS !== 'web';
  const expoGo = isExpoGoRuntime();
  let permissionStatus = 'unknown';
  let scheduledCount = 0;

  if (Platform.OS === 'web') {
    permissionStatus = 'web-foreground';
  } else if (Notifications) {
    try {
      const perms = await Notifications.getPermissionsAsync();
      permissionStatus = perms.granted ? 'granted' : perms.status || 'denied';
      const all = await Notifications.getAllScheduledNotificationsAsync();
      scheduledCount = all.length;
    } catch {
      permissionStatus = 'unavailable';
    }
  }

  return {
    platform: Platform.OS,
    isDevice,
    isExpoGo: expoGo,
    permissionStatus,
    scheduledCount,
  };
}
