import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { isLightSurface, withAlpha } from './LiquidGlass';

export default function ReliabilityWizard({
  diag,
  theme,
  onGrantPermissions,
  onTestAlarm,
  haptic,
}) {
  const granted = diag?.permissionStatus === 'granted';
  const hasScheduled = (diag?.scheduledCount || 0) > 0;
  const statusColor = granted ? theme.success || '#10B981' : theme.accent;
  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);

  const openSystemSettings = async () => {
    haptic?.('light');
    try {
      await Linking.openSettings();
    } catch {
      // ignore on unsupported platforms
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isLight
            ? 'rgba(255,255,255,0.74)'
            : withAlpha(theme.card, 0.76, 'rgba(18,24,40,0.76)'),
          borderColor: isLight
            ? withAlpha(statusColor, 0.28, 'rgba(255,255,255,0.88)')
            : withAlpha(statusColor, 0.34),
          shadowColor: isLight ? '#0F172A' : '#000000',
          shadowOpacity: isLight ? 0.08 : 0.3,
        },
      ]}
    >
      {/* Liquid Glass primary sheen */}
      <LinearGradient
        pointerEvents="none"
        colors={
          isLight
            ? ['rgba(255,255,255,0.76)', 'rgba(244,248,255,0.22)', 'rgba(218,228,252,0.06)']
            : ['rgba(224,236,255,0.14)', 'rgba(156,184,240,0.03)', 'rgba(8,12,24,0.02)']
        }
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[withAlpha(statusColor, isLight ? 0.09 : 0.16), 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          styles.innerBevel,
          { borderColor: isLight ? 'rgba(255,255,255,0.75)' : 'rgba(220,234,255,0.1)' },
        ]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[
          'transparent',
          isLight ? 'rgba(255,255,255,0.96)' : 'rgba(232,242,255,0.44)',
          'transparent',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.specularTop}
      />

      <View style={styles.header}>
        <View
          style={[
            styles.iconWrap,
            {
              backgroundColor: withAlpha(statusColor, isLight ? 0.14 : 0.2),
              borderColor: withAlpha(statusColor, isLight ? 0.28 : 0.36),
            },
          ]}
        >
          <Ionicons
            name={granted ? 'shield-checkmark' : 'shield-outline'}
            size={20}
            color={statusColor}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.text }]}>Alarm Reliability Check</Text>
          <Text style={[styles.sub, { color: theme.textSecondary }]}>
            Make sure Mornix rings even when locked or on Silent
          </Text>
        </View>
      </View>

      <View style={styles.checks}>
        <CheckRow
          ok={granted}
          label="Notifications & Exact Alarms"
          sub={granted ? 'Permission active' : 'Tap to grant required access'}
          onPress={granted ? undefined : onGrantPermissions}
          theme={theme}
          isLight={isLight}
        />
        <CheckRow
          ok={hasScheduled}
          label="Scheduled Rings"
          sub={hasScheduled ? `${diag.scheduledCount} triggers queued` : 'Add an alarm to arm scheduler'}
          theme={theme}
          isLight={isLight}
        />
        {Platform.OS === 'android' && (
          <CheckRow
            ok={false}
            neutral
            label="Battery: Unrestricted"
            sub="Open App Info → Battery → Unrestricted"
            onPress={openSystemSettings}
            theme={theme}
            isLight={isLight}
          />
        )}
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={onTestAlarm}
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              shadowColor: theme.accent,
              opacity: pressed ? 0.88 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <LinearGradient
            colors={[theme.accent, theme.accentGradEnd || theme.secondary || theme.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.primaryGrad}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', 'rgba(255,255,255,0.48)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.btnSpecularTop}
            />
            <Ionicons name="notifications-outline" size={15} color="#FFFFFF" />
            <Text style={styles.primaryText}>Test Lock-Screen Alarm (5s)</Text>
          </LinearGradient>
        </Pressable>
        {Platform.OS === 'android' && (
          <Pressable
            onPress={openSystemSettings}
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                backgroundColor: isLight ? 'rgba(15,23,42,0.05)' : 'rgba(255,255,255,0.07)',
                borderColor: isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.16)',
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Ionicons name="settings-outline" size={14} color={theme.textSecondary} />
            <Text style={[styles.secondaryText, { color: theme.textSecondary }]}>
              Open Settings
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function CheckRow({ ok, neutral, label, sub, onPress, theme, isLight }) {
  const iconName = ok ? 'checkmark-circle' : neutral ? 'battery-charging-outline' : 'alert-circle';
  const iconColor = ok ? theme.success || '#10B981' : neutral ? theme.accent : '#F59E0B';
  const Row = onPress ? Pressable : View;
  return (
    <Row
      onPress={onPress}
      style={({ pressed }) => [
        styles.checkRow,
        {
          backgroundColor: isLight ? 'rgba(255,255,255,0.58)' : 'rgba(255,255,255,0.045)',
          borderColor: isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.10)',
          opacity: onPress && pressed ? 0.72 : 1,
        },
      ]}
    >
      <Ionicons name={iconName} size={18} color={iconColor} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.checkLabel, { color: theme.text }]}>{label}</Text>
        <Text style={[styles.checkSub, { color: theme.textMuted }]}>{sub}</Text>
      </View>
      {onPress && <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />}
    </Row>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  innerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 23,
    borderWidth: StyleSheet.hairlineWidth,
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15.5,
  },
  sub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  checks: {
    gap: 8,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  checkLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  checkSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  primaryBtn: {
    flex: 1,
    borderRadius: 999,
    overflow: 'hidden',
    shadowOpacity: 0.34,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  primaryGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    position: 'relative',
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  primaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
  },
  secondaryText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
});
