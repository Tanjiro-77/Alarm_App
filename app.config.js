/**
 * Dynamic Expo config layered on top of app.json.
 *
 * Environment variables (set locally or in EAS build environment):
 *   EXPO_PUBLIC_APP_DOMAIN    e.g. "bydropalarm.app" - enables Universal Links
 *                             (iOS associatedDomains) and Android App Links.
 *   EAS_PROJECT_ID            real EAS project UUID (optional override).
 *   EXPO_OWNER                Expo account/organization name (optional override).
 */
module.exports = ({ config }) => {
  const next = { ...config };

  const rawDomain = process.env.EXPO_PUBLIC_APP_DOMAIN;
  if (rawDomain) {
    const domain = rawDomain
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .trim()
      .toLowerCase();

    if (domain) {
      next.ios = {
        ...next.ios,
        associatedDomains: [`applinks:${domain}`],
      };

      const existingFilters = next.android?.intentFilters || [];
      const hasFilter = existingFilters.some((filter) =>
        (filter.data || []).some((entry) => entry.host === domain)
      );

      next.android = {
        ...next.android,
        intentFilters: hasFilter
          ? existingFilters
          : [
              ...existingFilters,
              {
                action: 'VIEW',
                autoVerify: true,
                data: [{ scheme: 'https', host: domain, pathPrefix: '/' }],
                category: ['BROWSABLE', 'DEFAULT'],
              },
            ],
      };
    }
  }

  if (process.env.EXPO_OWNER) {
    next.owner = process.env.EXPO_OWNER;
  }

  if (process.env.EAS_PROJECT_ID) {
    next.extra = {
      ...(next.extra || {}),
      eas: {
        ...((next.extra && next.extra.eas) || {}),
        projectId: process.env.EAS_PROJECT_ID,
      },
    };
  }

  return next;
};
