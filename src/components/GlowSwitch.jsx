import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { isLightSurface, withAlpha } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const TRACK_W = 62;
const TRACK_H = 34;
const THUMB_SIZE = 28;
const THUMB_PAD = 3;
const MAX_X = TRACK_W - THUMB_SIZE - THUMB_PAD * 2; // 28

/**
 * Flagship Apple iOS 26 Liquid Glass Capsule Switch.
 * - Claims touch cleanly via PanResponder so parent cards/rows NEVER steal taps on Android.
 * - Supports BOTH instant 1-tap toggle AND real-time thumb drag/slide.
 * - Rich frosted glass OFF well with optical ring, luminous gradient ON state with halo,
 *   liquid-droplet stretch/squish thumb, inner I/O glyph, and diagonal glint sweep.
 */
export default function GlowSwitch({
  value = false,
  onValueChange,
  theme,
  disabled = false,
  accessibilityLabel,
  testID,
}) {
  const checked = Boolean(value);
  const checkedRef = useRef(checked);
  const disabledRef = useRef(disabled);
  const onChangeRef = useRef(onValueChange);
  const draggingRef = useRef(false);

  checkedRef.current = checked;
  disabledRef.current = disabled;
  onChangeRef.current = onValueChange;

  const anim = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const stretchX = useRef(new Animated.Value(1)).current;
  const stretchY = useRef(new Animated.Value(1)).current;
  const glintX = useRef(new Animated.Value(-40)).current;
  const glintOpacity = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.card || theme?.bg);

  const onStart = theme?.accent || '#0A84FF';
  const onEnd = theme?.accentGradEnd || '#64D2FF';
  const offStart = isLight ? 'rgba(120, 120, 128, 0.22)' : 'rgba(120, 120, 128, 0.30)';
  const offEnd = isLight ? 'rgba(142, 142, 147, 0.30)' : 'rgba(58, 58, 66, 0.56)';

  const playGlint = useCallback(() => {
    glintX.setValue(-32);
    glintOpacity.setValue(0.85);
    Animated.parallel([
      Animated.timing(glintX, {
        toValue: TRACK_W + 24,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.delay(140),
        Animated.timing(glintOpacity, {
          toValue: 0,
          duration: 280,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start();
  }, [glintOpacity, glintX]);

  const animateToState = useCallback(
    (nextVal, withGlint = false) => {
      Animated.parallel([
        Animated.spring(anim, {
          toValue: nextVal ? 1 : 0,
          stiffness: 360,
          damping: 20,
          mass: 0.65,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.parallel([
            Animated.timing(stretchX, {
              toValue: 1.24,
              duration: 75,
              easing: Easing.out(Easing.quad),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(stretchY, {
              toValue: 0.92,
              duration: 75,
              easing: Easing.out(Easing.quad),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
          Animated.parallel([
            Animated.spring(stretchX, {
              toValue: 1,
              stiffness: 300,
              damping: 13,
              mass: 0.65,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.spring(stretchY, {
              toValue: 1,
              stiffness: 300,
              damping: 13,
              mass: 0.65,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]),
      ]).start();
      if (withGlint) playGlint();
    },
    [anim, playGlint, stretchX, stretchY]
  );

  // Keep synced whenever parent prop updates
  useEffect(() => {
    if (!draggingRef.current) {
      animateToState(checked, false);
    }
  }, [checked, animateToState]);

  const commitToggle = useCallback(
    (nextVal) => {
      if (disabledRef.current) return;
      // Instant optimistic animation on the very first touch!
      animateToState(nextVal, true);
      onChangeRef.current?.(nextVal);
    },
    [animateToState]
  );

  // PanResponder claims touch directly so nested parent cards (AlarmCard, ListRow)
  // NEVER swallow or delay taps on Android. Supports both 1-tap and drag-to-slide!
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabledRef.current,
        onStartShouldSetPanResponderCapture: () => !disabledRef.current,
        onMoveShouldSetPanResponder: (_, gs) =>
          !disabledRef.current && Math.abs(gs.dx) > 4 && Math.abs(gs.dx) > Math.abs(gs.dy),
        onMoveShouldSetPanResponderCapture: (_, gs) =>
          !disabledRef.current && Math.abs(gs.dx) > 4 && Math.abs(gs.dx) > Math.abs(gs.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          draggingRef.current = false;
          Animated.spring(pressScale, {
            toValue: 0.94,
            stiffness: 420,
            damping: 20,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start();
          Animated.parallel([
            Animated.timing(stretchX, {
              toValue: 1.14,
              duration: 70,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(stretchY, {
              toValue: 0.95,
              duration: 70,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]).start();
        },
        onPanResponderMove: (_, gs) => {
          if (Math.abs(gs.dx) > 5) {
            draggingRef.current = true;
          }
          const base = checkedRef.current ? 1 : 0;
          const progress = Math.max(0, Math.min(1, base + gs.dx / MAX_X));
          anim.setValue(progress);
        },
        onPanResponderRelease: (_, gs) => {
          Animated.spring(pressScale, {
            toValue: 1,
            stiffness: 340,
            damping: 16,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start();

          const current = checkedRef.current;
          if (draggingRef.current) {
            draggingRef.current = false;
            const base = current ? 1 : 0;
            const progress = Math.max(0, Math.min(1, base + gs.dx / MAX_X));
            const nextVal = progress >= 0.5;
            if (nextVal !== current) {
              commitToggle(nextVal);
            } else {
              animateToState(current, false);
            }
            return;
          }

          // Guard against accidental toggle during a vertical scroll swipe
          if (Math.abs(gs.dy) > 12) {
            animateToState(current, false);
            return;
          }

          // Pure tap: ALWAYS toggle cleanly on the very first tap!
          commitToggle(!current);
        },
        onPanResponderTerminate: () => {
          draggingRef.current = false;
          Animated.spring(pressScale, {
            toValue: 1,
            stiffness: 340,
            damping: 18,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start();
          animateToState(checkedRef.current, false);
        },
      }),
    [anim, animateToState, commitToggle, pressScale, stretchX, stretchY]
  );

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [THUMB_PAD, THUMB_PAD + MAX_X],
  });

  const onGlyphOpacity = anim.interpolate({
    inputRange: [0.3, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const offGlyphOpacity = anim.interpolate({
    inputRange: [0, 0.7],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const trackShadowStyle =
    Platform.OS === 'web'
      ? {
          boxShadow: checked
            ? `0px 4px 16px ${withAlpha(onStart, 0.50)}, inset 0px 1px 0px rgba(255,255,255,0.40)`
            : 'inset 0px 1px 3px rgba(0,0,0,0.18)',
        }
      : {
          shadowColor: checked ? onStart : '#000000',
          shadowOpacity: checked ? 0.52 : isLight ? 0.08 : 0.28,
          shadowRadius: checked ? 12 : 4,
          shadowOffset: { width: 0, height: checked ? 3 : 1 },
          elevation: checked ? 6 : 1,
        };

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel || 'Toggle'}
      accessibilityState={{ checked, disabled }}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'activate') {
          commitToggle(!checkedRef.current);
        }
      }}
      accessibilityActions={[{ name: 'activate' }]}
      {...panResponder.panHandlers}
      style={[styles.hitBox, disabled && styles.disabled]}
    >
      <Animated.View
        style={[
          styles.track,
          trackShadowStyle,
          {
            borderColor: checked
              ? 'rgba(255,255,255,0.34)'
              : isLight
                ? 'rgba(0,0,0,0.10)'
                : 'rgba(255,255,255,0.18)',
            transform: [{ scale: pressScale }],
          },
        ]}
      >
        {/* Frosted recessed OFF glass track */}
        <View pointerEvents="none" style={styles.trackClip}>
          <LinearGradient
            colors={[offStart, offEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </View>

        {/* Active luminous Liquid Glass gradient fill */}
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
            colors={['rgba(255,255,255,0.42)', 'transparent']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.5, y: 0.85 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        {/* Subtle inner ON / OFF label micro-marks */}
        <Animated.View
          pointerEvents="none"
          style={[styles.glyphLeft, { opacity: onGlyphOpacity }]}
        >
          <Text style={styles.onGlyphText}>ON</Text>
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[styles.glyphRight, { opacity: offGlyphOpacity }]}
        >
          <View
            style={[
              styles.offRing,
              {
                borderColor: isLight
                  ? 'rgba(60,60,67,0.44)'
                  : 'rgba(235,235,245,0.44)',
              },
            ]}
          />
        </Animated.View>

        {/* Diagonal optical glint sweep */}
        <View pointerEvents="none" style={styles.trackClip}>
          <Animated.View
            style={[
              styles.glintBar,
              {
                opacity: glintOpacity,
                transform: [{ translateX: glintX }, { rotate: '20deg' }],
              },
            ]}
          />
        </View>

        {/* Top optical specular lip */}
        <LinearGradient
          pointerEvents="none"
          colors={[
            'transparent',
            isLight ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.52)',
            'transparent',
          ]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.topLip}
        />

        {/* Glossy liquid-droplet crystal glass thumb */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              transform: [
                { translateX },
                { scaleX: stretchX },
                { scaleY: stretchY },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['#FFFFFF', '#F7FAFF', '#E4ECFC']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.thumbGloss}
          />
          {/* Subtle jewel LED center dot reflecting active state */}
          <Animated.View
            style={[
              styles.thumbCore,
              {
                backgroundColor: onStart,
                opacity: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.16, 0.85],
                }),
                transform: [
                  {
                    scale: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.6, 1],
                    }),
                  },
                ],
              },
            ]}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  hitBox: {
    paddingHorizontal: 4,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 12,
  },
  disabled: {
    opacity: 0.42,
  },
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    justifyContent: 'center',
    overflow: 'visible',
  },
  trackClip: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    overflow: 'hidden',
  },
  topLip: {
    position: 'absolute',
    top: 0.5,
    left: 11,
    right: 11,
    height: 1.4,
  },
  glyphLeft: {
    position: 'absolute',
    left: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onGlyphText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.4,
    color: 'rgba(255,255,255,0.92)',
  },
  glyphRight: {
    position: 'absolute',
    right: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offRing: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.8,
  },
  glintBar: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 18,
    backgroundColor: 'rgba(255,255,255,0.46)',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.98)',
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  thumbGloss: {
    position: 'absolute',
    top: 1.5,
    left: 4,
    right: 4,
    height: 11,
    borderRadius: 6,
  },
  thumbCore: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
