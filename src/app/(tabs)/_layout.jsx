import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics } from '../../hooks/useResponsive';

const TABS = [
  { name: 'alarms', title: 'Alarms', icon: 'alarm', iconOutline: 'alarm-outline' },
  { name: 'sleep', title: 'Sleep', icon: 'moon', iconOutline: 'moon-outline' },
  { name: 'focus', title: 'Focus', icon: 'timer', iconOutline: 'timer-outline' },
  { name: 'timer', title: 'Timer', icon: 'hourglass', iconOutline: 'hourglass-outline' },
  { name: 'stats', title: 'Stats', icon: 'analytics', iconOutline: 'analytics-outline' },
];

function TabIcon({ name, color, focused, accent, compact }) {
  return (
    <View style={styles.iconOuter}>
      <View
        style={[
          styles.iconWrap,
          compact && styles.iconWrapCompact,
          focused && {
            backgroundColor: `${accent}1E`,
            borderColor: `${accent}36`,
            borderWidth: 1,
          },
        ]}
      >
        <Ionicons name={name} size={compact ? 17 : 19} color={color} />
      </View>
      {focused && (
        <View
          style={[
            styles.activeDot,
            { backgroundColor: accent },
          ]}
        />
      )}
    </View>
  );
}

export default function TabsLayout() {
  const { theme, haptic } = useAlarmStore();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const bottomOffset = Math.max(insets.bottom, ui.isSmall ? 6 : 10);

  const dockBg =
    theme.tabBar || (theme.isDark ? 'rgba(21, 25, 35, 0.96)' : 'rgba(248, 246, 242, 0.96)');
  const dockBorder =
    theme.tabBarBorder ||
    (theme.isDark ? 'rgba(214, 224, 245, 0.10)' : 'rgba(34, 38, 48, 0.10)');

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
          fontSize: ui.isSmall ? 8.5 : 9.5,
          letterSpacing: 0.15,
          marginTop: 1,
        },
        tabBarStyle: {
          position: 'absolute',
          left: ui.dockHorizontal,
          right: ui.dockHorizontal,
          bottom: bottomOffset,
          backgroundColor: dockBg,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: dockBorder,
          borderTopColor: dockBorder,
          borderRadius: ui.dockRadius,
          height: ui.dockHeight,
          paddingTop: ui.isSmall ? 4 : 5,
          paddingBottom: ui.isSmall ? 4 : 5,
          paddingHorizontal: 4,
          elevation: Platform.OS === 'android' ? 6 : 0,
          shadowColor: '#05070D',
          shadowOpacity: theme.isDark ? 0.28 : 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
        },
        tabBarItemStyle: {
          paddingHorizontal: 1,
          height: ui.dockHeight - 10,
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
                compact={ui.isSmall}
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
    width: 40,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapCompact: {
    width: 36,
    height: 23,
    borderRadius: 11.5,
  },
  activeDot: {
    position: 'absolute',
    top: -3,
    width: 12,
    height: 2,
    borderRadius: 1,
  },
});
