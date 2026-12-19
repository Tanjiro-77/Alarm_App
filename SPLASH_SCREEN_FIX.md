# Splash Screen Configuration Issue

## Problem
The `expo-doctor` tool is reporting that the `splash` field is not allowed in the app.json schema, even though `splash` is a standard Expo configuration field.

## Root Cause
This appears to be a version mismatch between the expo-doctor tool (v1.21.9) and the Expo SDK 58 schema. The splash screen configuration has moved to the `expo-splash-screen` plugin in newer Expo versions.

## Solution
Move the splash screen configuration to the `expo-splash-screen` plugin.

## Configuration Update

```json
{
  "expo": {
    "plugins": [
      "expo-router",
      [
        "expo-widget",
        {}
      ],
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
      ],
      ...
    ]
  }
}
```

Then remove the `splash` field from the root of the expo config.