# ByDrop Alarm - Production Readiness Plan (Historical)

> This planning document originally proposed home-screen widgets, Live Activities and StandBy support. Those plans were cancelled and the experimental widget code/assets were removed at the user's request. For the current plan and remaining manual work, use [`TODO.md`](../TODO.md), [`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md), [`docs/STORE_SUBMISSION_CHECKLIST.md`](../docs/STORE_SUBMISSION_CHECKLIST.md) and [`docs/TESTING.md`](../docs/TESTING.md).

## Current focus areas

1. **Release engineering** - EAS development/internal/production builds, tag-driven GitHub Actions build, EAS Submit workflow (`EXPO_TOKEN` secret).
2. **Domain & deep links** - deploy `website/`, fill `.well-known/apple-app-site-association` and `.well-known/assetlinks.json`, set `EXPO_PUBLIC_APP_DOMAIN`.
3. **Store readiness** - final screenshots, 30-second preview video, Play feature graphic (1024x500), listing copy, privacy/data-safety/age-rating forms, TestFlight and Play testing tracks.
4. **Quality** - Jest + RNTL suites, Maestro smoke flows, manual device matrix for alarms/notifications/permissions/NFC/camera, accessibility audit and performance profiling.
5. **Observability (optional, opt-in)** - Sentry crash reporting and analytics endpoint are wired through `src/services/telemetry.js` but ship disabled unless configured and enabled by the user.
6. **Compliance** - privacy/terms hosted pages; remove unused permissions; no tracking SDKs by default.

## Platform features status

- App shortcuts (home-screen long-press quick actions): implemented via `plugins/withAppShortcuts.js` and `src/services/appShortcuts.js`.
- Home-screen widgets, Live Activities, Dynamic Island, StandBy: not implemented and removed from scope.
