import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { isLightSurface, withAlpha } from './LiquidGlass';

const FALLBACK_THEME = {
  text: '#F1F5FC',
  textSecondary: '#9FB0CC',
  textMuted: '#64748E',
  accent: '#5B8DEF',
  accentGradEnd: '#8B7EF8',
  accentSoft: 'rgba(91,141,239,0.16)',
  card: '#141A29',
  cardBorder: 'rgba(148,174,232,0.12)',
};

const toSoftAccent = (accent, fallback) => {
  if (typeof accent === 'string' && /^#[0-9A-Fa-f]{6}$/.test(accent)) {
    return `${accent}1A`;
  }
  return fallback;
};

/**
 * Friendly empty state with optional call-to-action.
 * Replaces ad-hoc empty blocks across screens for consistent visuals.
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
  const accentSoft = theme?.accentSoft || toSoftAccent(t.accent, FALLBACK_THEME.accentSoft);
  const haloBg = isLight
    ? 'rgba(255,255,255,0.72)'
    : withAlpha(t.accent, 0.12, accentSoft);
  const haloBorder = isLight
    ? 'rgba(255,255,255,0.9)'
    : withAlpha(t.accent, 0.28);
  const ringBg = isLight
    ? withAlpha(t.accent, 0.12)
    : withAlpha(t.accent, 0.18);
  const ringBorder = isLight
    ? withAlpha(t.accent, 0.28)
    : withAlpha(t.accent, 0.36);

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
        <View
          style={[
            styles.iconHalo,
            compact && styles.iconHaloCompact,
            { backgroundColor: haloBg, borderColor: haloBorder },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={
              isLight
                ? ['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.08)']
                : ['rgba(232,242,255,0.18)', 'rgba(255,255,255,0.01)']
            }
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: compact ? 22 : 28 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[
              'transparent',
              isLight ? 'rgba(255,255,255,0.98)' : 'rgba(232,242,255,0.46)',
              'transparent',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.haloSpecularTop}
          />
          <View
            style={[
              styles.iconRing,
              compact && styles.iconRingCompact,
              {
                backgroundColor: ringBg,
                borderColor: ringBorder,
                shadowColor: t.accent,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.22)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: compact ? 16 : 20 }]}
            />
            <Ionicons name={icon} size={compact ? 22 : 28} color={t.accent} />
          </View>
        </View>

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
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          testID={testID ? `${testID}-action` : undefined}
          style={({ pressed }) => [
            styles.action,
            compact && styles.actionCompact,
            {
              shadowColor: t.accent,
              transform: [{ scale: pressed ? 0.97 : 1 }],
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          <LinearGradient
            colors={[t.accent, t.accentGradEnd || t.secondary || t.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.actionFill, compact && styles.actionFillCompact]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.actionTopRim}
            />
            {!!actionIcon && <Ionicons name={actionIcon} size={17} color="#FFFFFF" />}
            <Text style={styles.actionText}>{actionLabel}</Text>
          </LinearGradient>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
  },
  containerCompact: {
    paddingVertical: 20,
  },
  summaryWrap: {
    alignItems: 'center',
  },
  iconHalo: {
    width: 82,
    height: 82,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  haloSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1.2,
  },
  iconHaloCompact: {
    width: 64,
    height: 64,
    borderRadius: 22,
    marginBottom: 12,
  },
  iconRing: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    overflow: 'hidden',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  iconRingCompact: {
    width: 48,
    height: 48,
    borderRadius: 16,
  },
  iconGlow: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    opacity: 0.14,
  },
  iconGlowCompact: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    textAlign: 'center',
  },
  titleCompact: {
    fontSize: 15,
  },
  description: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 280,
    opacity: 0.85,
  },
  action: {
    borderRadius: 999,
    marginTop: 20,
    overflow: 'hidden',
    shadowOpacity: 0.38,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  actionCompact: {
    marginTop: 14,
  },
  actionFill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 22,
    paddingVertical: 12,
    position: 'relative',
  },
  actionTopRim: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  actionFillCompact: {
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  actionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
});