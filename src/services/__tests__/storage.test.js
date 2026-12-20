import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getItem,
  setItem,
  generateId,
  DEFAULT_SETTINGS,
  loadAlarms,
  saveAlarms,
  loadSettings,
  saveSettings,
  loadHistory,
  saveHistory,
  loadWorldCityIds,
  saveWorldCityIds,
  loadTimers,
  saveTimers,
} from '../storage';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('storage service', () => {
  test('getItem / setItem round-trip values', async () => {
    expect(await getItem('@test_key')).toBeNull();
    await setItem('@test_key', 'value');
    expect(await getItem('@test_key')).toBe('value');
  });

  test('generateId produces unique prefixed ids', () => {
    const a = generateId();
    const b = generateId('tmr');
    expect(a).toMatch(/^alm_/);
    expect(b).toMatch(/^tmr_/);
    expect(a).not.toBe(b);
  });

  test('alarms default to empty and persist', async () => {
    expect(await loadAlarms()).toEqual([]);
    const alarms = [{ id: 'a1', hour: 7, minute: 0, enabled: true }];
    await saveAlarms(alarms);
    expect(await loadAlarms()).toEqual(alarms);
  });

  test('settings merge defaults and include opt-in analytics flag', async () => {
    expect(DEFAULT_SETTINGS.analyticsEnabled).toBe(false);
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
    await saveSettings({ themeId: 'aurora' });
    expect(await loadSettings()).toMatchObject({
      themeId: 'aurora',
      use24Hour: false,
      analyticsEnabled: false,
    });
  });

  test('history is capped at 50 entries', async () => {
    expect(await loadHistory()).toEqual([]);
    const history = Array.from({ length: 60 }, (_, i) => ({ id: String(i), dismissedAt: i }));
    await saveHistory(history);
    const loaded = await loadHistory();
    expect(loaded).toHaveLength(50);
    expect(loaded[0].id).toBe('0');
  });

  test('timers and world cities persist', async () => {
    expect(await loadTimers()).toEqual([]);
    const timers = [{ id: 't1', remainingSeconds: 60, running: false }];
    await saveTimers(timers);
    expect(await loadTimers()).toEqual(timers);

    const defaultCities = await loadWorldCityIds();
    expect(Array.isArray(defaultCities)).toBe(true);
    await saveWorldCityIds(['new_york', 'tokyo']);
    expect(await loadWorldCityIds()).toEqual(['new_york', 'tokyo']);
  });

  test('corrupt stored JSON falls back safely', async () => {
    await AsyncStorage.setItem('@bydrop_alarms_v3', '{bad json');
    await AsyncStorage.setItem('@bydrop_settings_v3', 'not-json');
    await AsyncStorage.setItem('@bydrop_history_v3', 'nope');
    expect(await loadAlarms()).toEqual([]);
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(await loadHistory()).toEqual([]);
  });
});
