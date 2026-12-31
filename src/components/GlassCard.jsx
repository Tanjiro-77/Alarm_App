import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LiquidGlass, isLightSurface, withAlpha } from './LiquidGlass';

const DEFAULT_THEME = {
  card: '#1C1C1E',
  cardBorder: 'rgba(255, 255, 255, 0.14)',
  cardElevated: '#2C2C2E',
  accent: '#0A84FF',
  accentGradEnd: '#64D2FF',
  secondary: '#FF9F0A',
  bg: '#000000',
};

/**
 * Authentic Apple iOS 26 Liquid Glass Card.
 * Continuous squircle curvature, translucent frosted fill, specular top lip,
 * delicate chromatic caustic wash, and optional native hardware blur.
 */
export default function GlassCard({
  children,
  theme,
  style,
  contentStyle,
  padding = 16,
  radius = 24,
  glowColor,
  accent = true,
  elevated = false,
  useBlur = false,
  blurTarget,
  testID,
  ...props
}) {
  const t = { ...DEFAULT_THEME, ...(theme || {}) };
  const glow = glowColor || t.accent;
  const glow2 = t.accentGradEnd || t.secondary || glow;
  const isLight =
    typeof t.isDark === 'boolean' ? !t.isDark : isLightSurface(t.card);

  const resolvedBorder = isLight
    ? elevated
      ? 'rgba(0,0,0,0.09)'
      : 'rgba(60,60,67,0.10)'
    : elevated
      ? withAlpha(glow, 0.28, 'rgba(255,255,255,0.20)')
      : t.glassRim || t.cardBorder;

  return (
    <LiquidGlass
      testID={testID}
      tint={elevated ? (t.cardElevated || t.card) : t.card}
      intensity={elevated ? 'elevated' : 'regular'}
      radius={radius}
      accentColor={accent ? glow : undefined}
      borderColor={resolvedBorder}
      useBlur={useBlur}
      blurTarget={blurTarget}
      style={style}
      {...props}
    >
      {/* Delicate overhead iOS 26 optical sheen */}
      <LinearGradient
        pointerEvents="none"
        colors={
          isLight
            ? ['rgba(255,255,255,0.68)', 'rgba(255,255,255,0.00)']
            : ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.00)']
        }
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.55, y: 0.58 }}
        style={[styles.causticBand, { borderRadius: radius }]}
      />

      {/* Soft chromatic corner refraction */}
      {accent && (
        <>
          <View
            pointerEvents="none"
            style={[
              styles.auraPrimary,
              {
                backgroundColor: glow,
                opacity: isLight ? 0.06 : elevated ? 0.14 : 0.10,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.auraSecondary,
              {
                backgroundColor: glow2,
                opacity: isLight ? 0.04 : elevated ? 0.09 : 0.06,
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
  causticBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
  },
  auraPrimary: {
    position: 'absolute',
    top: -66,
    right: -46,
    width: 170,
    height: 170,
    borderRadius: 85,
  },
  auraSecondary: {
    position: 'absolute',
    bottom: -74,
    left: -56,
    width: 148,
    height: 148,
    borderRadius: 74,
  },
});
