import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const DEFAULT_THEME = {
  card: '#1D222E',
  cardBorder: 'rgba(214,224,245,0.08)',
  cardElevated: '#252C3B',
  rim: 'rgba(220,230,250,0.09)',
  accent: '#7DA4E8',
  bg: '#13161E',
};

const isLightHex = (hex) => {
  if (typeof hex !== 'string' || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 160;
};

/**
 * Calm matte elevated card with subtle top specular hairline and soft corner wash.
 */
export default function GlassCard({
  children,
  theme,
  style,
  contentStyle,
  padding = 14,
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
        'rgba(255,254,250,0.48)',
        'rgba(255,254,250,0.12)',
        'rgba(255,254,250,0.00)',
      ]
    : [
        'rgba(214,224,245,0.05)',
        'rgba(214,224,245,0.015)',
        'rgba(214,224,245,0.00)',
      ];

  const rimColor =
    t.rim || (isLight ? 'rgba(255,254,250,0.75)' : 'rgba(220,230,250,0.09)');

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
              opacity: isLight ? 0.045 : 0.065,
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
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  elevated: {
    shadowColor: '#05070D',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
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
    top: -58,
    right: -46,
    width: 132,
    height: 132,
    borderRadius: 66,
  },
});
