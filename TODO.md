# ByDrop Alarm — Status & Remaining Work

Legend: `[x]` implemented in repo (code/config/docs), `[ ]` still open (mostly manual account/device/store work). See `docs/DEPLOYMENT.md`, `docs/STORE_SUBMISSION_CHECKLIST.md` and `docs/TESTING.md` for details.

## Done in code

### Core features
- [x] Alarms, snooze, repeat days, skip-next, quick power nap, nightstand clock
- [x] Wake-up challenges: Math, Memory, Shake, QR, NFC, Barcode
- [x] Barcode/QR migrated from deprecated `expo-barcode-scanner` to `expo-camera` `CameraView`
- [x] NFC challenge via `react-native-nfc-manager` with iOS NFC usage description/entitlement and Android NFC permission
- [x] Smart alarm / sleep phase detection
- [x] Focus/Pomodoro with statistics, Timer, Stopwatch, World Clock
- [x] Alarm profiles/groups, bedtime routine builder, sleep sounds, custom sound import
- [x] Wake history analytics (on-time rate, streaks, consistency, snooze breakdown, per-alarm effectiveness)
- [x] App shortcuts (iOS `UIApplicationShortcutItems` + AppDelegate forwarding, Android `res/xml/shortcuts.xml`, JS handling via `src/services/appShortcuts.js` / `useAppShortcuts`)
- [x] Responsive container padding/max-width across tabs, tablet/landscape/foldable hooks
- [x] Visual polish: EmptyState, GlassCard, loading/error states, animated components
- [x] Accessibility: real WCAG contrast ratio, real font scale hook, PanResponder AccessibleSlider, screen-reader/reduce-motion hooks
- [x] Privacy/telemetry: opt-in diagnostics default off, sanitized events, lazy Sentry facade, weather key via env with demo fallback
- [x] Removed misleading permissions (microphone, Face ID, Android body sensors/foreground service); kept camera, motion, NFC and alarm permissions only
- [x] Removed experimental widget code, config plugin references and widget assets (`assets/widgets/`, `src/components/widgets/`)

### Quality & automation
- [x] Jest + RNTL test suites (time, wake analytics, storage, telemetry, shortcuts, weather, accessibility, components)
- [x] Maestro E2E flows for create alarm, ringing + math challenge, plain ringing, timer/focus, stats/settings
- [x] GitHub Actions CI (lint, typecheck, Jest with coverage, expo-doctor, website lint/build)
- [x] GitHub Actions EAS build on `v*` tags + manual submit workflow
- [x] ESLint config with Jest globals and React 19 compiler rule tuning; lint errors resolved
- [x] `expo-doctor` 20/20 checks passed (last local run)
- [x] Domain/App Links config via `app.config.js` (`EXPO_PUBLIC_APP_DOMAIN`, `EXPO_OWNER`, `EAS_PROJECT_ID`)
- [x] `.env.example` and deployment/testing/store docs; README rewritten

### Website & store prep
- [x] Next.js upgraded to 14.2.35; env-driven site URL, store links, emails and social links; placeholder secrets removed
- [x] Legal pages updated for real permissions, optional diagnostics, weather network use and contact emails
- [x] `.well-known` AASA + assetlinks templates with clear placeholders
- [x] Store asset generator script; OG image + Play feature graphic placeholders in `store-assets/`
- [x] Store submission checklist, deployment guide and manual QA/a11y/performance checklists documented

## Remaining — manual / external steps

### Accounts, domain and store
- [ ] Confirm Expo account/project ownership (`owner`/`projectId` in `app.json`) and log in with EAS
- [ ] Buy/configure real domain + DNS + hosting; deploy `website/` (`npm ci && npm run build`, publish `out/`)
- [ ] Replace `TEAMID` in `website/public/.well-known/apple-app-site-association` with real Apple Team ID
- [ ] Replace `REPLACE_WITH_ANDROID_SHA256_FINGERPRINT` in `website/public/.well-known/assetlinks.json` with Play App Signing SHA-256
- [ ] Set `EXPO_PUBLIC_APP_DOMAIN` and other env vars in EAS; verify hosted privacy/terms URLs
- [ ] Configure Sentry (`npx expo install @sentry/react-native` + real DSN) and/or analytics endpoint if desired
- [ ] Provide OpenWeatherMap API key for live weather (otherwise demo data is shown)
- [ ] Obtain a real OpenWeatherMap key; remove/rotate the old hardcoded key that was previously in source (now removed) if it was real

### Builds & store submission
- [ ] Run `eas build --profile development` and test on physical iOS/Android devices
- [ ] Configure App Store Connect and Play Console app records, signing credentials and EAS Submit credentials
- [ ] Configure `EXPO_TOKEN` GitHub secret; push a `v*` tag to trigger EAS build
- [ ] Capture final screenshots (iPhone 6.9", iPad 13", Android phone/tablet) and a 30s preview video
- [ ] Replace generated Play feature graphic/OG placeholder with final design exports
- [ ] Complete App Privacy / Data Safety / age rating / export compliance / content rating forms
- [ ] Upload builds to TestFlight and Play Internal testing; run manual QA matrix
- [ ] Submit to App Store review and Google Play review

### Manual QA
- [ ] Run Maestro flows on iOS simulator + Android emulator with a dev build
- [ ] Physical-device alarm/notification/snooze/challenge/permission tests on 5+ devices
- [ ] VoiceOver + TalkBack accessibility audit, Dynamic Type/reduce-motion/contrast/touch-target verification
- [ ] Performance profiling and battery/background reliability testing
- [x] Website lint + build validated locally; Vercel config fixed (removed `output: 'export'` + `outputDirectory` so Vercel's Next.js pipeline works; `.well-known/*`, privacy and terms pages are prerendered/served from `public/`)
- [ ] Run website CI job in GitHub Actions and perform production deploy smoke test
