# Mornix

Smart alarm clock for iOS and Android built with **Expo SDK 58**, **React Native 0.88**, **Expo Router** and **JavaScript/TypeScript**.

**Website:** [mornix-swart.vercel.app](https://mornix-swart.vercel.app/) · **Privacy Policy:** [mornix-swart.vercel.app/privacy](https://mornix-swart.vercel.app/privacy) · **Terms:** [mornix-swart.vercel.app/terms](https://mornix-swart.vercel.app/terms)

Mornix helps you wake up on time with wake-up challenges, smart wake windows, bedtime routines, sleep sounds, focus sessions, timers, world clocks and wake-history analytics. Everything is stored locally on device by default.

## Screenshots

| | | | |
| :---: | :---: | :---: | :---: |
| ![Screenshot 1](./screenshots/1.png) | ![Screenshot 2](./screenshots/2.png) | ![Screenshot 3](./screenshots/3.png) | ![Screenshot 4](./screenshots/4.png) |
| ![Screenshot 5](./screenshots/5.png) | ![Screenshot 6](./screenshots/6.png) | ![Screenshot 7](./screenshots/7.png) | ![Screenshot 8](./screenshots/8.png) |

## Features

- **Alarms**: one-time and repeating alarms, labels, custom sounds, volume/crescendo, vibration patterns, snooze controls, skip-next, quick power nap and a full-screen nightstand clock.
- **Wake-up challenges**: 9 missions — math problems, memory sequence, shake-to-dismiss, typing affirmation, walk steps, photo spot, QR code, NFC tag, and barcode challenges with **Combo Mission chaining** (e.g., *Shake → Math → Steps*).
- **Heavy-sleeper reliability**: Wake-Up Check follow-up ring, Sound Power-Up (max-volume backup tone after 35s), Anti-Cheat edit lock, 3-second hold Emergency Stop, OEM Battery Reliability Check wizard, and a native Android `AlarmManager` / `ForegroundService` Expo config plugin (`plugins/withNativeAlarmEngine.js`).
- **Gentle wake window**: deterministic per-day earlier ring inside a configurable 10–60 min wake window (100% local).
- **Live weather (keyless)**: Open-Meteo real-time weather, AQI (`pm2_5`, `pm10`), UV index, wind direction/gusts, sunrise/sunset daylight bar, 12-hour forecast, and 7-day forecast with no API key required.
- **Focus / Pomodoro**: built-in and custom presets, session statistics and weekly charts.
- **Timer, stopwatch and world clock**: multiple timers with presets, lap timer and timezone preview.
- **Sleep tab**: bedtime routine builder, sleep-cycle calculator and offline sleep sounds library.
- **Wake analytics**: on-time rate, streaks, wake consistency, snooze breakdown and per-alarm effectiveness.
- **Alarm profiles**: Work Week, Weekend, Travel and custom profiles.
- **Custom sounds**: import MP3/WAV/M4A/AAC/OGG/FLAC files as alarm tones.
- **App shortcuts**: long-press home-screen quick actions (create alarm, start timer, open focus) configured through the local `plugins/withAppShortcuts.js` config plugin.
- **Personalisation**: six themes, optional 24-hour time, onboarding flow, streak-triggered Play Store review prompt, 1-tap Share Streak card, and JSON export/import.
- **Accessibility & layout**: screen-reader hooks, reduce-motion/font-scale support, WCAG contrast helpers, adjustable slider, and responsive tablet/landscape/foldable containers.

> Home-screen widgets / Live Activities / StandBy widgets are **not** included. The earlier experimental widget configuration and preview assets were removed; only the dependency-free app shortcuts integration remains.

## Tech stack

| Area | Stack |
|---|---|
| App framework | Expo SDK 58, React Native 0.88, Expo Router |
| Language | JavaScript / JSX + TypeScript hooks |
| Storage | `@react-native-async-storage/async-storage` |
| Alarms & timers | `expo-notifications`, `expo-task-manager`, `expo-audio` |
| Challenges | `expo-camera` (`CameraView`), `react-native-nfc-manager`, `expo-sensors` |
| UI | `react-native-svg`, `expo-linear-gradient`, `expo-blur`, Ubuntu Google Font |
| Testing | Jest + `jest-expo` + React Native Testing Library, Maestro E2E flows |
| CI/CD | GitHub Actions, EAS Build / EAS Submit |

## Getting started

```bash
npm install
cp .env.example .env.local   # optional: configure domain, weather, telemetry
npx expo start
```

Press `i` (iOS simulator), `a` (Android emulator) or `w` (web), or scan the QR code with Expo Go. Camera, NFC, native app shortcuts and native notification behaviour should be tested in a development build:

```bash
npx eas-cli build --profile development --platform all
```

See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for the full account, domain, environment and release setup.

## Environment variables

All variables are optional for local development; see [`.env.example`](./.env.example).

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_APP_DOMAIN` | Host used for iOS Universal Links and Android App Links (adds `associatedDomains` and auto-verify intent filters through `app.config.js`). |
| `EXPO_OWNER` / `EAS_PROJECT_ID` | Optional overrides for the Expo account / EAS project already present in `app.json`. |
| `EXPO_PUBLIC_OPENWEATHER_API_KEY` | Enables live weather from OpenWeatherMap; without it the app uses deterministic demo data. |
| `EXPO_PUBLIC_SENTRY_DSN` | Optional Sentry DSN. `@sentry/react-native` is lazily required only when a DSN is provided and the user opts in. |
| `EXPO_PUBLIC_ANALYTICS_ENDPOINT` | Optional privacy-friendly event endpoint; telemetry stays off until the user enables diagnostics in Settings. |

## Permissions

- **Notifications / exact alarms / full-screen intent / wake lock / boot completed** — alarm scheduling and reliable ringing.
- **Camera** — QR code and barcode wake-up challenges only.
- **Motion sensors** — shake-to-dismiss challenges and smart wake.
- **NFC** — NFC tag dismiss challenges.
- **File/media access** — custom sound import and JSON export/import only.

Microphone, Face ID and Android body-sensor/foreground-service permissions have been removed because the app does not use them.

## Quality checks

```bash
npm run lint          # ESLint (Expo config)
npm run typecheck     # TypeScript check
npm test              # Jest unit/component tests
npm run test:ci       # CI mode with coverage
npx expo-doctor       # Expo project health checks
npm run generate-assets  # Regenerate OG image + Play feature graphic placeholders (Windows)
```

Maestro E2E flows live in [`.maestro/`](./.maestro) (create alarm, ringing + math challenge, plain ringing, timer/focus, stats/settings). See [`docs/TESTING.md`](./docs/TESTING.md).

## CI/CD

- [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) — lint, typecheck, Jest with coverage, `expo-doctor`, plus website lint/build on pull requests and pushes to `main`.
- [`.github/workflows/eas-build.yml`](./.github/workflows/eas-build.yml) — EAS production build on `v*` tags or manual dispatch (requires the `EXPO_TOKEN` repository secret).
- [`.github/workflows/eas-submit.yml`](./.github/workflows/eas-submit.yml) — manually dispatched EAS Submit to TestFlight / Play (requires store credentials configured in EAS).

## Project structure

```
src/app/                 Expo Router screens and tab layout
src/components/          UI components, challenges, accessibility helpers
src/context/             AlarmContext (alarms, timers, settings, history, ringing)
src/constants/           Sounds, weather cities, challenge definitions, themes
src/hooks/               Responsive layout, accessibility, app shortcuts
src/services/            Scheduler, audio engine, storage, telemetry, weather, shortcuts
src/utils/               Time helpers and wake analytics
plugins/                 Expo config plugins (alarm capabilities, app shortcuts)
scripts/                 Sound + store asset generation scripts
website/                 Next.js marketing site (privacy/terms, download, .well-known templates)
store-assets/            Generated Play feature graphic placeholder to replace before release
.maestro/                Maestro E2E flows
docs/                    Deployment, store submission and testing guides
```

## Documentation

- [Deployment & release](./docs/DEPLOYMENT.md)
- [Store submission checklist](./docs/STORE_SUBMISSION_CHECKLIST.md)
- [Testing & E2E](./docs/TESTING.md)
- [TODO / manual follow-ups](./TODO.md)

## License

This project is licensed under the [MIT License](./LICENSE). See [NOTICE](./NOTICE) for design attribution and third-party asset scope.

## Credits & license

Code released under the [MIT License](./LICENSE). Original visual design inspiration: **Simple Alarm App Concept** by **Adrin** — see [NOTICE](./NOTICE) for design credit and third-party asset scope. App icon, generated Open Graph image and Play feature graphic placeholder are project assets; replace the generated placeholders with final artwork before store submission.
