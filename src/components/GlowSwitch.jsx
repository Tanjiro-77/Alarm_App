import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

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

  const offColor = theme?.switchOff || 'rgba(148,163,184,0.28)';
  const onStart = theme?.accent || '#5B8DEF';
  const onEnd = theme?.accentGradEnd || '#8B7EF8';

  useEffect(() => {
    Animated.spring(anim, {
      toValue: checked ? 1 : 0,
      friction: 7,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [anim, checked]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 25],
  });

  const thumbScale = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.96, 1.04, 1],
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
      <View
        style={[
          styles.track,
          {
            backgroundColor: offColor,
            borderColor: checked ? `${onStart}B8` : theme?.cardBorder || 'rgba(255,255,255,0.12)',
            shadowColor: checked ? onStart : 'transparent',
            shadowOpacity: checked ? 0.58 : 0,
            shadowRadius: checked ? 12 : 0,
            shadowOffset: { width: 0, height: 3 },
            elevation: checked ? 6 : 0,
          },
        ]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: anim, borderRadius: 15, overflow: 'hidden' }]}>
          <LinearGradient
            colors={[onStart, onEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.specularTop} />
        </Animated.View>

        <Animated.View
          style={[
            styles.thumb,
            {
              transform: [{ translateX }, { scale: thumbScale }],
            },
          ]}
        >
          {checked && (
            <View style={[styles.thumbInnerDot, { backgroundColor: `${onStart}55` }]} />
          )}
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.86,
  },
  track: {
    width: 52,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'visible',
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.38)',
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  thumbInnerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
