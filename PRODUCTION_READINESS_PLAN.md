# ByDrop Alarm - Production Readiness Plan

## Goal: App Store & Play Store Ready

---

## 1. Widget Support (Home Screen Widgets)

### Android Widgets
- **Next Alarm Widget** - Shows next alarm time, label, enable/disable toggle
- **Timer Widget** - Quick start preset timers (1m, 5m, 10m, 25m)
- **Stopwatch Widget** - Start/pause/reset with lap
- **Focus Timer Widget** - Pomodoro session control

### iOS Widgets (WidgetKit)
- **Lock Screen Widgets** - Circular complications for next alarm
- **Home Screen Widgets** - Small/Medium/Large sizes
- **Live Activities** - Dynamic Island for active timer/alarm
- **StandBy Mode** - Nightstand clock display

### Implementation
- Use `expo-widget` for cross-platform
- Native modules for advanced features (Dynamic Island, StandBy)
- Widget-specific data sync via App Groups / Shared Preferences

---

## 2. Accessibility (a11y) - WCAG 2.1 AA Compliance

### Screen Reader Support
- [ ] All interactive elements have `accessibilityLabel`
- [ ] `accessibilityRole` for buttons, switches, sliders
- [ ] `accessibilityState` for checked/selected/disabled
- [ ] `accessibilityHint` for complex actions
- [ ] Live regions for dynamic content (toasts, timers)
- [ ] Proper heading hierarchy with `accessibilityRole="header"`

### Visual Accessibility
- [ ] Dynamic Type support (respect system font size)
- [ ] Minimum 4.5:1 contrast ratio (AA)
- [ ] 3:1 contrast for large text (AA)
- [ ] Don't rely on color alone for meaning
- [ ] Focus indicators visible
- [ ] High contrast mode support

### Motor Accessibility
- [ ] Touch targets ≥ 48×48 dp
- [ ] No gesture-only actions (always provide button alternative)
- [ ] Adjustable timing for auto-advance
- [ ] Voice Control compatible

### Cognitive Accessibility
- [ ] Clear, simple language
- [ ] Consistent navigation
- [ ] Error prevention and clear error messages
- [ ] No flashing content (>3 flashes/sec)

### Testing Tools
- iOS: VoiceOver, Accessibility Inspector
- Android: TalkBack, Accessibility Scanner
- Automated: axe-core, react-native-accessibility

---

## 3. Responsive Layouts

### Breakpoints
| Size | Width | Device |
|------|-------|--------|
| Phone | < 600dp | iPhone, Android phones |
| Large Phone | 600-840dp | iPhone Plus/Max, Foldables |
| Tablet | 840-1200dp | iPad, Android tablets |
| Desktop | > 1200dp | iPad Pro, Desktop web, Foldables unfolded |

### Layout Patterns
- **Phone**: Single column, bottom tab bar
- **Large Phone**: Single column, larger touch targets
- **Tablet**: Two-column (master-detail), sidebar navigation
- **Landscape**: Adaptive (split view on tablet)
- **Foldable**: Hinge-aware layouts, dual-screen support

### Implementation
- `useWindowDimensions` hook for responsive values
- `useOrientation` hook for landscape/portrait
- Responsive spacing scale (4, 8, 12, 16, 24, 32, 48)
- Fluid typography with clamp()
- CSS Grid / Flexbox with responsive breakpoints
- `react-native-responsive-screen` or custom hooks

---

## 4. App Store Compliance

### iOS App Store
- [ ] Privacy Policy URL in App Store Connect
- [ ] App Tracking Transparency (if tracking)
- [ ] Sign in with Apple (if auth)
- [ ] In-App Purchase compliance (if subscriptions)
- [ ] Background modes justification
- [ ] Push notification categories configured
- [ ] Screenshots for all device sizes (6.7", 6.5", 5.5", iPad)
- [ ] App Preview video
- [ ] Age rating questionnaire
- [ ] Export compliance (encryption)

### Google Play Store
- [ ] Privacy Policy URL
- [ ] Data Safety form
- [ ] Target API level 34+
- [ ] 64-bit architectures (arm64-v8a)
- [ ] App Bundle (.aab) format
- [ ] Permissions justification
- [ ] Screenshots for phone, 7", 10" tablet
- [ ] Feature graphic (1024×500)
- [ ] TV/Android Auto/Wear if applicable

### Common Requirements
- [ ] Terms of Service / EULA
- [ ] Support email/contact
- [ ] Crash reporting (Sentry, Crashlytics)
- [ ] Analytics (privacy-friendly)
- [ ] Update mechanism (expo-updates or CodePush)
- [ ] Deep linking / Universal Links / App Links
- [ ] Offline functionality
- [ ] Battery usage optimization

---

## 5. Performance & Quality

### Performance Targets
- [ ] Cold start < 2s
- [ ] Warm start < 500ms
- [ ] 60fps animations (120fps on ProMotion)
- [ ] Memory < 150MB typical
- [ ] Battery: < 1% per hour background

### Testing
- [ ] Unit tests (Jest) - 80% coverage
- [ ] Integration tests (React Native Testing Library)
- [ ] E2E tests (Detox) - critical paths
- [ ] Manual testing on 5+ devices
- [ ] Accessibility audit
- [ ] Performance profiling (Flipper, Xcode Instruments)

### Monitoring
- [ ] Crash reporting (Sentry)
- [ ] Performance monitoring
- [ ] User analytics (privacy-first)
- [ ] Error boundary coverage

---

## 6. Implementation Priority

### Phase 1: Widgets (Week 1)
1. Expo widget setup
2. Next Alarm widget (Android + iOS)
3. Timer widget
4. Live Activities / Dynamic Island
5. StandBy mode support

### Phase 2: Accessibility (Week 2)
1. Audit current accessibility
2. Add all missing labels/roles/states
3. Dynamic Type support
4. Contrast fixes
5. VoiceOver/TalkBack testing

### Phase 3: Responsive Layouts (Week 3)
1. Responsive hooks and utilities
2. Tablet layouts for all tabs
3. Landscape adaptations
4. Foldable support

### Phase 4: Store Compliance (Week 4)
1. Privacy policy & legal
2. Store assets (screenshots, videos)
3. App Store Connect / Play Console setup
4. TestFlight / Internal Testing
5. Production build & submission

---

## 7. Technical Debt to Address

- [ ] TypeScript migration
- [ ] Remove console.logs
- [ ] Bundle size optimization
- [ ] Remove unused dependencies
- [ ] Update all packages to latest
- [ ] Fix expo-doctor warnings
- [ ] Add ESLint/Prettier config
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Automated testing in CI