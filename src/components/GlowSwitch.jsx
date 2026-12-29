import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { isLightSurface, withAlpha } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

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

  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.card || theme?.bg);

  const offColor =
    theme?.switchOff ||
    (isLight ? 'rgba(148,163,184,0.34)' : 'rgba(148,163,184,0.20)');
  const onStart = theme?.accent || '#5B8DEF';
  const onEnd = theme?.accentGradEnd || '#8B7EF8';

  useEffect(() => {
    Animated.spring(anim, {
      toValue: checked ? 1 : 0,
      friction: 7,
      tension: 92,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [anim, checked]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 25],
  });

  const thumbScale = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.96, 1.05, 1],
  });

  const offTrackBg = withAlpha(
    offColor,
    isLight ? 0.58 : 0.44,
    isLight ? 'rgba(203,213,225,0.58)' : 'rgba(39,48,71,0.44)'
  );

  const trackBorderColor = checked
    ? withAlpha(onStart, 0.78)
    : isLight
      ? 'rgba(15,23,42,0.12)'
      : 'rgba(218,232,255,0.18)';

  const trackShadowStyle =
    Platform.OS === 'web'
      ? {
          boxShadow: checked
            ? `0px 3px 12px ${withAlpha(onStart, 0.48)}`
            : isLight
              ? '0px 1px 4px rgba(15,23,42,0.08)'
              : '0px 2px 6px rgba(0,0,0,0.22)',
        }
      : {
          shadowColor: checked ? onStart : '#000000',
          shadowOpacity: checked ? 0.56 : isLight ? 0.08 : 0.22,
          shadowRadius: checked ? 12 : 4,
          shadowOffset: { width: 0, height: checked ? 3 : 1 },
          elevation: checked ? 6 : isLight ? 1 : 2,
        };

  const thumbShadowStyle =
    Platform.OS === 'web'
      ? {
          boxShadow: checked
            ? `0px 2px 6px ${withAlpha('#000000', 0.28)}, 0px 0px 6px ${withAlpha(onStart, 0.28)}`
            : '0px 2px 5px rgba(0,0,0,0.24)',
        }
      : {
          shadowColor: '#000000',
          shadowOpacity: isLight ? 0.22 : 0.34,
          shadowRadius: 4.5,
          shadowOffset: { width: 0, height: 2 },
          elevation: 5,
        };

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
          trackShadowStyle,
          {
            backgroundColor: offTrackBg,
            borderColor: trackBorderColor,
          },
        ]}
      >
        {/* Subtle frosted off-track glass sheen & inner bevel */}
        <View pointerEvents="none" style={styles.trackClip}>
          <LinearGradient
            colors={
              isLight
                ? ['rgba(255,255,255,0.52)', 'rgba(255,255,255,0.08)', 'rgba(15,23,42,0.05)']
                : ['rgba(220,234,255,0.16)', 'rgba(180,204,255,0.04)', 'rgba(0,0,0,0.22)']
            }
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={[
              'transparent',
              isLight ? 'rgba(255,255,255,0.75)' : 'rgba(232,242,255,0.34)',
              'transparent',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.trackSpecularTop}
          />
        </View>

        {/* Luminous gradient on-track with liquid gloss */}
        <Animated.View
          pointerEvents="none"
          style={[styles.trackClip, { opacity: anim }]}
        >
          <LinearGradient
            colors={[onStart, onEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={[
              'rgba(255,255,255,0.34)',
              'rgba(255,255,255,0.06)',
              'rgba(255,255,255,0.00)',
            ]}
            start={{ x: 0.12, y: 0 }}
            end={{ x: 0.55, y: 0.9 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['transparent', 'rgba(255,255,255,0.62)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.trackSpecularTop}
          />
          <LinearGradient
            colors={['transparent', 'rgba(255,255,255,0.28)', 'transparent']}
            start={{ x: 0.1, y: 0.5 }}
            end={{ x: 0.9, y: 0.5 }}
            style={styles.trackSpecularBottom}
          />
        </Animated.View>

        {/* Optical inner rim hairline */}
        <View
          pointerEvents="none"
          style={[
            styles.trackInnerBevel,
            {
              borderColor: checked
                ? 'rgba(255,255,255,0.26)'
                : isLight
                  ? 'rgba(255,255,255,0.58)'
                  : 'rgba(220,234,255,0.12)',
            },
          ]}
        />

        {/* Glossy specular glass thumb */}
        <Animated.View
          style={[
            styles.thumb,
            thumbShadowStyle,
            {
              borderColor: checked
                ? 'rgba(255,255,255,0.92)'
                : isLight
                  ? 'rgba(255,255,255,0.95)'
                  : 'rgba(232,242,255,0.88)',
              transform: [{ translateX }, { scale: thumbScale }],
            },
          ]}
        >
          <LinearGradient
            colors={['#FFFFFF', '#F6F9FF', '#E3ECFC']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Top glossy specular rim inside thumb */}
          <LinearGradient
            colors={['rgba(255,255,255,0.98)', 'rgba(255,255,255,0.0)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.thumbGloss}
          />
          <View style={styles.thumbRim} />

          {checked && (
            <View
              style={[
                styles.thumbInnerDot,
                {
                  backgroundColor: withAlpha(onStart, 0.52),
                  borderColor: withAlpha(onEnd, 0.35),
                },
              ]}
            />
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
    opacity: 0.88,
  },
  track: {
    width: 52,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'visible',
  },
  trackClip: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 14,
    overflow: 'hidden',
  },
  trackInnerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  trackSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 7,
    right: 7,
    height: 1.2,
  },
  trackSpecularBottom: {
    position: 'absolute',
    bottom: 0,
    left: 9,
    right: 9,
    height: StyleSheet.hairlineWidth,
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbGloss: {
    position: 'absolute',
    top: 1,
    left: 3,
    right: 3,
    height: 9,
    borderRadius: 6,
  },
  thumbRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 11,
    borderWidth: 0.75,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  thumbInnerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
