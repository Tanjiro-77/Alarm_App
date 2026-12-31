# Mornix — Google Play & PhonePe Indus Appstore Checklist

This checklist targets **Android only**: **Google Play Store** (`.aab`) and **PhonePe Indus Appstore** (`.apk`).

## 1. App Identity & Signing

- [ ] Confirm package ID `com.mornix.app` and app name **Mornix** in Google Play Console and Indus Developer Portal.
- [ ] **MANUAL:** Create app in **Google Play Console**; enable Play App Signing.
- [ ] **MANUAL:** Create app in **PhonePe Indus Appstore Developer Console** (`indusappstore.com`).
- [ ] **MANUAL:** Configure Android upload keystore via `eas credentials` (use the same signing key for consistent updates).
- [ ] Verify `app.json` version `1.1.0` and Android `versionCode` `3` (EAS `production` auto-increments).
- [ ] Confirm `android.blockedPermissions` keeps `android.permission.RECORD_AUDIO` excluded.

## 2. Build Commands (EAS)

- **Google Play Store (`.aab`):**
  ```bash
  eas build --platform android --profile production
  ```
- **PhonePe Indus Appstore (signed `.apk`):**
  ```bash
  eas build --platform android --profile indus-apk
  ```

## 3. Store Assets

| Asset | Spec | Repo Path |
|---|---|---|
| App icon | 512×512 PNG (Play / Indus) & 1024×1024 source | `assets/icon.png`, `assets/adaptive-icon.png` |
| Feature graphic | 1024×500 PNG/JPEG (no transparency) | `store-assets/play-feature-graphic-1024x500.png` |
| Phone screenshots | At least 4 PNG/JPEG (9:16 recommended) | **MANUAL:** Capture final screens on device/emulator |
| Preview video | Optional 15–30s portrait/landscape video | **MANUAL:** Show alarm → challenge → dismiss |

## 4. Store Listing Copy

- **App Name (ASO):** `Mornix: Alarm Clock & Missions` (≤30 chars)
- **Short Description (≤80 chars):** No-ads heavy sleeper alarm with 9 missions, wake-up check, weather & focus timer
- **Category:** Tools / Productivity (avoid medical claims)
- **Privacy Policy URL:** `https://<domain>/privacy/`
- **Terms of Service URL:** `https://<domain>/terms/`
- **Support Email:** `arnavkhari.77@gmail.com`
- **Ads Declaration:** **No ads**

## 5. Google Play Console Declarations

- [ ] App access: no login required.
- [ ] Ads declaration: **No ads**.
- [ ] Content rating (IARC): complete questionnaire honestly.
- [ ] Target audience: not directed at children under 13.
- [ ] Data safety: all alarm/timer/stats data stays on-device; optional diagnostics are opt-in only; optional weather uses user's OpenWeatherMap API key.
- [ ] Justify `USE_EXACT_ALARM` / `SCHEDULE_EXACT_ALARM` and `USE_FULL_SCREEN_INTENT` as a core **Alarm Clock** app.

## 6. PhonePe Indus Appstore Submission

- [ ] Upload the signed universal `.apk` built with `--profile indus-apk`.
- [ ] Add app icon (512×512), feature graphic (1024×500), and minimum 4 phone screenshots.
- [ ] Fill Privacy Policy URL, support email, category (**Tools / Productivity**), and India/global release regions.
- [ ] Declare permissions (`CAMERA` for QR/Barcode, `NFC` for tag tap, `LOCATION` for optional weather, exact alarm permissions for alarm clock functionality).
- [ ] Run Indus automated security/APK scan and submit for review.

## 7. Device QA Before Release

- [ ] Create/edit/delete/duplicate alarm, Quick Templates, Enable/Disable All, Skip Next.
- [ ] Background alarm rings over lock screen with `USE_FULL_SCREEN_INTENT` and Snooze/Turn Off actions.
- [ ] All 9 challenges work (Math, Memory, Shake, Typing, Steps, Photo, QR, Barcode, NFC) + Combo Chaining and cannot be bypassed from notifications.
- [ ] Wake-Up Check, Sound Power-Up, Anti-Cheat Lock, and 3s Hold Emergency Stop verified on device.
- [ ] Reliability Wizard (OEM battery guide + lock-screen alarm test) works cleanly on Android.
- [ ] v1.1.0 features verified: Smart Snooze Shrinking, Multi-Stage Audio, 24h Alarm Timeline, Quick Text Alarm & Exam Countdown, Morning Briefing speech (`expo-speech`) & Mood Check-In, Morning Routine flow, Ambient Sound Mixer, Holidays & Skip Days, Sunrise/Sunset Auto-Theme, and Experimental Home Screen Widgets (`src/app/widgets.jsx`).
- [ ] Default Ringtone, Default Snooze, Default Volume Fade-In, Clear History, Reset All Data in Settings.
- [ ] Stopwatch & World Clock reachable from Settings → Tools (and Stopwatch from Timer header).
- [ ] Export / Import JSON round-trip works and re-syncs alarms immediately.
- [ ] Core features work 100% offline in airplane mode.
