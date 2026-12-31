import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  Easing,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAlarmStore } from '../context/AlarmContext';
import { PressableScale } from './PressableScale';
import { getSchedulerDiagnostics, requestAlarmPermissions } from '../services/alarmScheduler';
import { useTranslation } from '../hooks/useTranslation';
import { LiquidGlass, isLightSurface, withAlpha } from './LiquidGlass';

const ONBOARDING_KEY = '@mornix_onboarding_complete_v1';
const APP_ICON = require('../../assets/icon.png');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const FALLBACK_THEME = {
  isDark: true,
  bg: '#000000',
  bgSecondary: '#141416',
  card: '#1C1C1E',
  cardElevated: '#2C2C2E',
  cardBorder: 'rgba(255,255,255,0.095)',
  surfaceSunken: '#0C0C0E',
  text: '#FAFAF9',
  textSecondary: '#B4B4BF',
  textMuted: '#72727F',
  textOnAccent: '#FFFFFF',
  accent: '#0A84FF',
  accentGradEnd: '#64D2FF',
  secondary: '#FF9F0A',
  info: '#64D2FF',
  success: '#30D158',
  warning: '#F5B041',
  danger: '#FF453A',
  switchOff: '#272730',
};

let NotificationsModule = null;
try {
  NotificationsModule = require('expo-notifications');
} catch {
  NotificationsModule = null;
}

let CameraModule = null;
try {
  const cam = require('expo-camera');
  CameraModule = cam?.Camera || cam;
} catch {
  CameraModule = null;
}

let LocationModule = null;
try {
  LocationModule = require('expo-location');
} catch {
  LocationModule = null;
}

const isPermGranted = (res) => Boolean(res?.granted || res?.status === 'granted');
const formatIndex = (num) => String(num).padStart(2, '0');
const getContrastInk = (color) => (isLightSurface(color) ? '#000000' : '#FFFFFF');

const MISSION_PILLS = [
  { id: 'math', i18nKey: 'missions.math', label: 'Math', icon: 'calculator-outline', colorKey: 'accent', fallback: '#0A84FF' },
  { id: 'memory', i18nKey: 'missions.memory', label: 'Memory', icon: 'grid-outline', colorKey: 'info', fallback: '#64D2FF' },
  { id: 'shake', i18nKey: 'missions.shake', label: 'Shake', icon: 'sparkles-outline', colorKey: 'warning', fallback: '#F5B041' },
  { id: 'typing', i18nKey: 'missions.typing', label: 'Typing', icon: 'keypad-outline', colorKey: 'danger', fallback: '#FF453A' },
  { id: 'steps', i18nKey: 'missions.steps', label: 'Walk Steps', icon: 'walk-outline', colorKey: 'success', fallback: '#30D158' },
  { id: 'photo', i18nKey: 'missions.photo', label: 'Photo Spot', icon: 'camera-outline', colorKey: 'info', fallback: '#64D2FF' },
  { id: 'qr', i18nKey: 'missions.qr_code', label: 'QR Code', icon: 'qr-code-outline', colorKey: 'success', fallback: '#30D158' },
  { id: 'nfc', i18nKey: 'missions.nfc', label: 'NFC Tag', icon: 'radio-outline', colorKey: 'secondary', fallback: '#FF9F0A' },
  { id: 'barcode', i18nKey: 'missions.barcode', label: 'Barcode', icon: 'barcode-outline', colorKey: 'accent', fallback: '#0A84FF' },
];

const PERMISSION_ITEMS = [
  {
    key: 'notifications',
    title: 'Notifications & Alarms',
    desc: 'Required to ring reliably when locked or closed',
    icon: 'notifications',
    colorKey: 'accent',
    badge: 'REQUIRED',
  },
  {
    key: 'camera',
    title: 'Camera',
    desc: 'For QR Code, Barcode & Photo Spot missions',
    icon: 'camera',
    colorKey: 'warning',
    badge: 'MISSIONS',
  },
  {
    key: 'location',
    title: 'Location',
    desc: 'For keyless live weather, AQI & 7-day forecast',
    icon: 'location',
    colorKey: 'success',
    badge: 'WEATHER',
  },
];

const OEM_AUTOSTART_GUIDES = [
  { brand: 'Xiaomi / Redmi / Poco', tip: 'Security → Autostart ON · Battery: No restrictions', icon: 'phone-portrait-outline' },
  { brand: 'Samsung Galaxy', tip: 'Apps → Mornix → Battery: Unrestricted · Never sleep', icon: 'battery-charging-outline' },
  { brand: 'Realme / Oppo / OnePlus', tip: 'Battery → Allow background activity & Auto-launch', icon: 'flash-outline' },
  { brand: 'Vivo / iQOO', tip: 'Background power → High background power usage ON', icon: 'shield-checkmark-outline' },
];

const QUICK_START_PRESETS = [
  {
    id: 'early_rise',
    time: '6:00 AM',
    hour: 6,
    minute: 0,
    label: 'Early Rise',
    detail: 'Math · Easy',
    icon: 'calculator-outline',
    colorKey: 'accent',
    category: 'Morning',
    challengeId: 'math',
    challengeDifficulty: 'Easy',
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    crescendo: false,
    sunriseGlow: true,
  },
  {
    id: 'gym',
    time: '6:30 AM',
    hour: 6,
    minute: 30,
    label: 'Gym',
    detail: 'Shake · Medium',
    icon: 'barbell-outline',
    colorKey: 'warning',
    category: 'Fitness',
    challengeId: 'shake',
    challengeDifficulty: 'Medium',
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    crescendo: false,
    sunriseGlow: true,
  },
  {
    id: 'workday',
    time: '7:00 AM',
    hour: 7,
    minute: 0,
    label: 'Workday',
    detail: 'Gentle',
    icon: 'briefcase-outline',
    colorKey: 'success',
    category: 'Work',
    challengeId: 'none',
    challengeDifficulty: null,
    repeatDays: [1, 2, 3, 4, 5],
    crescendo: true,
    sunriseGlow: true,
  },
  {
    id: 'deep_study',
    time: '8:00 AM',
    hour: 8,
    minute: 0,
    label: 'Deep Study',
    detail: 'Memory · Easy',
    icon: 'book-outline',
    colorKey: 'info',
    category: 'Study',
    challengeId: 'memory',
    challengeDifficulty: 'Easy',
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    crescendo: false,
    sunriseGlow: true,
  },
];

const ONBOARDING_STEPS = [
  {
    id: 'permissions',
    eyebrow: 'QUICK SETUP',
    code: 'SYS / INIT',
    titleKey: 'onboarding.welcomeTitle',
    subtitleKey: 'onboarding.welcomeSub',
    title: 'Welcome to Mornix',
    subtitle: 'Enable permissions so alarms, 9 wake-up missions & keyless weather work seamlessly',
    colorKey: 'accent',
    isPermissions: true,
    useLogo: true,
  },
  ...(Platform.OS === 'android'
    ? [
        {
          id: 'autostart',
          eyebrow: 'NEVER MISS AN ALARM',
          code: 'PWR / GUARD',
          titleKey: 'onboarding.autostartTitle',
          subtitleKey: 'onboarding.autostartSub',
          title: 'Battery & Autostart Setup',
          subtitle: 'Some Android phones silence background alarms unless you allow unrestricted battery',
          illustration: 'shield-checkmark',
          colorKey: 'success',
          isAutostart: true,
        },
      ]
    : []),
  {
    id: 'challenges',
    eyebrow: '9 MISSIONS + COMBOS',
    code: 'MSN / STACK',
    titleKey: 'onboarding.missionsTitle',
    subtitleKey: 'onboarding.missionsSub',
    title: 'Unbeatable Wake-Up Missions',
    subtitle: 'Chain multiple missions together so sleeping past your alarm is impossible',
    illustration: 'flash',
    colorKey: 'warning',
    showMissionsGrid: true,
    features: [
      { icon: 'layers-outline', text: 'Combo Chaining — stack missions back-to-back' },
      { icon: 'shield-checkmark-outline', text: 'Wake-Up Check confirms you stay awake after dismiss' },
      { icon: 'volume-high-outline', text: 'Sound Power-Up escalates volume for heavy sleepers' },
    ],
  },
  {
    id: 'sleep',
    eyebrow: 'WEATHER & WIND-DOWN',
    code: 'ENV / SYNC',
    titleKey: 'onboarding.weatherTitle',
    subtitleKey: 'onboarding.weatherSub',
    title: 'Sleep, Weather & AQI',
    subtitle: 'Restful nights and instant morning clarity with zero API keys required',
    illustration: 'partly-sunny',
    colorKey: 'info',
    features: [
      { icon: 'cloud-outline', text: 'Keyless Live Weather powered by Open-Meteo' },
      { icon: 'leaf-outline', text: 'Air Quality Index (AQI) & full 7-day forecast built in' },
      { icon: 'moon-outline', text: '90-minute sleep cycle arc & pure OLED nightstand' },
      { icon: 'musical-notes-outline', text: '10 offline ambient sleep sounds for calm wind-down' },
    ],
  },
  {
    id: 'complete',
    eyebrow: 'READY TO LAUNCH',
    code: 'RDY / ARM',
    titleKey: 'onboarding.readyTitle',
    subtitleKey: 'onboarding.readySub',
    title: 'Zero Ads. Forever.',
    subtitle: 'Fast, offline-first, and built for sharp mornings every single day',
    illustration: 'checkmark-circle',
    colorKey: 'success',
    showQuickStartPresets: true,
    features: [
      { icon: 'ban-outline', text: 'Zero Ads Forever — no popups, trackers, or logins' },
      { icon: 'shield-outline', text: 'Wake-Up Check & Sound Power-Up ready out of the box' },
      { icon: 'analytics-outline', text: 'Pomodoro focus timer & Wake-Up Score heatmaps' },
      { icon: 'archive-outline', text: 'Full JSON offline backup & 6 calibrated themes' },
    ],
    action: 'finish',
  },
];

function resolveTokenColor(theme, colorKey, fallback) {
  return theme?.[colorKey] || fallback || theme?.accent || FALLBACK_THEME.accent;
}

function InstrumentPanel({
  children,
  theme,
  accentColor,
  radius = 24,
  style,
  borderColor,
}) {
  const isLight = typeof theme.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme.card);
  const bg = isLight ? '#FFFFFF' : theme.card || '#1C1C1E';
  const border =
    borderColor ||
    theme.cardBorder ||
    (isLight ? 'rgba(60, 60, 67, 0.10)' : 'rgba(255,255,255,0.14)');

  return (
    <LiquidGlass
      tint={bg}
      intensity="regular"
      radius={radius}
      accentColor={accentColor}
      borderColor={border}
      style={[styles.panel, style]}
    >
      {children}
    </LiquidGlass>
  );
}

export default function OnboardingFlow({ onComplete, visible = true }) {
  const { width } = useWindowDimensions();
  const store = useAlarmStore() || {};
  const theme = { ...FALLBACK_THEME, ...(store.theme || {}) };
  const { haptic, updateSettings, addAlarm, deleteAlarm } = store;
  const { t } = useTranslation();

  const [currentStep, setCurrentStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pendingPermKey, setPendingPermKey] = useState(null);
  const [selectedPresetId, setSelectedPresetId] = useState(null);
  const [creatingPresetId, setCreatingPresetId] = useState(null);
  const createdAlarmIdRef = useRef(null);
  const [permStatus, setPermStatus] = useState({
    notifications: false,
    camera: false,
    location: false,
  });
  const [permAttempted, setPermAttempted] = useState(false);

  const isAnimatingRef = useRef(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;

  const refreshPermissions = useCallback(async () => {
    if (Platform.OS === 'web') return;
    const next = { notifications: false, camera: false, location: false };

    try {
      if (NotificationsModule?.getPermissionsAsync) {
        const res = await NotificationsModule.getPermissionsAsync();
        next.notifications = isPermGranted(res);
      } else {
        const diag = await getSchedulerDiagnostics?.();
        next.notifications = diag?.permissionStatus === 'granted';
      }
    } catch {
      try {
        const diag = await getSchedulerDiagnostics?.();
        next.notifications = diag?.permissionStatus === 'granted';
      } catch {
        next.notifications = false;
      }
    }

    try {
      if (CameraModule?.getCameraPermissionsAsync) {
        const res = await CameraModule.getCameraPermissionsAsync();
        next.camera = isPermGranted(res);
      }
    } catch {
      next.camera = false;
    }

    try {
      if (LocationModule?.getForegroundPermissionsAsync) {
        const res = await LocationModule.getForegroundPermissionsAsync();
        next.location = isPermGranted(res);
      }
    } catch {
      next.location = false;
    }

    setPermStatus(next);
    return next;
  }, []);

  useEffect(() => {
    if (!visible) return;
    refreshPermissions();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermissions();
    });
    return () => sub?.remove?.();
  }, [visible, refreshPermissions]);

  const requestSinglePermission = useCallback(
    async (key) => {
      if (Platform.OS === 'web') return false;
      haptic?.('medium');
      setPendingPermKey(key);
      let granted = false;
      try {
        if (key === 'notifications') {
          const res = await requestAlarmPermissions?.();
          granted = isPermGranted(res);
        } else if (key === 'camera' && CameraModule?.requestCameraPermissionsAsync) {
          const res = await CameraModule.requestCameraPermissionsAsync();
          granted = isPermGranted(res);
        } else if (key === 'location' && LocationModule?.requestForegroundPermissionsAsync) {
          const res = await LocationModule.requestForegroundPermissionsAsync();
          granted = isPermGranted(res);
        }
      } catch {
        // user dismissed prompt or unavailable
      } finally {
        if (granted) {
          setPermStatus((prev) => ({ ...prev, [key]: true }));
        }
        setPendingPermKey(null);
        await refreshPermissions();
      }
      return granted;
    },
    [haptic, refreshPermissions]
  );

  const requestAllMissing = async () => {
    if (busy || pendingPermKey) return;
    haptic?.('medium');
    setBusy(true);
    try {
      const latest = (await refreshPermissions()) || permStatus;
      const order = ['notifications', 'camera', 'location'];
      for (const key of order) {
        if (!latest[key]) {
          await requestSinglePermission(key);
        }
      }
      setPermAttempted(true);
      await refreshPermissions();
    } finally {
      setBusy(false);
    }
  };

  const slideOffset = Math.min(width * 0.3, 120);

  const animateToStep = useCallback(
    (newStep) => {
      if (
        isAnimatingRef.current ||
        newStep === currentStep ||
        newStep < 0 ||
        newStep >= ONBOARDING_STEPS.length
      ) {
        return;
      }

      isAnimatingRef.current = true;
      haptic?.('light');
      const goingForward = newStep > currentStep;

      Animated.parallel([
        Animated.timing(translateX, {
          toValue: goingForward ? -slideOffset : slideOffset,
          duration: 165,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(scale, {
          toValue: 0.96,
          duration: 150,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start(() => {
        setCurrentStep(newStep);
        translateX.setValue(goingForward ? slideOffset : -slideOffset);

        Animated.parallel([
          Animated.timing(translateX, {
            toValue: 0,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start(() => {
          isAnimatingRef.current = false;
        });
      });
    },
    [currentStep, haptic, opacity, scale, slideOffset, translateX]
  );

  const nextStep = () => {
    if (currentStep < ONBOARDING_STEPS.length - 1) {
      animateToStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      animateToStep(currentStep - 1);
    }
  };

  const completeOnboarding = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
      await updateSettings?.({ onboardingComplete: true });
      onComplete?.();
    } finally {
      setBusy(false);
    }
  };

  const handleSkip = async () => {
    haptic?.('light');
    await completeOnboarding();
  };

  const handleSelectQuickStartPreset = useCallback(
    async (preset) => {
      if (creatingPresetId || busy || selectedPresetId === preset.id) return;
      if (typeof addAlarm !== 'function') return;

      haptic?.('medium');
      setCreatingPresetId(preset.id);
      try {
        if (createdAlarmIdRef.current && typeof deleteAlarm === 'function') {
          await deleteAlarm(createdAlarmIdRef.current);
          createdAlarmIdRef.current = null;
        }
        const created = await addAlarm({
          hour: preset.hour,
          minute: preset.minute,
          label: preset.label,
          category: preset.category,
          enabled: true,
          repeatDays: preset.repeatDays,
          crescendo: preset.crescendo,
          sunriseGlow: preset.sunriseGlow,
          challengeId: preset.challengeId,
          challengeDifficulty: preset.challengeDifficulty,
        });
        createdAlarmIdRef.current = created?.id || null;
        setSelectedPresetId(preset.id);
        haptic?.('success');
      } catch {
        // fail gracefully without blocking onboarding
      } finally {
        setCreatingPresetId(null);
      }
    },
    [addAlarm, busy, creatingPresetId, deleteAlarm, haptic, selectedPresetId]
  );

  const allGranted = permStatus.notifications && permStatus.camera && permStatus.location;
  const grantedCount = Object.values(permStatus).filter(Boolean).length;
  const showAllowAllCta =
    ONBOARDING_STEPS[currentStep].isPermissions &&
    !allGranted &&
    !permAttempted &&
    Platform.OS !== 'web';

  const handleAction = async () => {
    if (busy) return;
    const step = ONBOARDING_STEPS[currentStep];

    if (showAllowAllCta) {
      await requestAllMissing();
      return;
    }

    if (step.action === 'finish') {
      haptic?.('success');
      await completeOnboarding();
    } else {
      nextStep();
    }
  };

  if (!visible) return null;

  const isLight = typeof theme.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme.bg);
  const step = ONBOARDING_STEPS[currentStep];
  const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;
  const stepColor = resolveTokenColor(theme, step.colorKey, theme.accent);
  const accentEnd = theme.accentGradEnd || theme.secondary || stepColor;
  const successColor = theme.success || '#30D158';
  const wellBg = theme.surfaceSunken || (isLight ? 'rgba(118,118,128,0.12)' : '#0C0C0E');
  const borderCol =
    theme.cardBorder || (isLight ? 'rgba(60, 60, 67, 0.10)' : 'rgba(255,255,255,0.095)');
  const inactiveBar =
    theme.switchOff || (isLight ? 'rgba(60, 60, 67, 0.12)' : 'rgba(255,255,255,0.12)');
  const tickColor = withAlpha(stepColor, isLight ? 0.72 : 0.85);

  const ctaLabel = showAllowAllCta
    ? `${t('onboarding.allowBtn')} (${grantedCount}/3)`
    : step.action === 'finish'
    ? t('onboarding.getStarted')
    : t('onboarding.continueBtn');

  const isSuccessCta = step.isPermissions && allGranted;
  const primaryGradColors = isSuccessCta
    ? [successColor, '#159F6B']
    : [stepColor, stepColor === theme.accent ? accentEnd : stepColor];
  const primaryInk = isSuccessCta
    ? getContrastInk(successColor)
    : stepColor === theme.accent && theme.textOnAccent
    ? theme.textOnAccent
    : getContrastInk(stepColor);

  const slideLabel = formatIndex(currentStep + 1);
  const totalLabel = formatIndex(ONBOARDING_STEPS.length);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[
        styles.container,
        {
          backgroundColor: theme.bg,
          paddingTop: 10,
          paddingBottom: 10,
        },
      ]}
    >
      {/* Top Launch Briefing Chrome */}
      <View style={styles.topHeader}>
        <View style={styles.topMetaRow}>
          <View style={styles.indexCluster}>
            <View style={[styles.indexDot, { backgroundColor: stepColor }]} />
            <Text style={[styles.indexActive, { color: stepColor }]}>{slideLabel}</Text>
            <Text style={[styles.indexDivider, { color: theme.textMuted }]}>/</Text>
            <Text style={[styles.indexTotal, { color: theme.textMuted }]}>{totalLabel}</Text>
            <View style={[styles.codeSep, { backgroundColor: borderCol }]} />
            <Text style={[styles.briefingTag, { color: theme.textMuted }]}>{step.code}</Text>
          </View>

          {!isLastStep && (
            <PressableScale
              onPress={handleSkip}
              testID="onboarding-skip-button"
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.skipBtn')}
              hitSlop={10}
              style={[
                styles.skipButton,
                {
                  backgroundColor: wellBg,
                  borderColor: borderCol,
                },
              ]}
            >
              <Text style={[styles.skipText, { color: theme.textSecondary }]}>
                {t('onboarding.skipBtn')}
              </Text>
            </PressableScale>
          )}
        </View>

        {/* Sharp horizontal segmented progress bars */}
        <View style={styles.segmentRow}>
          {ONBOARDING_STEPS.map((s, i) => {
            const isActive = i === currentStep;
            const isDone = i < currentStep;
            return (
              <Pressable
                key={s.id}
                onPress={() => animateToStep(i)}
                hitSlop={{ top: 8, bottom: 8, left: 2, right: 2 }}
                accessibilityRole="button"
                accessibilityLabel={`Go to step ${i + 1}`}
                style={styles.segmentTouch}
              >
                <View style={[styles.segmentTrack, { backgroundColor: inactiveBar }]}>
                  {isActive ? (
                    <LinearGradient
                      colors={primaryGradColors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={StyleSheet.absoluteFill}
                    />
                  ) : isDone ? (
                    <View
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: withAlpha(stepColor, 0.55) },
                      ]}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Animated Briefing Body */}
      <Animated.View
        style={[
          styles.stepContainer,
          {
            opacity,
            transform: [{ translateX }],
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollBody}
          showsVerticalScrollIndicator={false}
        >
          {/* Matte Emblem Hero Panel with geometric hairline frame & accent strip */}
          <Animated.View
            style={[
              styles.heroPanel,
              {
                backgroundColor: isLight ? '#FFFFFF' : theme.card,
                borderColor: borderCol,
                transform: [{ scale }],
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={primaryGradColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.heroTopStrip}
            />

            {/* Precision corner calibration ticks */}
            <View pointerEvents="none" style={[styles.tick, styles.tickTL, { borderColor: tickColor }]} />
            <View pointerEvents="none" style={[styles.tick, styles.tickTR, { borderColor: tickColor }]} />
            <View pointerEvents="none" style={[styles.tick, styles.tickBL, { borderColor: tickColor }]} />
            <View pointerEvents="none" style={[styles.tick, styles.tickBR, { borderColor: tickColor }]} />

            <View style={styles.heroInnerRow}>
              <View
                style={[
                  styles.emblemFrame,
                  {
                    backgroundColor: step.useLogo
                      ? '#000000'
                      : withAlpha(stepColor, isLight ? 0.11 : 0.15),
                    borderColor: withAlpha(stepColor, isLight ? 0.34 : 0.44),
                  },
                ]}
              >
                {step.useLogo ? (
                  <Image source={APP_ICON} style={styles.logoImg} resizeMode="cover" />
                ) : (
                  <Ionicons name={step.illustration} size={30} color={stepColor} />
                )}
              </View>

              <View style={styles.heroMetaCol}>
                <View style={styles.eyebrowRow}>
                  <View style={[styles.eyebrowDot, { backgroundColor: stepColor }]} />
                  <Text style={[styles.eyebrowText, { color: stepColor }]} numberOfLines={1}>
                    {slideLabel} · {step.eyebrow}
                  </Text>
                </View>
                <View style={[styles.heroRule, { backgroundColor: borderCol }]} />
                <Text style={[styles.heroCaption, { color: theme.textMuted }]}>
                  MORNIX BRIEFING · {step.code}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Editorial Headline Block */}
          <View style={styles.headerBlock}>
            <Text style={[styles.title, { color: theme.text }]}>
              {t(step.titleKey, step.title)}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {t(step.subtitleKey, step.subtitle)}
            </Text>
          </View>

          {/* Step-Specific Instrument Modules */}
          <View style={styles.content}>
            {step.isPermissions ? (
              <View style={styles.permList}>
                {PERMISSION_ITEMS.map((item) => {
                  const granted = permStatus[item.key];
                  const requesting = pendingPermKey === item.key;
                  const itemColor = resolveTokenColor(theme, item.colorKey, theme.accent);
                  const activeCol = granted ? successColor : itemColor;

                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => !granted && requestSinglePermission(item.key)}
                      disabled={granted || busy || !!pendingPermKey}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.title}: ${granted ? t('onboarding.allowedBadge') : t('onboarding.allowBtn')}`}
                      style={({ pressed }) => ({
                        opacity: pressed && !granted ? 0.85 : 1,
                        transform: [{ scale: pressed && !granted ? 0.985 : 1 }],
                      })}
                    >
                      <InstrumentPanel
                        theme={theme}
                        accentColor={activeCol}
                        rail
                        radius={22}
                        borderColor={granted ? withAlpha(successColor, 0.42) : borderCol}
                        style={styles.permCard}
                      >
                        <View
                          style={[
                            styles.permIcon,
                            {
                              backgroundColor: withAlpha(activeCol, isLight ? 0.11 : 0.15),
                              borderColor: withAlpha(activeCol, isLight ? 0.30 : 0.38),
                            },
                          ]}
                        >
                          <Ionicons
                            name={granted ? 'checkmark' : item.icon}
                            size={18}
                            color={activeCol}
                          />
                        </View>

                        <View style={styles.permBody}>
                          <Text style={[styles.permTitle, { color: theme.text }]} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={[styles.permDesc, { color: theme.textSecondary }]} numberOfLines={2}>
                            {item.desc}
                          </Text>
                          <Text style={[styles.permBadge, { color: activeCol }]}>
                            {granted ? 'ENABLED' : item.badge}
                          </Text>
                        </View>

                        {requesting ? (
                          <ActivityIndicator size="small" color={itemColor} />
                        ) : granted ? (
                          <View
                            style={[
                              styles.statusChip,
                              {
                                backgroundColor: withAlpha(successColor, isLight ? 0.12 : 0.16),
                                borderColor: withAlpha(successColor, 0.42),
                              },
                            ]}
                          >
                            <Text style={[styles.statusChipText, { color: successColor }]}>
                              {t('onboarding.allowedBadge')}
                            </Text>
                          </View>
                        ) : (
                          <View
                            style={[
                              styles.allowKey,
                              {
                                backgroundColor: itemColor,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.allowKeyText,
                                { color: getContrastInk(itemColor) },
                              ]}
                            >
                              {t('onboarding.allowBtn')}
                            </Text>
                          </View>
                        )}
                      </InstrumentPanel>
                    </Pressable>
                  );
                })}
              </View>
            ) : step.isAutostart ? (
              <View style={styles.detailStack}>
                <InstrumentPanel
                  theme={theme}
                  accentColor={stepColor}
                  radius={24}
                  style={styles.rackCard}
                >
                  {OEM_AUTOSTART_GUIDES.map((item, i) => (
                    <View
                      key={item.brand}
                      style={[
                        styles.rackRow,
                        i < OEM_AUTOSTART_GUIDES.length - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: borderCol,
                        },
                      ]}
                    >
                      <Text style={[styles.rackIndex, { color: stepColor }]}>
                        {formatIndex(i + 1)}
                      </Text>
                      <View style={styles.rackTextCol}>
                        <Text style={[styles.rackTitle, { color: theme.text }]}>
                          {item.brand}
                        </Text>
                        <Text style={[styles.rackSub, { color: theme.textSecondary }]}>
                          {item.tip}
                        </Text>
                      </View>
                    </View>
                  ))}
                </InstrumentPanel>

                <PressableScale
                  onPress={() => {
                    haptic?.('light');
                    Linking.openSettings?.().catch?.(() => {});
                  }}
                  style={[
                    styles.secondaryHardwareKey,
                    {
                      backgroundColor: withAlpha(stepColor, isLight ? 0.11 : 0.14),
                      borderColor: withAlpha(stepColor, 0.42),
                    },
                  ]}
                >
                  <Ionicons name="settings-outline" size={16} color={stepColor} />
                  <Text style={[styles.secondaryHardwareKeyText, { color: theme.text }]}>
                    {t('onboarding.openBattery')}
                  </Text>
                </PressableScale>
              </View>
            ) : (
              <View style={styles.detailStack}>
                {step.showMissionsGrid && (
                  <InstrumentPanel
                    theme={theme}
                    accentColor={stepColor}
                    radius={24}
                    style={styles.missionsCard}
                  >
                    <View style={styles.missionsGrid}>
                      {MISSION_PILLS.map((m) => {
                        const chipColor = resolveTokenColor(theme, m.colorKey, m.fallback);
                        return (
                          <View
                            key={m.id}
                            style={[
                              styles.missionChip,
                              {
                                backgroundColor: wellBg,
                                borderColor: borderCol,
                              },
                            ]}
                          >
                            <Ionicons name={m.icon} size={13} color={chipColor} />
                            <Text
                              style={[styles.missionChipText, { color: theme.text }]}
                              numberOfLines={1}
                            >
                              {t(m.i18nKey, m.label)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </InstrumentPanel>
                )}

                {step.showQuickStartPresets && (
                  <InstrumentPanel
                    theme={theme}
                    accentColor={selectedPresetId ? successColor : stepColor}
                    radius={24}
                    borderColor={selectedPresetId ? withAlpha(successColor, 0.44) : borderCol}
                    style={styles.quickStartCard}
                  >
                    <View style={styles.quickStartHeader}>
                      <View style={styles.quickStartTitleWrap}>
                        <View
                          style={[
                            styles.quickStartBadgeIcon,
                            {
                              backgroundColor: withAlpha(stepColor, isLight ? 0.11 : 0.16),
                              borderColor: withAlpha(stepColor, 0.34),
                            },
                          ]}
                        >
                          <Ionicons name="alarm-outline" size={14} color={stepColor} />
                        </View>
                        <Text style={[styles.quickStartTitle, { color: theme.text }]}>
                          {t('onboarding.quickStartTitle')}
                        </Text>
                      </View>
                      {selectedPresetId ? (
                        <View
                          testID="onboarding-preset-confirmed"
                          style={[
                            styles.quickStartConfirmChip,
                            {
                              backgroundColor: withAlpha(successColor, isLight ? 0.12 : 0.16),
                              borderColor: withAlpha(successColor, 0.45),
                            },
                          ]}
                        >
                          <Ionicons name="checkmark-circle" size={12} color={successColor} />
                          <Text style={[styles.quickStartConfirmText, { color: successColor }]}>
                            Alarm Added
                          </Text>
                        </View>
                      ) : (
                        <View
                          style={[
                            styles.quickStartOptionalChip,
                            {
                              backgroundColor: wellBg,
                              borderColor: borderCol,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.quickStartOptionalText,
                              { color: theme.textMuted },
                            ]}
                          >
                            OPTIONAL
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text style={[styles.quickStartSubtitle, { color: theme.textSecondary }]}>
                      {selectedPresetId
                        ? `Created ${
                            QUICK_START_PRESETS.find((p) => p.id === selectedPresetId)?.time || ''
                          } ${
                            QUICK_START_PRESETS.find((p) => p.id === selectedPresetId)?.label || ''
                          } — tap another to switch`
                        : 'Tap one preset to create it instantly'}
                    </Text>

                    <View style={styles.quickStartGrid}>
                      {QUICK_START_PRESETS.map((preset) => {
                        const isSelected = selectedPresetId === preset.id;
                        const isCreating = creatingPresetId === preset.id;
                        const presetColor = resolveTokenColor(theme, preset.colorKey, theme.accent);
                        const activeColor = isSelected ? successColor : presetColor;

                        return (
                          <Pressable
                            key={preset.id}
                            onPress={() => handleSelectQuickStartPreset(preset)}
                            disabled={!!creatingPresetId || busy}
                            testID={`onboarding-preset-${preset.id}`}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                            accessibilityLabel={`${preset.time} ${preset.label}, ${preset.detail}${
                              isSelected ? ', added' : ''
                            }`}
                            style={({ pressed }) => [
                              styles.quickStartTile,
                              {
                                backgroundColor: isSelected
                                  ? withAlpha(successColor, isLight ? 0.10 : 0.14)
                                  : wellBg,
                                borderColor: isSelected
                                  ? withAlpha(successColor, 0.56)
                                  : borderCol,
                                opacity: pressed && !isSelected ? 0.84 : 1,
                                transform: [{ scale: pressed ? 0.97 : 1 }],
                              },
                            ]}
                          >
                            <View style={styles.quickStartTileTop}>
                              <View
                                style={[
                                  styles.quickStartIconWrap,
                                  {
                                    backgroundColor: withAlpha(activeColor, isLight ? 0.12 : 0.18),
                                    borderColor: withAlpha(activeColor, 0.36),
                                  },
                                ]}
                              >
                                <Ionicons name={preset.icon} size={14} color={activeColor} />
                              </View>
                              {isCreating ? (
                                <ActivityIndicator size="small" color={presetColor} />
                              ) : isSelected ? (
                                <View
                                  style={[
                                    styles.quickStartCheckChip,
                                    {
                                      backgroundColor: withAlpha(successColor, 0.18),
                                      borderColor: withAlpha(successColor, 0.55),
                                    },
                                  ]}
                                >
                                  <Ionicons name="checkmark" size={11} color={successColor} />
                                  <Text
                                    style={[
                                      styles.quickStartCheckText,
                                      { color: successColor },
                                    ]}
                                  >
                                    Added
                                  </Text>
                                </View>
                              ) : (
                                <View
                                  style={[
                                    styles.quickStartAddBox,
                                    {
                                      backgroundColor: isLight ? '#FFFFFF' : theme.card,
                                      borderColor: borderCol,
                                    },
                                  ]}
                                >
                                  <Ionicons name="add" size={12} color={theme.textSecondary} />
                                </View>
                              )}
                            </View>

                            <Text
                              style={[styles.quickStartTime, { color: theme.text }]}
                              numberOfLines={1}
                            >
                              {preset.time}
                            </Text>
                            <Text
                              style={[styles.quickStartLabel, { color: theme.text }]}
                              numberOfLines={1}
                            >
                              {preset.label}
                            </Text>
                            <Text
                              style={[styles.quickStartDetail, { color: activeColor }]}
                              numberOfLines={1}
                            >
                              {preset.detail}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </InstrumentPanel>
                )}

                <InstrumentPanel
                  theme={theme}
                  accentColor={stepColor}
                  radius={24}
                  style={styles.rackCard}
                >
                  {step.features.map((feature, i) => (
                    <View
                      key={feature.text}
                      style={[
                        styles.rackRow,
                        i < step.features.length - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: borderCol,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.featureIconWrap,
                          {
                            backgroundColor: withAlpha(stepColor, isLight ? 0.11 : 0.14),
                            borderColor: withAlpha(stepColor, 0.30),
                          },
                        ]}
                      >
                        <Ionicons name={feature.icon} size={14} color={stepColor} />
                      </View>
                      <Text style={[styles.featureText, { color: theme.textSecondary }]}>
                        {feature.text}
                      </Text>
                    </View>
                  ))}
                </InstrumentPanel>
              </View>
            )}
          </View>
        </ScrollView>
      </Animated.View>

      {/* Anchored Hardware Footer */}
      <View style={[styles.footer, { borderTopColor: borderCol }]}>
        {step.isPermissions && allGranted && (
          <View
            style={[
              styles.readyBanner,
              {
                backgroundColor: withAlpha(successColor, isLight ? 0.11 : 0.14),
                borderColor: withAlpha(successColor, 0.42),
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={15} color={successColor} />
            <Text style={[styles.readyBannerText, { color: successColor }]}>
              All 3 permissions enabled — ready to continue!
            </Text>
          </View>
        )}

        <View style={styles.navigation}>
          {currentStep > 0 && (
            <Pressable
              onPress={prevStep}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              style={({ pressed }) => [
                styles.navButtonSecondary,
                {
                  backgroundColor: isLight ? '#FFFFFF' : theme.card,
                  borderColor: borderCol,
                  opacity: busy ? 0.5 : pressed ? 0.78 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
              hitSlop={10}
            >
              <Ionicons name="arrow-back" size={15} color={theme.textSecondary} />
              <Text style={[styles.navButtonTextSecondary, { color: theme.text }]}>
                {t('common.back')}
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleAction}
            disabled={busy || !!pendingPermKey}
            testID="onboarding-next-button"
            accessibilityRole="button"
            accessibilityLabel={ctaLabel}
            style={({ pressed }) => [
              styles.navButtonPrimary,
              {
                opacity: busy ? 0.78 : pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.975 : 1 }],
              },
            ]}
            hitSlop={10}
          >
            <LinearGradient
              colors={primaryGradColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.navButtonGrad}
            >
              <View
                pointerEvents="none"
                style={[styles.btnTopHighlight, { backgroundColor: 'rgba(255,255,255,0.28)' }]}
              />
              {busy ? (
                <ActivityIndicator size="small" color={primaryInk} />
              ) : (
                <View style={styles.navButtonInner}>
                  <Text style={[styles.navButtonTextPrimary, { color: primaryInk }]}>
                    {ctaLabel}
                  </Text>
                  {!showAllowAllCta && (
                    <Ionicons
                      name={step.action === 'finish' ? 'checkmark-circle' : 'arrow-forward'}
                      size={17}
                      color={primaryInk}
                    />
                  )}
                </View>
              )}
            </LinearGradient>
          </Pressable>
        </View>

        {showAllowAllCta && (
          <Pressable
            onPress={nextStep}
            testID="onboarding-continue-anyway"
            accessibilityRole="button"
            accessibilityLabel="Continue to next step"
            hitSlop={10}
            style={({ pressed }) => [styles.laterBtn, { opacity: pressed ? 0.6 : 0.9 }]}
          >
            <Text style={[styles.laterLink, { color: theme.textSecondary }]}>
              {t('onboarding.continueBtn')}
            </Text>
            <Ionicons name="arrow-forward" size={13} color={theme.textSecondary} />
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

export async function hasCompletedOnboarding() {
  try {
    const result = await AsyncStorage.getItem(ONBOARDING_KEY);
    return result === 'true';
  } catch {
    return false;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topHeader: {
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 8,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  indexCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  indexDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  indexActive: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    letterSpacing: 1.0,
    fontVariant: ['tabular-nums'],
  },
  indexDivider: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  indexTotal: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    letterSpacing: 1.0,
    fontVariant: ['tabular-nums'],
  },
  codeSep: {
    width: 1,
    height: 11,
    marginHorizontal: 3,
  },
  briefingTag: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  skipButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  skipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  segmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  segmentTouch: {
    flex: 1,
  },
  segmentTrack: {
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
  },
  stepContainer: { flex: 1, paddingHorizontal: 20 },
  scrollBody: { flexGrow: 1, justifyContent: 'center', paddingVertical: 12, gap: 16 },
  heroPanel: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  heroTopStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
  },
  tick: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickTL: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickTR: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickBL: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickBR: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  heroInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  emblemFrame: {
    width: 62,
    height: 62,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  logoImg: { width: '100%', height: '100%' },
  heroMetaCol: {
    flex: 1,
    gap: 8,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eyebrowDot: { width: 6, height: 6, borderRadius: 3 },
  eyebrowText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.45,
    textTransform: 'uppercase',
    flex: 1,
  },
  heroRule: {
    height: StyleSheet.hairlineWidth,
  },
  heroCaption: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.35,
    textTransform: 'uppercase',
  },
  headerBlock: { gap: 6 },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.9,
  },
  subtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    lineHeight: 20,
  },
  content: { gap: 12 },
  panel: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  panelLeftRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  permList: { gap: 10 },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 14,
    paddingRight: 12,
    paddingVertical: 13,
  },
  permIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  permBody: { flex: 1, gap: 2 },
  permTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 14, letterSpacing: -0.2 },
  permDesc: { fontFamily: 'Ubuntu_400Regular', fontSize: 12, lineHeight: 16.5 },
  permBadge: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  allowKey: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 18,
  },
  allowKeyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  detailStack: { gap: 10 },
  rackCard: { paddingHorizontal: 14, paddingVertical: 2 },
  rackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  rackIndex: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 1.0,
    fontVariant: ['tabular-nums'],
    width: 22,
  },
  rackTextCol: {
    flex: 1,
    gap: 2,
  },
  rackTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },
  rackSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    lineHeight: 17,
  },
  secondaryHardwareKey: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryHardwareKeyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  missionsCard: { padding: 12 },
  missionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  missionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  missionChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  quickStartCard: { padding: 14, gap: 10 },
  quickStartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickStartTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  quickStartBadgeIcon: {
    width: 26,
    height: 26,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStartTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  quickStartOptionalChip: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickStartOptionalText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  quickStartConfirmChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickStartConfirmText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  quickStartSubtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    lineHeight: 16,
  },
  quickStartGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  quickStartTile: {
    width: '48.4%',
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    paddingVertical: 10,
    gap: 2,
  },
  quickStartTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  quickStartIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStartAddBox: {
    width: 20,
    height: 20,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStartCheckChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickStartCheckText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  quickStartTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.6,
  },
  quickStartLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  quickStartDetail: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 1,
  },
  featureIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  featureText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  readyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  readyBannerText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 0.2,
  },
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navButtonSecondary: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonTextSecondary: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  navButtonPrimary: {
    flex: 1,
    height: 52,
    borderRadius: 18,
    overflow: 'hidden',
  },
  navButtonGrad: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  btnTopHighlight: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
  },
  navButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  navButtonTextPrimary: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  laterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    alignSelf: 'center',
    marginTop: 10,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  laterLink: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
