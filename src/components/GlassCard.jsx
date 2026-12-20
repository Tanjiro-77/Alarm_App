import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const DEFAULT_THEME = {
  card: '#151924',
  cardBorder: 'rgba(255,255,255,0.08)',
  cardElevated: '#1B2130',
  accent: '#FF3B5C',
  bg: '#090B10',
};

/**
 * Glassmorphism-style card using a subtle gradient, translucent surface and
 * soft highlight edge. Works on iOS, Android and web (expo-linear-gradient).
 */
export default function GlassCard({
  children,
  theme,
  style,
  padding = 16,
  radius = 18,
  glowColor,
  accent = true,
  testID,
  ...props
}) {
  const t = { ...DEFAULT_THEME, ...(theme || {}) };
  const glow = glowColor || t.accent;

  return (
    <View
      testID={testID}
      style={[
        styles.outer,
        { borderRadius: radius, borderColor: t.cardBorder, backgroundColor: t.card },
        style,
      ]}
      {...props}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[
          'rgba(255,255,255,0.10)',
          'rgba(255,255,255,0.03)',
          'rgba(255,255,255,0.00)',
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      {accent && (
        <View
          pointerEvents="none"
          style={[
            styles.edgeGlow,
            { backgroundColor: glow, borderRadius: radius },
          ]}
        />
      )}
      <View style={{ padding }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  edgeGlow: {
    position: 'absolute',
    top: -48,
    right: -36,
    width: 140,
    height: 140,
    opacity: 0.08,
  },
});
