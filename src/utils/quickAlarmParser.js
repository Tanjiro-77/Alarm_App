/**
 * Lightweight natural-text alarm parser (works 100% offline, zero API calls).
 * Supports phrases like:
 *   "wake me in 45 min"
 *   "in 2 hours nap"
 *   "alarm at 6:15 am study"
 *   "7:30 pm gym"
 *   "at 5:45"
 */
export function parseQuickAlarmText(input, now = new Date()) {
  const raw = String(input || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();

  // Pattern 1: relative ("in 45 min", "in 1h 30m", "in 2 hours")
  const relMatch = lower.match(
    /\bin\s+(?:(\d{1,2})\s*(?:h|hr|hrs|hour|hours))?\s*(?:(\d{1,3})\s*(?:m|min|mins|minute|minutes))?\b/
  );
  if (relMatch && (relMatch[1] || relMatch[2])) {
    const hrs = Number(relMatch[1] || 0);
    const mins = Number(relMatch[2] || 0);
    const totalMins = hrs * 60 + mins;
    if (totalMins > 0 && totalMins <= 24 * 60) {
      const target = new Date(now.getTime() + totalMins * 60 * 1000);
      const label = raw
        .replace(relMatch[0], '')
        .replace(/\b(wake me|set an alarm|set alarm|alarm|for|please)\b/gi, '')
        .trim();
      return {
        hour: target.getHours(),
        minute: target.getMinutes(),
        label: label ? label.charAt(0).toUpperCase() + label.slice(1) : `${totalMins}m Alarm`,
        repeatDays: [],
        summary: `In ${hrs > 0 ? `${hrs}h ` : ''}${mins > 0 ? `${mins}m` : ''}`.trim(),
      };
    }
  }

  // Pattern 2: clock time ("6:15 am", "7:30 pm", "18:45", "at 6 am")
  const timeMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
  if (!timeMatch) return null;

  let hour = Number(timeMatch[1]);
  const minute = timeMatch[2] ? Number(timeMatch[2]) : 0;
  const meridiem = timeMatch[3];

  if (minute < 0 || minute > 59 || hour < 0 || hour > 23) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
  } else if (!timeMatch[2] && !/\bat\b/.test(lower)) {
    // Avoid parsing random bare numbers like "42" with no colon or "at"
    return null;
  }

  const cleanedLabel = raw
    .replace(timeMatch[0], '')
    .replace(/\b(wake me up|wake me|set an alarm|set alarm|alarm|tomorrow|today|at|for|please)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const candidate = new Date(now);
  candidate.setHours(hour, minute, 0, 0);
  const isTomorrow = candidate.getTime() <= now.getTime() || lower.includes('tomorrow');

  return {
    hour,
    minute,
    label: cleanedLabel
      ? cleanedLabel.charAt(0).toUpperCase() + cleanedLabel.slice(1)
      : 'Quick Alarm',
    repeatDays: [],
    summary: isTomorrow ? 'Tomorrow' : 'Today',
  };
}

/**
 * Computes shrinking snooze minutes so heavy sleepers can't snooze infinitely.
 * Example: base=10 -> 10, 5, 3, 2, 1. base=5 -> 5, 3, 2, 1.
 */
export function getShrunkSnoozeMinutes(baseMinutes = 5, usedSnoozes = 0, enabled = true) {
  const base = Math.max(1, Number(baseMinutes) || 5);
  if (!enabled || usedSnoozes <= 0) return base;
  const steps = Math.max(0, Number(usedSnoozes) || 0);
  const factor = Math.pow(0.6, steps);
  return Math.max(1, Math.round(base * factor));
}
