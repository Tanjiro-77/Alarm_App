# Changelog

All notable changes to **Mornix** are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.1.0] — 2026-12-31

### Added
- **Full Apple iOS 26 Liquid Glass UI**: floating capsule dock with long-press **Timer** popover (`Timer / Stopwatch / World`) and droplet-morph animation, optical glint `GlassButton` / `GlassIconButton`, spring `GlassSheet`, and drag-to-slide `GlowSwitch` (`PanResponder`).
- **Continuous Android Alarm Engine** (`plugins/withNativeAlarmEngine.js`):
  - Physical volume-button `onKeyDown` hook (`Snooze / Silence / Ignore`).
  - Lock-screen wake override (`setShowWhenLocked` / `setTurnScreenOn` / `FLAG_KEEP_SCREEN_ON`).
  - `MornixBootReceiver.kt` reboot & timezone auto-resync.
  - `MornixWakeUpCheckReceiver.kt` anti-oversleep `"Still awake?"` follow-up check (re-rings after 90s).
  - `MornixQuickTileService.kt` Android Quick Settings tile.
- **Smart Alarm & Daily Productivity**:
  - **Smart Snooze Shrinking** (`10m → 5m → 3m…`) and **Multi-Stage Alarm Audio** (25s *Zen Bowl* → full ringtone).
  - **24-Hour Alarm Timeline** on Alarms tab (`AlarmTimeline24h.jsx`).
  - **Natural-Text Quick Alarm & Exam Countdowns** (`QuickToolsModal.jsx`, `quickAlarmParser.js`).
  - **Morning Briefing** (`expo-speech` readout, weather, outfit tip, streak & **1-tap Mood Check-In**).
  - **Morning Routine Timer Flow** (`MorningRoutineModal.jsx`) with chained countdowns & step editor.
  - **4-Track Ambient Sound Mixer** (`SoundMixerSheet.jsx`): *Rain*, *Brown Noise*, *Wind Chimes*, *Fireplace* + presets.
  - **Holidays & Skip Days Calendar** (`HolidayCalendarSheet.jsx`).
  - **Sunrise / Sunset Auto-Theme** using cached local sun times.
  - **Light-Sensor Bedside Auto-Dim** (`AUTO` button in `NightstandModal.jsx`).
  - **Ongoing Timer & Focus Android Notifications** (`ongoingTimerNotification.js`).
  - **OEM Battery Guide** inside `ReliabilityWizard.jsx` (`Xiaomi / MIUI`, `Samsung`, `OnePlus`, `Realme / Oppo`, `Vivo / iQOO`, `Pixel / Moto`).
- **5 Experimental Android Home Screen Widgets** (`plugins/withAndroidWidgets.js` + `src/app/widgets.jsx`): Clock & Next Alarm (`4×2`), Quick Dock (`4×1`), Weather & Alarm (`2×2`), Quick Actions Bar with native `20m Nap` (`4×1`), and Wake Streak (`2×2`). Marked **EXPERIMENTAL** in Settings & studio; live previews work in Expo Go, pinning requires an Android APK/dev build.
- **Upgraded Weather Card**: saved `°C / °F` unit toggle, atmospheric sky glow, L→H range bar, silent spinning refresh, curved SVG sun arc with countdown, interactive hourly sparkline, and expandable 7-day forecast.
- **Stats Mood Breakdown**: null-safe **Morning Mood** card (`Fresh / Okay / Tired`) from Morning Briefing check-ins.
- **Website & Store Readiness**: updated Next.js site (`website/`), `PLAY_STORE_ASO.md`, and `STORE_SUBMISSION_CHECKLIST.md` to `v1.1.0` (`versionCode: 3`).

### Fixed
- **Short Alarm Audio**: extended all **15 audible alarm tones** to seamless **28-second loops** (`9.55 MB` total — still `14.54 MB` smaller than the original `24.09 MB`), bumped Android alarm notification channels to `-v3`, and aligned Expo Go fallback follow-up rings to every `29s`.
- **ON/OFF Switch Multi-Tap Bug**: fixed nested Android `Pressable` contention in `GlowSwitch.jsx` and stale `alarmsRef.current` / blocking sync in `AlarmContext.tsx`.
- **Sleep Heading**: fixed raw `sleep.title` key in `sleep.jsx` and added `sleep.title` across all 6 languages in `i18n.js`.
- **Weather Regression & Tab Bar Error**: fixed `Cannot read property 'emit' of undefined` on Expo Router 58 custom tab bar and restored `autoLocation` weather props.
- **Malformed History Crash**: guarded `null` entries in `stats.jsx` mood filter.

### Changed
- **Performance**: made `LiquidBackdrop` GPU-static on Android for locked 60fps scrolling; collapsed tall `ReliabilityWizard` inside Settings and removed duplicate onboarding row.
- **APK Cleanup**: removed unreferenced `alarm_cyber.wav` and `alarm_urgency.wav`.

## [1.0.2] — 2026-04-01
- Added GitHub Actions Android APK workflow, replay onboarding tour, updated privacy/terms, and keyless Open-Meteo weather & AQI.

## [1.0.1] — 2026-03-15
- Added Combo Mission chaining, Wake-Up Check, Sound Power-Up, Anti-Cheat guard, 3s Emergency Stop, and full 9-mission suite.

## [1.0.0] — 2026-03-01
- Initial offline-first smart alarm release with repeating alarms, sleep sounds, Focus Pomodoro, timers, stopwatch, world clock, and wake analytics.
