import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

export default function GlowSwitch({
  value = false,
  onValueChange,
  theme,
  disabled = false,
  compact = false,
  accessibilityLabel,
  testID,
}) {
  const checked = Boolean(value);
  const anim = useRef(new Animated.Value(checked ? 1 : 0)).current;

  const offColor = theme?.switchOff || theme?.cardBorder || 'rgba(148,163,184,0.28)';
  const onColor = theme?.accent || '#7DA4E8';
  const thumbOnColor = theme?.isDark === false ? '#F8F6F2' : '#E8ECF4';
  const thumbOffColor = theme?.isDark === false ? '#F8F6F2' : '#CBD2DE';

  const trackW = compact ? 44 : 48;
  const trackH = compact ? 26 : 28;
  const thumbSize = compact ? 20 : 22;
  const travel = trackW - thumbSize - 6;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: checked ? 1 : 0,
      friction: 8,
      tension: 95,
      useNativeDriver: false,
    }).start();
  }, [anim, checked]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 3 + travel],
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
            width: trackW,
            height: trackH,
            borderRadius: trackH / 2,
            backgroundColor: trackColor,
            borderColor: checked ? `${onColor}99` : theme?.cardBorder || 'transparent',
            shadowColor: checked ? onColor : 'transparent',
            shadowOpacity: checked ? 0.22 : 0,
            shadowRadius: checked ? 6 : 0,
            shadowOffset: { width: 0, height: 2 },
            elevation: checked ? 2 : 0,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            {
              width: thumbSize,
              height: thumbSize,
              borderRadius: thumbSize / 2,
              backgroundColor: checked ? thumbOnColor : thumbOffColor,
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
    borderWidth: 1,
    justifyContent: 'center',
  },
  thumb: {
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 2.5,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
