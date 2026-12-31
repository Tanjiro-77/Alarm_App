import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { withAlpha } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const THUMB_WIDTH = 56;
const TRACK_PADDING = 5;

/**
 * Authentic Apple iOS 26 Slide-to-Unlock Liquid Glass Capsule Rail.
 */
export default function SlideToDismiss({
  onDismiss,
  label = 'Slide to Wake Up',
  disabled = false,
  accent = '#0A84FF',
  secondary = '#64D2FF',
  textOnAccent = '#FFFFFF',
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
      friction: 6.5,
      tension: 82,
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
          panX.setValue(Math.max(0, Math.min(limit, gs.dx)));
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
    outputRange: [1, 0.1],
    extrapolate: 'clamp',
  });

  const chevronShift = panX.interpolate({
    inputRange: [0, fadeEnd],
    outputRange: [0, 14],
    extrapolate: 'clamp',
  });

  const trailStart = -(Math.max(1, trackWidth) - TRACK_PADDING - THUMB_WIDTH / 2);
  const trailEnd = -(TRACK_PADDING + THUMB_WIDTH / 2);
  const trailTranslateX = panX.interpolate({
    inputRange: [0, Math.max(1, maxSlide)],
    outputRange: [trailStart, trailEnd],
    extrapolate: 'clamp',
  });

  const resolvedSecondary = secondary || accent;

  return (
    <View
      testID={testID}
      style={[
        styles.track,
        {
          borderColor: 'rgba(255,255,255,0.20)',
          borderTopColor: 'rgba(255,255,255,0.40)',
        },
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
      {/* Translucent Liquid Glass body sheen */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.09)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Specular top lip */}
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', 'rgba(255,255,255,0.5)', 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.topLip}
      />

      {/* Active Liquid Trail */}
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
            colors={[
              withAlpha(accent, 0.22),
              withAlpha(accent, 0.44),
              withAlpha(resolvedSecondary, 0.62),
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}

      {/* Label + Shimmer Chevrons */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.labelWrap,
          { opacity: labelOpacity, transform: [{ translateX: chevronShift }] },
        ]}
      >
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <View style={styles.chevrons}>
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.34)" />
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.62)" style={styles.chevOverlap} />
          <Ionicons name="chevron-forward" size={14} color="#FFFFFF" style={styles.chevOverlap} />
        </View>
      </Animated.View>

      {/* Glossy Circular Liquid Glass Handle */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.thumb,
          { width: THUMB_WIDTH, transform: [{ translateX: panX }] },
        ]}
      >
        <LinearGradient
          colors={[accent, resolvedSecondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.thumbFill}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.45)', 'transparent']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.7 }}
            style={styles.thumbGloss}
          />
          <Ionicons name="chevron-forward" size={26} color={textOnAccent} />
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    height: 66,
    borderRadius: 999,
    backgroundColor: 'rgba(28, 28, 30, 0.76)',
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    justifyContent: 'center',
    padding: TRACK_PADDING,
    overflow: 'hidden',
    position: 'relative',
  },
  topLip: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.2,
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
    opacity: 0.42,
  },
  labelWrap: {
    position: 'absolute',
    left: 70,
    right: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    color: 'rgba(255,255,255,0.92)',
    letterSpacing: 0.2,
  },
  chevrons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chevOverlap: {
    marginLeft: -7,
  },
  thumb: {
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.42)',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  thumbFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  thumbGloss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '52%',
  },
});
