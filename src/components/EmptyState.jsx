import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const FALLBACK_THEME = {
  text: '#E4E8F0',
  textSecondary: '#9BA5B8',
  textMuted: '#667085',
  textOnAccent: '#0F1420',
  accent: '#7DA4E8',
  accentSoft: 'rgba(125,164,232,0.14)',
  card: '#1D222E',
  cardBorder: 'rgba(214,224,245,0.08)',
};

const toSoftAccent = (accent, fallback) => {
  if (typeof accent === 'string' && /^#[0-9A-Fa-f]{6}$/.test(accent)) {
    return `${accent}18`;
  }
  return fallback;
};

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
  const onAccentText = theme?.textOnAccent || FALLBACK_THEME.textOnAccent;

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
            { backgroundColor: accentSoft, borderColor: `${t.accent}2C` },
          ]}
        >
          <View
            style={[
              styles.iconRing,
              compact && styles.iconRingCompact,
              {
                backgroundColor: `${t.accent}1C`,
                borderColor: `${t.accent}40`,
              },
            ]}
          >
            <Ionicons name={icon} size={compact ? 20 : 24} color={t.accent} />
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
              backgroundColor: t.accent,
              transform: [{ scale: pressed ? 0.97 : 1 }],
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          {!!actionIcon && <Ionicons name={actionIcon} size={15} color={onAccentText} />}
          <Text style={[styles.actionText, { color: onAccentText }]}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  containerCompact: {
    paddingVertical: 16,
  },
  summaryWrap: {
    alignItems: 'center',
  },
  iconHalo: {
    width: 68,
    height: 68,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  iconHaloCompact: {
    width: 56,
    height: 56,
    borderRadius: 18,
    marginBottom: 10,
  },
  iconRing: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  iconRingCompact: {
    width: 40,
    height: 40,
    borderRadius: 13,
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    textAlign: 'center',
  },
  titleCompact: {
    fontSize: 14,
  },
  description: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 5,
    maxWidth: 260,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    marginTop: 16,
  },
  actionCompact: {
    marginTop: 12,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  actionText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
});
