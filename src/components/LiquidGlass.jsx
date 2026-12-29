import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const INTENSITY_CONFIG = {
  subtle: {
    defaultRadius: 18,
    fillTopOpacity: 0.55,
    fillBottomOpacity: 0.35,
    sheenTop: 0.09,
    sheenMid: 0.02,
    sheenBottom: 0.0,
    lightSheenTop: 0.55,
    lightSheenMid: 0.16,
    lightSheenBottom: 0.02,
    rimTop: 0.22,
    rimBottom: 0.09,
    lightRimTop: 0.85,
    lightRimBottom: 0.45,
    innerBorderOpacity: 0.07,
    lightInnerBorderOpacity: 0.55,
    shadowOpacityDark: 0.18,
    shadowOpacityLight: 0.05,
    shadowRadius: 8,
    shadowHeight: 3,
    elevation: 2,
    causticOpacity: 0.07,
    refractionOpacity: 0.08,
  },
  regular: {
    defaultRadius: 24,
    fillTopOpacity: 0.72,
    fillBottomOpacity: 0.52,
    sheenTop: 0.15,
    sheenMid: 0.04,
    sheenBottom: 0.01,
    lightSheenTop: 0.78,
    lightSheenMid: 0.24,
    lightSheenBottom: 0.04,
    rimTop: 0.34,
    rimBottom: 0.13,
    lightRimTop: 0.96,
    lightRimBottom: 0.58,
    innerBorderOpacity: 0.1,
    lightInnerBorderOpacity: 0.72,
    shadowOpacityDark: 0.28,
    shadowOpacityLight: 0.08,
    shadowRadius: 14,
    shadowHeight: 6,
    elevation: 4,
    causticOpacity: 0.11,
    refractionOpacity: 0.13,
  },
  elevated: {
    defaultRadius: 26,
    fillTopOpacity: 0.82,
    fillBottomOpacity: 0.62,
    sheenTop: 0.2,
    sheenMid: 0.06,
    sheenBottom: 0.015,
    lightSheenTop: 0.88,
    lightSheenMid: 0.32,
    lightSheenBottom: 0.06,
    rimTop: 0.46,
    rimBottom: 0.18,
    lightRimTop: 1,
    lightRimBottom: 0.68,
    innerBorderOpacity: 0.14,
    lightInnerBorderOpacity: 0.82,
    shadowOpacityDark: 0.4,
    shadowOpacityLight: 0.14,
    shadowRadius: 20,
    shadowHeight: 10,
    elevation: 8,
    causticOpacity: 0.15,
    refractionOpacity: 0.18,
  },
  pill: {
    defaultRadius: 999,
    fillTopOpacity: 0.7,
    fillBottomOpacity: 0.48,
    sheenTop: 0.19,
    sheenMid: 0.045,
    sheenBottom: 0.01,
    lightSheenTop: 0.86,
    lightSheenMid: 0.28,
    lightSheenBottom: 0.05,
    rimTop: 0.42,
    rimBottom: 0.16,
    lightRimTop: 0.98,
    lightRimBottom: 0.62,
    innerBorderOpacity: 0.12,
    lightInnerBorderOpacity: 0.78,
    shadowOpacityDark: 0.3,
    shadowOpacityLight: 0.09,
    shadowRadius: 12,
    shadowHeight: 4,
    elevation: 4,
    causticOpacity: 0.12,
    refractionOpacity: 0.15,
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
      baseBg: 'rgba(6,8,12,0.52)',
      gradStart: 'rgba(255,255,255,0.055)',
      gradMid: 'rgba(255,255,255,0.018)',
      gradEnd: 'rgba(0,0,0,0.40)',
      defaultBorder: 'rgba(255,255,255,0.13)',
      rimTopPeak: `rgba(255,255,255,${(config.rimTop * 0.72).toFixed(3)})`,
      rimBottomPeak: `rgba(255,255,255,${(config.rimBottom * 0.7).toFixed(3)})`,
      innerBorder: `rgba(255,255,255,${(config.innerBorderOpacity * 0.85).toFixed(3)})`,
    };
  }

  if (tint === 'light') {
    return {
      mode: 'light',
      isLight: true,
      baseBg: 'rgba(255,255,255,0.74)',
      gradStart: `rgba(255,255,255,${config.lightSheenTop})`,
      gradMid: `rgba(244,248,255,${config.lightSheenMid})`,
      gradEnd: `rgba(218,228,252,${config.lightSheenBottom})`,
      defaultBorder: 'rgba(255,255,255,0.72)',
      rimTopPeak: `rgba(255,255,255,${config.lightRimTop})`,
      rimBottomPeak: `rgba(255,255,255,${config.lightRimBottom})`,
      innerBorder: `rgba(255,255,255,${config.lightInnerBorderOpacity})`,
    };
  }

  if (tint === 'dark' || !tint) {
    return {
      mode: 'dark',
      isLight: false,
      baseBg: `rgba(18,24,40,${config.fillTopOpacity})`,
      gradStart: `rgba(218,232,255,${config.sheenTop})`,
      gradMid: `rgba(156,184,240,${config.sheenMid})`,
      gradEnd: `rgba(8,12,24,${config.sheenBottom})`,
      defaultBorder: 'rgba(182,204,255,0.17)',
      rimTopPeak: `rgba(232,242,255,${config.rimTop})`,
      rimBottomPeak: `rgba(196,216,255,${config.rimBottom})`,
      innerBorder: `rgba(220,234,255,${config.innerBorderOpacity})`,
    };
  }

  // Custom color string (hex or rgb/rgba)
  const light = isLightSurface(tint);
  if (light) {
    return {
      mode: 'custom-light',
      isLight: true,
      baseBg: tint,
      gradStart: `rgba(255,255,255,${config.lightSheenTop})`,
      gradMid: `rgba(255,255,255,${config.lightSheenMid})`,
      gradEnd: `rgba(210,224,252,${config.lightSheenBottom})`,
      defaultBorder: 'rgba(15,23,42,0.09)',
      rimTopPeak: `rgba(255,255,255,${config.lightRimTop})`,
      rimBottomPeak: `rgba(255,255,255,${config.lightRimBottom})`,
      innerBorder: `rgba(255,255,255,${config.lightInnerBorderOpacity})`,
    };
  }

  return {
    mode: 'custom-dark',
    isLight: false,
    baseBg: tint,
    gradStart: `rgba(224,236,255,${config.sheenTop})`,
    gradMid: `rgba(164,190,242,${config.sheenMid})`,
    gradEnd: `rgba(6,10,20,${config.sheenBottom})`,
    defaultBorder: 'rgba(180,204,255,0.18)',
    rimTopPeak: `rgba(232,242,255,${config.rimTop})`,
    rimBottomPeak: `rgba(196,216,255,${config.rimBottom})`,
    innerBorder: `rgba(224,236,255,${config.innerBorderOpacity})`,
  };
}

/**
 * Reusable Apple Liquid Glass surface.
 * Zero stacked BlurViews: renders identically across iOS, Android, and Web
 * using lightweight layered expo-linear-gradient caustics, inner bevel rims,
 * specular top/bottom hairline highlights, and calibrated depth shadows.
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
  testID,
  ...props
}) {
  const config = INTENSITY_CONFIG[intensity] || INTENSITY_CONFIG.regular;
  const resolvedRadius = typeof radius === 'number' ? radius : config.defaultRadius;
  const surface = resolveTint(tint, config);
  const resolvedBorderColor = borderColor || surface.defaultBorder;

  // Keep hairline specular glints safely inside curved corners (especially pills)
  const specularInset =
    resolvedRadius >= 100
      ? 18
      : Math.min(22, Math.max(10, Math.round(resolvedRadius * 0.55)));

  const hasAccent = Boolean(accentColor);
  const causticColors = hasAccent
    ? [
        withAlpha(accentColor, surface.isLight ? config.causticOpacity * 0.65 : config.causticOpacity),
        'rgba(255,255,255,0.00)',
        surface.isLight
          ? 'rgba(255,255,255,0.12)'
          : `rgba(205,224,255,${(config.refractionOpacity * 0.35).toFixed(3)})`,
      ]
    : surface.isLight
      ? ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.00)', 'rgba(130,165,245,0.05)']
      : [
          `rgba(200,224,255,${(config.refractionOpacity * 0.55).toFixed(3)})`,
          'rgba(255,255,255,0.00)',
          `rgba(164,190,255,${(config.refractionOpacity * 0.32).toFixed(3)})`,
        ];

  const bottomRimPeak = hasAccent
    ? withAlpha(accentColor, surface.isLight ? 0.22 : config.rimBottom * 1.45, surface.rimBottomPeak)
    : surface.rimBottomPeak;

  const shadowColor =
    intensity === 'elevated' && hasAccent && surface.mode !== 'oled'
      ? accentColor
      : '#000000';

  const shadowOpacity =
    surface.mode === 'oled'
      ? 0.0
      : surface.isLight
        ? config.shadowOpacityLight
        : config.shadowOpacityDark;

  const containerShadowStyle =
    Platform.OS === 'web'
      ? {
          boxShadow:
            surface.mode === 'oled'
              ? 'none'
              : `0px ${config.shadowHeight}px ${config.shadowRadius}px ${withAlpha(
                  shadowColor,
                  shadowOpacity
                )}`,
        }
      : {
          shadowColor,
          shadowOpacity,
          shadowRadius: config.shadowRadius,
          shadowOffset: { width: 0, height: config.shadowHeight },
          elevation: surface.mode === 'oled' ? 0 : config.elevation,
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
          backgroundColor: surface.baseBg,
        },
        style,
      ]}
      {...props}
    >
      {/* Layer 1: Primary translucent body sheen */}
      <LinearGradient
        pointerEvents="none"
        colors={[surface.gradStart, surface.gradMid, surface.gradEnd]}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: resolvedRadius }]}
      />

      {/* Layer 2: Angled rim refraction & chromatic caustic sweep */}
      <LinearGradient
        pointerEvents="none"
        colors={causticColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.95 }}
        style={[StyleSheet.absoluteFill, { borderRadius: resolvedRadius }]}
      />

      {/* Layer 3: Optical inner bevel rim */}
      {specular && (
        <View
          pointerEvents="none"
          style={[
            styles.innerBevel,
            {
              borderRadius: Math.max(0, resolvedRadius - 1),
              borderColor: surface.innerBorder,
            },
          ]}
        />
      )}

      {/* Layer 4: Specular top hairline highlight */}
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

      {/* Layer 5: Specular bottom bounce hairline */}
      {specular && (
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', bottomRimPeak, 'transparent']}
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

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  innerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: StyleSheet.hairlineWidth,
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    height: 1.2,
  },
  specularBottom: {
    position: 'absolute',
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});

export default LiquidGlass;
