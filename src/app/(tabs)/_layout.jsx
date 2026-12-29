import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';

const TABS = [
  { name: 'alarms', title: 'Alarms', icon: 'alarm', iconOutline: 'alarm-outline' },
  { name: 'sleep', title: 'Sleep', icon: 'moon', iconOutline: 'moon-outline' },
  { name: 'focus', title: 'Focus', icon: 'timer', iconOutline: 'timer-outline' },
  { name: 'timer', title: 'Timer', icon: 'hourglass', iconOutline: 'hourglass-outline' },
  { name: 'stats', title: 'Stats', icon: 'analytics', iconOutline: 'analytics-outline' },
];

function LiquidGlassDockBackground({ isDark, accent, accentEnd, tintBg }) {
  const sheenColors = isDark
    ? [
        'rgba(226, 238, 255, 0.16)',
        'rgba(164, 192, 255, 0.05)',
        'rgba(10, 14, 26, 0.04)',
      ]
    : [
        'rgba(255, 255, 255, 0.94)',
        'rgba(244, 248, 255, 0.72)',
        'rgba(226, 234, 250, 0.62)',
      ];

  const topRimColors = isDark
    ? ['transparent', 'rgba(232, 242, 255, 0.56)', 'rgba(255, 255, 255, 0.72)', 'rgba(232, 242, 255, 0.56)', 'transparent']
    : ['transparent', 'rgba(255, 255, 255, 0.95)', '#FFFFFF', 'rgba(255, 255, 255, 0.95)', 'transparent'];

  const topBorderColor = isDark
    ? 'rgba(232, 242, 255, 0.42)'
    : 'rgba(255, 255, 255, 0.96)';

  return (
    <View
      pointerEvents="none"
      style={[
        styles.glassShell,
        {
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          backgroundColor: tintBg,
          borderTopColor: topBorderColor,
        },
      ]}
    >
      {/* Solid opaque safety base so scroll content never bleeds through */}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: isDark ? '#0B0E17' : '#F8FAFC', opacity: 0.96 },
        ]}
      />

      {/* Frosted diagonal optical sheen */}
      <LinearGradient
        colors={sheenColors}
        start={{ x: 0.05, y: 0 }}
        end={{ x: 0.95, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle chromatic edge wash */}
      <LinearGradient
        colors={[`${accent}${isDark ? '22' : '10'}`, 'transparent', `${accentEnd}${isDark ? '1C' : '0C'}`]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Specular curved top-rim highlight */}
      <LinearGradient
        colors={topRimColors}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={[styles.topRim, { left: 20, right: 20 }]}
      />
    </View>
  );
}

function TabIcon({ name, color, focused, accent, accentEnd, compact, isDark }) {
  const scale = useRef(new Animated.Value(focused ? 1.04 : 1)).current;
  const bubbleOpacity = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.05 : 1,
        friction: 7,
        tension: 140,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(bubbleOpacity, {
        toValue: focused ? 1 : 0,
        duration: 180,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [focused, scale, bubbleOpacity]);

  const bubbleBorder = isDark ? `${accent}78` : `${accent}52`;
  const bubbleTopSheen = isDark ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.90)';

  return (
    <Animated.View style={[styles.iconOuter, { transform: [{ scale }] }]}>
      <View style={[styles.iconWrap, compact && styles.iconWrapCompact]}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.activeBubble,
            {
              opacity: bubbleOpacity,
              borderColor: bubbleBorder,
              shadowColor: accent,
            },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? [`${accent}42`, `${accentEnd}2B`]
                : [`${accent}24`, `${accentEnd}18`]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Glossy liquid bubble top highlight */}
          <LinearGradient
            colors={['transparent', bubbleTopSheen, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.bubbleRim}
          />
        </Animated.View>

        <Ionicons name={name} size={compact ? 18 : 20} color={color} />
      </View>

      <Animated.View
        pointerEvents="none"
        style={[styles.activePipWrap, { opacity: bubbleOpacity }]}
      >
        <LinearGradient
          colors={[accent, accentEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.activePip, { shadowColor: accent }]}
        />
      </Animated.View>
    </Animated.View>
  );
}

export default function TabsLayout() {
  const { theme, haptic } = useAlarmStore();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const bottomOffset = Math.max(insets.bottom, 8);
  const pillRadius = 24;

  const isDark = Boolean(theme.isDark);
  const accentEnd = theme.accentGradEnd || theme.secondary || theme.accent;
  const dockBg = isDark ? '#0B0E17' : '#F8FAFC';
  const inactiveTint = isDark ? 'rgba(214, 226, 250, 0.58)' : 'rgba(51, 65, 85, 0.62)';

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
        tabBarInactiveTintColor: inactiveTint,
        tabBarBackground: () => (
          <LiquidGlassDockBackground
            isDark={isDark}
            accent={theme.accent}
            accentEnd={accentEnd}
            pillRadius={pillRadius}
            tintBg={dockBg}
          />
        ),
        tabBarLabelStyle: {
          fontFamily: 'Ubuntu_500Medium',
          fontSize: ui.isSmall ? 9.2 : 9.8,
          letterSpacing: 0.2,
          marginTop: 2,
          marginBottom: 1,
        },
        tabBarStyle: {
          backgroundColor: dockBg,
          borderTopWidth: 0,
          borderWidth: 0,
          height: ui.dockHeight + bottomOffset,
          paddingTop: 7,
          paddingBottom: bottomOffset + 2,
          paddingHorizontal: 8,
          overflow: 'hidden',
          elevation: Platform.OS === 'android' ? 12 : 0,
          shadowColor: isDark ? '#020617' : '#0F172A',
          shadowOpacity: isDark ? 0.45 : 0.12,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: -6 },
        },
        tabBarItemStyle: {
          paddingHorizontal: 2,
          height: ui.dockHeight - 10,
          justifyContent: 'center',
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
            title: t(`tabs.${tab.name}`, tab.title),
            tabBarButtonTestID: `tab-${tab.name}`,
            tabBarIcon: ({ color, focused }) => (
              <TabIcon
                name={focused ? tab.icon : tab.iconOutline}
                color={color}
                focused={focused}
                accent={theme.accent}
                accentEnd={accentEnd}
                compact={ui.isSmall}
                isDark={isDark}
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
  glassShell: {
    ...StyleSheet.absoluteFillObject,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  topRim: {
    position: 'absolute',
    top: 0,
    height: 1.5,
    borderRadius: 1,
  },
  bottomRim: {
    position: 'absolute',
    bottom: 0,
    height: 1,
    borderRadius: 1,
    opacity: 0.72,
  },
  iconOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconWrap: {
    width: 52,
    height: 31,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconWrapCompact: {
    width: 45,
    height: 28,
  },
  activeBubble: {
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  bubbleRim: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  activePipWrap: {
    position: 'absolute',
    top: -5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePip: {
    width: 18,
    height: 2.5,
    borderRadius: 2,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
});
