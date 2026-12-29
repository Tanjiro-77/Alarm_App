import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const THUMB_WIDTH = 56;
const TRACK_PADDING = 5;

export default function SlideToDismiss({
  onDismiss,
  label = 'Slide to Wake Up',
  disabled = false,
  accent = '#5B8DEF',
  secondary = '#8B7EF8',
  testID,
}) {
  const [trackWidth, setTrackWidth] = useState(0);

  const maxSlide =
    trackWidth > 0 ? Math.max(80, trackWidth - THUMB_WIDTH - TRACK_PADDING * 2) : 0;

  const maxSlideRef = useRef(0);
  maxSlideRef.current = maxSlide;

  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const dismissedRef = useRef(false);
  const panX = useRef(new Animated.Value(0)).current;

  const resetThumb = useCallback(() => {
    Animated.spring(panX, {
      toValue: 0,
      friction: 6,
      tension: 75,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [panX]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabledRef.current && !dismissedRef.current,
        onMoveShouldSetPanResponder: () => !disabledRef.current && !dismissedRef.current,
        onPanResponderMove: (_, gs) => {
          const limit = maxSlideRef.current;
          if (limit <= 0 || dismissedRef.current) return;
          const clamped = Math.max(0, Math.min(limit, gs.dx));
          panX.setValue(clamped);
        },
        onPanResponderRelease: (_, gs) => {
          const limit = maxSlideRef.current;
          if (limit <= 0 || dismissedRef.current) {
            resetThumb();
            return;
          }

          if (gs.dx >= limit * 0.78) {
            dismissedRef.current = true;
            Animated.timing(panX, {
              toValue: limit,
              duration: 130,
              useNativeDriver: USE_NATIVE_DRIVER,
            }).start(() => {
              onDismissRef.current?.();
            });
          } else {
            resetThumb();
          }
        },
        onPanResponderTerminate: () => {
          if (!dismissedRef.current) resetThumb();
        },
      }),
    [panX, resetThumb]
  );

  const fadeEnd = maxSlide > 0 ? maxSlide * 0.55 : 140;
  const labelOpacity = panX.interpolate({
    inputRange: [0, fadeEnd],
    outputRange: [1, 0.12],
    extrapolate: 'clamp',
  });

  const chevronShift = panX.interpolate({
    inputRange: [0, fadeEnd],
    outputRange: [0, 12],
    extrapolate: 'clamp',
  });

  // GPU-accelerated liquid trail using translateX (works with native driver!)
  const trailTranslateX = panX.interpolate({
    inputRange: [0, Math.max(1, maxSlide)],
    outputRange: [-Math.max(1, trackWidth - THUMB_WIDTH - TRACK_PADDING), 0],
    extrapolate: 'clamp',
  });

  return (
    <View
      testID={testID}
      style={[styles.track, disabled && styles.disabled]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Slide right or double tap to dismiss"
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={(e) => {
        if (!disabled && !dismissedRef.current && e.nativeEvent.actionName === 'activate') {
          dismissedRef.current = true;
          onDismissRef.current?.();
        }
      }}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && w !== trackWidth) setTrackWidth(w);
      }}
    >
      {/* Liquid Glass body sheen & top specular hairline */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
      />
      <View pointerEvents="none" style={styles.innerBevel} />
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.specularTop}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', 'rgba(255,255,255,0.18)', 'transparent']}
        start={{ x: 0.05, y: 0.5 }}
        end={{ x: 0.95, y: 0.5 }}
        style={styles.specularBottom}
      />

      {/* Liquid glowing wake trail following the thumb */}
      {trackWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.trailWrap,
            {
              width: trackWidth,
              transform: [{ translateX: trailTranslateX }],
            },
          ]}
        >
          <LinearGradient
            colors={[`${accent}55`, `${secondary}33`, 'rgba(255,255,255,0.22)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.labelWrap,
          {
            opacity: labelOpacity,
            transform: [{ translateX: chevronShift }],
          },
        ]}
      >
        <Text style={styles.label}>{label}</Text>
        <View style={styles.chevrons}>
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.32)" />
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.58)" style={styles.chevOverlap} />
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.9)" style={styles.chevOverlap} />
        </View>
      </Animated.View>

      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.thumb,
          {
            width: THUMB_WIDTH,
            transform: [{ translateX: panX }],
          },
        ]}
      >
        <LinearGradient
          colors={['#FFFFFF', '#EEF3FA']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.thumbFill}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(255,255,255,0.95)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.thumbTopRim}
          />
          <Ionicons name="arrow-forward" size={22} color="#090B10" />
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    height: 62,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    justifyContent: 'center',
    padding: TRACK_PADDING,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  innerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 26,
    right: 26,
    height: 1.2,
  },
  specularBottom: {
    position: 'absolute',
    bottom: 0,
    left: 32,
    right: 32,
    height: StyleSheet.hairlineWidth,
  },
  trailWrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 999,
    overflow: 'hidden',
  },
  disabled: {
    opacity: 0.45,
  },
  labelWrap: {
    position: 'absolute',
    left: 64,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    color: 'rgba(255, 255, 255, 0.92)',
    letterSpacing: 0.6,
  },
  chevrons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chevOverlap: {
    marginLeft: -8,
  },
  thumb: {
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  thumbFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  thumbTopRim: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1.5,
  },
});