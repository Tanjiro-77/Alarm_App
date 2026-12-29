import { useCallback } from 'react';
import { useAlarmStore } from '../context/AlarmContext';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, translate } from '../constants/i18n';

export function useTranslation() {
  let store = null;
  // Always invoked on every render; try/catch only guards usage outside AlarmProvider (e.g. unit tests).
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    store = useAlarmStore();
  } catch {
    store = null;
  }

  const rawLang = store?.settings?.language;
  const lang = rawLang && TRANSLATIONS[rawLang] ? rawLang : 'en';
  const updateSettings = store?.updateSettings;

  const t = useCallback(
    (key, fallback) => translate(lang, key, fallback),
    [lang]
  );

  const setLanguage = useCallback(
    async (nextLang) => {
      if (!nextLang || !TRANSLATIONS[nextLang] || typeof updateSettings !== 'function') {
        return;
      }
      await updateSettings({ language: nextLang });
    },
    [updateSettings]
  );

  return {
    t,
    lang,
    setLanguage,
    languages: SUPPORTED_LANGUAGES,
  };
}

export default useTranslation;
