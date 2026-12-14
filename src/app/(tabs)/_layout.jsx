import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';

export default function TabsLayout() {
  const { theme, haptic } = useAlarmStore();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: {
          fontFamily: 'Ubuntu_500Medium',
          fontSize: 11,
          marginTop: -2,
        },
        tabBarStyle: {
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: bottomPad,
          height: 66,
          paddingBottom: Platform.OS === 'ios' ? 8 : 8,
          paddingTop: 8,
          borderRadius: 24,
          backgroundColor: theme.tabBar,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: theme.cardBorder,
          shadowColor: '#000',
          shadowOpacity: theme.isDark ? 0.45 : 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 12,
        },
      }}
      screenListeners={{
        tabPress: () => haptic('light'),
      }}
    >
      <Tabs.Screen
        name="alarms"
        options={{
          title: 'Alarms',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? [styles.activePill, { backgroundColor: theme.accentSoft }] : null}>
              <Ionicons name={focused ? 'alarm' : 'alarm-outline'} size={21} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="sleep"
        options={{
          title: 'Sleep',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? [styles.activePill, { backgroundColor: theme.accentSoft }] : null}>
              <Ionicons name={focused ? 'moon' : 'moon-outline'} size={20} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="world"
        options={{
          title: 'World',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? [styles.activePill, { backgroundColor: theme.accentSoft }] : null}>
              <Ionicons name={focused ? 'globe' : 'globe-outline'} size={21} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="timer"
        options={{
          title: 'Timer',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? [styles.activePill, { backgroundColor: theme.accentSoft }] : null}>
              <Ionicons name={focused ? 'hourglass' : 'hourglass-outline'} size={20} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="stopwatch"
        options={{
          title: 'Stopwatch',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? [styles.activePill, { backgroundColor: theme.accentSoft }] : null}>
              <Ionicons name={focused ? 'stopwatch' : 'stopwatch-outline'} size={21} color={color} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  activePill: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 12,
  },
});
