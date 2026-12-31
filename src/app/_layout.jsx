import React, { useState, useEffect } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FONTS } from '../constants/fonts';
import { AlarmProvider, useAlarmStore } from '../context/AlarmContext';
import { ErrorBoundary } from '../components/ErrorBoundary';
import OnboardingFlow, { hasCompletedOnboarding } from '../components/OnboardingFlow';
import { ToastContainer } from '../components/Toast';
import { AlertContainer } from '../components/AppAlert';
import { attachGlobalErrorHandler, initTelemetry, setTelemetryEnabled } from '../services/telemetry';
import { useAppShortcuts } from '../hooks/useAppShortcuts';

const BOOT_BG = '#000000';

function RootNavigator() {
  const { theme, settings } = useAlarmStore();
  useAppShortcuts(true);

  useEffect(() => {
    initTelemetry({ analyticsEnabled: settings?.analyticsEnabled === true });
    // Initialise once with the persisted preference; later changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setTelemetryEnabled(settings?.analyticsEnabled === true);
  }, [settings?.analyticsEnabled]);

  // Capture unhandled JS errors once (only reported when the user opts in).
  useEffect(() => {
    const detach = attachGlobalErrorHandler();
    return detach;
  }, []);

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
          animation: 'ios_from_right',
          animationDuration: 260,
          fullScreenGestureEnabled: true,
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="set-alarm"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            animationDuration: 280,
          }}
        />
        <Stack.Screen
          name="alarm-ringing"
          options={{
            presentation: 'fullScreenModal',
            animation: 'fade',
            animationDuration: 200,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            animation: 'ios_from_right',
            animationDuration: 260,
          }}
        />
        <Stack.Screen
          name="widgets"
          options={{
            animation: 'ios_from_right',
            animationDuration: 260,
          }}
        />
        <Stack.Screen
          name="about"
          options={{
            animation: 'ios_from_right',
            animationDuration: 260,
          }}
        />
      </Stack>
      <ToastContainer theme={theme} />
      <AlertContainer theme={theme} />
    </>
  );
}

function RootContent() {
  const [loaded, error] = useFonts(FONTS);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [checkedOnboarding, setCheckedOnboarding] = useState(false);

  useEffect(() => {
    hasCompletedOnboarding().then((completed) => {
      setShowOnboarding(!completed);
      setCheckedOnboarding(true);
    });
  }, []);

  if (!loaded && !error) {
    return <View style={{ flex: 1, backgroundColor: BOOT_BG }} />;
  }

  if (!checkedOnboarding) {
    return <View style={{ flex: 1, backgroundColor: BOOT_BG }} />;
  }

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: BOOT_BG }}>
        <AlarmProvider>
          {showOnboarding ? (
            <OnboardingFlow
              onComplete={() => setShowOnboarding(false)}
              visible={showOnboarding}
            />
          ) : (
            <RootNavigator />
          )}
        </AlarmProvider>
      </View>
    </SafeAreaProvider>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <RootContent />
    </ErrorBoundary>
  );
}
