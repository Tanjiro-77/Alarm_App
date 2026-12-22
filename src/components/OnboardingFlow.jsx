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

let CameraModule = null;
try {
  CameraModule = require('expo-camera').Camera;
} catch {
  CameraModule = null;
}

let LocationModule = null;
try {
  LocationModule = require('expo-location');
} catch {
  LocationModule = null;
}

const PERMISSION_ITEMS = [
  {
    key: 'notifications',
    title: 'Notifications & Alarms',
    desc: 'Required to ring alarms when locked or closed',
    icon: 'notifications',
    color: '#FF3B5C',
    badge: 'REQUIRED',
  },
  {
    key: 'camera',
    title: 'Camera',
    desc: 'For QR Code & Barcode wake-up missions',
    icon: 'camera',
    color: '#F59E0B',
    badge: 'MISSIONS',
  },
  {
    key: 'location',
    title: 'Location',
    desc: 'For instant keyless local weather',
    icon: 'location',
    color: '#10B981',
    badge: 'WEATHER',
  },
];

const ONBOARDING_STEPS = [
  {
    id: 'permissions',
    title: 'Welcome to Mornix',
    subtitle: 'Allow permissions below so alarms, missions & local weather work right away',
    color: '#FF3B5C',
    isPermissions: true,
    useLogo: true,
  },
  {
    id: 'challenges',
    title: 'Wake-Up Challenges',
    subtitle: "Prove you're awake to turn off your alarm",
    illustration: 'flash',
    color: '#F59E0B',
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
    color: '#8B5CF6',
    features: [
      '90-minute sleep cycle horizon arc',
      '10 offline ambient sleep sounds',
      'Pure black OLED nightstand display',
      'Free keyless local weather forecast',
    ],
  },
  {
    id: 'complete',
    title: "You're All Set!",
    subtitle: 'Fast, offline-first, and zero ads',
    illustration: 'checkmark-circle',
    color: '#10B981',
    features: [
      'Pomodoro focus timer with custom presets',
      'Wake-Up Score analytics & heatmaps',
      'Full JSON offline backup & restore',
      'Custom Mornix alerts & 4 OLED themes',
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

  const isAnimatingRef = useRef(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;

  const refreshPermissions = useCallback(async () => {
    if (Platform.OS === 'web') return;
    const next = { notifications: false, camera: false, location: false };

    try {
      const diag = await getSchedulerDiagnostics?.();
      next.notifications = diag?.permissionStatus === 'granted';
    } catch {
      next.notifications = false;
    }

    try {
      if (CameraModule?.getCameraPermissionsAsync) {
        const res = await CameraModule.getCameraPermissionsAsync();
        next.camera = res?.status === 'granted';
      }
    } catch {
      next.camera = false;
    }

    try {
      if (LocationModule?.getForegroundPermissionsAsync) {
        const res = await LocationModule.getForegroundPermissionsAsync();
        next.location = res?.status === 'granted';
      }
    } catch {
      next.location = false;
    }

    setPermStatus(next);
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
      if (Platform.OS === 'web') return;
      haptic('medium');
      setPendingPermKey(key);
      try {
        if (key === 'notifications') {
          await requestAlarmPermissions?.();
        } else if (key === 'camera' && CameraModule?.requestCameraPermissionsAsync) {
          await CameraModule.requestCameraPermissionsAsync();
        } else if (key === 'location' && LocationModule?.requestForegroundPermissionsAsync) {
          await LocationModule.requestForegroundPermissionsAsync();
        }
      } catch {
        // user dismissed prompt or unavailable
      } finally {
        setPendingPermKey(null);
        await refreshPermissions();
      }
    },
    [haptic, refreshPermissions]
  );

  const requestAllMissing = async () => {
    if (busy || pendingPermKey) return;
    haptic('medium');
    setBusy(true);
    try {
      const order = ['notifications', 'camera', 'location'];
      for (const key of order) {
        if (!permStatus[key]) {
          await requestSinglePermission(key);
        }
      }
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

  const handleAction = async () => {
    if (busy) return;
    const step = ONBOARDING_STEPS[currentStep];

    if (step.isPermissions && !allGranted && Platform.OS !== 'web') {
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

  const ctaLabel =
    step.isPermissions && !allGranted && Platform.OS !== 'web'
      ? `Allow All Permissions (${grantedCount}/3)`
      : step.action === 'finish'
      ? 'Start Using Mornix'
      : 'Continue';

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
        colors={[`${step.color}28`, `${theme.secondary || '#F59E0B'}0A`, 'transparent']}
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
                    backgroundColor: step.useLogo ? '#040713' : `${step.color}26`,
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
                          <Text style={styles.allowPillText}>Allow</Text>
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
        <View style={styles.navigation}>
          {currentStep > 0 && (
            <PressableScale
              onPress={prevStep}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Previous step"
              style={[
                styles.navButtonSecondary,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
              hitSlop={10}
            >
              <Text style={[styles.navButtonTextSecondary, { color: theme.textSecondary }]}>
                Back
              </Text>
            </PressableScale>
          )}

          <PressableScale
            onPress={handleAction}
            disabled={busy || !!pendingPermKey}
            testID="onboarding-next-button"
            accessibilityRole="button"
            accessibilityLabel={ctaLabel}
            style={[styles.navButtonPrimary, { opacity: busy ? 0.75 : 1 }]}
            hitSlop={10}
          >
            <LinearGradient
              colors={[step.color, theme.secondary || step.color]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.navButtonGrad}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.navButtonTextPrimary}>{ctaLabel}</Text>
              )}
            </LinearGradient>
          </PressableScale>
        </View>

        {step.isPermissions && !allGranted && Platform.OS !== 'web' && (
          <Pressable
            onPress={nextStep}
            hitSlop={8}
            style={({ pressed }) => ({ alignSelf: 'center', marginTop: 10, opacity: pressed ? 0.55 : 0.8 })}
          >
            <Text style={[styles.laterLink, { color: theme.textMuted }]}>
              Continue without granting all
            </Text>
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
  illustrationWrapper: { alignItems: 'center', marginBottom: 20 },
  illustrationHalo: {
    width: 96,
    height: 96,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  content: { gap: 20 },
  headerBlock: { gap: 6, alignItems: 'center', paddingHorizontal: 8 },
  title: { fontFamily: 'Ubuntu_700Bold', fontSize: 27, letterSpacing: -0.6, textAlign: 'center' },
  subtitle: { fontFamily: 'Ubuntu_400Regular', fontSize: 13.5, lineHeight: 20, textAlign: 'center' },
  permList: { gap: 10 },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  permIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  permBody: { flex: 1, gap: 2 },
  permTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  permTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 14.5 },
  permDesc: { fontFamily: 'Ubuntu_400Regular', fontSize: 12, lineHeight: 16.5 },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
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
  featuresCard: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 16 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  featureDot: { width: 7, height: 7, borderRadius: 3.5, flexShrink: 0 },
  featureText: { fontFamily: 'Ubuntu_400Regular', fontSize: 13.5, lineHeight: 20, flex: 1 },
  footer: { paddingHorizontal: 22, paddingTop: 10 },
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navButtonSecondary: {
    height: 50,
    paddingHorizontal: 22,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonTextSecondary: { fontFamily: 'Ubuntu_500Medium', fontSize: 14 },
  navButtonPrimary: { flex: 1, height: 50, borderRadius: 999, overflow: 'hidden' },
  navButtonGrad: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  navButtonTextPrimary: { fontFamily: 'Ubuntu_700Bold', fontSize: 14.5, color: '#FFFFFF' },
  laterLink: { fontFamily: 'Ubuntu_500Medium', fontSize: 12 },
  indicators: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
  },
  indicator: { height: 5, borderRadius: 2.5 },
});
