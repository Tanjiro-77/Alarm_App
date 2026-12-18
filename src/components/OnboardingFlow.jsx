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
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.stepContainer,
          { transform: [{ translateX: stepAnim?.translateX || 0 }], opacity: stepAnim?.opacity ?? 1 },
        ]}
      >
        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <Animated.View
            style={[
              styles.progressBar,
              { backgroundColor: step.color },
              { width: `${progress * 100}%` },
            ]}
          />
          <Text style={styles.progressText}>
            Step {currentStep + 1} of {ONBOARDING_STEPS.length}
          </Text>
        </View>

        {/* Illustration */}
        <View style={styles.illustrationWrapper}>
          <Animated.View
            style={[
              styles.illustration,
              { backgroundColor: step.color + '20' },
              { transform: [{ scale: stepAnim?.scale ?? 1 }] },
            ]}
          >
            <Ionicons name={step.illustration} size={64} color={step.color} />
          </Animated.View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={[styles.title, { color: theme.text }]}>{step.title}</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{step.subtitle}</Text>
          
          <View style={styles.features}>
            {step.features.map((feature, i) => (
              <View key={i} style={styles.feature}>
                <View style={[
                  styles.featureDot,
                  { backgroundColor: step.color },
                ]} />
                <Text style={[styles.featureText, { color: theme.text }]}>{feature}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Navigation */}
        <View style={styles.navigation}>
          {currentStep > 0 && (
            <PressableScale
              onPress={prevStep}
              style={styles.navButtonSecondary}
              hitSlop={10}
            >
              <Text style={styles.navButtonTextSecondary}>Back</Text>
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
              {step.action === 'grant_permissions' ? 'Grant Permissions' : 
               step.action === 'finish' ? 'Get Started' : 'Continue'}
            </Text>
          </PressableScale>
        </View>
      </Animated.View>

      {/* Step Indicators */}
      <View style={styles.indicators}>
        {ONBOARDING_STEPS.map((_, i) => (
          <Animated.View
            key={i}
            style={[
              styles.indicator,
              {
                backgroundColor: i === currentStep ? step.color : theme.cardBorder,
                width: i === currentStep ? 24 : 8,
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
    backgroundColor: '#090B10',
  },
  stepContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 32,
    justifyContent: 'space-between',
  },
  progressContainer: {
    gap: 8,
    marginBottom: 20,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#334155',
  },
  progressText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  illustrationWrapper: {
    alignItems: 'center',
    marginVertical: 20,
  },
  illustration: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    gap: 24,
    flex: 1,
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 28,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  features: {
    gap: 14,
    marginTop: 8,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  featureDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
    flexShrink: 0,
  },
  featureText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    lineHeight: 22,
    flex: 1,
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 20,
    paddingHorizontal: 8,
  },
  navButtonSecondary: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  navButtonTextSecondary: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#94A3B8',
  },
  navButtonPrimary: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  navButtonTextPrimary: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  indicators: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
    paddingBottom: 20,
  },
  indicator: {
    height: 8,
    borderRadius: 4,
  },
});