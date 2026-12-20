import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const FALLBACK_THEME = {
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  accent: '#FF3B5C',
  accentSoft: 'rgba(255,59,92,0.12)',
  card: '#151924',
  cardBorder: 'rgba(255,255,255,0.08)',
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
  const accentSoft = theme?.accentSoft || toSoftAccent(t.accent, FALLBACK_THEME.accentSoft);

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
            styles.iconRing,
            compact && styles.iconRingCompact,
            { backgroundColor: accentSoft, borderColor: t.cardBorder },
          ]}
        >
          <View
            style={[
              styles.iconGlow,
              compact && styles.iconGlowCompact,
              { backgroundColor: t.accent },
            ]}
          />
          <Ionicons name={icon} size={compact ? 22 : 26} color={t.accent} />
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
              backgroundColor: t.accent,
              transform: [{ scale: pressed ? 0.97 : 1 }],
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          {!!actionIcon && <Ionicons name={actionIcon} size={17} color="#FFFFFF" />}
          <Text style={styles.actionText}>{actionLabel}</Text>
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
  iconRing: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 14,
    overflow: 'hidden',
  },
  iconRingCompact: {
    width: 48,
    height: 48,
    borderRadius: 14,
    marginBottom: 10,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
    marginTop: 18,
  },
  actionCompact: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    marginTop: 14,
  },
  actionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
});