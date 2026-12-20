/**
 * Dynamic Expo config layered on top of app.json.
 *
 * Set EXPO_PUBLIC_APP_DOMAIN (e.g. "bydropalarm.com") in your EAS/build
 * environment to enable Universal Links (iOS) and App Links (Android).
 * Without it, no associated domain is declared so we never ship a domain
 * we do not control.
 */
module.exports = ({ config }) => {
  const rawDomain = process.env.EXPO_PUBLIC_APP_DOMAIN;
  if (!rawDomain) {
    return config;
  }

  const domain = rawDomain
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .trim()
    .toLowerCase();

  if (!domain) {
    return config;
  }

  const ios = {
    ...config.ios,
    associatedDomains: [`applinks:${domain}`],
  };

  const existingFilters = config.android?.intentFilters || [];
  const hasFilter = existingFilters.some((filter) =>
    (filter.data || []).some((entry) => entry.host === domain)
  );

  const android = {
    ...config.android,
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

  return {
    ...config,
    ios,
    android,
  };
};
