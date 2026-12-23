import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCompactMetrics } from '../hooks/useResponsive';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const TRACK_PADDING = 4;

export default function SlideToDismiss({
  onDismiss,
  label = 'Slide to Wake Up',
  disabled = false,
  theme,
  testID,
}) {
  const ui = useCompactMetrics();
  const [trackWidth, setTrackWidth] = useState(0);

  const trackHeight = ui.isSmall ? 50 : 56;
  const thumbWidth = ui.isSmall ? 44 : 50;
  const thumbHeight = trackHeight - TRACK_PADDING * 2;
  const accent = theme?.accent || '#7DA4E8';
  const secondary = theme?.secondary || '#D9B28A';

  const maxSlide =
    trackWidth > 0 ? Math.max(72, trackWidth - thumbWidth - TRACK_PADDING * 2) : 0;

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
      friction: 7,
      tension: 80,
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

          if (gs.dx >= limit * 0.76) {
            dismissedRef.current = true;
            Animated.timing(panX, {
              toValue: limit,
              duration: 120,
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

  const fadeEnd = maxSlide > 0 ? maxSlide * 0.55 : 120;
  const labelOpacity = panX.interpolate({
    inputRange: [0, fadeEnd],
    outputRange: [1, 0.12],
    extrapolate: 'clamp',
  });

  const chevronShift = panX.interpolate({
    inputRange: [0, fadeEnd],
    outputRange: [0, 10],
    extrapolate: 'clamp',
  });

  const trailTranslateX = panX.interpolate({
    inputRange: [0, Math.max(1, maxSlide)],
    outputRange: [-Math.max(1, trackWidth - thumbWidth - TRACK_PADDING), 0],
    extrapolate: 'clamp',
  });

  return (
    <View
      testID={testID}
      style={[
        styles.track,
        { height: trackHeight, borderColor: `${accent}36` },
        disabled && styles.disabled,
      ]}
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
            colors={[`${accent}55`, `${secondary}33`, `${accent}18`]}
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
            left: thumbWidth + 10,
            opacity: labelOpacity,
            transform: [{ translateX: chevronShift }],
          },
        ]}
      >
        <Text style={[styles.label, { fontSize: ui.isSmall ? 12 : 13 }]}>{label}</Text>
        <View style={styles.chevrons}>
          <Ionicons name="chevron-forward" size={13} color="rgba(228,232,240,0.28)" />
          <Ionicons name="chevron-forward" size={13} color="rgba(228,232,240,0.52)" style={styles.chevOverlap} />
          <Ionicons name="chevron-forward" size={13} color="rgba(228,232,240,0.82)" style={styles.chevOverlap} />
        </View>
      </Animated.View>

      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.thumb,
          {
            width: thumbWidth,
            height: thumbHeight,
            borderRadius: thumbHeight / 2,
            backgroundColor: '#E4E8F0',
            transform: [{ translateX: panX }],
          },
        ]}
      >
        <Ionicons name="arrow-forward" size={ui.isSmall ? 18 : 20} color="#13161E" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: 999,
    backgroundColor: 'rgba(228, 232, 240, 0.07)',
    borderWidth: 1,
    justifyContent: 'center',
    padding: TRACK_PADDING,
    overflow: 'hidden',
    position: 'relative',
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
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  label: {
    fontFamily: 'Ubuntu_700Bold',
    color: 'rgba(228, 232, 240, 0.88)',
    letterSpacing: 0.4,
  },
  chevrons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chevOverlap: {
    marginLeft: -7,
  },
  thumb: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});
