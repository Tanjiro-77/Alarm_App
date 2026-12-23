import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const DEFAULT_THEME = {
  card: '#141A29',
  cardBorder: 'rgba(148,174,232,0.14)',
  cardElevated: '#1B2336',
  accent: '#5B8DEF',
  accentGradEnd: '#8B7EF8',
  secondary: '#F0B262',
  bg: '#0B0E17',
};

const isLightHex = (hex) => {
  if (typeof hex !== 'string' || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 160;
};

/**
 * Flagship layered glass surface with:
 * - Crisp frosted perimeter border
 * - Diagonal specular sheen gradient
 * - Luminous top-edge rim highlight
 * - Twin soft radial corner auras (accent + accentGradEnd)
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
    typeof t.isDark === 'boolean' ? !t.isDark : isLightHex(t.card);

  const sheenColors = isLight
    ? [
        'rgba(255,255,255,0.72)',
        'rgba(255,255,255,0.22)',
        'rgba(79,115,223,0.03)',
      ]
    : [
        'rgba(210,226,255,0.11)',
        'rgba(148,174,232,0.03)',
        'rgba(10,14,26,0.00)',
      ];

  const rimColor = isLight
    ? 'rgba(255,255,255,0.92)'
    : 'rgba(214,228,255,0.24)';

  return (
    <View
      testID={testID}
      style={[
        styles.outer,
        elevated && styles.elevated,
        {
          borderRadius: radius,
          borderColor: isLight ? t.cardBorder : 'rgba(158, 184, 240, 0.17)',
          backgroundColor: t.card,
          shadowColor: elevated ? glow : '#000000',
          shadowOpacity: elevated ? (isLight ? 0.16 : 0.34) : isLight ? 0.06 : 0.24,
          shadowRadius: elevated ? 18 : 12,
          shadowOffset: { width: 0, height: elevated ? 8 : 4 },
        },
        style,
      ]}
      {...props}
    >
      <LinearGradient
        pointerEvents="none"
        colors={sheenColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />

      {/* Specular top rim line */}
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', rimColor, 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.topRim}
      />

      {accent && (
        <>
          <View
            pointerEvents="none"
            style={[
              styles.edgeGlowPrimary,
              {
                backgroundColor: glow,
                opacity: isLight ? 0.07 : 0.14,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.edgeGlowSecondary,
              {
                backgroundColor: glow2,
                opacity: isLight ? 0.05 : 0.09,
              },
            ]}
          />
        </>
      )}

      <View style={[padding > 0 && { padding }, contentStyle]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  elevated: {
    elevation: 6,
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 1,
  },
  edgeGlowPrimary: {
    position: 'absolute',
    top: -62,
    right: -48,
    width: 164,
    height: 164,
    borderRadius: 82,
  },
  edgeGlowSecondary: {
    position: 'absolute',
    bottom: -74,
    left: -58,
    width: 146,
    height: 146,
    borderRadius: 73,
  },
});
