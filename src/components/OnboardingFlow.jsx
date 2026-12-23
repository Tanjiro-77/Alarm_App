import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  Easing,
  Image,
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

const ONBOARDING_KEY = '@mornix_onboarding_complete_v1';
const APP_ICON = require('../../assets/icon.png');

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

const PERMISSION_ITEMS = [
  {
    key: 'notifications',
    title: 'Notifications & Alarms',
    desc: 'Required to ring alarms when locked or closed',
    icon: 'notifications',
    color: '#7DA4E8',
    badge: 'REQUIRED',
  },
  {
    key: 'camera',
    title: 'Camera',
    desc: 'For QR Code & Barcode wake-up missions',
    icon: 'camera',
    color: '#D9B28A',
    badge: 'MISSIONS',
  },
  {
    key: 'location',
    title: 'Location',
    desc: 'For instant keyless local weather',
    icon: 'location',
    color: '#82B3A8',
    badge: 'WEATHER',
  },
];

const ONBOARDING_STEPS = [
  {
    id: 'permissions',
    title: 'Welcome to Mornix',
    subtitle: 'Allow permissions below so alarms, missions & local weather work right away',
    color: '#7DA4E8',
    isPermissions: true,
    useLogo: true,
  },
  {
    id: 'challenges',
    title: 'Wake-Up Challenges',
    subtitle: "Prove you're awake to turn off your alarm",
    illustration: 'flash',
    color: '#D9B28A',
    features: [
      'Math problems — solve to dismiss',
      'Memory sequence — repeat the pattern',
      'Shake phone — vigorous motion check',
      'Scan QR / NFC / Barcode — physical proof',
    ],
  },
  {
    id: 'sleep',
    title: 'Sleep & Wind-Down',
    subtitle: 'Better sleep, sharper mornings',
    illustration: 'moon',
    color: '#A6A0DE',
    features: [
      '90-minute sleep cycle horizon arc',
      '10 offline ambient sleep sounds',
      'Soft matte bedside display',
      'Free keyless local weather forecast',
    ],
  },
  {
    id: 'complete',
    title: "You're All Set!",
    subtitle: 'Fast, offline-first, and zero ads',
    illustration: 'checkmark-circle',
    color: '#82B3A8',
    features: [
      'Pomodoro focus timer with custom presets',
      'Wake-Up Score analytics & heatmaps',
      'Full JSON offline backup & restore',
      '6 eye-friendly study themes',
    ],
    action: 'finish',
  },
];

export default function OnboardingFlow({ onComplete, visible = true }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { theme, haptic, updateSettings } = useAlarmStore();

  const [currentStep, setCurrentStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pendingPermKey, setPendingPermKey] = useState(null);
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
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 160,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 0.94,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCurrentStep(newStep);
        translateX.setValue(goingForward ? slideOffset : -slideOffset);

        Animated.parallel([
          Animated.timing(translateX, {
            toValue: 0,
            duration: 240,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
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

  const step = ONBOARDING_STEPS[currentStep];
  const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;

  const ctaLabel = showAllowAllCta
    ? `Allow All Permissions (${grantedCount}/3)`
    : step.action === 'finish'
    ? 'Start Using Mornix'
    : 'Continue';

  const primaryGradColors =
    step.isPermissions && allGranted
      ? [theme.success || '#82B3A8', theme.success || '#82B3A8']
      : [step.color, step.color];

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
      <LinearGradient
        pointerEvents="none"
        colors={[`${step.color}28`, `${theme.secondary || '#D9B28A'}0A`, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.65 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Top Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressTrack, { backgroundColor: theme.cardBorder }]}>
          <View
            style={[
              styles.progressBar,
              { backgroundColor: step.color, width: `${progress * 100}%` },
            ]}
          />
        </View>
        <Text style={[styles.progressText, { color: theme.textMuted }]}>
          {currentStep + 1} / {ONBOARDING_STEPS.length}
        </Text>
        {!isLastStep && (
          <PressableScale
            onPress={handleSkip}
            testID="onboarding-skip-button"
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
            hitSlop={10}
            style={styles.skipButton}
          >
            <Text style={[styles.skipText, { color: theme.textMuted }]}>Skip</Text>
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
          <View style={styles.illustrationWrapper}>
            <Animated.View
              style={[
                styles.illustrationHalo,
                {
                  backgroundColor: `${step.color}1C`,
                  borderColor: `${step.color}44`,
                  transform: [{ scale }],
                },
              ]}
            >
              <View
                style={[
                  styles.illustration,
                  {
                    backgroundColor: step.useLogo ? '#13161E' : `${step.color}26`,
                    borderColor: `${step.color}58`,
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
              <Text style={[styles.title, { color: theme.text }]}>{step.title}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{step.subtitle}</Text>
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
                      accessibilityLabel={`${item.title}: ${granted ? 'Allowed' : 'Tap to allow'}`}
                      style={({ pressed }) => [
                        styles.permCard,
                        {
                          backgroundColor: theme.card,
                          borderColor: granted ? `${theme.success}55` : `${item.color}3D`,
                          opacity: pressed && !granted ? 0.78 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.permIcon,
                          {
                            backgroundColor: granted ? `${theme.success}22` : `${item.color}22`,
                            borderColor: granted ? `${theme.success}4A` : `${item.color}4A`,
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
                      </View>

                      {requesting ? (
                        <ActivityIndicator size="small" color={item.color} />
                      ) : granted ? (
                        <View style={[styles.statusPill, { backgroundColor: `${theme.success}22`, borderColor: `${theme.success}4D` }]}>
                          <Text style={[styles.statusPillText, { color: theme.success }]}>Allowed</Text>
                        </View>
                      ) : (
                        <View style={[styles.allowPill, { backgroundColor: item.color }]}>
                          <Text style={[styles.allowPillText, { color: '#0F1420' }]}>Allow</Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View
                style={[
                  styles.featuresCard,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}
              >
                {step.features.map((feature, i) => (
                  <View
                    key={feature}
                    style={[
                      styles.feature,
                      i < step.features.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.cardBorder,
                      },
                    ]}
                  >
                    <View style={[styles.featureDot, { backgroundColor: step.color }]} />
                    <Text style={[styles.featureText, { color: theme.textSecondary }]}>
                      {feature}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </Animated.View>

      {/* Anchored Footer */}
      <View style={styles.footer}>
        {step.isPermissions && allGranted && (
          <View
            style={[
              styles.readyBanner,
              {
                backgroundColor: `${theme.success || '#82B3A8'}1C`,
                borderColor: `${theme.success || '#82B3A8'}44`,
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={16} color={theme.success || '#82B3A8'} />
            <Text style={[styles.readyBannerText, { color: theme.success || '#82B3A8' }]}>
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
              accessibilityLabel="Previous step"
              style={({ pressed }) => [
                styles.navButtonSecondary,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: busy ? 0.5 : pressed ? 0.72 : 1,
                },
              ]}
              hitSlop={10}
            >
              <Text style={[styles.navButtonTextSecondary, { color: theme.textSecondary }]}>
                Back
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
                opacity: busy ? 0.75 : pressed ? 0.88 : 1,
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
              {busy ? (
                <ActivityIndicator size="small" color="#0F1420" />
              ) : (
                <View style={styles.navButtonInner}>
                  <Text style={[styles.navButtonTextPrimary, { color: '#0F1420' }]}>{ctaLabel}</Text>
                  {!showAllowAllCta && (
                    <Ionicons
                      name={step.action === 'finish' ? 'checkmark-circle' : 'arrow-forward'}
                      size={17}
                      color="#0F1420"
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
            style={({ pressed }) => [
              styles.laterBtn,
              { opacity: pressed ? 0.6 : 0.9 },
            ]}
          >
            <Text style={[styles.laterLink, { color: theme.textSecondary }]}>
              Continue without enabling all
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
                    backgroundColor: i === currentStep ? step.color : theme.cardBorder,
                    width: i === currentStep ? 22 : 6,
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
  container: { flex: 1 },
  skipButton: { paddingHorizontal: 8, paddingVertical: 6 },
  skipText: { fontFamily: 'Ubuntu_500Medium', fontSize: 12 },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  progressTrack: { flex: 1, height: 3, borderRadius: 1.5, overflow: 'hidden' },
  progressBar: { height: '100%', borderRadius: 1.5 },
  progressText: { fontFamily: 'Ubuntu_400Regular', fontSize: 11, fontVariant: ['tabular-nums'], opacity: 0.75 },
  stepContainer: { flex: 1, paddingHorizontal: 22 },
  scrollBody: { flexGrow: 1, justifyContent: 'center', paddingVertical: 14 },
  illustrationWrapper: { alignItems: 'center', marginBottom: 14 },
  illustrationHalo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustration: {
    width: 62,
    height: 62,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: '100%', height: '100%' },
  content: { gap: 14 },
  headerBlock: { gap: 4, alignItems: 'center', paddingHorizontal: 6 },
  title: { fontFamily: 'Ubuntu_700Bold', fontSize: 23, letterSpacing: -0.5, textAlign: 'center' },
  subtitle: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.5, lineHeight: 18, textAlign: 'center' },
  permList: { gap: 8 },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  permIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  permBody: { flex: 1, gap: 1 },
  permTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  permTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.5 },
  permDesc: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.5, lineHeight: 15.5 },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillText: { fontFamily: 'Ubuntu_700Bold', fontSize: 10.5 },
  allowPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  allowPillText: { fontFamily: 'Ubuntu_700Bold', fontSize: 11.5, color: '#0F1420' },
  featuresCard: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11 },
  featureDot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
  featureText: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.5, lineHeight: 18, flex: 1 },
  footer: { paddingHorizontal: 22, paddingTop: 10 },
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
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonTextSecondary: { fontFamily: 'Ubuntu_500Medium', fontSize: 13 },
  navButtonPrimary: { flex: 1, height: 46, borderRadius: 999, overflow: 'hidden' },
  navButtonGrad: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  navButtonInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  navButtonTextPrimary: { fontFamily: 'Ubuntu_700Bold', fontSize: 14, color: '#0F1420' },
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
