import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

export default function GlowSwitch({ value, onValueChange, theme }) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: value ? 1 : 0,
      friction: 7,
      tension: 85,
      useNativeDriver: false,
    }).start();
  }, [anim, value]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 25],
  });

  const trackColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.switchOff, theme.accent],
  });

  return (
    <Pressable onPress={onValueChange} hitSlop={10}>
      <Animated.View
        style={[
          styles.track,
          {
            backgroundColor: trackColor,
            shadowColor: value ? theme.accent : 'transparent',
            shadowOpacity: value ? 0.55 : 0,
            shadowRadius: value ? 10 : 0,
            shadowOffset: { width: 0, height: 3 },
            elevation: value ? 6 : 0,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            {
              transform: [{ translateX }],
              backgroundColor: '#FFFFFF',
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 52,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
});
