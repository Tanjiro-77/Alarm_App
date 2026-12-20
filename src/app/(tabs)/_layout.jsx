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
    <View
      style={[
        styles.iconWrap,
        focused && { backgroundColor: `${accent}1F` },
      ]}
    >
      <Ionicons name={name} size={22} color={color} />
    </View>
  );
}

export default function TabsLayout() {
  const { theme, haptic } = useAlarmStore();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.bg },
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: {
          fontFamily: 'Ubuntu_500Medium',
          fontSize: 10,
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: theme.tabBar,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.cardBorder,
          height: 58 + bottomPad,
          paddingTop: 6,
          paddingBottom: bottomPad,
          paddingHorizontal: 8,
          elevation: Platform.OS === 'android' ? 10 : 0,
          shadowColor: '#000',
          shadowOpacity: 0.12,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: -2 },
        },
        tabBarItemStyle: {
          paddingHorizontal: 2,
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
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});