# Testing Guide

## Unit & component tests (Jest + RNTL)

Run:

```bash
npm test
npm run test:ci   # CI mode with coverage
```

Suites cover:

- `src/utils/__tests__/time.test.js` — time formatting, next occurrence, countdowns
- `src/utils/__tests__/wakeAnalytics.test.js` — wake analytics aggregation
- `src/utils/__tests__/accessibility.test.ts` — WCAG contrast and accessibility helpers
- `src/services/__tests__/storage.test.js` — AsyncStorage persistence/export defaults
- `src/services/__tests__/telemetry.test.js` — opt-in gating, sanitization, queue
- `src/services/__tests__/appShortcuts.test.js` — deep link parsing
- `src/services/__tests__/weather.test.js` — demo fallback, live API mapping, caching and failure fallback
- `src/components/__tests__/components.test.jsx` — EmptyState, GlassCard, ChallengeSelector, accessible slider
- `src/components/challenges/__tests__/MathChallenge.test.jsx` — keypad input, clearing, correct/wrong answer flow

### Coverage note

The ~80% line coverage goal applies to pure logic, utilities and components. Locally measured coverage is high for those modules (`src/utils` ~96%, `EmptyState`/`GlassCard` ~90%+, `appShortcuts`/`weather`/`storage`/`telemetry` ~85–97%). Overall coverage across `collectCoverageFrom` is lower (~49% statements/lines) because it also includes native-backed hooks/services (`useResponsive`, `useAppShortcuts`, `alarmScheduler`, `audioEngine`, `challenges.js`) that currently have no unit tests and rely on Jest mocks or physical-device/Maestro verification. Add tests or narrow `collectCoverageFrom` as that logic becomes testable.

## Maestro E2E flows

Flows live in `.maestro/`:

| Flow | Covers |
|---|---|
| `01-create-alarm.yaml` | Skip onboarding, create an alarm, assert alarm card |
| `02-alarm-ringing-challenge.yaml` | Create alarm with Math (Easy), preview ring, keypad input/backspace, snooze challenge → snooze banner |
| `03-alarm-ringing-dismiss.yaml` | Plain alarm preview ring, slide-to-dismiss control visible, stop → snooze |
| `04-timer-focus.yaml` | Timer preset start/pause; focus start/pause/reset |
| `05-stats-settings.yaml` | Stats empty state and Settings navigation |

Requirements:

- A development/production build installed on an iOS simulator or Android emulator with app id `com.bydrop.alarm`.
- [Maestro CLI](https://maestro.mobile.dev/) installed.

Run all flows:

```bash
maestro test .maestro
```

Run one flow:

```bash
maestro test .maestro/01-create-alarm.yaml
```

Notes:

- Flows assume a clean install (`clearState: true`) and skip onboarding via `onboarding-skip-button`. This button only marks onboarding complete; it does not grant permissions, avoiding system permission dialogs in E2E.
- Alarm card IDs are dynamic (`alarm-card-<id>`, `alarm-more-<id>`); flows use regex selectors.
- Preview Alarm Ring uses in-app ringing; it does not require waiting for a scheduled notification. Background/notification delivery still needs the manual device checks in [`STORE_SUBMISSION_CHECKLIST.md`](./STORE_SUBMISSION_CHECKLIST.md).
- Maestro flows were authored and linted against the current testIDs but have **not** been executed on a simulator/device in this environment (no emulator/Maestro CLI available). Run them before store submission and update selectors if native text differs.

## Manual device testing checklist

Because Jest and Maestro cannot validate native alarm/audio/permission behavior, perform these on physical devices before release:

1. Schedule an alarm 2 minutes ahead, lock the screen, confirm full-screen notification + sound + vibration; unlock and complete each challenge type.
2. Test background/foreground transitions, snooze, turn-off, skip-next, repeat days and DST/timezone changes.
3. Test camera QR/barcode permissions (grant/deny), NFC tag scan, shake detection, motion permission denial fallback.
4. Test timer/focus completion sounds, sleep sound previews and bedtime reminder.
5. Test app shortcuts from a cold start and while running.
6. Test offline/airplane mode, JSON export/import, custom sound import on both platforms.
7. Run VoiceOver/TalkBack, reduced motion, large font scale and contrast checks; profile performance (see store checklist).

## CI

`.github/workflows/ci.yml` runs on PRs and `main` pushes:

- `npm ci`
- `npm run lint`
- `npm run typecheck`
- `npm run test:ci`
- `npx expo-doctor`
- Website: `npm ci --no-audit --no-fund`, `npm run lint`, `npm run build` (uses the committed `website/package-lock.json`; `website/.eslintrc.json` configures `next/core-web-vitals` non-interactively)
