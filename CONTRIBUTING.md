# Contributing to Mornix

Thank you for helping improve **Mornix**! Contributions, bug reports, translations, and UI polish are welcome.

## Development Setup

```bash
npm install
npx expo start
```

- **Expo Go**: great for JS/UI, weather, mixers, and widget studio previews.
- **Android Native Build** (required for Kotlin `MornixAlarmService`, volume keys, Quick Settings tile, `expo-speech`, and launcher widgets):
  ```bash
  npx expo run:android
  ```

## Before Opening a Pull Request

Run all checks locally and make sure they pass:

```bash
npm run lint
npm run typecheck
npm test -- --watchAll=false
```

## Guidelines

1. **Android-first & lightweight** — keep dependencies minimal and animations smooth at 60fps on mid-range Android devices.
2. **Privacy by default** — never add ads, trackers, forced sign-ins, or `RECORD_AUDIO` permission.
3. **No dummy UI** — every visible button, switch, and widget control must perform a real action.
4. **Keep translations synced** — when adding user-facing strings, update `src/constants/i18n.js` or provide a clean default fallback in `t('key', 'Fallback')`.
5. **Respect `NOTICE` & `LICENSE`** — do not commit copyrighted audio, fonts, or images without permission.

## Commit Style

Use concise, descriptive commit messages (e.g., `fix: extend alarm loops to 28s`, `feat: add morning mood check-in`).
