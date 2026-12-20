# ByDrop Alarm — Store Submission Checklist

Items below mix code-ready work and **MANUAL** account/design/device work. Nothing here has been submitted to the App Store or Google Play yet.

## 1. App identity & signing

- [ ] Confirm bundle/package ID `com.bydrop.alarm` and app name **ByDrop Alarm** in App Store Connect and Play Console.
- [ ] **MANUAL:** Enroll in Apple Developer Program; create app record in App Store Connect.
- [ ] **MANUAL:** Create app in Google Play Console; enable Play App Signing.
- [ ] **MANUAL:** Configure signing credentials with `eas credentials` (iOS distribution certificate + provisioning profile; Android upload keystore).
- [ ] Verify `app.json` version `2.0.0` / iOS build number `1` / Android versionCode `1` (EAS `production` auto-increments).
- [ ] Export compliance: `ITSAppUsesNonExemptEncryption` is set to `false` in `app.json`; confirm no custom encryption is added.
- [ ] Confirm no unused permissions are requested: microphone, Face ID, Android body sensors and foreground service permissions are removed; camera, motion and NFC remain with usage descriptions.

## 2. Assets to prepare (design exports)

| Asset | Spec | Current repo state | Action |
|---|---|---|---|
| App icon | 1024×1024 PNG, no alpha, no rounded corners (Apple); adaptive icon foreground/background for Android | `assets/icon.png`, `assets/adaptive-icon.png` exist | **MANUAL:** Replace with final brand artwork if needed |
| iOS screenshots | 6.9" iPhone (1320×2868 or 1290×2796) required; 6.5" iPhone optional; 13" iPad (2048×2732) required because `supportsTablet: true` | `screenshots/` contains older captures | **MANUAL:** Recapture final screens on device/simulator |
| Android phone screenshots | 16:9 or 9:16 PNG/JPEG, min side 320px, max 3840px; at least 4 phone screenshots | None final | **MANUAL:** Capture on Pixel/emulator |
| Android tablet screenshots | 7" and 10" if tablet layouts are advertised | None final | **MANUAL:** Capture on tablet/emulator |
| App preview video | 15–30 seconds, 1080×1920 portrait or 1920×1080 landscape, H.264 `.mov`/`.mp4`; Google Play accepts a YouTube URL | None | **MANUAL:** Record and edit a 30s preview showing alarm → challenge → dismiss |
| Play feature graphic | 1024×500 PNG/JPEG (no transparency) | `store-assets/play-feature-graphic-1024x500.png` generated placeholder | **MANUAL:** Replace placeholder with final designed graphic (must not contain device frames or fake ratings) |
| Open Graph image | 1200×630 PNG | `website/public/og-image.png` generated placeholder | Optional replace |
| Website favicon | `.ico`/PNG in `website/public` | Check `website/` public assets | Optional final brand pass |

Regenerate placeholders with `npm run generate-assets` (Windows PowerShell) if needed. Never ship fabricated ratings/download counts or unlicensed third-party art in store assets.

## 3. Store listing copy

- [ ] App name: **ByDrop Alarm**
- [ ] Subtitle / short description (≤30 chars iOS / ≤80 chars Play): e.g. "Smart alarm with wake-up challenges"
- [ ] Full description: describe alarms, six wake-up challenges (math, memory, shake, QR, NFC, barcode), smart wake, focus/Pomodoro, timer/stopwatch/world clock, sleep routines/sounds, wake analytics, profiles, custom sounds and app shortcuts. Do **not** mention home-screen widgets, Live Activities or StandBy.
- [ ] Keywords (iOS, 100 chars): alarm, wake up, sleep, pomodoro, focus, timer, nightstand, routine
- [ ] Category: Utilities / Productivity (or Health & Fitness; avoid medical claims)
- [ ] Support URL / marketing URL: hosted website (`https://<domain>/`)
- [ ] Privacy Policy URL: `https://<domain>/privacy/` (must be live before submission)
- [ ] Terms of Service URL: `https://<domain>/terms/`
- [ ] Contact email: support/privacy/legal addresses in `website/.env.example` must be real monitored inboxes
- [ ] Copyright: `2026 ByDrop` (or your legal entity)

## 4. App Store Connect forms (MANUAL)

- [ ] App Privacy nutrition labels: data not collected by default; if optional diagnostics are enabled with Sentry/analytics, disclose diagnostics/crash data as optional and linked only if applicable. Review actual behavior after setting `EXPO_PUBLIC_SENTRY_DSN` / `EXPO_PUBLIC_ANALYTICS_ENDPOINT`.
- [ ] Age rating questionnaire (alarms/utilities; no objectionable content expected).
- [ ] Pricing and availability.
- [ ] App Review notes: explain challenge permissions (camera for QR/barcode, NFC, motion), how to test alarm ringing (create alarm → card menu → **Preview Alarm Ring**), and that no login is required.
- [ ] Demo account: not required (no account system).
- [ ] TestFlight build uploaded and internal testing completed before submitting to review.
- [ ] Export compliance answered in App Store Connect (matches `ITSAppUsesNonExemptEncryption: false`).

## 5. Google Play Console forms (MANUAL)

- [ ] App access: no restricted features/login needed.
- [ ] Ads declaration: **No ads**.
- [ ] Content rating questionnaire (IARC) — complete honestly.
- [ ] Target audience & content: not directed at children under 13.
- [ ] Data safety form: data stays on device; optional diagnostics only when user opts in; weather request goes to OpenWeatherMap; no data sold. Match actual configured telemetry.
- [ ] Government apps / financial features / health apps declarations: not applicable (avoid medical claims in listing).
- [ ] Photo/video permissions declaration: app only uses photo picker/document picker for custom sound import and export; verify no broad storage permission prompts at runtime.
- [ ] Upload App Bundle (`.aab`) to Internal testing track first, then Closed/Open testing, then Production.
- [ ] Create store listing with final screenshots, feature graphic and 30s preview video link if available.

## 6. Release verification (MANUAL, physical devices)

- [ ] Fresh install onboarding → skip and full onboarding → finish; permission prompts only appear when relevant features are used.
- [ ] Create/edit/delete/duplicate alarm; repeat days; skip next; sound preview; custom sound import.
- [ ] Background alarm fires with screen locked; full-screen notification; snooze banner; challenge (math, memory, shake, QR, barcode, NFC) completes and dismisses; wrong answers keep ringing.
- [ ] Preview Alarm Ring works from the alarm card action sheet.
- [ ] App shortcuts (long-press icon on iOS/Android) open the correct screens.
- [ ] Timer completion, focus Pomodoro phases, stopwatch, world clock, sleep sounds and bedtime reminder.
- [ ] Export/import JSON round-trip; data persists after app restart.
- [ ] Deep links / Universal Links (`https://<domain>/alarms`, etc.) open the app after AASA/assetlinks deployment.
- [ ] Offline mode: all core features work with airplane mode on.
- [ ] Health check: Sentry/analytics remain silent unless diagnostics enabled; weather shows demo fallback with no API key.

## 7. Accessibility audit (MANUAL)

- [ ] VoiceOver (iOS) pass over alarms, set alarm, ringing/challenge, settings, stats, timer and focus screens.
- [ ] TalkBack (Android) pass over the same screens; verify accessible labels/roles and live-region announcements.
- [ ] Dynamic Type / font scaling (200%) and screen-reader checks on key flows.
- [ ] Reduce Motion respected; contrast verify WCAG AA for primary text/buttons using `getContrastRatio` or an external checker.
- [ ] Touch targets ≥44pt iOS / ≥48dp Android.
- [ ] Color is not the only indicator (memory sequence/challenge states have labels or shapes).

## 8. Performance & reliability profiling (MANUAL)

- [ ] Cold start time on mid-range Android and older iPhone; check splash/font load.
- [ ] Profile alarms list scrolling, stats charts and challenge screens with React DevTools / Xcode Instruments / Android Studio Profiler; fix dropped frames.
- [ ] Check memory growth during a 25-minute focus session and repeated alarm previews.
- [ ] Drain test: schedule alarm overnight with battery optimization / Doze enabled; verify notification and audio reliability on at least 5 devices (Pixel, Samsung, Xiaomi/OnePlus, iPhone SE-class, iPhone Pro).
- [ ] Crash-free session test after enabling Sentry in a dev build (if configured).

## 9. Submission checklist

- [ ] `npm run lint`, `npm run typecheck`, `npm run test:ci`, `npx expo-doctor` all pass.
- [ ] Maestro E2E flows run on at least one Android emulator and iOS simulator (or documented device pass).
- [ ] Website deployed; privacy/terms URLs live; `.well-known` files contain real Team ID / SHA-256 fingerprints.
- [ ] Production builds uploaded to TestFlight and Play Internal testing.
- [ ] Review notes + store listing complete.
- [ ] Submit for review; monitor review feedback and staged rollout.
