import { Platform } from 'react-native';

let Notifications = null;
try {
  Notifications = require('expo-notifications');
} catch {
  Notifications = null;
}

const ONGOING_CHANNEL_ID = 'mornix-ongoing-silent-v1';
const ACTIVE_ID_PREFIX = 'mornix_ongoing_';

let channelReady = false;

async function ensureSilentChannel() {
  if (channelReady || Platform.OS !== 'android' || !Notifications?.setNotificationChannelAsync) {
    return;
  }
  channelReady = true;
  try {
    await Notifications.setNotificationChannelAsync(ONGOING_CHANNEL_ID, {
      name: 'Active Timer & Focus',
      description: 'Quiet status-bar card showing running Timer or Focus session',
      importance: Notifications.AndroidImportance?.LOW ?? 2,
      enableVibrate: false,
      sound: null,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC ?? 1,
    });
  } catch {
    // ignore
  }
}

/**
 * Displays a quiet ongoing Android notification while a Timer or Focus session runs.
 */
export async function showOngoingTimerNotification({
  tag = 'timer',
  title = 'Timer Running',
  body = '',
  endAt = null,
}) {
  if (Platform.OS === 'web' || !Notifications?.scheduleNotificationAsync) return;
  try {
    await ensureSilentChannel();
    const identifier = `${ACTIVE_ID_PREFIX}${tag}`;
    await Notifications.dismissNotificationAsync?.(identifier).catch(() => {});

    let finishStr = body;
    if (!finishStr && endAt) {
      const d = new Date(endAt);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      finishStr = `Finishes at ${hh}:${mm}`;
    }

    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title,
        body: finishStr || 'Tap to return to Mornix',
        sticky: true,
        autoDismiss: false,
        sound: null,
        vibrate: [],
        priority: Notifications.AndroidNotificationPriority?.LOW,
        data: { kind: 'ongoing', tag },
      },
      trigger:
        Platform.OS === 'android'
          ? { channelId: ONGOING_CHANNEL_ID }
          : null,
    });
  } catch {
    // Optional notification
  }
}

export async function clearOngoingTimerNotification(tag = 'timer') {
  if (Platform.OS === 'web' || !Notifications) return;
  const identifier = `${ACTIVE_ID_PREFIX}${tag}`;
  try {
    await Notifications.dismissNotificationAsync?.(identifier);
    await Notifications.cancelScheduledNotificationAsync?.(identifier);
  } catch {
    // ignore
  }
}
