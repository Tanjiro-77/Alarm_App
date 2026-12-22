import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';

const TABS = [
  { name: 'alarms', title: 'Alarms', icon: 'alarm', iconOutline: 'alarm-outline' },
  { name: 'sleep', title: 'Sleep', icon: 'moon', iconOutline: 'moon-outline' },
  { name: 'focus', title: 'Focus', icon: 'timer', iconOutline: 'timer-outline' },
  { name: 'timer', title: 'Timer', icon: 'hourglass', iconOutline: 'hourglass-outline' },
  { name: 'stats', title: 'Stats', icon: 'analytics', iconOutline: 'analytics-outline' },
];

function TabIcon({ name, color, focused, accent }) {
  return (
    <View style={styles.iconOuter}>
      <View
        style={[
          styles.iconWrap,
          focused && {
            backgroundColor: `${accent}22`,
            borderColor: `${accent}44`,
            borderWidth: 1,
          },
        ]}
      >
        <Ionicons name={name} size={20} color={color} />
      </View>
      {focused && (
        <View
          style={[
            styles.activeDot,
            {
              backgroundColor: accent,
              shadowColor: accent,
            },
          ]}
        />
      )}
    </View>
  );
}

export default function TabsLayout() {
  const { theme, haptic } = useAlarmStore();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 10);

  const dockBg = theme.isDark ? 'rgba(15, 18, 28, 0.94)' : 'rgba(255, 255, 255, 0.96)';
  const dockBorder = theme.isDark
    ? 'rgba(255, 255, 255, 0.13)'
    : 'rgba(15, 23, 42, 0.10)';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        lazy: true,
        freezeOnBlur: true,
        animation: 'none',
        sceneStyle: { backgroundColor: theme.bg },
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: {
          fontFamily: 'Ubuntu_500Medium',
          fontSize: 9.5,
          letterSpacing: 0.2,
          marginTop: 2,
        },
        tabBarStyle: {
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: bottomOffset,
          backgroundColor: dockBg,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: dockBorder,
          borderTopColor: dockBorder,
          borderRadius: 24,
          height: 62,
          paddingTop: 6,
          paddingBottom: 6,
          paddingHorizontal: 6,
          elevation: Platform.OS === 'android' ? 8 : 0,
          shadowColor: '#000',
          shadowOpacity: theme.isDark ? 0.36 : 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
        },
        tabBarItemStyle: {
          paddingHorizontal: 2,
          height: 50,
        },
      }}
      screenListeners={{
        tabPress: () => haptic('light'),
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarButtonTestID: `tab-${tab.name}`,
            tabBarIcon: ({ color, focused }) => (
              <TabIcon
                name={focused ? tab.icon : tab.iconOutline}
                color={color}
                focused={focused}
                accent={theme.accent}
              />
            ),
          }}
        />
      ))}
      <Tabs.Screen name="stopwatch" options={{ href: null }} />
      <Tabs.Screen name="world" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconWrap: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    position: 'absolute',
    top: -4,
    width: 14,
    height: 2.5,
    borderRadius: 2,
    shadowOpacity: 0.9,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
});