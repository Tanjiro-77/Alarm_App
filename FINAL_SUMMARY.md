# ByDrop Alarm - Status Summary

This document previously listed experimental home-screen widget, Live Activity and StandBy code as implemented. That code, its dependencies and assets were **removed**.

For the current, authoritative status see:

- [`README.md`](../README.md) - features, setup, commands and project structure
- [`TODO.md`](../TODO.md) - what is implemented in code vs. remaining manual work
- [`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md) - environment, domain, EAS build and release steps
- [`docs/STORE_SUBMISSION_CHECKLIST.md`](../docs/STORE_SUBMISSION_CHECKLIST.md) - store assets, forms and manual QA/a11y/performance checks
- [`docs/TESTING.md`](../docs/TESTING.md) - Jest suites and Maestro E2E flows

## Snapshot

- **Core features**: alarms, six wake-up challenges (Math, Memory, Shake, QR, NFC, Barcode via `expo-camera` / `react-native-nfc-manager` / `expo-sensors`), smart alarm, focus/Pomodoro, timer, stopwatch, world clock, alarm profiles, bedtime routine, sleep sounds, custom sound import, wake analytics, app shortcuts (iOS `UIApplicationShortcutItems`, Android `res://xml/shortcuts.xml`).
- **Not included**: home-screen widgets, Live Activities, Dynamic Island, StandBy widgets (removed).
- **Quality**: Jest + RNTL suites, Maestro flows (authored, not yet executed on a device), GitHub Actions CI, EAS build/submit workflows, opt-in telemetry facade (disabled by default).
- **Manual follow-ups remain**: real EAS builds, device testing, store submissions, domain/DNS + `.well-known` real values, Sentry/OpenWeatherMap credentials, accessibility audit and performance profiling. See `TODO.md`.
