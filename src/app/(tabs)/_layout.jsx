import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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

function TabIcon({ name, color, focused, accent, accentEnd, compact }) {
  const scale = useRef(new Animated.Value(focused ? 1.06 : 1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: focused ? 1.06 : 1,
      friction: 6,
      tension: 120,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [focused, scale]);

  return (
    <Animated.View style={[styles.iconOuter, { transform: [{ scale }] }]}>
      <View
        style={[
          styles.iconWrap,
          compact && styles.iconWrapCompact,
          focused && {
            borderColor: `${accent}62`,
            borderWidth: 1,
            shadowColor: accent,
            shadowOpacity: 0.4,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 2 },
          },
        ]}
      >
        {focused && (
          <LinearGradient
            pointerEvents="none"
            colors={[`${accent}38`, `${accentEnd}22`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}
        <Ionicons name={name} size={compact ? 18 : 20} color={color} />
      </View>
      {focused && (
        <LinearGradient
          colors={[accent, accentEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.activeDot, { shadowColor: accent }]}
        />
      )}
    </Animated.View>
  );
}

export default function TabsLayout() {
  const { theme, haptic } = useAlarmStore();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const bottomOffset = Math.max(insets.bottom, 10);

  const dockBg = theme.tabBar || (theme.isDark ? 'rgba(13, 17, 29, 0.96)' : 'rgba(255, 255, 255, 0.97)');
  const dockBorder = theme.isDark
    ? 'rgba(176, 200, 248, 0.22)'
    : 'rgba(15, 23, 42, 0.10)';
  const accentEnd = theme.accentGradEnd || theme.secondary || theme.accent;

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
          fontSize: ui.isSmall ? 9 : 9.5,
          letterSpacing: 0.25,
          marginTop: 2,
        },
        tabBarStyle: {
          position: 'absolute',
          left: ui.isSmall ? 12 : 14,
          right: ui.isSmall ? 12 : 14,
          bottom: bottomOffset,
          backgroundColor: dockBg,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: dockBorder,
          borderTopColor: theme.isDark ? 'rgba(218, 232, 255, 0.28)' : 'rgba(255,255,255,0.9)',
          borderRadius: 26,
          height: ui.dockHeight,
          paddingTop: 5,
          paddingBottom: 5,
          paddingHorizontal: 6,
          elevation: Platform.OS === 'android' ? 14 : 0,
          shadowColor: theme.isDark ? theme.accent : '#000',
          shadowOpacity: theme.isDark ? 0.22 : 0.14,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 10 },
        },
        tabBarItemStyle: {
          paddingHorizontal: 2,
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
                accentEnd={accentEnd}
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
    width: 46,
    height: 29,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconWrapCompact: {
    width: 41,
    height: 26,
    borderRadius: 13,
  },
  activeDot: {
    position: 'absolute',
    top: -4,
    width: 18,
    height: 3,
    borderRadius: 2,
    shadowOpacity: 0.95,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
});
