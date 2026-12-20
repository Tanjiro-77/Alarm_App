# Splash Screen Configuration

`app.json` uses the `expo-splash-screen` config plugin for the splash image and background colour. The experimental `expo-widget` plugin was removed along with all widget code; the only custom config plugins now are `plugins/withAlarmCapabilities.js` and `plugins/withAppShortcuts.js` (loaded through `app.config.js`).

If `expo-doctor` reports a schema warning for a legacy top-level `splash` field, keep splash configuration inside the `expo-splash-screen` plugin.

Example plugin entry:

```json
[
  "expo-splash-screen",
  {
    "image": "./assets/splash-icon.png",
    "resizeMode": "contain",
    "backgroundColor": "#090B10",
    "dark": {
      "image": "./assets/splash-icon.png",
      "resizeMode": "contain",
      "backgroundColor": "#090B10"
    }
  }
]
```
