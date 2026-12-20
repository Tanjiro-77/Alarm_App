import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const DEFAULT_THEME = {
  card: '#151924',
  cardBorder: 'rgba(255,255,255,0.08)',
  cardElevated: '#1B2130',
  accent: '#FF3B5C',
  bg: '#090B10',
};

const isLightHex = (hex) => {
  if (typeof hex !== 'string' || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 160;
};

/**
 * Glassmorphism-style card using a subtle gradient, translucent surface,
 * top highlight rim, and soft circular corner glow.
 */
export default function GlassCard({
  children,
  theme,
  style,
  contentStyle,
  padding = 16,
  radius = 18,
  glowColor,
  accent = true,
  elevated = false,
  testID,
  ...props
}) {
  const t = { ...DEFAULT_THEME, ...(theme || {}) };
  const glow = glowColor || t.accent;
  const isLight =
    typeof t.isDark === 'boolean' ? !t.isDark : isLightHex(t.card);

  const sheenColors = isLight
    ? [
        'rgba(255,255,255,0.55)',
        'rgba(255,255,255,0.18)',
        'rgba(255,255,255,0.00)',
      ]
    : [
        'rgba(255,255,255,0.09)',
        'rgba(255,255,255,0.03)',
        'rgba(255,255,255,0.00)',
      ];

  const rimColor = isLight
    ? 'rgba(255,255,255,0.75)'
    : 'rgba(255,255,255,0.12)';

  return (
    <View
      testID={testID}
      style={[
        styles.outer,
        elevated && styles.elevated,
        {
          borderRadius: radius,
          borderColor: t.cardBorder,
          backgroundColor: t.card,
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

      <View
        pointerEvents="none"
        style={[styles.topRim, { backgroundColor: rimColor }]}
      />

      {accent && (
        <View
          pointerEvents="none"
          style={[
            styles.edgeGlow,
            {
              backgroundColor: glow,
              opacity: isLight ? 0.06 : 0.09,
            },
          ]}
        />
      )}

      <View style={[padding > 0 && { padding }, contentStyle]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  elevated: {
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: StyleSheet.hairlineWidth,
  },
  edgeGlow: {
    position: 'absolute',
    top: -54,
    right: -42,
    width: 140,
    height: 140,
    borderRadius: 70,
  },
});