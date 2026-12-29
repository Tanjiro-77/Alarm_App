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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAlarmStore } from '../context/AlarmContext';
import { PressableScale } from './PressableScale';
import { getSchedulerDiagnostics, requestAlarmPermissions } from '../services/alarmScheduler';
import { useTranslation } from '../hooks/useTranslation';

const ONBOARDING_KEY = '@mornix_onboarding_complete_v1';
const APP_ICON = require('../../assets/icon.png');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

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

const MISSION_PILLS = [
  { id: 'math', i18nKey: 'missions.math', label: 'Math', icon: 'calculator-outline', color: '#3B82F6' },
  { id: 'memory', i18nKey: 'missions.memory', label: 'Memory', icon: 'grid-outline', color: '#8B5CF6' },
  { id: 'shake', i18nKey: 'missions.shake', label: 'Shake', icon: 'sparkles-outline', color: '#F59E0B' },
  { id: 'typing', i18nKey: 'missions.typing', label: 'Typing', icon: 'keypad-outline', color: '#F43F5E' },
  { id: 'steps', i18nKey: 'missions.steps', label: 'Walk Steps', icon: 'walk-outline', color: '#14B8A6' },
  { id: 'photo', i18nKey: 'missions.photo', label: 'Photo Spot', icon: 'camera-outline', color: '#0EA5E9' },
  { id: 'qr', i18nKey: 'missions.qr_code', label: 'QR Code', icon: 'qr-code-outline', color: '#10B981' },
  { id: 'nfc', i18nKey: 'missions.nfc', label: 'NFC Tag', icon: 'radio-outline', color: '#06B6D4' },
  { id: 'barcode', i18nKey: 'missions.barcode', label: 'Barcode', icon: 'barcode-outline', color: '#EC4899' },
];

const PERMISSION_ITEMS = [
  {
    key: 'notifications',
    title: 'Notifications & Alarms',
    desc: 'Required to ring reliably when locked or closed',
    icon: 'notifications',
    color: '#6394FF',
    badge: 'REQUIRED',
  },
  {
    key: 'camera',
    title: 'Camera',
    desc: 'For QR Code, Barcode & Photo Spot missions',
    icon: 'camera',
    color: '#F0B262',
    badge: 'MISSIONS',
  },
  {
    key: 'location',
    title: 'Location',
    desc: 'For keyless live weather, AQI & 7-day forecast',
    icon: 'location',
    color: '#4CC39B',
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
    color: '#3B82F6',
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
    color: '#F59E0B',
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
    color: '#10B981',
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
    color: '#8B5CF6',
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
    titleKey: 'onboarding.welcomeTitle',
    subtitleKey: 'onboarding.welcomeSub',
    title: 'Welcome to Mornix',
    subtitle: 'Enable permissions so alarms, 9 wake-up missions & keyless weather work seamlessly',
    color: '#6394FF',
    isPermissions: true,
    useLogo: true,
  },
  ...(Platform.OS === 'android'
    ? [
        {
          id: 'autostart',
          eyebrow: 'NEVER MISS AN ALARM',
          titleKey: 'onboarding.autostartTitle',
          subtitleKey: 'onboarding.autostartSub',
          title: 'Battery & Autostart Setup',
          subtitle: 'Some Android phones silence background alarms unless you allow unrestricted battery',
          illustration: 'shield-checkmark',
          color: '#10B981',
          isAutostart: true,
        },
      ]
    : []),
  {
    id: 'challenges',
    eyebrow: '9 MISSIONS + COMBOS',
    titleKey: 'onboarding.missionsTitle',
    subtitleKey: 'onboarding.missionsSub',
    title: 'Unbeatable Wake-Up Missions',
    subtitle: 'Chain multiple missions together so sleeping past your alarm is impossible',
    illustration: 'flash',
    color: '#F0B262',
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
    titleKey: 'onboarding.weatherTitle',
    subtitleKey: 'onboarding.weatherSub',
    title: 'Sleep, Weather & AQI',
    subtitle: 'Restful nights and instant morning clarity with zero API keys required',
    illustration: 'partly-sunny',
    color: '#9A84FF',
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
    titleKey: 'onboarding.readyTitle',
    subtitleKey: 'onboarding.readySub',
    title: 'Zero Ads. Forever.',
    subtitle: 'Fast, offline-first, and built for sharp mornings every single day',
    illustration: 'checkmark-circle',
    color: '#4CC39B',
    showQuickStartPresets: true,
    features: [
      { icon: 'ban-outline', text: 'Zero Ads Forever — no popups, trackers, or logins' },
      { icon: 'shield-outline', text: 'Wake-Up Check & Sound Power-Up ready out of the box' },
      { icon: 'analytics-outline', text: 'Pomodoro focus timer & Wake-Up Score heatmaps' },
      { icon: 'archive-outline', text: 'Full JSON offline backup & 6 Liquid Glass themes' },
    ],
    action: 'finish',
  },
];

function LiquidGlassPanel({
  children,
  theme,
  accentColor,
  radius = 22,
  style,
  borderColor,
}) {
  const isDark = Boolean(theme?.isDark);
  const sheenColors = isDark
    ? ['rgba(220, 234, 255, 0.14)', 'rgba(156, 186, 248, 0.04)', 'rgba(8, 12, 24, 0.02)']
    : ['rgba(255, 255, 255, 0.92)', 'rgba(248, 250, 255, 0.68)', 'rgba(232, 238, 250, 0.54)'];
  const rimColors = isDark
    ? ['transparent', 'rgba(230, 240, 255, 0.44)', 'transparent']
    : ['transparent', 'rgba(255, 255, 255, 0.98)', 'transparent'];

  return (
    <View
      style={[
        styles.glassPanel,
        {
          borderRadius: radius,
          backgroundColor: isDark ? 'rgba(17, 23, 40, 0.80)' : 'rgba(255, 255, 255, 0.84)',
          borderColor:
            borderColor ||
            (isDark ? 'rgba(186, 208, 255, 0.20)' : 'rgba(15, 23, 42, 0.09)'),
          borderTopColor: isDark
            ? 'rgba(226, 238, 255, 0.34)'
            : 'rgba(255, 255, 255, 0.96)',
        },
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={sheenColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      {accentColor ? (
        <View
          pointerEvents="none"
          style={[
            styles.glassOrb,
            { backgroundColor: accentColor, opacity: isDark ? 0.13 : 0.06 },
          ]}
        />
      ) : null}
      <LinearGradient
        pointerEvents="none"
        colors={rimColors}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={[styles.glassTopRim, { left: Math.max(16, radius * 0.8), right: Math.max(16, radius * 0.8) }]}
      />
      {children}
    </View>
  );
}

export default function OnboardingFlow({ onComplete, visible = true }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { theme, haptic, updateSettings, addAlarm, deleteAlarm } = useAlarmStore() || {};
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
      haptic('medium');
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
    haptic('medium');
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

  const progress = (currentStep + 1) / ONBOARDING_STEPS.length;
  const slideOffset = Math.min(width * 0.35, 140);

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
      haptic('light');
      const goingForward = newStep > currentStep;

      Animated.parallel([
        Animated.timing(translateX, {
          toValue: goingForward ? -slideOffset : slideOffset,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 160,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(scale, {
          toValue: 0.94,
          duration: 160,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start(() => {
        setCurrentStep(newStep);
        translateX.setValue(goingForward ? slideOffset : -slideOffset);

        Animated.parallel([
          Animated.timing(translateX, {
            toValue: 0,
            duration: 240,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 220,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 240,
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
      await updateSettings({ onboardingComplete: true });
      onComplete?.();
    } finally {
      setBusy(false);
    }
  };

  const handleSkip = async () => {
    haptic('light');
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
      haptic('success');
      await completeOnboarding();
    } else {
      nextStep();
    }
  };

  if (!visible) return null;

  const isDark = Boolean(theme.isDark);
  const step = ONBOARDING_STEPS[currentStep];
  const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;
  const accentEnd = theme.accentGradEnd || theme.secondary || step.color;

  const ctaLabel = showAllowAllCta
    ? `${t('onboarding.allowBtn')} (${grantedCount}/3)`
    : step.action === 'finish'
    ? t('onboarding.getStarted')
    : t('onboarding.continueBtn');

  const primaryGradColors =
    step.isPermissions && allGranted
      ? [theme.success || '#10B981', '#059669']
      : [step.color, accentEnd];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.bg,
          paddingTop: Math.max(insets.top, 16) + 12,
          paddingBottom: Math.max(insets.bottom, 16) + 12,
        },
      ]}
    >
      {/* Layered Liquid Glass Ambient Backlight */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          `${step.color}${isDark ? '34' : '1E'}`,
          `${accentEnd}${isDark ? '14' : '0B'}`,
          'transparent',
        ]}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 0.7, y: 0.62 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          styles.ambientAuraTop,
          { backgroundColor: step.color, opacity: isDark ? 0.14 : 0.08 },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.ambientAuraSide,
          { backgroundColor: accentEnd, opacity: isDark ? 0.10 : 0.06 },
        ]}
      />

      {/* Top Glass Progress Bar */}
      <View style={styles.progressContainer}>
        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.08)',
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.06)',
            },
          ]}
        >
          <LinearGradient
            colors={[step.color, accentEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progressBar, { width: `${progress * 100}%` }]}
          />
        </View>
        <Text style={[styles.progressText, { color: theme.textSecondary }]}>
          {currentStep + 1}/{ONBOARDING_STEPS.length}
        </Text>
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
                backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.05)',
                borderColor: isDark ? 'rgba(218,232,255,0.18)' : 'rgba(15,23,42,0.09)',
              },
            ]}
          >
            <Text style={[styles.skipText, { color: theme.textSecondary }]}>{t('onboarding.skipBtn')}</Text>
          </PressableScale>
        )}
      </View>

      {/* Animated Step Body */}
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
          {/* Glass Crest Halo */}
          <View style={styles.illustrationWrapper}>
            <Animated.View
              style={[
                styles.illustrationHalo,
                {
                  backgroundColor: `${step.color}${isDark ? '1E' : '14'}`,
                  borderColor: `${step.color}${isDark ? '52' : '38'}`,
                  shadowColor: step.color,
                  transform: [{ scale }],
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0.28)', 'transparent']}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.8, y: 0.6 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 32 }]}
              />
              <View
                style={[
                  styles.illustration,
                  {
                    backgroundColor: step.useLogo
                      ? '#040713'
                      : isDark
                      ? `${step.color}2C`
                      : `${step.color}1C`,
                    borderColor: `${step.color}6A`,
                  },
                ]}
              >
                {step.useLogo ? (
                  <Image source={APP_ICON} style={styles.logoImg} resizeMode="cover" />
                ) : (
                  <Ionicons name={step.illustration} size={34} color={step.color} />
                )}
              </View>
            </Animated.View>
          </View>

          <View style={styles.content}>
            <View style={styles.headerBlock}>
              <View
                style={[
                  styles.eyebrowPill,
                  {
                    backgroundColor: `${step.color}${isDark ? '1E' : '14'}`,
                    borderColor: `${step.color}${isDark ? '48' : '32'}`,
                  },
                ]}
              >
                <View style={[styles.eyebrowDot, { backgroundColor: step.color }]} />
                <Text style={[styles.eyebrowText, { color: step.color }]}>
                  {step.eyebrow}
                </Text>
              </View>
              <Text style={[styles.title, { color: theme.text }]}>{t(step.titleKey, step.title)}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t(step.subtitleKey, step.subtitle)}
              </Text>
            </View>

            {step.isPermissions ? (
              <View style={styles.permList}>
                {PERMISSION_ITEMS.map((item) => {
                  const granted = permStatus[item.key];
                  const requesting = pendingPermKey === item.key;

                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => !granted && requestSinglePermission(item.key)}
                      disabled={granted || busy || !!pendingPermKey}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.title}: ${granted ? t('onboarding.allowedBadge') : t('onboarding.allowBtn')}`}
                      style={({ pressed }) => ({
                        opacity: pressed && !granted ? 0.84 : 1,
                        transform: [{ scale: pressed && !granted ? 0.985 : 1 }],
                      })}
                    >
                      <LiquidGlassPanel
                        theme={theme}
                        accentColor={granted ? theme.success : item.color}
                        radius={22}
                        borderColor={granted ? `${theme.success}62` : `${item.color}46`}
                        style={styles.permCard}
                      >
                        <View
                          style={[
                            styles.permIcon,
                            {
                              backgroundColor: granted ? `${theme.success}24` : `${item.color}22`,
                              borderColor: granted ? `${theme.success}58` : `${item.color}4F`,
                            },
                          ]}
                        >
                          <Ionicons
                            name={granted ? 'checkmark' : item.icon}
                            size={19}
                            color={granted ? theme.success : item.color}
                          />
                        </View>

                        <View style={styles.permBody}>
                          <View style={styles.permTitleRow}>
                            <Text style={[styles.permTitle, { color: theme.text }]} numberOfLines={1}>
                              {item.title}
                            </Text>
                          </View>
                          <Text style={[styles.permDesc, { color: theme.textSecondary }]} numberOfLines={2}>
                            {item.desc}
                          </Text>
                          <Text style={[styles.permBadge, { color: granted ? theme.success : item.color }]}>
                            {granted ? 'ENABLED' : item.badge}
                          </Text>
                        </View>

                        {requesting ? (
                          <ActivityIndicator size="small" color={item.color} />
                        ) : granted ? (
                          <View
                            style={[
                              styles.statusPill,
                              {
                                backgroundColor: `${theme.success}24`,
                                borderColor: `${theme.success}55`,
                              },
                            ]}
                          >
                            <Text style={[styles.statusPillText, { color: theme.success }]}>
                              {t('onboarding.allowedBadge')}
                            </Text>
                          </View>
                        ) : (
                          <LinearGradient
                            colors={[item.color, `${item.color}CC`]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.allowPill}
                          >
                            <Text style={styles.allowPillText}>{t('onboarding.allowBtn')}</Text>
                          </LinearGradient>
                        )}
                      </LiquidGlassPanel>
                    </Pressable>
                  );
                })}
              </View>
            ) : step.isAutostart ? (
              <View style={styles.detailStack}>
                <LiquidGlassPanel
                  theme={theme}
                  accentColor={step.color}
                  radius={22}
                  style={styles.featuresCard}
                >
                  {OEM_AUTOSTART_GUIDES.map((item, i) => (
                    <View
                      key={item.brand}
                      style={[
                        styles.feature,
                        i < OEM_AUTOSTART_GUIDES.length - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: isDark
                            ? 'rgba(200, 220, 255, 0.12)'
                            : 'rgba(15, 23, 42, 0.08)',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.featureIconWrap,
                          {
                            backgroundColor: `${step.color}${isDark ? '22' : '16'}`,
                          },
                        ]}
                      >
                        <Ionicons name={item.icon} size={16} color={step.color} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          style={[
                            styles.featureText,
                            { color: theme.text, fontFamily: 'Ubuntu_700Bold' },
                          ]}
                        >
                          {item.brand}
                        </Text>
                        <Text
                          style={[
                            styles.featureText,
                            { color: theme.textSecondary, fontSize: 12 },
                          ]}
                        >
                          {item.tip}
                        </Text>
                      </View>
                    </View>
                  ))}
                </LiquidGlassPanel>
                <PressableScale
                  onPress={() => {
                    haptic?.('light');
                    Linking.openSettings?.().catch?.(() => {});
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    paddingVertical: 13,
                    paddingHorizontal: 18,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: `${step.color}55`,
                    backgroundColor: `${step.color}1E`,
                  }}
                >
                  <Ionicons name="settings-outline" size={16} color={step.color} />
                  <Text
                    style={{
                      fontFamily: 'Ubuntu_700Bold',
                      fontSize: 13.5,
                      color: theme.text,
                    }}
                  >
                    {t('onboarding.openBattery')}
                  </Text>
                </PressableScale>
              </View>
            ) : (
              <View style={styles.detailStack}>
                {step.showMissionsGrid && (
                  <LiquidGlassPanel
                    theme={theme}
                    accentColor={step.color}
                    radius={22}
                    style={styles.missionsCard}
                  >
                    <View style={styles.missionsGrid}>
                      {MISSION_PILLS.map((m) => (
                        <View
                          key={m.id}
                          style={[
                            styles.missionPill,
                            {
                              backgroundColor: isDark
                                ? `${m.color}1C`
                                : `${m.color}14`,
                              borderColor: isDark
                                ? `${m.color}4A`
                                : `${m.color}36`,
                            },
                          ]}
                        >
                          <Ionicons name={m.icon} size={13} color={m.color} />
                          <Text
                            style={[styles.missionPillText, { color: theme.text }]}
                            numberOfLines={1}
                          >
                            {t(m.i18nKey, m.label)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </LiquidGlassPanel>
                )}

                {step.showQuickStartPresets && (
                  <LiquidGlassPanel
                    theme={theme}
                    accentColor={selectedPresetId ? (theme.success || '#10B981') : step.color}
                    radius={22}
                    borderColor={
                      selectedPresetId
                        ? `${theme.success || '#10B981'}55`
                        : undefined
                    }
                    style={styles.quickStartCard}
                  >
                    <View style={styles.quickStartHeader}>
                      <View style={styles.quickStartTitleWrap}>
                        <View
                          style={[
                            styles.quickStartBadgeIcon,
                            {
                              backgroundColor: `${step.color}${isDark ? '24' : '16'}`,
                              borderColor: `${step.color}${isDark ? '50' : '34'}`,
                            },
                          ]}
                        >
                          <Ionicons name="alarm-outline" size={14} color={step.color} />
                        </View>
                        <Text style={[styles.quickStartTitle, { color: theme.text }]}>
                          {t('onboarding.quickStartTitle')}
                        </Text>
                      </View>
                      {selectedPresetId ? (
                        <View
                          testID="onboarding-preset-confirmed"
                          style={[
                            styles.quickStartConfirmPill,
                            {
                              backgroundColor: `${theme.success || '#10B981'}24`,
                              borderColor: `${theme.success || '#10B981'}60`,
                            },
                          ]}
                        >
                          <Ionicons
                            name="checkmark-circle"
                            size={12}
                            color={theme.success || '#10B981'}
                          />
                          <Text
                            style={[
                              styles.quickStartConfirmText,
                              { color: theme.success || '#10B981' },
                            ]}
                          >
                            Alarm Added
                          </Text>
                        </View>
                      ) : (
                        <View
                          style={[
                            styles.quickStartOptionalPill,
                            {
                              backgroundColor: isDark
                                ? 'rgba(255,255,255,0.07)'
                                : 'rgba(15,23,42,0.05)',
                              borderColor: isDark
                                ? 'rgba(200,220,255,0.16)'
                                : 'rgba(15,23,42,0.08)',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.quickStartOptionalText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            OPTIONAL
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text
                      style={[
                        styles.quickStartSubtitle,
                        { color: theme.textSecondary },
                      ]}
                    >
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
                        const successColor = theme.success || '#10B981';
                        const activeColor = isSelected ? successColor : preset.color;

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
                                  ? `${successColor}${isDark ? '1F' : '14'}`
                                  : isDark
                                  ? 'rgba(255, 255, 255, 0.055)'
                                  : 'rgba(255, 255, 255, 0.78)',
                                borderColor: isSelected
                                  ? `${successColor}78`
                                  : isDark
                                  ? 'rgba(196, 218, 255, 0.16)'
                                  : 'rgba(15, 23, 42, 0.09)',
                                borderTopColor: isSelected
                                  ? `${successColor}99`
                                  : isDark
                                  ? 'rgba(232, 242, 255, 0.28)'
                                  : '#FFFFFF',
                                opacity: pressed && !isSelected ? 0.82 : 1,
                                transform: [{ scale: pressed ? 0.97 : 1 }],
                              },
                            ]}
                          >
                            <View style={styles.quickStartTileTop}>
                              <View
                                style={[
                                  styles.quickStartIconWrap,
                                  {
                                    backgroundColor: `${activeColor}${isDark ? '26' : '18'}`,
                                    borderColor: `${activeColor}${isDark ? '52' : '38'}`,
                                  },
                                ]}
                              >
                                <Ionicons
                                  name={preset.icon}
                                  size={14}
                                  color={activeColor}
                                />
                              </View>
                              {isCreating ? (
                                <ActivityIndicator size="small" color={preset.color} />
                              ) : isSelected ? (
                                <View
                                  style={[
                                    styles.quickStartCheckPill,
                                    {
                                      backgroundColor: `${successColor}2A`,
                                      borderColor: `${successColor}6E`,
                                    },
                                  ]}
                                >
                                  <Ionicons
                                    name="checkmark"
                                    size={11}
                                    color={successColor}
                                  />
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
                                    styles.quickStartAddDot,
                                    {
                                      backgroundColor: isDark
                                        ? 'rgba(255,255,255,0.08)'
                                        : 'rgba(15,23,42,0.06)',
                                      borderColor: isDark
                                        ? 'rgba(200,220,255,0.20)'
                                        : 'rgba(15,23,42,0.10)',
                                    },
                                  ]}
                                >
                                  <Ionicons
                                    name="add"
                                    size={12}
                                    color={theme.textSecondary}
                                  />
                                </View>
                              )}
                            </View>

                            <Text
                              style={[
                                styles.quickStartTime,
                                { color: theme.text },
                              ]}
                              numberOfLines={1}
                            >
                              {preset.time}
                            </Text>
                            <Text
                              style={[
                                styles.quickStartLabel,
                                { color: theme.text },
                              ]}
                              numberOfLines={1}
                            >
                              {preset.label}
                            </Text>
                            <Text
                              style={[
                                styles.quickStartDetail,
                                { color: activeColor },
                              ]}
                              numberOfLines={1}
                            >
                              {preset.detail}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </LiquidGlassPanel>
                )}

                <LiquidGlassPanel
                  theme={theme}
                  accentColor={step.color}
                  radius={22}
                  style={styles.featuresCard}
                >
                  {step.features.map((feature, i) => (
                    <View
                      key={feature.text}
                      style={[
                        styles.feature,
                        i < step.features.length - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: isDark
                            ? 'rgba(200, 220, 255, 0.12)'
                            : 'rgba(15, 23, 42, 0.08)',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.featureIconWrap,
                          {
                            backgroundColor: `${step.color}${isDark ? '22' : '16'}`,
                            borderColor: `${step.color}${isDark ? '44' : '2E'}`,
                          },
                        ]}
                      >
                        <Ionicons name={feature.icon} size={15} color={step.color} />
                      </View>
                      <Text style={[styles.featureText, { color: theme.textSecondary }]}>
                        {feature.text}
                      </Text>
                    </View>
                  ))}
                </LiquidGlassPanel>
              </View>
            )}
          </View>
        </ScrollView>
      </Animated.View>

      {/* Anchored Liquid Glass Footer */}
      <View style={styles.footer}>
        {step.isPermissions && allGranted && (
          <View
            style={[
              styles.readyBanner,
              {
                backgroundColor: `${theme.success || '#10B981'}1F`,
                borderColor: `${theme.success || '#10B981'}52`,
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={16} color={theme.success || '#10B981'} />
            <Text style={[styles.readyBannerText, { color: theme.success || '#10B981' }]}>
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
                  backgroundColor: isDark
                    ? 'rgba(20, 27, 46, 0.80)'
                    : 'rgba(255, 255, 255, 0.88)',
                  borderColor: isDark
                    ? 'rgba(196, 218, 255, 0.22)'
                    : 'rgba(15, 23, 42, 0.10)',
                  borderTopColor: isDark
                    ? 'rgba(232, 242, 255, 0.36)'
                    : '#FFFFFF',
                  opacity: busy ? 0.5 : pressed ? 0.78 : 1,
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
                shadowColor: step.isPermissions && allGranted ? (theme.success || '#10B981') : step.color,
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
              {/* Glossy top specular edge inside primary pill */}
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.btnTopRim}
              />
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <View style={styles.navButtonInner}>
                  <Text style={styles.navButtonTextPrimary}>{ctaLabel}</Text>
                  {!showAllowAllCta && (
                    <Ionicons
                      name={step.action === 'finish' ? 'checkmark-circle' : 'arrow-forward'}
                      size={18}
                      color="#FFFFFF"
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

        <View style={styles.indicators}>
          {ONBOARDING_STEPS.map((s, i) => (
            <Pressable
              key={s.id}
              onPress={() => animateToStep(i)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Go to step ${i + 1}`}
            >
              <View
                style={[
                  styles.indicator,
                  {
                    backgroundColor:
                      i === currentStep
                        ? step.color
                        : isDark
                        ? 'rgba(200, 218, 255, 0.22)'
                        : 'rgba(15, 23, 42, 0.14)',
                    width: i === currentStep ? 24 : 6,
                  },
                ]}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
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
  container: { flex: 1, overflow: 'hidden' },
  ambientAuraTop: {
    position: 'absolute',
    top: -120,
    left: -60,
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  ambientAuraSide: {
    position: 'absolute',
    top: 120,
    right: -130,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 22,
    marginBottom: 8,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  progressBar: { height: '100%', borderRadius: 999 },
  progressText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    opacity: 0.85,
  },
  skipButton: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  skipText: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.5 },
  stepContainer: { flex: 1, paddingHorizontal: 20 },
  scrollBody: { flexGrow: 1, justifyContent: 'center', paddingVertical: 12 },
  illustrationWrapper: { alignItems: 'center', marginBottom: 18 },
  illustrationHalo: {
    width: 98,
    height: 98,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  illustration: {
    width: 74,
    height: 74,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: '100%', height: '100%' },
  content: { gap: 18 },
  headerBlock: { gap: 7, alignItems: 'center', paddingHorizontal: 6 },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 2,
  },
  eyebrowDot: { width: 5.5, height: 5.5, borderRadius: 3 },
  eyebrowText: { fontFamily: 'Ubuntu_700Bold', fontSize: 10, letterSpacing: 0.8 },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 27,
    letterSpacing: -0.65,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
  },
  glassPanel: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  glassOrb: {
    position: 'absolute',
    top: -48,
    right: -36,
    width: 132,
    height: 132,
    borderRadius: 66,
  },
  glassTopRim: {
    position: 'absolute',
    top: 0,
    height: 1.25,
    borderRadius: 1,
  },
  permList: { gap: 11 },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  permIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  permBody: { flex: 1, gap: 2 },
  permTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  permTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 14.5 },
  permDesc: { fontFamily: 'Ubuntu_400Regular', fontSize: 12, lineHeight: 16.5 },
  permBadge: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.65,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillText: { fontFamily: 'Ubuntu_700Bold', fontSize: 11 },
  allowPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  allowPillText: { fontFamily: 'Ubuntu_700Bold', fontSize: 12, color: '#FFFFFF' },
  detailStack: { gap: 11 },
  missionsCard: { padding: 12 },
  missionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 7,
  },
  missionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  missionPillText: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.5 },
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
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStartTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    flexShrink: 1,
  },
  quickStartOptionalPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickStartOptionalText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.6,
  },
  quickStartConfirmPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8.5,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickStartConfirmText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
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
    rowGap: 9,
  },
  quickStartTile: {
    width: '48.4%',
    borderRadius: 16,
    borderWidth: 1,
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
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStartAddDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStartCheckPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6.5,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickStartCheckText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
  },
  quickStartTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  quickStartLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  quickStartDetail: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 0.2,
    marginTop: 1,
  },
  featuresCard: { paddingHorizontal: 15, paddingVertical: 2 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  featureIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  featureText: { fontFamily: 'Ubuntu_400Regular', fontSize: 13, lineHeight: 19, flex: 1 },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  readyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 10,
  },
  readyBannerText: { fontFamily: 'Ubuntu_700Bold', fontSize: 12 },
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navButtonSecondary: {
    height: 54,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonTextSecondary: { fontFamily: 'Ubuntu_500Medium', fontSize: 14 },
  navButtonPrimary: {
    flex: 1,
    height: 54,
    borderRadius: 999,
    shadowOpacity: 0.42,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: Platform.OS === 'android' ? 8 : 0,
  },
  navButtonGrad: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  btnTopRim: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1.5,
  },
  navButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  navButtonTextPrimary: { fontFamily: 'Ubuntu_700Bold', fontSize: 15, color: '#FFFFFF' },
  laterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    alignSelf: 'center',
    marginTop: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  laterLink: { fontFamily: 'Ubuntu_500Medium', fontSize: 12.5 },
  indicators: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
  },
  indicator: { height: 5, borderRadius: 2.5 },
});
