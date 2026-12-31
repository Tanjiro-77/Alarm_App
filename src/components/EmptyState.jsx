import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassPress, LiquidGlass, isLightSurface, withAlpha } from './LiquidGlass';

const FALLBACK_THEME = {
  isDark: true,
  bg: '#000000',
  card: '#1C1C1E',
  cardElevated: '#2C2C2E',
  cardBorder: 'rgba(255,255,255,0.14)',
  text: '#FFFFFF',
  textSecondary: 'rgba(235,235,245,0.82)',
  textMuted: 'rgba(235,235,245,0.56)',
  textOnAccent: '#FFFFFF',
  accent: '#0A84FF',
  accentGradEnd: '#64D2FF',
  accentSoft: 'rgba(10,132,255,0.18)',
};

/**
 * Apple iOS 26 Liquid Glass Empty State.
 */
export default function EmptyState({
  icon = 'sparkles-outline',
  title,
  description,
  actionLabel,
  onAction,
  actionIcon = 'add',
  theme,
  compact = false,
  style,
  testID,
}) {
  const t = { ...FALLBACK_THEME, ...(theme || {}) };
  const isLight = typeof t.isDark === 'boolean' ? !t.isDark : isLightSurface(t.card);
  const accentEnd = t.accentGradEnd || t.secondary || t.accent;
  const onAccent = t.textOnAccent || '#FFFFFF';

  return (
    <View
      style={[styles.container, compact && styles.containerCompact, style]}
      testID={testID}
    >
      <View
        accessible
        accessibilityRole="summary"
        accessibilityLabel={`${title || 'Nothing here yet'}. ${description || ''}`.trim()}
        style={styles.summaryWrap}
      >
        <LiquidGlass
          tint={isLight ? '#FFFFFF' : t.card || '#1C1C1E'}
          intensity="elevated"
          radius={compact ? 22 : 28}
          accentColor={t.accent}
          style={[styles.medallion, compact && styles.medallionCompact]}
        >
          <View
            style={[
              styles.iconCore,
              compact && styles.iconCoreCompact,
              {
                backgroundColor: t.accentSoft || withAlpha(t.accent, isLight ? 0.12 : 0.20),
              },
            ]}
          >
            <Ionicons name={icon} size={compact ? 22 : 28} color={t.accent} />
          </View>
        </LiquidGlass>

        {!!title && (
          <Text style={[styles.title, compact && styles.titleCompact, { color: t.text }]}>
            {title}
          </Text>
        )}

        {!!description && (
          <Text style={[styles.description, { color: t.textMuted }]}>{description}</Text>
        )}
      </View>

      {!!actionLabel && !!onAction && (
        <GlassPress
          onPress={onAction}
          activeScale={0.94}
          accessibilityLabel={actionLabel}
          testID={testID ? `${testID}-action` : undefined}
          style={[styles.action, compact && styles.actionCompact]}
        >
          <LinearGradient
            colors={[t.accent, accentEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.actionFill, compact && styles.actionFillCompact]}
          >
            {!!actionIcon && <Ionicons name={actionIcon} size={17} color={onAccent} />}
            <Text style={[styles.actionText, { color: onAccent }]}>{actionLabel}</Text>
          </LinearGradient>
        </GlassPress>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 38,
    paddingHorizontal: 24,
  },
  containerCompact: {
    paddingVertical: 20,
  },
  summaryWrap: {
    alignItems: 'center',
  },
  medallion: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  medallionCompact: {
    width: 64,
    height: 64,
    marginBottom: 14,
  },
  iconCore: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCoreCompact: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 19,
    letterSpacing: -0.35,
    textAlign: 'center',
  },
  titleCompact: {
    fontSize: 16.5,
  },
  description: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 280,
  },
  action: {
    borderRadius: 999,
    marginTop: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  actionCompact: {
    marginTop: 14,
  },
  actionFill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 999,
  },
  actionFillCompact: {
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  actionText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
  },
});
