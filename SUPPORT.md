# Support — Mornix

Need help with **Mornix**? Here are the fastest fixes and ways to reach us.

## Quick Troubleshooting

### 1. Alarm didn't ring or stopped early on Android
- Open **Settings → OEM Battery & Ring Guide** inside Mornix and follow the steps for your phone brand (`Xiaomi / MIUI`, `Samsung`, `OnePlus`, `Realme / Oppo`, `Vivo / iQOO`, `Pixel / Moto`).
- Allow **Alarms & Reminders** and **Notifications** permissions, then run **Test 5-Second Alarm**.
- **Note for Expo Go:** Expo Go uses notification-channel audio fallback (28s loops chained for 10 minutes). For infinite `STREAM_ALARM` looping, volume-button controls, and lock-screen wake override, install the **signed Android APK** (`Mornix-v1.1.0.apk`).

### 2. Home Screen Widgets aren't showing in my launcher
- Home Screen Widgets are marked **EXPERIMENTAL**.
- Live previews & customization work in Expo Go, while pinning native widgets to your phone's home screen requires the installed Android APK / dev build.
- If **Add to Home Screen** doesn't open your launcher prompt, long-press your home screen → **Widgets → Mornix** and drag any widget onto your page.

### 3. Weather isn't loading
- Grant **Location** permission (while using the app) and make sure GPS & internet are enabled.
- Pull/tap the spinning **refresh** icon on the Weather card.

## Contact

- **Email:** `arnavkhari.77@gmail.com`
- **Website:** [mornix-swart.vercel.app](https://mornix-swart.vercel.app/)
- **Privacy Policy:** [mornix-swart.vercel.app/privacy](https://mornix-swart.vercel.app/privacy)
- **Terms of Service:** [mornix-swart.vercel.app/terms](https://mornix-swart.vercel.app/terms)

When reporting a bug, please include your **Android version**, **phone brand**, and **Mornix version** (found in Settings).
