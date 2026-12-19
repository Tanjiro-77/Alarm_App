import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Easing, Dimensions, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { setItem, getItem } from '../services/storage';
import { PressableScale } from './PressableScale';

const ONBOARDING_KEY = '@bydrop_onboarding_complete_v1';

const ONBOARDING_STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to ByDrop Alarm',
    subtitle: 'Smart alarms that actually wake you up',
    illustration: 'alarm-outline',
    color: '#FF3B5C',
    features: [
      'Wake-up challenges (Math, Memory, Shake)',
      'Smart alarm detects light sleep',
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
      'Critical alerts (iOS) - bypass silent mode',
      'Background audio playback',
    ],
    action: 'grant_permissions',
  },
  {
    id: 'challenges',
    title: 'Wake-Up Challenges',
    subtitle: 'Prove you\'re awake to dismiss',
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
    title: 'You\'re All Set!',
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
  const { theme, haptic, updateSettings } = useAlarmStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [animations, setAnimations] = useState({});
  
  const { width } = Dimensions.get('window');
  const progress = (currentStep + 1) / ONBOARDING_STEPS.length;

  // Initialize animations for each step
  useEffect(() => {
    const anims = {};
    ONBOARDING_STEPS.forEach((_, i) => {
      anims[i] = {
        translateX: new Animated.Value(i === currentStep ? 0 : width),
        opacity: new Animated.Value(i === currentStep ? 1 : 0),
        scale: new Animated.Value(i === currentStep ? 1 : 0.9),
      };
    });
    setAnimations(anims);
  }, []);

  const animateToStep = useCallback((newStep) => {
    if (newStep < 0 || newStep >= ONBOARDING_STEPS.length) return;
    
    haptic('light');
    
    const prevAnim = animations[currentStep];
    const nextAnim = animations[newStep];
    
    // Animate out current
    Animated.parallel([
      Animated.timing(prevAnim.translateX, {
        toValue: newStep > currentStep ? -width : width,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.in(Easing.cubic),
      }),
      Animated.timing(prevAnim.opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(prevAnim.scale, {
        toValue: 0.9,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Prepare next step
      nextAnim.translateX.setValue(newStep > currentStep ? width : -width);
      nextAnim.opacity.setValue(0);
      nextAnim.scale.setValue(0.9);
      
      // Animate in next
      Animated.parallel([
        Animated.timing(nextAnim.translateX, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(nextAnim.opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(nextAnim.scale, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCurrentStep(newStep);
      });
    });
  }, [currentStep, animations, haptic]);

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

  const handleAction = async () => {
    const step = ONBOARDING_STEPS[currentStep];
    
    if (step.action === 'grant_permissions') {
      haptic('medium');
      const { requestAlarmPermissions } = require('../services/alarmScheduler');
      await requestAlarmPermissions();
      nextStep();
    } else if (step.action === 'finish') {
      haptic('success');
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
      await updateSettings({ onboardingComplete: true });
      onComplete?.();
    } else {
      nextStep();
    }
  };

  const step = ONBOARDING_STEPS[currentStep];
  const stepAnim = animations[currentStep];

  if (!visible) return null;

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
      {/* Slim Top Progress */}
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
      </View>

      <Animated.View
        style={[
          styles.stepContainer,
          {
            transform: [{ translateX: stepAnim?.translateX || 0 }],
            opacity: stepAnim?.opacity ?? 1,
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollBody}
          showsVerticalScrollIndicator={false}
        >
          {/* Minimal Icon Badge */}
          <View style={styles.illustrationWrapper}>
            <Animated.View
              style={[
                styles.illustration,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  transform: [{ scale: stepAnim?.scale ?? 1 }],
                },
              ]}
            >
              <Ionicons name={step.illustration} size={32} color={step.color} />
            </Animated.View>
          </View>

          {/* Content */}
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
                  key={i}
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

        {/* Navigation */}
        <View style={styles.navigation}>
          {currentStep > 0 && (
            <PressableScale
              onPress={prevStep}
              style={[styles.navButtonSecondary, { borderColor: theme.cardBorder }]}
              hitSlop={10}
            >
              <Text style={[styles.navButtonTextSecondary, { color: theme.textSecondary }]}>
                Back
              </Text>
            </PressableScale>
          )}

          <PressableScale
            onPress={handleAction}
            style={[
              styles.navButtonPrimary,
              { backgroundColor: step.color },
            ]}
            hitSlop={10}
          >
            <Text style={styles.navButtonTextPrimary}>
              {step.action === 'grant_permissions'
                ? 'Grant Permissions'
                : step.action === 'finish'
                ? 'Get Started'
                : 'Continue'}
            </Text>
          </PressableScale>
        </View>
      </Animated.View>

      {/* Slim Step Indicators */}
      <View style={styles.indicators}>
        {ONBOARDING_STEPS.map((_, i) => (
          <View
            key={i}
            style={[
              styles.indicator,
              {
                backgroundColor: i === currentStep ? step.color : theme.cardBorder,
                width: i === currentStep ? 18 : 5,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

export async function hasCompletedOnboarding() {
  const AsyncStorage = require('@react-native-async-storage/async-storage').default;
  const result = await AsyncStorage.getItem(ONBOARDING_KEY);
  return result === 'true';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  progressTrack: {
    flex: 1,
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 1,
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
    justifyContent: 'space-between',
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
    width: 72,
    height: 72,
    borderRadius: 36,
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
    width: 5,
    height: 5,
    borderRadius: 2.5,
    opacity: 0.85,
    flexShrink: 0,
  },
  featureText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    lineHeight: 20,
    flex: 1,
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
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
    gap: 5,
    marginTop: 18,
  },
  indicator: {
    height: 4,
    borderRadius: 2,
  },
});