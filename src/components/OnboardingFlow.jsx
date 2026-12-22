import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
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
import { requestAlarmPermissions } from '../services/alarmScheduler';

const ONBOARDING_KEY = '@bydrop_onboarding_complete_v1';

const ONBOARDING_STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to Mornix',
    subtitle: 'Smart alarms that actually wake you up',
    illustration: 'alarm-outline',
    color: '#FF3B5C',
    features: [
      'Wake-up challenges (Math, Memory, Shake)',
      'Smart wake window rings you earlier',
      'NFC/QR/Barcode dismiss options',
    ],
  },
  {
    id: 'permissions',
    title: 'Permissions Needed',
    subtitle: 'Allow notifications for reliable alarms',
    illustration: 'notifications-outline',
    color: '#3B82F6',
    features: [
      'Exact alarm scheduling (Android)',
      'Priority alarm channel — bypasses silent mode',
      'Background audio playback',
    ],
    action: 'grant_permissions',
  },
  {
    id: 'challenges',
    title: 'Wake-Up Challenges',
    subtitle: "Prove you're awake to dismiss",
    illustration: 'calculator-outline',
    color: '#10B981',
    features: [
      'Math problems - solve to dismiss',
      'Memory sequence - repeat the pattern',
      'Shake phone - vigorous shaking',
      'Scan QR/NFC/Barcode - physical proof',
    ],
  },
  {
    id: 'sleep',
    title: 'Sleep & Wind-Down',
    subtitle: 'Better sleep, better mornings',
    illustration: 'moon-outline',
    color: '#8B5CF6',
    features: [
      'Bedtime routine builder',
      'Sleep cycle calculator (90-min)',
      'Rain & ambient sounds',
      'OLED nightstand mode',
    ],
  },
  {
    id: 'focus',
    title: 'Focus Timer',
    subtitle: 'Pomodoro for deep work',
    illustration: 'timer-outline',
    color: '#F59E0B',
    features: [
      'Classic 25/5, Extended 50/10',
      'Session tracking & statistics',
      'Custom presets',
      'Weekly focus charts',
    ],
  },
  {
    id: 'complete',
    title: "You're All Set!",
    subtitle: 'Start your first alarm now',
    illustration: 'checkmark-circle',
    color: '#FF3B5C',
    features: [
      'Create alarms with challenges',
      'Track wake-up consistency',
      'Export/import your data',
      'Works 100% offline',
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

  const isAnimatingRef = useRef(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;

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

      // Animate current step out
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
        // Swap content while invisible, then slide in from the opposite side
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

  const handleAction = async () => {
    if (busy) return;
    const step = ONBOARDING_STEPS[currentStep];

    if (step.action === 'grant_permissions') {
      haptic('medium');
      setBusy(true);
      try {
        await requestAlarmPermissions?.();
      } catch {
        // Proceed even if permission prompt is dismissed
      } finally {
        setBusy(false);
      }
      nextStep();
    } else if (step.action === 'finish') {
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
    step.action === 'grant_permissions'
      ? 'Grant Permissions'
      : step.action === 'finish'
      ? 'Get Started'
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
        colors={[`${step.color}24`, 'transparent']}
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
                styles.illustration,
                {
                  backgroundColor: `${step.color}1A`,
                  borderColor: `${step.color}40`,
                  transform: [{ scale }],
                },
              ]}
            >
              <Ionicons name={step.illustration} size={34} color={step.color} />
            </Animated.View>
          </View>

          <View style={styles.content}>
            <View style={styles.headerBlock}>
              <Text style={[styles.title, { color: theme.text }]}>{step.title}</Text>
              <Text style={[styles.subtitle, { color: theme.textMuted }]}>{step.subtitle}</Text>
            </View>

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
          </View>
        </ScrollView>
      </Animated.View>

      {/* Anchored Footer: Navigation + Step Indicators */}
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
            disabled={busy}
            testID="onboarding-next-button"
            accessibilityRole="button"
            accessibilityLabel={ctaLabel}
            style={[
              styles.navButtonPrimary,
              { backgroundColor: step.color, opacity: busy ? 0.7 : 1 },
            ]}
            hitSlop={10}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.navButtonTextPrimary}>{ctaLabel}</Text>
            )}
          </PressableScale>
        </View>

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
                    width: i === currentStep ? 20 : 6,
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
  container: {
    flex: 1,
  },
  skipButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  skipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 1.5,
  },
  progressText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    opacity: 0.75,
  },
  stepContainer: {
    flex: 1,
    paddingHorizontal: 24,
  },
  scrollBody: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 16,
  },
  illustrationWrapper: {
    alignItems: 'center',
    marginBottom: 24,
  },
  illustration: {
    width: 76,
    height: 76,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    gap: 24,
  },
  headerBlock: {
    gap: 6,
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 26,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    opacity: 0.85,
  },
  featuresCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  featureDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.9,
    flexShrink: 0,
  },
  featureText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    lineHeight: 20,
    flex: 1,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navButtonSecondary: {
    height: 48,
    paddingHorizontal: 22,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonTextSecondary: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  navButtonPrimary: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonTextPrimary: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  indicators: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  indicator: {
    height: 5,
    borderRadius: 2.5,
  },
});