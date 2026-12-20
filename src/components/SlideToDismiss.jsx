import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const THUMB_WIDTH = 48;
const TRACK_PADDING = 5;

export default function SlideToDismiss({
  onDismiss,
  label = 'Slide to Wake Up',
  disabled = false,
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
    outputRange: [0, 8],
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
        <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.45)" />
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
        <Ionicons name="arrow-forward" size={20} color="#0A0A0C" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    height: 58,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    justifyContent: 'center',
    padding: TRACK_PADDING,
    overflow: 'hidden',
  },
  disabled: {
    opacity: 0.45,
  },
  labelWrap: {
    position: 'absolute',
    left: 58,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  label: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    letterSpacing: 0.3,
  },
  thumb: {
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});