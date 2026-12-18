# ByDrop Alarm - Enhancement Plan

## Phase 1: Bug Fixes & Code Quality (Week 1)
- [ ] Fix alarm scheduler: don't cancel all notifications on sync
- [ ] Fix timer race conditions with proper cleanup
- [ ] Fix SlideToDismiss on web (useNativeDriver issues)
- [ ] Fix Nightstand anti-burn-in drift calculation
- [ ] Fix theme switching persistence and immediate updates
- [ ] Fix audio engine cleanup (stopAlarmSound called multiple times)
- [ ] Add proper error boundaries
- [ ] Add TypeScript types for better maintainability
- [ ] Fix memory leaks in useEffect cleanup

## Phase 2: Core New Features (Week 2-3)
- [ ] **Alarm Challenges/Puzzles**: Math, Memory, Shake, QR Code, NFC
- [ ] **Smart Alarm / Sleep Phase Detection**: Accelerometer-based light sleep detection
- [ ] **Focus/Pomodoro Timer**: Work/break cycles, session tracking, stats
- [ ] **Alarm Groups/Profiles**: Work, Weekend, Travel presets
- [ ] **Bedtime Routine Builder**: Multi-step wind-down with reminders

## Phase 3: Data & Analytics (Week 3-4)
- [ ] **Statistics Dashboard**: Sleep debt, wake consistency, snooze habits, charts
- [ ] **Export/Import Alarms**: JSON backup/restore
- [ ] **Wake-up History Enhancement**: Detailed analytics, trends

## Phase 4: Media & Customization (Week 4)
- [ ] **Custom Sound Import**: Document picker for audio files
- [ ] **More Sleep Sounds**: White/brown noise, ocean, forest, fireplace
- [ ] **Weather Integration**: OpenWeatherMap API for sleep/wake screens

## Phase 5: Platform Features (Week 5)
- [ ] **Widget Support**: Home screen widgets (next alarm, timer, stopwatch)
- [ ] **App Shortcuts**: Quick actions for nap, timer, alarm
- [ ] **Live Activities** (iOS): Dynamic Island support for timer/alarm

## Phase 6: UI/UX Overhaul (Ongoing)
- [ ] **Smoother Animations**: Reanimated 3, shared transitions, spring physics
- [ ] **Better Onboarding**: Multi-step tutorial, permission priming, feature discovery
- [ ] **Accessibility (a11y)**: Screen readers, dynamic type, contrast, voice control
- [ ] **Responsive Layouts**: Tablet, landscape, foldable, split-screen support
- [ ] **Micro-interactions**: Haptics, press states, loading skeletons, toasts
- [ ] **Visual Polish**: Glassmorphism, gradients, shadows, motion design
- [ ] **Empty/Error States**: Better empty lists, error recovery, offline indicators

---

## Technical Debt to Address
1. Convert to TypeScript for type safety
2. Add unit tests (Jest + React Native Testing Library)
3. Add E2E tests (Detox)
4. CI/CD pipeline with GitHub Actions
5. Performance profiling and optimization
6. Bundle size optimization

## New Dependencies Needed
- `react-native-reanimated` (v3) - for smooth animations
- `react-native-gesture-handler` - for better gestures
- `react-native-vision-camera` or `expo-camera` - for QR code challenges
- `expo-document-picker` - for custom sound import
- `react-native-chart-kit` or `victory-native` - for statistics charts
- `expo-weather` or fetch OpenWeatherMap - for weather
- `expo-widget` - for home screen widgets (requires native build)
- `react-native-mmkv` - faster storage alternative
- `zustand` or `jotai` - simpler state management alternative

---

## Priority Order for Implementation
1. **Bug fixes** (stability first)
2. **Alarm Challenges** (core differentiator)
3. **Smart Alarm** (unique value prop)
4. **Statistics Dashboard** (retention)
5. **Bedtime Routine** (engagement)
6. **Alarm Groups** (power users)
7. **Focus/Pomodoro** (productivity)
8. **Custom Sounds** (personalization)
9. **Weather** (context)
10. **Widgets** (platform integration)
11. **UI/UX Polish** (throughout)