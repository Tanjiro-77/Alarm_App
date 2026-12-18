# ByDrop Alarm - Active TODO List

## 🔴 CRITICAL: Bug Fixes (Do First)
- [x] Fix alarmScheduler.syncAllAlarms - cancels ALL notifications, should only cancel alarm-specific ones
- [x] Fix timer completion race condition - multiple timers can trigger sound simultaneously
- [x] Fix SlideToDismiss - useNativeDriver fails on web with transform
- [x] Fix NightstandModal drift - calculation uses minutes only, should use time
- [x] Fix audioEngine - stopAlarmSound called multiple times causes issues
- [x] Fix theme switching - doesn't update immediately in all components
- [x] Fix AlarmContext - multiple setState in same tick causes render issues
- [x] Add error boundaries to prevent app crashes

## 🟠 HIGH: Core Features
- [x] Alarm Challenges/Puzzles (Math, Memory, Shake, QR, NFC, Barcode)
- [x] Smart Alarm / Sleep Phase Detection
- [x] Focus/Pomodoro Timer with stats
- [x] Alarm Groups/Profiles
- [x] Bedtime Routine Builder

## 🟡 MEDIUM: Data & Analytics
- [x] Statistics Dashboard with charts
- [x] Export/Import Alarms (JSON)
- [ ] Enhanced Wake History Analytics

## 🟢 LOWER: Media & Platform
- [x] Custom Sound Import
- [x] More Sleep Sounds
- [x] Weather Integration
- [x] Widget Support (config, components, app.json)
- [ ] App Shortcuts
- [ ] Live Activities / Dynamic Island (config ready)
- [ ] StandBy Mode / Lock Screen Widgets (config ready)

## 🎨 ONGOING: UI/UX Polish
- [x] Smoother animations (PressableScale, AnimatedButton)
- [x] Onboarding Flow (6-step interactive flow)
- [x] Accessibility (a11y) audit & fixes (hooks, components, live regions)
- [x] Responsive layouts (tablet, landscape, foldable - hooks created)
- [x] Micro-interactions (Toast, Skeleton, PressableScale)
- [ ] Visual polish (glassmorphism, gradients,   motion)
- [ ] Empty/Error states (partial - ErrorBoundary added)

---

## 🚀 PRODUCTION READINESS (App Store / Play Store)

### Store Compliance
- [x] Privacy Policy screen
- [x] Terms of Service screen
- [x] App.json updated with proper permissions descriptions
- [x] iOS Info.plist usage descriptions
- [x] Android permissions justified
- [ ] Privacy Policy URL hosted
- [ ] Terms of Service URL hosted
- [ ] Store screenshots for all device sizes
- [ ] App preview video
- [ ] Feature graphic (Play Store)
- [ ] Age rating questionnaire
- [ ] Data Safety form (Play Store)
- [ ] Export compliance

### Widgets
- [x] Widget configuration (expo-widget)
- [x] Widget components (Next Alarm, Timer, Focus)
- [x] App.json widget definitions (iOS & Android)
- [x] Lock screen complications config
- [x] Live Activities config
- [x] StandBy mode config
- [ ] Native widget implementation (requires dev build)
- [ ] Widget preview images

### Accessibility (WCAG 2.1 AA)
- [x] Screen reader hooks (useScreenReader, useReduceMotion, etc.)
- [x] Accessibility props generators
- [x] Accessible components (Button, Switch, Slider, Card, Modal)
- [x] Live regions for announcements
- [x] Dynamic Type support hook
- [ ] Full audit of all screens
- [ ] VoiceOver testing
- [ ] TalkBack testing
- [ ] Contrast ratio verification
- [ ] Touch target size verification (≥48dp)

### Responsive Layouts
- [x] Breakpoint hooks (useBreakpoint, useWindowDimensions, useOrientation)
- [x] Responsive value hook
- [x] Responsive spacing/font size hooks
- [x] Layout helpers (isTablet, isLandscape, columns, sidebar)
- [ ] Tablet layouts for all tabs
- [ ] Landscape adaptations
- [ ] Foldable support

### Testing & Quality
- [ ] Unit tests (Jest) - 80% coverage
- [ ] Integration tests (React Native Testing Library)
- [ ] E2E tests (Detox) - critical paths
- [ ] Manual testing on 5+ devices
- [ ] Accessibility audit
- [ ] Performance profiling
- [ ] Crash reporting setup (Sentry)
- [ ] Analytics (privacy-friendly)

### CI/CD
- [ ] GitHub Actions workflow
- [ ] Automated testing in CI
- [ ] Automated builds (EAS Build)
- [ ] Automated store submission (EAS Submit)

---

## 📝 Notes
- Each feature should include: types, tests, documentation
- Maintain backward compatibility with existing alarms/settings
- Follow existing code patterns and conventions
- Use expo-router for navigation
- Keep bundle size minimal
- Support both Expo Go and development builds