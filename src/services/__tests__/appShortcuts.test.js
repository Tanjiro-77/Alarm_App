import * as Linking from 'expo-linking';
import {
  APP_SHORTCUTS,
  parseShortcutUrl,
  getInitialShortcutHref,
  subscribeToShortcuts,
} from '../appShortcuts';

describe('app shortcuts', () => {
  test('declares the four shortcuts', () => {
    expect(APP_SHORTCUTS.map((shortcut) => shortcut.id)).toEqual([
      'new-alarm',
      'start-timer',
      'focus',
      'stats',
    ]);
    expect(APP_SHORTCUTS.every((shortcut) => shortcut.url.startsWith('mornix://'))).toBe(true);
  });

  test('parses supported shortcut URLs', () => {
    expect(parseShortcutUrl('mornix://set-alarm')).toEqual({
      pathname: '/set-alarm',
      params: {},
    });
    expect(parseShortcutUrl('mornix://timer?foo=bar')).toEqual({
      pathname: '/(tabs)/timer',
      params: { foo: 'bar' },
    });
    expect(parseShortcutUrl('mornix://focus').pathname).toBe('/(tabs)/focus');
    expect(parseShortcutUrl('mornix://stats').pathname).toBe('/(tabs)/stats');
    expect(parseShortcutUrl('https://mornix.app/sleep').pathname).toBe('/(tabs)/sleep');
    expect(parseShortcutUrl('mornix://new-alarm').pathname).toBe('/set-alarm');
    expect(parseShortcutUrl('mornix://alarms').pathname).toBe('/(tabs)/alarms');
  });

  test('rejects unknown or invalid URLs', () => {
    expect(parseShortcutUrl('')).toBeNull();
    expect(parseShortcutUrl(null)).toBeNull();
    expect(parseShortcutUrl('mornix://unknown')).toBeNull();
    expect(parseShortcutUrl('not a url')).toBeNull();
  });

  test('reads initial shortcut URL', async () => {
    Linking.getInitialURL.mockResolvedValueOnce('mornix://timer');
    await expect(getInitialShortcutHref()).resolves.toEqual({
      pathname: '/(tabs)/timer',
      params: {},
    });
    Linking.getInitialURL.mockResolvedValueOnce(null);
    await expect(getInitialShortcutHref()).resolves.toBeNull();
    Linking.getInitialURL.mockRejectedValueOnce(new Error('fail'));
    await expect(getInitialShortcutHref()).resolves.toBeNull();
  });

  test('subscribes and unsubscribes to URL events', () => {
    const remove = jest.fn();
    Linking.addEventListener.mockReturnValueOnce({ remove });
    const callback = jest.fn();
    const unsubscribe = subscribeToShortcuts(callback);
    const listener = Linking.addEventListener.mock.calls.at(-1)[1];
    listener({ url: 'mornix://stats' });
    expect(callback).toHaveBeenCalledWith({ pathname: '/(tabs)/stats', params: {} });
    listener({ url: 'mornix://unknown' });
    expect(callback).toHaveBeenCalledTimes(1);
    unsubscribe();
    expect(remove).toHaveBeenCalled();
  });
});
