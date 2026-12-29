import { Share } from 'react-native';
import { getItem, setItem } from './storage';

const REVIEW_STATE_KEY = '@mornix_review_prompt_v1';

let StoreReview = null;
try {
  // Optional: works automatically when expo-store-review is installed.
  StoreReview = require('expo-store-review');
} catch {
  StoreReview = null;
}

/**
 * Triggers a polite Google Play / App Store in-app review prompt only after
 * positive on-time wake-up milestones (3rd, 7th, 15th on-time wake).
 */
export async function maybeRequestStoreReview(onTimeCount = 0) {
  const milestones = [3, 7, 15];
  if (!milestones.includes(onTimeCount)) return false;

  try {
    const raw = await getItem(REVIEW_STATE_KEY);
    const state = raw ? JSON.parse(raw) : {};
    if (state.lastMilestonePrompted === onTimeCount) return false;

    if (StoreReview?.isAvailableAsync) {
      const available = await StoreReview.isAvailableAsync();
      if (available && StoreReview.requestReview) {
        await StoreReview.requestReview();
        await setItem(
          REVIEW_STATE_KEY,
          JSON.stringify({ lastMilestonePrompted: onTimeCount, at: Date.now() })
        );
        return true;
      }
    }
  } catch {
    // Graceful no-op when review API is unavailable (web / Expo Go)
  }
  return false;
}

/**
 * 1-tap shareable wake-up streak summary for WhatsApp, Instagram Stories, and Shorts.
 */
export async function shareWakeStreak({ streak = 0, onTimeRate = 0, total = 0, bestStreak = 0 } = {}) {
  const headline =
    streak > 0
      ? `🔥 ${streak}-day on-time wake-up streak on Mornix!`
      : `⏰ Tracking my mornings with Mornix!`;

  const details = [
    `On-time rate: ${Math.round(onTimeRate)}%`,
    bestStreak > 0 ? `Best streak: ${bestStreak} days` : null,
    total > 0 ? `Mornings logged: ${total}` : null,
    '',
    'Zero ads. Zero subscriptions. Every wake-up mission free.',
    'https://mornix-swart.vercel.app/',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    await Share.share({
      title: 'My Mornix Wake-Up Streak',
      message: `${headline}\n${details}`,
    });
    return true;
  } catch {
    return false;
  }
}
