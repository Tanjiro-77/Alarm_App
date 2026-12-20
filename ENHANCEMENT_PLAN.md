# ByDrop Alarm - Enhancement Plan (Historical)

> Historical planning document. Home-screen widget work was cancelled and removed; `expo-barcode-scanner` was migrated to `expo-camera` `CameraView`, and NFC uses `react-native-nfc-manager`. See [`TODO.md`](../TODO.md) for the current remaining manual work.

## Implemented enhancements

- Wake history analytics (`src/utils/wakeAnalytics.js`, stats screen)
- Empty/loading/error states and visual polish (`EmptyState`, `GlassCard`)
- Responsive tablet/landscape/foldable layouts
- Accessibility: real WCAG contrast ratio, real font scale, PanResponder accessible slider
- App shortcuts (iOS/Android) via config plugin
- Testing: Jest + RNTL suites, Maestro flows
- CI/CD: GitHub Actions lint/test/typecheck/expo-doctor plus website build; EAS build/submit workflows
- Privacy-friendly opt-in telemetry facade (Sentry-compatible, disabled by default)
- Website refresh: Next.js 14.2.35, env-driven config, legal pages, `.well-known` templates
- Store preparation: asset generator, deployment guide, store submission checklist

## Out of scope / removed

- Home-screen widgets (iOS WidgetKit / Android AppWidget), Live Activities, Dynamic Island, StandBy widgets
