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
    expect(APP_SHORTCUTS.every((shortcut) => shortcut.url.startsWith('bydropalarm://'))).toBe(true);
  });

  test('parses supported shortcut URLs', () => {
    expect(parseShortcutUrl('bydropalarm://set-alarm')).toEqual({
      pathname: '/set-alarm',
      params: {},
    });
    expect(parseShortcutUrl('bydropalarm://timer?foo=bar')).toEqual({
      pathname: '/(tabs)/timer',
      params: { foo: 'bar' },
    });
    expect(parseShortcutUrl('bydropalarm://focus').pathname).toBe('/(tabs)/focus');
    expect(parseShortcutUrl('bydropalarm://stats').pathname).toBe('/(tabs)/stats');
    expect(parseShortcutUrl('https://bydropalarm.app/sleep').pathname).toBe('/(tabs)/sleep');
    expect(parseShortcutUrl('bydropalarm://new-alarm').pathname).toBe('/set-alarm');
    expect(parseShortcutUrl('bydropalarm://alarms').pathname).toBe('/(tabs)/alarms');
  });

  test('rejects unknown or invalid URLs', () => {
    expect(parseShortcutUrl('')).toBeNull();
    expect(parseShortcutUrl(null)).toBeNull();
    expect(parseShortcutUrl('bydropalarm://unknown')).toBeNull();
    expect(parseShortcutUrl('not a url')).toBeNull();
  });

  test('reads initial shortcut URL', async () => {
    Linking.getInitialURL.mockResolvedValueOnce('bydropalarm://timer');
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
    listener({ url: 'bydropalarm://stats' });
    expect(callback).toHaveBeenCalledWith({ pathname: '/(tabs)/stats', params: {} });
    listener({ url: 'bydropalarm://unknown' });
    expect(callback).toHaveBeenCalledTimes(1);
    unsubscribe();
    expect(remove).toHaveBeenCalled();
  });
});
