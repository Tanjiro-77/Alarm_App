import {
  sanitizeTelemetryValue,
  configureTelemetry,
  isTelemetryEnabled,
  setTelemetryEnabled,
  getTelemetryQueue,
  clearTelemetryQueue,
  initTelemetry,
  resetTelemetryForTests,
  captureException,
  trackEvent,
  trackScreen,
  attachGlobalErrorHandler,
} from '../telemetry';

beforeEach(() => {
  resetTelemetryForTests();
});

describe('telemetry', () => {
  test('sanitizes PII and strips sensitive keys', () => {
    expect(sanitizeTelemetryValue('mail me at test@example.com')).toBe('mail me at [email]');
    expect(sanitizeTelemetryValue('abcdefghijklmnopqrstuvwxyz123456')).toBe('[id]');
    expect(sanitizeTelemetryValue('+1 555 123 4567')).toBe('[number]');
    expect(sanitizeTelemetryValue(42)).toBe(42);
    expect(sanitizeTelemetryValue(null)).toBeNull();
    expect(
      sanitizeTelemetryValue({
        email: 'a@b.com',
        password: 'secret',
        label: 'test@example.com',
        nested: { ok: true, token: 'x' },
      })
    ).toEqual({ label: '[email]', nested: { ok: true } });
    expect(sanitizeTelemetryValue('x'.repeat(900))).toBe('[id]');
    expect(sanitizeTelemetryValue(Array(400).fill('word').join(' ')).length).toBe(500);
    expect(sanitizeTelemetryValue({ a: { b: { c: { d: { e: 1 } } } } })).toEqual({
      a: { b: { c: { d: '[truncated]' } } },
    });
  });

  test('is disabled and a no-op without opt-in', () => {
    expect(isTelemetryEnabled()).toBe(false);
    const result = initTelemetry({ analyticsEnabled: false });
    expect(result.enabled).toBe(false);
    expect(trackEvent('alarm_created', { channel: 'test' })).toBeNull();
    expect(getTelemetryQueue()).toEqual([]);
  });

  test('tracks sanitized events once enabled and caps queue size', () => {
    initTelemetry({ analyticsEnabled: true });
    expect(isTelemetryEnabled()).toBe(true);
    const event = trackEvent('alarm_created', { label: 'call mom@example.com' });
    expect(event.name).toBe('alarm_created');
    expect(event.properties.label).toBe('call [email]');
    expect(getTelemetryQueue()).toHaveLength(1);

    for (let i = 0; i < 60; i += 1) {
      trackEvent('tick', { i });
    }
    expect(getTelemetryQueue()).toHaveLength(50);

    clearTelemetryQueue();
    expect(getTelemetryQueue()).toEqual([]);
  });

  test('trackScreen records current screen', () => {
    initTelemetry({ analyticsEnabled: true });
    const event = trackScreen('Alarms');
    expect(event.properties.screen).toBe('Alarms');
    const next = trackEvent('tap');
    expect(next.screen).toBe('Alarms');
  });

  test('opt-out clears queued events', () => {
    initTelemetry({ analyticsEnabled: true });
    trackEvent('one');
    setTelemetryEnabled(false);
    expect(getTelemetryQueue()).toEqual([]);
    expect(trackEvent('two')).toBeNull();
    configureTelemetry({ enabled: true });
    expect(isTelemetryEnabled()).toBe(true);
  });

  test('captureException returns an Error and never throws', () => {
    const err = captureException(new Error('boom'), { email: 'x@y.com' });
    expect(err).toBeInstanceOf(Error);
    const wrapped = captureException('string failure');
    expect(wrapped).toBeInstanceOf(Error);
    expect(wrapped.message).toBe('string failure');
  });

  test('attachGlobalErrorHandler forwards to previous handler once', () => {
    const prev = jest.fn();
    const setGlobalHandler = jest.fn();
    global.ErrorUtils = {
      getGlobalHandler: () => prev,
      setGlobalHandler,
    };
    const detach = attachGlobalErrorHandler();
    expect(setGlobalHandler).toHaveBeenCalledTimes(1);
    const handler = setGlobalHandler.mock.calls[0][0];
    handler(new Error('fatal'), true);
    expect(prev).toHaveBeenCalled();
    attachGlobalErrorHandler();
    expect(setGlobalHandler).toHaveBeenCalledTimes(1);
    detach();
    delete global.ErrorUtils;
  });
});
