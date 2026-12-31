import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const INTENSITY_CONFIG = {
  subtle: {
    defaultRadius: 20,
    blurIntensity: 34,
    darkFill: 'rgba(30, 30, 34, 0.44)',
    lightFill: 'rgba(255, 255, 255, 0.62)',
    sheenTop: 0.11,
    sheenBottom: 0.02,
    lightSheenTop: 0.72,
    rimTop: 0.24,
    lightRimTop: 0.96,
    shadowOpacityDark: 0.18,
    shadowOpacityLight: 0.05,
    shadowRadius: 12,
    shadowHeight: 4,
    elevation: 2,
  },
  regular: {
    defaultRadius: 26,
    blurIntensity: 52,
    darkFill: 'rgba(28, 28, 32, 0.54)',
    lightFill: 'rgba(255, 255, 255, 0.74)',
    sheenTop: 0.16,
    sheenBottom: 0.03,
    lightSheenTop: 0.86,
    rimTop: 0.34,
    lightRimTop: 1.0,
    shadowOpacityDark: 0.28,
    shadowOpacityLight: 0.08,
    shadowRadius: 18,
    shadowHeight: 8,
    elevation: 5,
  },
  elevated: {
    defaultRadius: 30,
    blurIntensity: 68,
    darkFill: 'rgba(32, 32, 38, 0.66)',
    lightFill: 'rgba(255, 255, 255, 0.84)',
    sheenTop: 0.22,
    sheenBottom: 0.05,
    lightSheenTop: 0.95,
    rimTop: 0.44,
    lightRimTop: 1.0,
    shadowOpacityDark: 0.40,
    shadowOpacityLight: 0.13,
    shadowRadius: 26,
    shadowHeight: 12,
    elevation: 9,
  },
  pill: {
    defaultRadius: 999,
    blurIntensity: 56,
    darkFill: 'rgba(30, 30, 34, 0.58)',
    lightFill: 'rgba(255, 255, 255, 0.80)',
    sheenTop: 0.20,
    sheenBottom: 0.04,
    lightSheenTop: 0.92,
    rimTop: 0.42,
    lightRimTop: 1.0,
    shadowOpacityDark: 0.28,
    shadowOpacityLight: 0.09,
    shadowRadius: 16,
    shadowHeight: 6,
    elevation: 6,
  },
};

function parseRgb(color) {
  if (typeof color !== 'string') return null;
  const trimmed = color.trim();

  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      return {
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16),
      };
    }
    if (hex.length === 6 || hex.length === 8) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
      };
    }
  }

  const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
    };
  }

  return null;
}

export function withAlpha(color, alpha, fallback = `rgba(255,255,255,${alpha})`) {
  const rgb = parseRgb(color);
  if (!rgb || Number.isNaN(rgb.r) || Number.isNaN(rgb.g) || Number.isNaN(rgb.b)) {
    return fallback;
  }
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${a.toFixed(3)})`;
}

export function isLightSurface(color) {
  const rgb = parseRgb(color);
  if (!rgb) return false;
  return (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000 > 160;
}

function resolveTint(tint, config) {
  if (tint === 'oled') {
    return {
      mode: 'oled',
      isLight: false,
      baseBg: 'rgba(18, 18, 22, 0.56)',
      solidFallback: 'rgba(20, 20, 24, 0.78)',
      gradStart: 'rgba(255,255,255,0.09)',
      gradMid: 'rgba(255,255,255,0.02)',
      gradEnd: 'rgba(0,0,0,0.22)',
      defaultBorder: 'rgba(255,255,255,0.10)',
      rimTopPeak: 'rgba(255,255,255,0.26)',
      rimBottomPeak: 'rgba(255,255,255,0.08)',
    };
  }

  if (tint === 'light') {
    return {
      mode: 'light',
      isLight: true,
      baseBg: config.lightFill,
      solidFallback: 'rgba(255, 255, 255, 0.84)',
      gradStart: `rgba(255,255,255,${config.lightSheenTop})`,
      gradMid: 'rgba(255,255,255,0.46)',
      gradEnd: 'rgba(242,242,247,0.24)',
      defaultBorder: 'rgba(255,255,255,0.72)',
      rimTopPeak: `rgba(255,255,255,${config.lightRimTop})`,
      rimBottomPeak: 'rgba(255,255,255,0.64)',
    };
  }

  if (tint === 'dark' || !tint) {
    return {
      mode: 'dark',
      isLight: false,
      baseBg: config.darkFill,
      solidFallback: 'rgba(34, 34, 40, 0.68)',
      gradStart: `rgba(255,255,255,${config.sheenTop})`,
      gradMid: 'rgba(255,255,255,0.03)',
      gradEnd: `rgba(0,0,0,${config.sheenBottom})`,
      defaultBorder: 'rgba(255,255,255,0.11)',
      rimTopPeak: `rgba(255,255,255,${config.rimTop})`,
      rimBottomPeak: 'rgba(255,255,255,0.10)',
    };
  }

  const light = isLightSurface(tint);
  if (light) {
    return {
      mode: 'custom-light',
      isLight: true,
      baseBg: withAlpha(tint, 0.72, config.lightFill),
      solidFallback: withAlpha(tint, 0.84, 'rgba(255,255,255,0.84)'),
      gradStart: `rgba(255,255,255,${config.lightSheenTop})`,
      gradMid: 'rgba(255,255,255,0.42)',
      gradEnd: 'rgba(242,242,247,0.20)',
      defaultBorder: 'rgba(0,0,0,0.06)',
      rimTopPeak: `rgba(255,255,255,${config.lightRimTop})`,
      rimBottomPeak: 'rgba(255,255,255,0.66)',
    };
  }

  return {
    mode: 'custom-dark',
    isLight: false,
    baseBg: withAlpha(tint, 0.56, config.darkFill),
    solidFallback: withAlpha(tint, 0.68, 'rgba(34,34,40,0.68)'),
    gradStart: `rgba(255,255,255,${config.sheenTop})`,
    gradMid: 'rgba(255,255,255,0.03)',
    gradEnd: `rgba(0,0,0,${config.sheenBottom})`,
    defaultBorder: 'rgba(255,255,255,0.11)',
    rimTopPeak: `rgba(255,255,255,${config.rimTop})`,
    rimBottomPeak: 'rgba(255,255,255,0.10)',
  };
}

/**
 * Atmospheric breathing aurora backdrop for Apple iOS 26 Liquid Glass depth.
 * Makes translucent glass surfaces genuinely refract luminous light on iOS, Android, and Web.
 */
export const LiquidBackdrop = React.memo(function LiquidBackdrop({
  theme,
  secondaryColor,
  intensity = 1,
}) {
  const isDark = theme ? theme.isDark !== false : true;
  const accent = theme?.accent || '#0A84FF';
  const accentEnd = theme?.accentGradEnd || '#64D2FF';
  const warm = secondaryColor || theme?.secondary || '#5E5CE6';

  const drift1 = useRef(new Animated.Value(0)).current;
  const drift2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // On Android, keep the atmospheric aurora orbs GPU-static so scrolling and tab
    // transitions stay locked at 60fps with zero background CPU/battery drain.
    if (Platform.OS === 'android') return undefined;
    const loop1 = Animated.loop(
      Animated.sequence([
        Animated.timing(drift1, {
          toValue: 1,
          duration: 9000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(drift1, {
          toValue: 0,
          duration: 9000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    const loop2 = Animated.loop(
      Animated.sequence([
        Animated.timing(drift2, {
          toValue: 1,
          duration: 12000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(drift2, {
          toValue: 0,
          duration: 12000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop1.start();
    loop2.start();
    return () => {
      loop1.stop();
      loop2.stop();
    };
  }, [drift1, drift2]);

  const orb1X = drift1.interpolate({ inputRange: [0, 1], outputRange: [-18, 22] });
  const orb1Y = drift1.interpolate({ inputRange: [0, 1], outputRange: [-10, 26] });
  const orb1Scale = drift1.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });

  const orb2X = drift2.interpolate({ inputRange: [0, 1], outputRange: [20, -24] });
  const orb2Y = drift2.interpolate({ inputRange: [0, 1], outputRange: [12, -22] });
  const orb2Scale = drift2.interpolate({ inputRange: [0, 1], outputRange: [1.06, 0.94] });

  const alphaPrimary = (isDark ? 0.32 : 0.16) * intensity;
  const alphaSecondary = (isDark ? 0.24 : 0.12) * intensity;
  const alphaThird = (isDark ? 0.18 : 0.10) * intensity;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdropClip]}>
      <Animated.View
        style={[
          styles.orbTopRight,
          { transform: [{ translateX: orb1X }, { translateY: orb1Y }, { scale: orb1Scale }] },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="lgOrb1" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={accent} stopOpacity={alphaPrimary} />
              <Stop offset="55%" stopColor={accentEnd} stopOpacity={alphaPrimary * 0.38} />
              <Stop offset="100%" stopColor={accent} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="200" height="200" fill="url(#lgOrb1)" />
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          styles.orbMidLeft,
          { transform: [{ translateX: orb2X }, { translateY: orb2Y }, { scale: orb2Scale }] },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="lgOrb2" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={accentEnd} stopOpacity={alphaSecondary} />
              <Stop offset="60%" stopColor={accent} stopOpacity={alphaSecondary * 0.28} />
              <Stop offset="100%" stopColor={accentEnd} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="200" height="200" fill="url(#lgOrb2)" />
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          styles.orbBottom,
          { transform: [{ translateX: orb1X }, { scale: orb2Scale }] },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="lgOrb3" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={warm} stopOpacity={alphaThird} />
              <Stop offset="100%" stopColor={warm} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="200" height="200" fill="url(#lgOrb3)" />
        </Svg>
      </Animated.View>
    </View>
  );
});

/**
 * Authentic Apple iOS 26 Liquid Glass surface.
 * Continuous squircle curvature, translucent frosted fill, delicate refractive sheen,
 * optical specular top & bottom lips, chromatic caustic wash, and optional native hardware blur.
 */
export function LiquidGlass({
  children,
  style,
  contentStyle,
  tint = 'dark',
  intensity = 'regular',
  radius,
  accentColor,
  borderColor,
  specular = true,
  useBlur = false,
  blurTarget,
  blurIntensity,
  testID,
  ...props
}) {
  const config = INTENSITY_CONFIG[intensity] || INTENSITY_CONFIG.regular;
  const resolvedRadius = typeof radius === 'number' ? radius : config.defaultRadius;
  const surface = resolveTint(tint, config);
  const resolvedBorderColor = borderColor || surface.defaultBorder;
  const enableNativeBlur =
    (useBlur || Boolean(blurTarget)) &&
    (Platform.OS === 'ios' || Boolean(blurTarget));

  const specularInset =
    resolvedRadius >= 100
      ? 20
      : Math.min(26, Math.max(14, Math.round(resolvedRadius * 0.65)));

  const shadowOpacity =
    surface.mode === 'oled'
      ? 0.20
      : surface.isLight
        ? config.shadowOpacityLight
        : config.shadowOpacityDark;

  const containerShadowStyle =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(28px) saturate(190%)',
          WebkitBackdropFilter: 'blur(28px) saturate(190%)',
          boxShadow: `0px ${config.shadowHeight}px ${config.shadowRadius}px rgba(0,0,0,${shadowOpacity}), inset 0px 1px 0px rgba(255,255,255,${surface.isLight ? 0.9 : 0.22})`,
        }
      : {
          shadowColor: '#000000',
          shadowOpacity,
          shadowRadius: config.shadowRadius,
          shadowOffset: { width: 0, height: config.shadowHeight },
          elevation: config.elevation,
        };

  return (
    <View
      testID={testID}
      style={[
        styles.outer,
        containerShadowStyle,
        {
          borderRadius: resolvedRadius,
          borderColor: resolvedBorderColor,
          borderTopColor: surface.isLight
            ? 'rgba(255,255,255,1)'
            : surface.rimTopPeak,
          backgroundColor: enableNativeBlur ? 'transparent' : surface.solidFallback,
        },
        style,
      ]}
      {...props}
    >
      {enableNativeBlur && (
        <BlurView
          tint={surface.isLight ? 'systemMaterialLight' : 'systemMaterialDark'}
          intensity={typeof blurIntensity === 'number' ? blurIntensity : config.blurIntensity}
          blurReductionFactor={4.5}
          blurTarget={blurTarget}
          blurMethod={blurTarget ? 'dimezisBlurViewSdk31Plus' : undefined}
          style={[StyleSheet.absoluteFill, { borderRadius: resolvedRadius }]}
        />
      )}

      {/* Multi-stop refractive frosted glass body sheen */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          surface.gradStart,
          enableNativeBlur ? surface.baseBg : surface.gradMid,
          surface.gradEnd,
        ]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.06, y: 0 }}
        end={{ x: 0.94, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: resolvedRadius }]}
      />

      {/* Subtle top optical gloss reflection */}
      <LinearGradient
        pointerEvents="none"
        colors={
          surface.isLight
            ? ['rgba(255,255,255,0.62)', 'rgba(255,255,255,0.0)']
            : ['rgba(255,255,255,0.09)', 'rgba(255,255,255,0.0)']
        }
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.topGlossBand, { borderRadius: resolvedRadius }]}
      />

      {/* Subtle chromatic caustic accent wash */}
      {Boolean(accentColor) && (
        <LinearGradient
          pointerEvents="none"
          colors={[
            withAlpha(accentColor, surface.isLight ? 0.07 : 0.13),
            'transparent',
            withAlpha(accentColor, surface.isLight ? 0.02 : 0.04),
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: resolvedRadius }]}
        />
      )}

      {/* Specular top-lip reflection */}
      {specular && (
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', surface.rimTopPeak, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[
            styles.specularTop,
            { left: specularInset, right: specularInset },
          ]}
        />
      )}

      {/* Specular bottom bounce lip */}
      {specular && (
        <LinearGradient
          pointerEvents="none"
          colors={[
            'transparent',
            accentColor
              ? withAlpha(accentColor, surface.isLight ? 0.20 : 0.24)
              : surface.rimBottomPeak,
            'transparent',
          ]}
          start={{ x: 0.05, y: 0.5 }}
          end={{ x: 0.95, y: 0.5 }}
          style={[
            styles.specularBottom,
            { left: specularInset + 4, right: specularInset + 4 },
          ]}
        />
      )}

      {contentStyle ? <View style={contentStyle}>{children}</View> : children}
    </View>
  );
}

/**
 * Tactile Apple-style spring press wrapper (native driver, 60 FPS).
 */
export function GlassPress({
  children,
  onPress,
  onLongPress,
  delayLongPress,
  disabled = false,
  activeScale = 0.94,
  containerStyle,
  style,
  hitSlop,
  accessibilityRole = 'button',
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  testID,
}) {
  const scaleX = useRef(new Animated.Value(1)).current;
  const scaleY = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const animatePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleX, {
        toValue: activeScale * 1.015,
        stiffness: 420,
        damping: 22,
        mass: 0.65,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(scaleY, {
        toValue: activeScale * 0.985,
        stiffness: 420,
        damping: 22,
        mass: 0.65,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(opacity, {
        toValue: 0.92,
        duration: 90,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  };

  const animatePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleX, {
        toValue: 1,
        stiffness: 360,
        damping: 13,
        mass: 0.62,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(scaleY, {
        toValue: 1,
        stiffness: 360,
        damping: 13,
        mass: 0.62,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 140,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={delayLongPress}
      disabled={disabled}
      hitSlop={hitSlop}
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      onPressIn={animatePressIn}
      onPressOut={animatePressOut}
      style={[containerStyle, { opacity: disabled ? 0.45 : 1 }]}
    >
      <Animated.View style={[style, { transform: [{ scaleX }, { scaleY }], opacity }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Authentic iOS 26 circular Liquid Glass lens button with dual specular rims,
 * refractive frosted sheen, luminous active/danger halo, and spring bounce.
 */
export function GlassIconButton({
  icon,
  onPress,
  accessibilityLabel,
  theme,
  color,
  size = 19,
  active = false,
  danger = false,
  disabled = false,
  diameter = 42,
  blurTarget,
  testID,
  style,
}) {
  const isDark = theme ? theme.isDark !== false : true;
  const accent = theme?.accent || '#0A84FF';
  const accentEnd = theme?.accentGradEnd || '#64D2FF';
  const dangerColor = theme?.danger || '#FF453A';
  const useBlur = Platform.OS === 'ios' || Boolean(blurTarget);
  const isFilled = active || danger;
  const fillStart = danger ? '#FF6961' : accent;
  const fillEnd = danger ? dangerColor : accentEnd;

  const iconColor =
    isFilled ? (theme?.textOnAccent || '#FFFFFF') : color ?? accent;

  const shadowStyle =
    isFilled && Platform.OS !== 'web'
      ? {
          shadowColor: danger ? dangerColor : accent,
          shadowOpacity: 0.46,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }
      : Platform.OS !== 'web'
        ? {
            shadowColor: '#000000',
            shadowOpacity: isDark ? 0.34 : 0.10,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
            elevation: 2,
          }
        : {
            boxShadow: isFilled
              ? `0px 4px 14px ${withAlpha(danger ? dangerColor : accent, 0.45)}, inset 0px 1px 0px rgba(255,255,255,0.55)`
              : isDark
                ? '0px 4px 12px rgba(0,0,0,0.34), inset 0px 1px 0px rgba(255,255,255,0.30)'
                : '0px 3px 10px rgba(0,0,0,0.08), inset 0px 1px 0px rgba(255,255,255,1)',
          };

  return (
    <GlassPress
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      activeScale={0.86}
      style={[
        styles.iconBtn,
        shadowStyle,
        Platform.OS === 'web'
          ? {
              backdropFilter: 'blur(22px) saturate(190%)',
              WebkitBackdropFilter: 'blur(22px) saturate(190%)',
            }
          : null,
        {
          width: diameter,
          height: diameter,
          borderRadius: diameter / 2,
          borderWidth: 1,
          borderColor: isFilled
            ? 'rgba(255, 255, 255, 0.34)'
            : isDark
              ? 'rgba(255, 255, 255, 0.18)'
              : 'rgba(255, 255, 255, 0.90)',
          borderTopColor: isFilled
            ? 'rgba(255, 255, 255, 0.62)'
            : isDark
              ? 'rgba(255, 255, 255, 0.44)'
              : '#FFFFFF',
        },
        style,
      ]}
    >
      {useBlur && !isFilled && (
        <BlurView
          tint={isDark ? 'systemMaterialDark' : 'systemMaterialLight'}
          intensity={62}
          blurReductionFactor={4.2}
          blurTarget={blurTarget}
          blurMethod={blurTarget ? 'dimezisBlurViewSdk31Plus' : undefined}
          style={[StyleSheet.absoluteFill, { borderRadius: diameter / 2 }]}
        />
      )}
      <View style={[styles.iconBtnInner, { borderRadius: diameter / 2, overflow: 'hidden' }]}>
        {isFilled ? (
          <LinearGradient
            pointerEvents="none"
            colors={[fillStart, fillEnd]}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <LinearGradient
            pointerEvents="none"
            colors={
              isDark
                ? ['rgba(255,255,255,0.16)', 'rgba(42,42,52,0.72)', 'rgba(22,22,28,0.82)']
                : ['rgba(255,255,255,0.96)', 'rgba(245,246,252,0.82)', 'rgba(232,235,245,0.86)']
            }
            locations={[0, 0.5, 1]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}
        {/* Top curved specular dome */}
        <LinearGradient
          pointerEvents="none"
          colors={[
            isFilled ? 'rgba(255,255,255,0.44)' : isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.98)',
            'transparent',
          ]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.6 }}
          style={StyleSheet.absoluteFill}
        />
        <Ionicons name={icon} size={size} color={iconColor} />
      </View>
    </GlassPress>
  );
}

/**
 * Flagship Apple iOS 26 Capsule Liquid Glass Button.
 * - Multi-stop refractive glass body (Primary, Secondary/Glass, Danger, Ghost)
 * - Specular top highlight beam + subtle bottom rim reflection
 * - Animated diagonal optical glint sweep on every press
 * - Native `loading` spinner support + liquid spring overshoot bounce
 */
export function GlassButton({
  label,
  icon,
  trailingIcon,
  onPress,
  theme,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  testID,
  accessibilityLabel,
}) {
  const isDark = theme ? theme.isDark !== false : true;
  const accent = theme?.accent || '#0A84FF';
  const accentEnd = theme?.accentGradEnd || '#5AC8FA';
  const danger = theme?.danger || '#FF453A';
  const onAccent = theme?.textOnAccent || '#FFFFFF';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');

  const glintX = useRef(new Animated.Value(-80)).current;
  const glintOpacity = useRef(new Animated.Value(0)).current;

  const fireGlint = () => {
    glintX.setValue(-90);
    glintOpacity.setValue(0.85);
    Animated.parallel([
      Animated.timing(glintX, {
        toValue: 340,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.delay(160),
        Animated.timing(glintOpacity, {
          toValue: 0,
          duration: 340,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start();
  };

  const height = size === 'sm' ? 38 : size === 'lg' ? 56 : 48;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 16 : 14.5;
  const iconSize = size === 'sm' ? 15 : size === 'lg' ? 20 : 17;

  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const isGhost = variant === 'ghost';

  const fgColor = isPrimary
    ? onAccent
    : isDanger
      ? danger
      : isGhost
        ? accent
        : textColor;

  const gradientColors = isPrimary
    ? [accent, accentEnd]
    : isDanger
      ? [withAlpha(danger, isDark ? 0.30 : 0.20), withAlpha(danger, isDark ? 0.16 : 0.10)]
      : isDark
        ? ['rgba(255,255,255,0.18)', 'rgba(42,42,54,0.68)', 'rgba(26,26,34,0.78)']
        : ['rgba(255,255,255,0.96)', 'rgba(244,246,252,0.86)', 'rgba(232,236,246,0.90)'];

  const handlePress = (e) => {
    if (disabled || loading) return;
    if (!isGhost) fireGlint();
    onPress?.(e);
  };

  return (
    <GlassPress
      onPress={handlePress}
      disabled={disabled || loading}
      activeScale={0.94}
      testID={testID}
      accessibilityLabel={accessibilityLabel || label}
      containerStyle={fullWidth ? { width: '100%' } : undefined}
      style={[
        styles.glassBtn,
        {
          height,
          borderRadius: 999,
          paddingHorizontal: size === 'sm' ? 16 : size === 'lg' ? 26 : 22,
          overflow: 'hidden',
          backgroundColor: isGhost ? 'transparent' : 'transparent',
          borderWidth: isGhost ? 0 : 1,
          borderColor: isGhost
            ? 'transparent'
            : isPrimary
              ? 'rgba(255,255,255,0.34)'
              : isDanger
                ? withAlpha(danger, 0.44)
                : isDark
                  ? 'rgba(255,255,255,0.20)'
                  : 'rgba(255,255,255,0.92)',
          borderTopColor: isGhost
            ? 'transparent'
            : isPrimary
              ? 'rgba(255,255,255,0.68)'
              : isDanger
                ? withAlpha('#FFFFFF', 0.36)
                : isDark
                  ? 'rgba(255,255,255,0.46)'
                  : '#FFFFFF',
        },
        !isGhost && Platform.OS !== 'web'
          ? {
              shadowColor: isPrimary ? accent : isDanger ? danger : '#000000',
              shadowOpacity: isPrimary ? 0.46 : isDanger ? 0.28 : isDark ? 0.30 : 0.08,
              shadowRadius: isPrimary ? 16 : 8,
              shadowOffset: { width: 0, height: isPrimary ? 6 : 3 },
              elevation: isPrimary ? 8 : isDark ? 3 : 2,
            }
          : null,
        !isGhost && Platform.OS === 'web'
          ? {
              backdropFilter: 'blur(24px) saturate(190%)',
              WebkitBackdropFilter: 'blur(24px) saturate(190%)',
              boxShadow: isPrimary
                ? `0px 8px 22px ${withAlpha(accent, 0.44)}, inset 0px 1px 0px rgba(255,255,255,0.58)`
                : isDark
                  ? '0px 6px 18px rgba(0,0,0,0.34), inset 0px 1px 0px rgba(255,255,255,0.30)'
                  : '0px 4px 14px rgba(0,0,0,0.08), inset 0px 1px 0px rgba(255,255,255,1)',
            }
          : null,
        style,
      ]}
    >
      {!isGhost && (
        <>
          <LinearGradient
            pointerEvents="none"
            colors={gradientColors}
            start={{ x: 0.05, y: 0 }}
            end={{ x: 0.95, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Subtle accent refraction tint inside glass/secondary buttons */}
          {!isPrimary && !isDanger && (
            <LinearGradient
              pointerEvents="none"
              colors={[withAlpha(accent, isDark ? 0.16 : 0.08), 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          )}
          {/* Top curved crystal dome sheen */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              isPrimary
                ? 'rgba(255,255,255,0.42)'
                : isDark
                  ? 'rgba(255,255,255,0.20)'
                  : 'rgba(255,255,255,0.92)',
              'transparent',
            ]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.58 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Razor specular top highlight beam */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              'transparent',
              isPrimary ? 'rgba(255,255,255,0.85)' : isDark ? 'rgba(255,255,255,0.55)' : '#FFFFFF',
              'transparent',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{
              position: 'absolute',
              top: 0.5,
              left: 20,
              right: 20,
              height: 1.5,
            }}
          />
          {/* Diagonal optical glint sweep on tap */}
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -24,
              bottom: -24,
              width: 52,
              opacity: glintOpacity,
              transform: [{ translateX: glintX }, { rotate: '22deg' }],
            }}
          >
            <LinearGradient
              colors={['transparent', 'rgba(255,255,255,0.46)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </>
      )}
      <View style={styles.glassBtnRow}>
        {loading ? (
          <ActivityIndicator size="small" color={fgColor} />
        ) : icon ? (
          <Ionicons name={icon} size={iconSize} color={fgColor} />
        ) : null}
        {label ? (
          <Text
            style={[
              styles.glassBtnLabel,
              {
                color: fgColor,
                fontSize,
                fontFamily: 'Ubuntu_700Bold',
                letterSpacing: -0.1,
              },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        ) : null}
        {!loading && trailingIcon ? (
          <Ionicons name={trailingIcon} size={iconSize} color={fgColor} />
        ) : null}
      </View>
    </GlassPress>
  );
}

/**
 * Signature iOS 26 animated sliding & scrubbable Liquid Glass Segmented Control.
 * Mirrors the floating Apple Liquid Glass Tab Bar physics:
 * - Real-time finger drag / scrub (`PanResponder`) across options
 * - Mercury droplet stretch-squish (`scaleX` / `scaleY`) + track press cushion
 * - Optical refractive glint sweep + glowing top specular lip
 * - Rubber-band edge resistance + hover scale pop on active/scrubbed label
 */
export function GlassSegmentedControl({
  options = [],
  value,
  onChange,
  theme,
  style,
  height = 42,
  accentTint = false,
  testIDPrefix,
}) {
  const isDark = theme ? theme.isDark !== false : true;
  const accent = theme?.accent || '#0A84FF';
  const textColor = accentTint
    ? '#FFFFFF'
    : theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const mutedColor =
    theme?.textMuted || (isDark ? 'rgba(235,235,245,0.62)' : 'rgba(60,60,67,0.64)');
  const trackBg =
    theme?.glassTrack ||
    (isDark ? 'rgba(118, 118, 128, 0.24)' : 'rgba(118, 118, 128, 0.13)');

  const trackRef = useRef(null);
  const trackLeftRef = useRef(0);
  const [trackW, setTrackW] = useState(0);
  const [scrubIdx, setScrubIdx] = useState(null);
  const [pressing, setPressing] = useState(false);

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => (o.key ?? o.id ?? o.value) === value)
  );
  const count = Math.max(1, options.length);
  const segW = trackW > 6 ? (trackW - 6) / count : 0;

  const translateX = useRef(new Animated.Value(0)).current;
  const thumbScaleX = useRef(new Animated.Value(1)).current;
  const thumbScaleY = useRef(new Animated.Value(1)).current;
  const trackScale = useRef(new Animated.Value(1)).current;
  const lensGlow = useRef(new Animated.Value(0)).current;
  const glintX = useRef(new Animated.Value(-80)).current;
  const glintOpacity = useRef(new Animated.Value(0)).current;
  const prevIdxRef = useRef(-1);

  const segWRef = useRef(segW);
  const countRef = useRef(count);
  const optionsRef = useRef(options);
  const activeIdxRef = useRef(activeIndex);
  const onChangeRef = useRef(onChange);
  segWRef.current = segW;
  countRef.current = count;
  optionsRef.current = options;
  activeIdxRef.current = activeIndex;
  onChangeRef.current = onChange;

  const labelScales = useRef(options.map((_, i) => new Animated.Value(i === activeIndex ? 1.04 : 1)));
  if (labelScales.current.length !== options.length) {
    labelScales.current = options.map((_, i) => new Animated.Value(i === activeIndex ? 1.04 : 1));
  }

  const triggerGlint = useCallback(
    (w) => {
      const width = w || segWRef.current || 64;
      glintX.setValue(-width * 0.85);
      glintOpacity.setValue(0.88);
      Animated.parallel([
        Animated.timing(glintX, {
          toValue: width * 1.2,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.delay(110),
          Animated.timing(glintOpacity, {
            toValue: 0,
            duration: 240,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]).start();
    },
    [glintX, glintOpacity]
  );

  const animateCushion = useCallback(
    (active) => {
      Animated.spring(trackScale, {
        toValue: active ? 1.02 : 1,
        stiffness: 360,
        damping: 20,
        mass: 0.68,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
      Animated.timing(lensGlow, {
        toValue: active ? 1 : 0,
        duration: active ? 100 : 220,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    },
    [trackScale, lensGlow]
  );

  const animateThumbTo = useCallback(
    (targetIdx, dist, fromScrub) => {
      const sw = segWRef.current;
      if (sw <= 0) return;
      const stretch = Math.min(1.26, 1.09 + Math.max(0, dist - 1) * 0.055);
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: targetIdx * sw,
          stiffness: fromScrub ? 360 : 300,
          damping: fromScrub ? 24 : 21,
          mass: 0.78,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.timing(thumbScaleX, {
            toValue: fromScrub ? 1.15 : stretch,
            duration: 85,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(thumbScaleX, {
            toValue: 1,
            stiffness: 255,
            damping: 13,
            mass: 0.72,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.sequence([
          Animated.timing(thumbScaleY, {
            toValue: fromScrub ? 1.12 : 1.09,
            duration: 85,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(thumbScaleY, {
            toValue: 1,
            stiffness: 265,
            damping: 14,
            mass: 0.72,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]).start();
      triggerGlint(sw);
    },
    [translateX, thumbScaleX, thumbScaleY, triggerGlint]
  );

  useEffect(() => {
    if (segW <= 0) return;
    const prev = prevIdxRef.current;
    prevIdxRef.current = activeIndex;
    const dist = prev === -1 ? 0 : Math.abs(activeIndex - prev);
    if (prev === -1) {
      translateX.setValue(activeIndex * segW);
    } else {
      animateThumbTo(activeIndex, Math.max(1, dist), false);
    }
    labelScales.current.forEach((anim, i) => {
      if (i === activeIndex) {
        if (prev !== -1) anim.setValue(0.86);
        Animated.spring(anim, {
          toValue: 1.04,
          stiffness: 380,
          damping: 13,
          mass: 0.65,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      } else {
        Animated.spring(anim, {
          toValue: 1,
          stiffness: 300,
          damping: 22,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      }
    });
  }, [activeIndex, segW, translateX, animateThumbTo]);

  useEffect(() => {
    if (scrubIdx === null) return;
    labelScales.current.forEach((anim, i) => {
      Animated.spring(anim, {
        toValue: i === scrubIdx ? 1.12 : 0.94,
        stiffness: 420,
        damping: 18,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    });
  }, [scrubIdx]);

  const measureTrackLeft = useCallback(() => {
    const node = trackRef.current?.getNode ? trackRef.current.getNode() : trackRef.current;
    node?.measureInWindow?.((x) => {
      if (Number.isFinite(x)) trackLeftRef.current = x;
    });
  }, []);

  const indexFromPageX = useCallback((pageX) => {
    const sw = segWRef.current;
    const cnt = countRef.current;
    if (sw <= 0) return { x: 0, idx: activeIdxRef.current };
    const localX = pageX - trackLeftRef.current - 3;
    const maxOffset = Math.max(0, (cnt - 1) * sw);
    let x = localX - sw / 2;
    if (x < 0) x *= 0.24;
    else if (x > maxOffset) x = maxOffset + (x - maxOffset) * 0.24;
    const idx = Math.max(0, Math.min(cnt - 1, Math.floor(localX / sw)));
    return { x, idx };
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 5 && Math.abs(gs.dx) > Math.abs(gs.dy),
        onPanResponderGrant: (e) => {
          measureTrackLeft();
          setPressing(true);
          animateCushion(true);
          Animated.parallel([
            Animated.spring(thumbScaleX, {
              toValue: 1.13,
              stiffness: 380,
              damping: 18,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.spring(thumbScaleY, {
              toValue: 1.15,
              stiffness: 380,
              damping: 18,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]).start();
          const { x, idx } = indexFromPageX(e.nativeEvent.pageX);
          translateX.setValue(x);
          setScrubIdx(idx);
        },
        onPanResponderMove: (e) => {
          const { x, idx } = indexFromPageX(e.nativeEvent.pageX);
          translateX.setValue(x);
          setScrubIdx(idx);
        },
        onPanResponderRelease: (e) => {
          const { idx } = indexFromPageX(e.nativeEvent.pageX);
          setPressing(false);
          setScrubIdx(null);
          animateCushion(false);
          const prev = activeIdxRef.current;
          animateThumbTo(idx, Math.max(1, Math.abs(idx - prev)), true);
          const opt = optionsRef.current[idx];
          if (opt && idx !== prev) {
            const key = opt.key ?? opt.id ?? opt.value;
            onChangeRef.current?.(key);
          }
        },
        onPanResponderTerminate: () => {
          setPressing(false);
          setScrubIdx(null);
          animateCushion(false);
          animateThumbTo(activeIdxRef.current, 1, true);
        },
      }),
    [animateCushion, animateThumbTo, indexFromPageX, measureTrackLeft, thumbScaleX, thumbScaleY, translateX]
  );

  const onLayout = (e) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - trackW) > 1) {
      setTrackW(w);
      const nextSegW = (w - 6) / count;
      translateX.setValue(activeIndex * nextSegW);
    }
    measureTrackLeft();
  };

  const displayedIdx = scrubIdx !== null ? scrubIdx : activeIndex;

  return (
    <Animated.View
      ref={trackRef}
      onLayout={onLayout}
      accessibilityRole="tablist"
      {...panResponder.panHandlers}
      style={[
        styles.segTrack,
        {
          height,
          borderRadius: 999,
          backgroundColor: trackBg,
          borderColor: pressing
            ? isDark
              ? 'rgba(255,255,255,0.22)'
              : withAlpha(accent, 0.25)
            : isDark
              ? 'rgba(255,255,255,0.10)'
              : 'rgba(0,0,0,0.04)',
          borderTopColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.88)',
          transform: [{ scale: trackScale }],
        },
        style,
      ]}
    >
      {segW > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.segThumb,
            {
              width: segW,
              borderRadius: 999,
              backgroundColor: accentTint
                ? accent
                : isDark
                  ? 'rgba(255, 255, 255, 0.16)'
                  : '#FFFFFF',
              borderColor: accentTint
                ? 'rgba(255,255,255,0.32)'
                : isDark
                  ? 'rgba(255, 255, 255, 0.24)'
                  : 'rgba(0, 0, 0, 0.05)',
              borderTopColor: accentTint
                ? 'rgba(255,255,255,0.52)'
                : isDark
                  ? 'rgba(255, 255, 255, 0.46)'
                  : 'rgba(255, 255, 255, 1)',
              transform: [
                { translateX },
                { scaleX: thumbScaleX },
                { scaleY: thumbScaleY },
              ],
            },
          ]}
        >
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.18)'
                  : 'rgba(255,255,255,0.72)',
                opacity: lensGlow.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.35],
                }),
              },
            ]}
          />
          <Animated.View
            style={[
              styles.segGlint,
              {
                opacity: glintOpacity,
                transform: [{ translateX: glintX }, { rotate: '18deg' }],
              },
            ]}
          />
          <View
            style={[
              styles.segThumbLip,
              {
                backgroundColor: isDark || accentTint
                  ? 'rgba(255,255,255,0.36)'
                  : 'rgba(255,255,255,0.98)',
              },
            ]}
          />
        </Animated.View>
      )}
      {options.map((opt, i) => {
        const key = opt.key ?? opt.id ?? opt.value;
        const active = i === displayedIdx;
        const lScale = labelScales.current[i] || new Animated.Value(1);
        return (
          <TouchableOpacity
            key={String(key)}
            activeOpacity={0.78}
            testID={testIDPrefix ? `${testIDPrefix}-${key}` : undefined}
            accessibilityRole="tab"
            accessibilityState={{ selected: i === activeIndex }}
            onPressIn={() => {
              setPressing(true);
              animateCushion(true);
            }}
            onPressOut={() => {
              if (scrubIdx === null) {
                setPressing(false);
                animateCushion(false);
              }
            }}
            onPress={() => {
              if (i === activeIndex) triggerGlint(segW);
              onChange?.(key);
            }}
            style={styles.segOption}
          >
            <Animated.View style={[styles.segOptionInner, { transform: [{ scale: lScale }] }]}>
              {opt.icon ? (
                <Ionicons
                  name={opt.icon}
                  size={13.5}
                  color={active ? textColor : mutedColor}
                />
              ) : null}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
                style={[
                  styles.segLabel,
                  {
                    color: active ? textColor : mutedColor,
                    fontFamily: active ? 'Ubuntu_700Bold' : 'Ubuntu_500Medium',
                  },
                ]}
              >
                {opt.label}
              </Text>
            </Animated.View>
          </TouchableOpacity>
        );
      })}
    </Animated.View>
  );
}

/**
 * Scrollable Horizontal Liquid Glass Tab Strip for variable-width pills
 * (Presets, Categories, Sound pickers, Profile filters) with a single sliding
 * mercury-droplet pill lens + spring pop + glint sweep.
 */
export function GlassScrollTabStrip({
  options = [],
  value,
  onChange,
  theme,
  style,
  contentContainerStyle,
  accentColor,
}) {
  const isDark = theme ? theme.isDark !== false : true;
  const accent = accentColor || theme?.accent || '#0A84FF';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const mutedColor =
    theme?.textSecondary || (isDark ? 'rgba(235,235,245,0.68)' : '#4A4A52');

  const [layouts, setLayouts] = useState({});
  const lensX = useRef(new Animated.Value(0)).current;
  const lensW = useRef(new Animated.Value(0)).current;
  const lensScaleY = useRef(new Animated.Value(1)).current;
  const readyRef = useRef(false);

  const activeLayout = layouts[String(value)];

  useEffect(() => {
    if (!activeLayout) return;
    if (!readyRef.current) {
      readyRef.current = true;
      lensX.setValue(activeLayout.x);
      lensW.setValue(activeLayout.width);
      return;
    }
    Animated.parallel([
      Animated.spring(lensX, {
        toValue: activeLayout.x,
        stiffness: 300,
        damping: 22,
        mass: 0.8,
        useNativeDriver: false,
      }),
      Animated.spring(lensW, {
        toValue: activeLayout.width,
        stiffness: 300,
        damping: 22,
        mass: 0.8,
        useNativeDriver: false,
      }),
      Animated.sequence([
        Animated.timing(lensScaleY, {
          toValue: 1.1,
          duration: 85,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.spring(lensScaleY, {
          toValue: 1,
          stiffness: 260,
          damping: 14,
          useNativeDriver: false,
        }),
      ]),
    ]).start();
  }, [activeLayout, lensX, lensW, lensScaleY]);

  const handleItemLayout = (key, e) => {
    const { x, width } = e.nativeEvent.layout;
    setLayouts((prev) => {
      const existing = prev[key];
      if (existing && Math.abs(existing.x - x) < 1 && Math.abs(existing.width - width) < 1) {
        return prev;
      }
      return { ...prev, [key]: { x, width } };
    });
  };

  return (
    <View style={[styles.stripWrap, style]}>
      <View style={[styles.stripInner, contentContainerStyle]}>
        {Boolean(activeLayout) && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.stripLens,
              {
                left: lensX,
                width: lensW,
                backgroundColor: accent,
                borderColor: 'rgba(255,255,255,0.34)',
                borderTopColor: 'rgba(255,255,255,0.56)',
                transform: [{ scaleY: lensScaleY }],
                shadowColor: accent,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.32)', 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.7 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
            />
          </Animated.View>
        )}

        {options.map((opt) => {
          const key = String(opt.key ?? opt.id ?? opt.value);
          const selected = key === String(value);
          return (
            <Pressable
              key={key}
              onLayout={(e) => handleItemLayout(key, e)}
              onPress={() => onChange?.(opt.key ?? opt.id ?? opt.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.stripPill,
                !selected && {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.06)'
                    : 'rgba(118,118,128,0.10)',
                },
                pressed && { opacity: 0.78 },
              ]}
            >
              {opt.icon ? (
                <Ionicons
                  name={opt.icon}
                  size={14}
                  color={selected ? '#FFFFFF' : opt.color || mutedColor}
                />
              ) : null}
              <Text
                style={[
                  styles.stripLabel,
                  {
                    color: selected ? '#FFFFFF' : textColor,
                    fontFamily: selected ? 'Ubuntu_700Bold' : 'Ubuntu_500Medium',
                  },
                ]}
                numberOfLines={1}
              >
                {opt.label}
              </Text>
              {opt.meta ? (
                <Text
                  style={[
                    styles.stripMeta,
                    { color: selected ? 'rgba(255,255,255,0.84)' : mutedColor },
                  ]}
                  numberOfLines={1}
                >
                  {opt.meta}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Authentic Apple iOS 26 Interactive Spring Bottom Sheet with drag-to-dismiss.
 */
export function GlassSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  theme,
  bottomInset = 20,
  keyboardAware = false,
  maxHeight = '88%',
  headerRight,
  closeTestID,
}) {
  const isDark = theme ? theme.isDark !== false : true;
  const sheetBg = isDark ? 'rgba(28, 28, 32, 0.94)' : 'rgba(246, 246, 250, 0.96)';
  const borderColor = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const mutedColor = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.58)' : '#63636A');

  const [mounted, setMounted] = useState(Boolean(visible));
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(480)).current;
  const sheetScale = useRef(new Animated.Value(0.95)).current;
  const sheetGlintX = useRef(new Animated.Value(-160)).current;
  const sheetGlintOpacity = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      dragY.setValue(0);
      translateY.setValue(460);
      sheetScale.setValue(0.94);
      sheetGlintX.setValue(-160);
      sheetGlintOpacity.setValue(0);
      backdropOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          stiffness: 270,
          damping: 24,
          mass: 0.86,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(sheetScale, {
          toValue: 1,
          stiffness: 300,
          damping: 20,
          mass: 0.78,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.delay(140),
          Animated.parallel([
            Animated.timing(sheetGlintX, {
              toValue: 460,
              duration: 560,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.sequence([
              Animated.timing(sheetGlintOpacity, {
                toValue: 0.72,
                duration: 140,
                easing: Easing.out(Easing.quad),
                useNativeDriver: USE_NATIVE_DRIVER,
              }),
              Animated.timing(sheetGlintOpacity, {
                toValue: 0,
                duration: 420,
                easing: Easing.in(Easing.quad),
                useNativeDriver: USE_NATIVE_DRIVER,
              }),
            ]),
          ]),
        ]),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(sheetScale, {
          toValue: 0.96,
          duration: 190,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(translateY, {
          toValue: 500,
          duration: 210,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start(() => setMounted(false));
    }
  }, [visible, mounted, backdropOpacity, translateY, sheetScale, sheetGlintX, sheetGlintOpacity, dragY]);

  const dismiss = useCallback(() => {
    onClose?.();
  }, [onClose]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) => gs.dy > 8 && Math.abs(gs.dy) > Math.abs(gs.dx),
        onPanResponderMove: (_, gs) => {
          dragY.setValue(gs.dy > 0 ? gs.dy : gs.dy * 0.2);
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 110 || gs.vy > 0.7) {
            dismiss();
          } else {
            Animated.spring(dragY, {
              toValue: 0,
              stiffness: 320,
              damping: 24,
              useNativeDriver: USE_NATIVE_DRIVER,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(dragY, {
            toValue: 0,
            stiffness: 320,
            damping: 24,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start();
        },
      }),
    [dismiss, dragY]
  );

  if (!mounted) return null;

  const content = (
    <View style={styles.sheetOverlay}>
      <Animated.View style={[styles.sheetBackdrop, { opacity: backdropOpacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheetCard,
          {
            maxHeight,
            backgroundColor: Platform.OS === 'ios' ? 'transparent' : sheetBg,
            borderColor,
            borderTopColor: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,1)',
            paddingBottom: Math.max(bottomInset, 16) + 10,
            overflow: 'hidden',
            transform: [{ translateY: Animated.add(translateY, dragY) }, { scale: sheetScale }],
          },
        ]}
      >
        {Platform.OS === 'ios' && (
          <BlurView
            tint={isDark ? 'systemMaterialDark' : 'systemMaterialLight'}
            intensity={80}
            style={[StyleSheet.absoluteFill, styles.sheetBlur]}
          />
        )}
        {Platform.OS === 'ios' && (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              styles.sheetBlur,
              {
                backgroundColor: isDark
                  ? 'rgba(24,24,28,0.72)'
                  : 'rgba(246,246,250,0.82)',
              },
            ]}
          />
        )}
        {/* Liquid Glass diagonal optical glint sweep on sheet open */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -40,
            bottom: -40,
            width: 96,
            opacity: sheetGlintOpacity,
            transform: [{ translateX: sheetGlintX }, { rotate: '18deg' }],
            zIndex: 0,
          }}
        >
          <LinearGradient
            colors={[
              'transparent',
              isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.75)',
              'transparent',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <View {...panResponder.panHandlers} style={styles.sheetDragArea}>
          <GlassGrabber theme={theme} />
          {(title || headerRight) && (
            <View style={styles.sheetHeaderRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                {title ? (
                  <Text style={[styles.sheetTitle, { color: textColor }]} numberOfLines={1}>
                    {title}
                  </Text>
                ) : null}
                {subtitle ? (
                  <Text style={[styles.sheetSubtitle, { color: mutedColor }]} numberOfLines={2}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              {headerRight || (
                <GlassIconButton
                  icon="close"
                  size={17}
                  diameter={34}
                  theme={theme}
                  color={theme?.textSecondary}
                  onPress={dismiss}
                  testID={closeTestID}
                  accessibilityLabel="Close"
                />
              )}
            </View>
          )}
        </View>

        {children}
      </Animated.View>
    </View>
  );

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={dismiss}>
      {keyboardAware ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </Modal>
  );
}

/**
 * Authentic Apple iOS 26 Inset Grouped Liquid Glass container.
 */
export function GlassGroupedSection({ title, footer, children, theme, style }) {
  const isDark = theme ? theme.isDark !== false : true;
  const mutedColor = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.56)' : '#63636A');

  return (
    <View style={[styles.groupedWrap, style]}>
      {title ? (
        <Text style={[styles.groupedTitle, { color: mutedColor }]}>{title}</Text>
      ) : null}
      <LiquidGlass
        tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'}
        intensity="regular"
        radius={24}
        specular
        borderColor={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(60,60,67,0.07)'}
      >
        {children}
      </LiquidGlass>
      {footer ? (
        <Text style={[styles.groupedFooter, { color: mutedColor }]}>{footer}</Text>
      ) : null}
    </View>
  );
}

/**
 * Apple iOS 26 Inset Grouped List Row with optional colorful squircle icon tile.
 */
export function GlassListRow({
  icon,
  iconBg,
  iconColor = '#FFFFFF',
  title,
  subtitle,
  value,
  right,
  showChevron = false,
  onPress,
  danger = false,
  theme,
  showSeparator = false,
  separatorInset = 58,
  testID,
  accessibilityLabel,
}) {
  const isDark = theme ? theme.isDark !== false : true;
  const textColor = danger
    ? theme?.danger || '#FF453A'
    : theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const mutedColor = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.56)' : '#63636A');

  const body = (
    <View style={styles.listRow}>
      {icon ? (
        <IosIconTile
          icon={icon}
          bg={iconBg || (danger ? theme?.danger || '#FF453A' : theme?.accent || '#0A84FF')}
          size={32}
          iconSize={17}
          iconColor={iconColor}
        />
      ) : null}
      <View style={styles.listRowText}>
        <Text style={[styles.listRowTitle, { color: textColor }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.listRowSub, { color: mutedColor }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text style={[styles.listRowValue, { color: mutedColor }]} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {right}
      {showChevron ? (
        <Ionicons
          name="chevron-forward"
          size={17}
          color={isDark ? 'rgba(235,235,245,0.34)' : 'rgba(60,60,67,0.34)'}
        />
      ) : null}
    </View>
  );

  return (
    <View>
      {onPress ? (
        <Pressable
          onPress={onPress}
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel || title}
          style={({ pressed }) => ({
            backgroundColor: pressed
              ? isDark
                ? 'rgba(255,255,255,0.06)'
                : 'rgba(0,0,0,0.04)'
              : 'transparent',
          })}
        >
          {body}
        </Pressable>
      ) : (
        body
      )}
      {showSeparator ? (
        <GlassSeparator insetLeft={icon ? separatorInset : 16} theme={theme} />
      ) : null}
    </View>
  );
}

/**
 * Sleek Apple iOS 26 navigation bar for secondary / modal pages.
 */
export function GlassHeaderBar({
  title,
  subtitle,
  onBack,
  backIcon = 'chevron-back',
  trailing,
  theme,
  style,
}) {
  const isDark = theme ? theme.isDark !== false : true;
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const mutedColor = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.58)' : '#63636A');

  return (
    <View style={[styles.headerBar, style]}>
      <View style={styles.headerBarLeft}>
        {onBack ? (
          <GlassIconButton
            icon={backIcon}
            size={21}
            diameter={40}
            theme={theme}
            color={textColor}
            onPress={onBack}
            accessibilityLabel="Back"
          />
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <View style={styles.headerBarCenter}>
        <Text style={[styles.headerBarTitle, { color: textColor }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.headerBarSub, { color: mutedColor }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.headerBarRight}>
        {trailing || <View style={{ width: 40 }} />}
      </View>
    </View>
  );
}

/**
 * Smooth spring entrance reveal for tab panels / sections.
 */
export function GlassScreenEnter({ triggerKey, children, style }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    opacity.setValue(0.2);
    translateY.setValue(12);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        stiffness: 250,
        damping: 24,
        mass: 0.85,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [triggerKey, opacity, translateY]);

  return (
    <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}

/**
 * Staggered cascading Apple spring entrance for cards and rows.
 */
export function GlassStagger({ index = 0, children, style }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;
  const scale = useRef(new Animated.Value(0.97)).current;

  useEffect(() => {
    const delay = Math.min(index, 8) * 38;
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 260,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        delay,
        stiffness: 260,
        damping: 24,
        mass: 0.82,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(scale, {
        toValue: 1,
        delay,
        stiffness: 260,
        damping: 24,
        mass: 0.82,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [index, opacity, translateY, scale]);

  return (
    <Animated.View
      style={[{ opacity, transform: [{ translateY }, { scale }] }, style]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Smooth animated reveal for expanding sections (search bars, filters, details).
 */
export function GlassReveal({ visible, children, style }) {
  const [rendered, setRendered] = useState(Boolean(visible));
  const anim = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    if (visible) {
      setRendered(true);
      Animated.spring(anim, {
        toValue: 1,
        stiffness: 300,
        damping: 24,
        mass: 0.8,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    } else if (rendered) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start(() => setRendered(false));
    }
  }, [visible, rendered, anim]);

  if (!rendered) return null;

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-8, 0],
              }),
            },
            {
              scale: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.96, 1],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Authentic Apple iOS 26 Settings / Inset Grouped squircle icon badge.
 */
export const IosIconTile = React.memo(function IosIconTile({
  icon,
  bg,
  size = 30,
  iconSize = 16,
  iconColor = '#FFFFFF',
}) {
  return (
    <View
      style={[
        styles.iosTile,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.30),
          backgroundColor: bg,
        },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.28)', 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.7 }}
        style={[StyleSheet.absoluteFill, { borderRadius: Math.round(size * 0.30) }]}
      />
      <Ionicons name={icon} size={iconSize} color={iconColor} />
    </View>
  );
});

export const GlassGrabber = React.memo(function GlassGrabber({ theme }) {
  const isDark = theme ? theme.isDark !== false : true;
  return (
    <View
      style={[
        styles.grabber,
        {
          backgroundColor: isDark
            ? 'rgba(235, 235, 245, 0.34)'
            : 'rgba(60, 60, 67, 0.24)',
        },
      ]}
    />
  );
});

export const GlassSeparator = React.memo(function GlassSeparator({
  insetLeft = 0,
  theme,
}) {
  const isDark = theme ? theme.isDark !== false : true;
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        marginLeft: insetLeft,
        backgroundColor:
          theme?.separator ||
          (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(60, 60, 67, 0.12)'),
      }}
    />
  );
});

export function AppleLargeHeader({
  title,
  subtitle,
  leading,
  trailing,
  theme,
  style,
}) {
  const textColor = theme?.text || '#FFFFFF';
  const mutedColor = theme?.textMuted || 'rgba(235,235,245,0.62)';
  return (
    <View style={[styles.largeHeader, style]}>
      <View style={styles.largeHeaderLeft}>
        {leading}
        <View style={styles.largeHeaderText}>
          <Text
            style={[styles.largeTitle, { color: textColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[styles.largeSubtitle, { color: mutedColor }]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {trailing ? <View style={styles.largeHeaderRight}>{trailing}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backdropClip: {
    overflow: 'hidden',
  },
  orbTopRight: {
    position: 'absolute',
    top: -110,
    right: -90,
    width: 340,
    height: 340,
  },
  orbMidLeft: {
    position: 'absolute',
    top: '28%',
    left: -130,
    width: 320,
    height: 320,
  },
  orbBottom: {
    position: 'absolute',
    bottom: -100,
    right: -60,
    width: 300,
    height: 300,
  },
  outer: {
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    borderCurve: 'continuous',
    overflow: 'hidden',
    position: 'relative',
  },
  topGlossBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 44,
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    height: 1.2,
    zIndex: 2,
  },
  specularBottom: {
    position: 'absolute',
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    zIndex: 2,
  },
  iconBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
    flexShrink: 0,
  },
  iconBtnInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  glassBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  glassBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  glassBtnLabel: {
    fontFamily: 'Ubuntu_700Bold',
    letterSpacing: -0.2,
  },
  segTrack: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
  },
  segThumb: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 3,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  segGlint: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 18,
    backgroundColor: 'rgba(255,255,255,0.34)',
  },
  segThumbLip: {
    position: 'absolute',
    top: 1,
    left: 12,
    right: 12,
    height: 1.2,
    borderRadius: 1,
  },
  segOption: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    zIndex: 1,
  },
  segOptionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  segLabel: {
    fontSize: 12.5,
  },
  stripWrap: {
    position: 'relative',
  },
  stripInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    position: 'relative',
  },
  stripLens: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    overflow: 'hidden',
    shadowOpacity: 0.34,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  stripPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
    zIndex: 1,
  },
  stripLabel: {
    fontSize: 13.5,
  },
  stripMeta: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  sheetCard: {
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: -8 },
    elevation: 18,
  },
  sheetBlur: {
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
  },
  sheetDragArea: {
    paddingHorizontal: 20,
    paddingTop: 2,
    paddingBottom: 6,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 10,
    paddingBottom: 10,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    letterSpacing: -0.5,
  },
  sheetSubtitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    marginTop: 2,
  },
  groupedWrap: {
    marginBottom: 20,
  },
  groupedTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    letterSpacing: 0.3,
    marginBottom: 8,
    marginLeft: 14,
  },
  groupedFooter: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 7,
    marginHorizontal: 14,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 16,
    paddingVertical: 12.5,
    minHeight: 52,
  },
  listRowText: {
    flex: 1,
    minWidth: 0,
  },
  listRowTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15.5,
    letterSpacing: -0.15,
  },
  listRowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  listRowValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    maxWidth: 130,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    minHeight: 52,
    gap: 8,
  },
  headerBarLeft: {
    minWidth: 42,
    alignItems: 'flex-start',
  },
  headerBarCenter: {
    flex: 1,
    alignItems: 'center',
    minWidth: 0,
  },
  headerBarTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.35,
  },
  headerBarSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    marginTop: 1,
  },
  headerBarRight: {
    minWidth: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  iosTile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
    flexShrink: 0,
    overflow: 'hidden',
  },
  grabber: {
    width: 38,
    height: 5,
    borderRadius: 999,
    alignSelf: 'center',
    marginTop: 9,
    marginBottom: 4,
  },
  largeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 6,
    paddingBottom: 12,
  },
  largeHeaderLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  largeHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  largeTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 33,
    letterSpacing: -0.95,
    lineHeight: 38,
  },
  largeSubtitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    marginTop: 2,
    letterSpacing: -0.1,
  },
  largeHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
});

export default LiquidGlass;
