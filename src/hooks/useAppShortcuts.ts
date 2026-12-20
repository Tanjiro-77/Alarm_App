import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { getInitialShortcutHref, subscribeToShortcuts } from '../services/appShortcuts';

/**
 * Navigates to the screen requested by a home-screen app shortcut.
 */
export function useAppShortcuts(enabled = true) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;

    getInitialShortcutHref().then((href) => {
      if (active && href) {
        router.push(href);
      }
    });

    const unsubscribe = subscribeToShortcuts((href) => {
      router.push(href);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [enabled, router]);
}
