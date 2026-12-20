/**
 * Privacy-friendly telemetry + crash reporting facade.
 *
 * - Nothing is sent unless the user opts in (settings.analyticsEnabled) AND a
 *   transport is configured (EXPO_PUBLIC_SENTRY_DSN for crash reports and/or
 *   EXPO_PUBLIC_ANALYTICS_ENDPOINT for anonymous usage events).
 * - Event payloads are stripped of strings that look like emails, phone
 *   numbers or long identifiers.
 * - @sentry/react-native is loaded lazily only when a DSN is present, so the
 *   app and test suite work without the native module.
 */

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const LONG_ID_RE = /\b[A-Za-z0-9_-]{24,}\b/g;
const PHONE_RE = /\+?\d[\d\s()-]{7,}\d/g;

let initialized = false;
let enabled = false;
let sentry = null;
let currentScreen = null;
let eventQueue = [];
let maxQueueSize = 50;
let analyticsEndpoint = null;
let flushTimer = null;
const FLUSH_DEBOUNCE_MS = 4000;

function readEnv(name) {
  try {
    // Expo inlines EXPO_PUBLIC_* at build time on process.env.
    if (typeof process !== 'undefined' && process.env) {
      return process.env[name];
    }
  } catch {
    // ignore
  }
  return undefined;
}

export function sanitizeTelemetryValue(value, depth = 0) {
  if (value == null) return value;
  if (typeof value === 'string') {
    return value
      .replace(EMAIL_RE, '[email]')
      .replace(LONG_ID_RE, '[id]')
      .replace(PHONE_RE, '[number]')
      .slice(0, 500);
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (depth >= 4) return '[truncated]';
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeTelemetryValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const output = {};
    for (const [key, inner] of Object.entries(value)) {
      if (/password|token|secret|email|phone|name/i.test(key)) continue;
      output[key] = sanitizeTelemetryValue(inner, depth + 1);
    }
    return output;
  }
  return undefined;
}

export function configureTelemetry(options = {}) {
  enabled = options.enabled !== undefined ? !!options.enabled : enabled;
  if (Array.isArray(options.eventQueue)) eventQueue = options.eventQueue.slice(-maxQueueSize);
  return { enabled, initialized };
}

export function isTelemetryEnabled() {
  return enabled;
}

export function setTelemetryEnabled(nextEnabled) {
  enabled = !!nextEnabled;
  if (!enabled) {
    eventQueue = [];
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
  }
}

export function getTelemetryQueue() {
  return [...eventQueue];
}

export function clearTelemetryQueue() {
  eventQueue = [];
}

export function initTelemetry({ dsn, analyticsEndpoint: endpointOverride, analyticsEnabled = false } = {}) {
  const sentryDsn = dsn ?? readEnv('EXPO_PUBLIC_SENTRY_DSN');
  analyticsEndpoint = endpointOverride ?? readEnv('EXPO_PUBLIC_ANALYTICS_ENDPOINT') ?? null;
  // Privacy: telemetry is ONLY on when the user explicitly opts in. A configured
  // endpoint alone must never enable collection.
  enabled = !!analyticsEnabled;
  initialized = true;

  if (sentryDsn && !sentry) {
    try {
      const Sentry = require('@sentry/react-native');
      Sentry.init?.({
        dsn: sentryDsn,
        tracesSampleRate: 0.1,
        sendDefaultPii: false,
        enabled: !!enabled,
      });
      sentry = Sentry;
    } catch {
      // @sentry/react-native is an optional dependency; skip if not installed.
      sentry = null;
    }
  }

  return {
    enabled,
    sentryReady: !!sentry,
    analyticsEndpoint: analyticsEndpoint || null,
  };
}

export function resetTelemetryForTests() {
  initialized = false;
  enabled = false;
  sentry = null;
  currentScreen = null;
  eventQueue = [];
  analyticsEndpoint = null;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
}

export function captureException(error, context = {}) {
  const normalized = error instanceof Error ? error : new Error(String(error));
  if (sentry?.captureException) {
    try {
      sentry.captureException(normalized, { extra: sanitizeTelemetryValue(context) });
    } catch {
      // never throw from telemetry
    }
  }
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn('[telemetry] exception:', normalized.message, context);
  }
  return normalized;
}

export function trackEvent(name, properties = {}) {
  if (!initialized || !enabled) return null;
  const event = {
    name: String(name),
    properties: sanitizeTelemetryValue(properties) || {},
    screen: currentScreen,
    timestamp: Date.now(),
  };
  eventQueue = [...eventQueue, event].slice(-maxQueueSize);
  scheduleFlush();
  return event;
}

function scheduleFlush() {
  if (!analyticsEndpoint || flushTimer) return;
  if (typeof setTimeout !== 'function') return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushTelemetry();
  }, FLUSH_DEBOUNCE_MS);
}

/**
 * Sends any queued events to the configured analytics endpoint. No-op (and no
 * network traffic) unless an endpoint is configured and telemetry is enabled.
 */
export async function flushTelemetry() {
  if (!enabled || !analyticsEndpoint || eventQueue.length === 0) return;
  const batch = [...eventQueue];
  try {
    await fetch(analyticsEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: batch }),
    });
    // Drop only the events we actually sent; keep any appended during the request.
    eventQueue = eventQueue.slice(batch.length);
  } catch {
    // Keep the queue so events retry on the next flush.
  }
}

export function trackScreen(screenName) {
  currentScreen = screenName || null;
  return trackEvent('screen_view', { screen: screenName });
}

export function attachGlobalErrorHandler() {
  if (typeof global === 'undefined') return () => {};
  const ErrorUtilsRef = global.ErrorUtils;
  if (!ErrorUtilsRef?.setGlobalHandler || ErrorUtilsRef.__bydropPatched) return () => {};
  const previousHandler = ErrorUtilsRef.getGlobalHandler?.();
  ErrorUtilsRef.__bydropPatched = true;
  ErrorUtilsRef.setGlobalHandler((error, isFatal) => {
    captureException(error, { fatal: !!isFatal, source: 'global' });
    if (previousHandler) previousHandler(error, isFatal);
  });
  return () => {
    if (ErrorUtilsRef?.setGlobalHandler) {
      ErrorUtilsRef.setGlobalHandler(previousHandler || (() => {}));
    }
    ErrorUtilsRef.__bydropPatched = false;
  };
}
