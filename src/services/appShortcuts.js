/**
 * Home-screen app shortcut handling.
 *
 * Native shortcuts are declared by plugins/withAppShortcuts.js:
 *   mornix://set-alarm
 *   mornix://timer
 *   mornix://focus
 *   mornix://stats
 *
 * On Android these launch the app through a VIEW intent; on iOS the
 * AppDelegate forwards the shortcut's URL to RCTLinkingManager. Both paths
 * arrive here via expo-linking.
 */
import * as Linking from 'expo-linking';

export const APP_SHORTCUTS = [
  { id: 'new-alarm', title: 'New Alarm', subtitle: 'Set an alarm quickly', url: 'mornix://set-alarm' },
  { id: 'start-timer', title: 'Start Timer', subtitle: 'Open timers', url: 'mornix://timer' },
  { id: 'focus', title: 'Focus Session', subtitle: 'Start a Pomodoro', url: 'mornix://focus' },
  { id: 'stats', title: 'Wake Stats', subtitle: 'View sleep analytics', url: 'mornix://stats' },
];

/**
 * Parse a deep link into an expo-router href.
 * Returns null when the URL is not a supported shortcut.
 */
export function parseShortcutUrl(url) {
  if (typeof url !== 'string' || !url) return null;
  let parsed;
  try {
    parsed = Linking.parse(url);
  } catch {
    return null;
  }

  const rawPath = (parsed.path || '')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')
    .toLowerCase();
  const pathname = rawPath || (parsed.hostname || '').toLowerCase();
  const query = parsed.queryParams || {};

  if (!pathname) return null;

  switch (pathname) {
    case 'set-alarm':
    case 'new-alarm':
    case 'alarm':
      return { pathname: '/set-alarm', params: query };
    case 'timer':
    case 'start-timer':
      return { pathname: '/(tabs)/timer', params: query };
    case 'focus':
      return { pathname: '/(tabs)/focus', params: query };
    case 'stats':
      return { pathname: '/(tabs)/stats', params: query };
    case 'alarms':
      return { pathname: '/(tabs)/alarms', params: query };
    case 'sleep':
      return { pathname: '/(tabs)/sleep', params: query };
    case 'stopwatch':
      return { pathname: '/(tabs)/stopwatch', params: query };
    case 'world':
      return { pathname: '/(tabs)/world', params: query };
    case 'widgets':
      return { pathname: '/widgets', params: query };
    default:
      return null;
  }
}

export async function getInitialShortcutHref() {
  try {
    const url = await Linking.getInitialURL();
    if (!url) return null;
    return parseShortcutUrl(url);
  } catch {
    return null;
  }
}

export function subscribeToShortcuts(onShortcut) {
  const subscription = Linking.addEventListener('url', (event) => {
    const href = parseShortcutUrl(event?.url);
    if (href) onShortcut(href);
  });
  return () => subscription?.remove?.();
}
