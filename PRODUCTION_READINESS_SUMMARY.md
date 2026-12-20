# ByDrop Alarm - Production Readiness Summary

> Historical summary replaced. It previously claimed widget/Live Activity/StandBy implementations that were subsequently removed.

See the current status and follow-ups in:

- [`TODO.md`](../TODO.md)
- [`README.md`](../README.md)
- [`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md)
- [`docs/STORE_SUBMISSION_CHECKLIST.md`](../docs/STORE_SUBMISSION_CHECKLIST.md)
- [`docs/TESTING.md`](../docs/TESTING.md)

## Implemented in code

- Alarm CRUD, repeats, snooze, skip-next, power nap, nightstand clock, custom sounds, alarm profiles
- Six wake-up challenges (Math, Memory, Shake, QR, NFC, Barcode) and smart alarm
- Focus/Pomodoro, Timer, Stopwatch, World Clock, Sleep tab/bedtime routine/sleep sounds
- Wake-history analytics and visual polish components (empty/loading/error states)
- Accessibility helpers (WCAG contrast, font scale, accessible slider, screen-reader/motion hooks) and responsive layouts
- App shortcuts via local Expo config plugins
- Removed unused/misleading permissions and removed experimental widget code/assets
- Next.js 14 marketing website with env-driven links, privacy/terms pages and `.well-known` templates
- Jest/RNTL unit & component tests, Maestro flows, GitHub Actions CI and EAS workflows, opt-in telemetry facade

## Requires manual completion

- Domain purchase/DNS, hosting and real Team ID / Android SHA-256 values in `.well-known`
- EAS development/production builds on physical devices
- App Store Connect and Play Console setup, assets (screenshots, 30s preview video, final Play feature graphic), store forms and submissions
- Manual device QA matrix, accessibility audit (VoiceOver/TalkBack), performance profiling
- Real Sentry DSN / analytics endpoint / OpenWeatherMap API key (optional)
