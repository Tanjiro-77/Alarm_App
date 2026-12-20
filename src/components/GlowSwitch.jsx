import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

export default function GlowSwitch({
  value = false,
  onValueChange,
  theme,
  disabled = false,
  accessibilityLabel,
  testID,
}) {
  const checked = Boolean(value);
  const anim = useRef(new Animated.Value(checked ? 1 : 0)).current;

  const offColor = theme?.switchOff || theme?.cardBorder || 'rgba(148,163,184,0.28)';
  const onColor = theme?.accent || '#FF3B5C';

  useEffect(() => {
    Animated.spring(anim, {
      toValue: checked ? 1 : 0,
      friction: 7,
      tension: 85,
      useNativeDriver: false,
    }).start();
  }, [anim, checked]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 25],
  });

  const trackColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [offColor, onColor],
  });

  return (
    <Pressable
      onPress={(e) => {
        e?.stopPropagation?.();
        if (!disabled) {
          onValueChange?.(!checked);
        }
      }}
      disabled={disabled}
      hitSlop={10}
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked, disabled }}
      style={({ pressed }) => [
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Animated.View
        style={[
          styles.track,
          {
            backgroundColor: trackColor,
            borderColor: checked ? onColor : theme?.cardBorder || 'transparent',
            shadowColor: checked ? onColor : 'transparent',
            shadowOpacity: checked ? 0.5 : 0,
            shadowRadius: checked ? 10 : 0,
            shadowOffset: { width: 0, height: 3 },
            elevation: checked ? 5 : 0,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            {
              transform: [{ translateX }],
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.85,
  },
  track: {
    width: 52,
    height: 30,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
});