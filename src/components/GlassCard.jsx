import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LiquidGlass, isLightSurface, withAlpha } from './LiquidGlass';

const DEFAULT_THEME = {
  card: '#141A29',
  cardBorder: 'rgba(148,174,232,0.14)',
  cardElevated: '#1B2336',
  accent: '#5B8DEF',
  accentGradEnd: '#8B7EF8',
  secondary: '#F0B262',
  bg: '#0B0E17',
};

/**
 * Flagship Apple Liquid Glass card surface with:
 * - Multi-layer specular sheen & optical inner bevel (via LiquidGlass)
 * - Delicate chromatic rim tint (accent -> neutral -> accentGradEnd)
 * - Crisp top & bottom specular hairline highlights
 * - Twin soft corner auras for depth
 *
 * 100% backwards-compatible with all existing GlassCard props.
 */
export default function GlassCard({
  children,
  theme,
  style,
  contentStyle,
  padding = 16,
  radius = 22,
  glowColor,
  accent = true,
  elevated = false,
  testID,
  ...props
}) {
  const t = { ...DEFAULT_THEME, ...(theme || {}) };
  const glow = glowColor || t.accent;
  const glow2 = t.accentGradEnd || t.secondary || glow;
  const isLight =
    typeof t.isDark === 'boolean' ? !t.isDark : isLightSurface(t.card);

  const chromaticRimColors = isLight
    ? [
        withAlpha(glow, 0.28),
        'rgba(255,255,255,0.62)',
        withAlpha(glow2, 0.22),
      ]
    : [
        withAlpha(glow, elevated ? 0.38 : 0.24),
        'rgba(218,232,255,0.10)',
        withAlpha(glow2, elevated ? 0.3 : 0.18),
      ];

  const resolvedBorder = isLight
    ? t.cardBorder
    : elevated
      ? withAlpha(glow, 0.26, 'rgba(176, 202, 255, 0.24)')
      : 'rgba(166, 194, 248, 0.19)';

  return (
    <LiquidGlass
      testID={testID}
      tint={t.card}
      intensity={elevated ? 'elevated' : 'regular'}
      radius={radius}
      accentColor={accent ? glow : undefined}
      borderColor={resolvedBorder}
      style={[
        {
          backgroundColor: t.card,
          shadowColor: elevated ? glow : '#000000',
        },
        style,
      ]}
      {...props}
    >
      {/* Delicate chromatic rim highlight sweep */}
      {accent && (
        <LinearGradient
          pointerEvents="none"
          colors={chromaticRimColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.chromaticRim,
            { borderRadius: radius },
          ]}
        />
      )}

      {/* Soft angled overhead caustic band */}
      <LinearGradient
        pointerEvents="none"
        colors={
          isLight
            ? ['rgba(255,255,255,0.52)', 'rgba(255,255,255,0.00)']
            : ['rgba(232,242,255,0.09)', 'rgba(232,242,255,0.00)']
        }
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.45, y: 0.65 }}
        style={[styles.causticBand, { borderRadius: radius }]}
      />

      {/* Twin soft radial corner auras */}
      {accent && (
        <>
          <View
            pointerEvents="none"
            style={[
              styles.edgeGlowPrimary,
              {
                backgroundColor: glow,
                opacity: isLight ? 0.065 : elevated ? 0.16 : 0.125,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.edgeGlowSecondary,
              {
                backgroundColor: glow2,
                opacity: isLight ? 0.045 : elevated ? 0.11 : 0.085,
              },
            ]}
          />
        </>
      )}

      <View style={[padding > 0 && { padding }, contentStyle]}>
        {children}
      </View>
    </LiquidGlass>
  );
}

const styles = StyleSheet.create({
  chromaticRim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.22,
  },
  causticBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '52%',
  },
  edgeGlowPrimary: {
    position: 'absolute',
    top: -64,
    right: -48,
    width: 168,
    height: 168,
    borderRadius: 84,
  },
  edgeGlowSecondary: {
    position: 'absolute',
    bottom: -76,
    left: -58,
    width: 148,
    height: 148,
    borderRadius: 74,
  },
});
