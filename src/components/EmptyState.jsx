import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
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
  testID,
}) {
  const t = { ...FALLBACK_THEME, ...(theme || {}) };
  const usingFallback = !theme;
  const accentSoft = theme?.accentSoft || (usingFallback ? FALLBACK_THEME.accentSoft : `${t.accent}1F`);

  return (
    <View
      style={[styles.container, compact && styles.containerCompact]}
      testID={testID}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`${title || 'Nothing here yet'}. ${description || ''}`.trim()}
    >
      <View style={[styles.iconRing, { backgroundColor: accentSoft, borderColor: t.cardBorder }]}>
        <View style={[styles.iconGlow, { backgroundColor: t.accent }]} />
        <Ionicons name={icon} size={compact ? 22 : 28} color={t.accent} />
      </View>
      {!!title && <Text style={[styles.title, { color: t.text }]}>{title}</Text>}
      {!!description && (
        <Text style={[styles.description, { color: t.textMuted }]}>{description}</Text>
      )}
      {!!actionLabel && !!onAction && (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          testID={testID ? `${testID}-action` : undefined}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: t.accent, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Ionicons name={actionIcon} size={17} color="#FFFFFF" />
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
  iconRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 14,
    overflow: 'hidden',
  },
  iconGlow: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    opacity: 0.12,
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    textAlign: 'center',
  },
  description: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 280,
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
  actionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
});
