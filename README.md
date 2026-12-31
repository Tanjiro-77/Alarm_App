# Mornix (`v1.1.0`)

![Version](https://img.shields.io/badge/version-1.1.0-0A84FF?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Android-30D158?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-5E5CE6?style=flat-square)
![Ads](https://img.shields.io/badge/ads-none-FF9F0A?style=flat-square)

**No-ads, offline-first Android alarm clock** crafted with an **Apple iOS 26 Liquid Glass UI**, built with **Expo SDK 58**, **React Native 0.88**, **Expo Router**, and a custom **Kotlin native `STREAM_ALARM` engine**.

**Version:** `1.1.0` (`versionCode: 3`) · **Package ID:** `com.mornix.app`  
**Website:** [mornix-swart.vercel.app](https://mornix-swart.vercel.app/) · **Privacy:** [mornix-swart.vercel.app/privacy](https://mornix-swart.vercel.app/privacy) · **Terms:** [mornix-swart.vercel.app/terms](https://mornix-swart.vercel.app/terms)  
**Target Stores:** **Google Play Store** (`.aab`) & **PhonePe Indus Appstore** (`.apk`)

<a href="https://indusapp.store/16i4761f"><img alt="Get it on PhonePe Appstore" src="https://docstore.indusappstore.com/public/external/developerdashboard-static/default_english.png" height="54" /></a>

> Zero ads · Zero subscriptions · Zero sign-in required · `RECORD_AUDIO` explicitly blocked.

---

## Screenshots

| | | | |
| :---: | :---: | :---: | :---: |
| ![Screenshot 1](./screenshots/1.png) | ![Screenshot 2](./screenshots/2.png) | ![Screenshot 3](./screenshots/3.png) | ![Screenshot 4](./screenshots/4.png) |
| ![Screenshot 5](./screenshots/5.png) | ![Screenshot 6](./screenshots/6.png) | ![Screenshot 7](./screenshots/7.png) | ![Screenshot 8](./screenshots/8.png) |

---

## Highlights & Features

### Core Alarm Engine (Android-First)
- **Continuous Alarm Ringing**: Every alarm tone is a seamless **28-second loop** (optimized to `11025 Hz` mono PCM WAV / `64 kbps` MP3 so notification channels ring for a full 28s each, chained for **10 continuous minutes** in Expo Go fallback mode). In native Android builds, `MornixAlarmService.kt` loops `MediaPlayer` infinitely on `STREAM_ALARM` with continuous vibration and `WakeLock` until you tap **Snooze** or **Stop**.
- **Native Hardware Controls** (`plugins/withNativeAlarmEngine.js`):
  - Physical **Volume Button** `onKeyDown` hook (`Snooze / Silence / Ignore`).
  - **Lock-screen wake override** (`setShowWhenLocked` / `setTurnScreenOn` / `FLAG_KEEP_SCREEN_ON`).
  - **Boot auto-resync** (`MornixBootReceiver.kt`) re-arms `AlarmManager.setAlarmClock` immediately after reboot or timezone change.
  - **Wake-Up Check** (`MornixWakeUpCheckReceiver.kt`): follow-up `"Still awake?"` check that re-rings loudly after 90s if ignored.
  - **Android Quick Settings Tile** (`MornixQuickTileService.kt`) in the notification shade.
- **Smart Snooze & Escalation**:
  - **Smart Snooze Shrinking** (`10m → 5m → 3m…`) so you can't accidentally snooze forever.
  - **Multi-Stage Alarm Audio** (gentle *Zen Bowl* for 25s → full selected alarm tone).
  - **Flip-to-Snooze** (accelerometer face-down detection) & **Flashlight Pulse** (camera torch).
  - **3-Second Hold Emergency Stop** & **Anti-Cheat Edit Lock**.

### 9 Free Wake-Up Missions + Combo Chaining
Stack multiple missions back-to-back (e.g., *Shake → Math → Steps*):
1. **Math Problems** (Easy / Medium / Hard)
2. **Memory Sequence** (color pattern recall)
3. **Shake Phone** (Light / Medium / Intense)
4. **Typing Affirmation**
5. **Walk Steps** (15 / 30 / 50 steps)
6. **Photo Spot**
7. **QR Code Scan**
8. **Barcode Scan**
9. **NFC Tag Tap**

### Daily Productivity, Study & Sleep Suite
- **24-Hour Alarm Timeline** showing your sleep window, current time needle, and tappable armed alarm pins.
- **Natural-Text Quick Alarm & Exam Countdowns** (`"in 45 min"`, `"6:15 am study"`, exam countdowns with 1-tap `5:30 AM` prep alarm).
- **Holidays & Skip Days Calendar** — tap dates in the next 28 days (or add `YYYY-MM-DD`) to auto-skip repeating alarms.
- **Morning Briefing** (`expo-speech` voice readout, greeting, live weather + outfit tip, streak, and **1-tap Morning Mood Check-In**).
- **Morning Routine Timer Flow** — chained countdown steps (*Drink Water → Brush → Stretch → Plan*) with custom step editor.
- **Interactive Apple-Style Weather & AQI** (keyless Open-Meteo): saved `°C / °F` toggle, dynamic sky atmosphere, L→H range bar, curved SVG sunrise/sunset arc, interactive hourly temperature sparkline, expandable 7-day forecast, US & EU AQI + pollutants (PM2.5, PM10, O₃, NO₂, CO).
- **Sleep Studio & 4-Track Ambient Sound Mixer**: layer *Rain*, *Brown Noise*, *Wind Chimes*, and *Fireplace* with touch-drag sliders & presets (*Deep Sleep*, *Study Focus*, *Cozy Cabin*), 60s smooth sleep fade-out, 90-min cycle calculator, breathing exercises, and **Light-Sensor Bedside Auto-Dim Clock** (`AUTO`).
- **Focus / Pomodoro**, **Timers**, **Stopwatch**, and **World Clock** — all accessible from the floating Liquid Glass capsule dock (long-press **Timer** tab for the droplet-morph `Timer / Stopwatch / World` switcher!). Ongoing silent Android status-shade notifications for active Timer & Focus sessions.
- **Stats & Insights**: Wake-Up Score ring, **Morning Mood** breakdown (`Fresh / Okay / Tired`), Sleep Target & Wake Drift, On-Time/Snoozed charts, weekday consistency, and 1-tap Share Streak card.

### Liquid Glass UI & Experimental Widgets
- **Apple iOS 26 Liquid Glass Design**: floating detached capsule tab bar, optical glint buttons (`GlassButton` / `GlassIconButton`), instant 1-tap drag-to-slide `GlowSwitch` (`PanResponder`), spring sheets with diagonal glint, and **Sunrise / Sunset Auto-Theme** using real local sun times.
- **5 Experimental Android Home Screen Widgets** (`plugins/withAndroidWidgets.js`, **Settings → Home Screen Widgets** marked `EXPERIMENTAL`):
  - **4×2 Liquid Clock & Next Alarm** (live clock, countdown, weather, streak, `+ Alarm`, instant `20m Nap`)
  - **4×1 Quick Dock Capsule** (customizable 1-tap action pill)
  - **2×2 Weather & Alarm Tile**
  - **4×1 Quick Actions Bar** (`Focus`, instant native `20m Nap`, `+ Alarm`)
  - **2×2 Wake Streak & Stats**
  - Includes live in-app preview & customization studio (glass style, accent glow, quick button, toggles) + native 1-tap `requestPinAppWidget` pinning in APK/dev builds.
- **Reliability & Backup**: OEM Battery Guide (`Xiaomi / MIUI`, `Samsung`, `OnePlus`, `Realme / Oppo`, `Vivo / iQOO`, `Pixel / Moto`), 5-second lock-screen alarm test, and full JSON Export / Import backup.

---

## Build & Store Release (Android)

```bash
# Install dependencies
npm install

# Run in Expo Go (for UI, weather, mixers & widget previews)
npx expo start

# Google Play Store bundle (.aab)
eas build --platform android --profile production

# PhonePe Indus Appstore universal signed APK (.apk)
eas build --platform android --profile indus-apk

# Local Android dev build (includes native Kotlin alarm engine, widgets & speech)
npx expo run:android
```

> **Note:** Expo Go cannot run custom Kotlin native modules (`MornixAlarmService`, volume-button `onKeyDown`, Wake-Up Check receiver, Quick Settings tile, or launcher home-screen widgets). Build an APK/dev client with `eas build` or `npx expo run:android` to test native features on-device.

---

## Tech Stack

| Area | Stack |
|---|---|
| App Framework | Expo SDK 58, React 19.3, React Native 0.88, Expo Router |
| Language | JavaScript / JSX + TypeScript (`AlarmContext`, hooks) + Kotlin (Android plugins) |
| Audio & Speech | `expo-audio`, `expo-speech`, native `MediaPlayer` (`STREAM_ALARM`) |
| Scheduling | `AlarmManager.setAlarmClock`, `expo-notifications`, `expo-task-manager` |
| Sensors & Hardware | `expo-camera`, `expo-sensors` (`Accelerometer`, `LightSensor`), `react-native-nfc-manager`, `expo-brightness` |
| Weather | Open-Meteo (keyless live weather, hourly/7-day, US/EU AQI, pollutants) |
| UI & Graphics | `expo-blur`, `expo-linear-gradient`, `react-native-svg`, Ubuntu Google Font |
| Storage & Backup | `@react-native-async-storage/async-storage`, `expo-file-system`, `expo-sharing`, `expo-document-picker` |
| Website | Next.js (`website/`, deployed on Vercel) |
| Testing | Jest + `jest-expo` + React Native Testing Library, Maestro E2E flows |

---

## Permissions (Android)

- **Exact alarms / Full-screen intent / Wake lock / Boot completed / Foreground media playback** — continuous alarm ringing & reboot resync.
- **Notifications** — alarm, timer, bedtime & Wake-Up Check alerts.
- **Camera** — QR/Barcode wake-up missions & optional flashlight pulse (no audio recording).
- **Motion & Light Sensors** — shake/step missions, flip-to-snooze, and bedside auto-dim.
- **NFC** — NFC tag dismiss mission.
- **Location (Optional, foreground only)** — local weather & sunrise/sunset auto-theme.
- **File / Media access** — custom ringtone import & JSON backup/restore.
- **`RECORD_AUDIO` is explicitly blocked** in `app.json`.

---

## Quality Checks

```bash
npm run lint         # ESLint (Expo config)
npm run typecheck    # TypeScript check (tsc --noEmit)
npm test             # Jest unit & component tests (12 suites, 83 tests)
npx expo-doctor      # Expo project health checks
```

---

## Project Structure

```
src/app/                 Expo Router screens (tabs, set-alarm, alarm-ringing, settings, widgets, about)
src/components/          LiquidGlass, GlowSwitch, WeatherCard, MorningBriefingModal, MorningRoutineModal,
                         SoundMixerSheet, HolidayCalendarSheet, AlarmTimeline24h, QuickToolsModal,
                         NightstandModal, ReliabilityWizard, 9 wake-up challenges
src/context/             AlarmContext (alarms, timers, settings, mood history, sunrise theme, widget sync)
src/services/            alarmScheduler, audioEngine, widgetSync, ongoingTimerNotification, weather, storage
src/utils/               time, quickAlarmParser, wakeAnalytics
plugins/                 withNativeAlarmEngine, withAndroidWidgets, withAlarmCapabilities, withAppShortcuts
assets/sounds/           25 optimized offline tones (15 × 28s alarm loops + 10 ambient sleep tracks)
website/                 Next.js marketing & legal site (v1.1.0, Vercel-ready)
docs/                    PLAY_STORE_ASO.md, STORE_SUBMISSION_CHECKLIST.md, DEPLOYMENT.md, TESTING.md
store-assets/            Google Play & PhonePe Indus Appstore feature graphics
.maestro/                Maestro E2E flows
```

---

## Documentation

- [Changelog (`v1.1.0`)](./CHANGELOG.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Support & Troubleshooting](./SUPPORT.md)
- [Security Policy](./SECURITY.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Google Play & Indus ASO Launch Pack](./docs/PLAY_STORE_ASO.md)
- [Store Submission Checklist](./docs/STORE_SUBMISSION_CHECKLIST.md)
- [Deployment & Release](./docs/DEPLOYMENT.md)
- [Testing & E2E](./docs/TESTING.md)

## License & Attribution

Source code is released under the [MIT License](./LICENSE). See [NOTICE](./NOTICE) for design credit, authorship history, and third-party asset scope.
