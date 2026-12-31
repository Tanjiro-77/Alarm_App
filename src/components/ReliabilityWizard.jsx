import React, { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { isLightSurface, withAlpha } from './LiquidGlass';

const OEM_GUIDES = [
  {
    key: 'xiaomi',
    label: 'Xiaomi / MIUI',
    steps: 'App Info → Battery Saver → No restrictions · Enable Autostart · Lock Mornix in Recents.',
  },
  {
    key: 'samsung',
    label: 'Samsung',
    steps: 'App Info → Battery → Unrestricted · Device Care → Never sleeping apps → Add Mornix.',
  },
  {
    key: 'oneplus',
    label: 'OnePlus',
    steps: 'App Info → Battery usage → Allow background activity + Allow foreground · Lock in Recents.',
  },
  {
    key: 'realme',
    label: 'Realme / Oppo',
    steps: 'App Info → Battery usage → Allow background & Auto launch · Disable Sleep Standby Optimization.',
  },
  {
    key: 'vivo',
    label: 'Vivo / iQOO',
    steps: 'App Info → Battery → Unrestricted · iManager → App Manager → Enable Autostart.',
  },
  {
    key: 'pixel',
    label: 'Pixel / Moto',
    steps: 'App Info → App battery usage → Unrestricted · Allow Alarms & Reminders.',
  },
];

export default function ReliabilityWizard({
  diag,
  theme,
  onGrantPermissions,
  onTestAlarm,
  haptic,
}) {
  const [oemKey, setOemKey] = useState('xiaomi');
  const activeOem = OEM_GUIDES.find((g) => g.key === oemKey) || OEM_GUIDES[0];
  const granted = diag?.permissionStatus === 'granted';
  const hasScheduled = (diag?.scheduledCount || 0) > 0;
  const isAndroid = Platform.OS === 'android';
  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);

  const successColor = theme.success;
  const warningColor = theme.warning;
  const dangerColor = theme.danger;
  const infoColor = theme.info;
  const accentEnd = theme.accentGradEnd || theme.secondary || theme.accent;
  const textOnAccent = theme.textOnAccent || '#FFFFFF';
  const statusColor = granted ? successColor : warningColor;
  const sunkenBg = theme.surfaceSunken || theme.cardElevated || theme.card;
  const borderCol = theme.cardBorder;

  const openSystemSettings = async () => {
    haptic?.('light');
    try {
      await Linking.openSettings();
    } catch {
      // ignore on unsupported platforms
    }
  };

  const steps = [
    {
      index: '01',
      state: granted ? 'pass' : 'fail',
      badge: granted ? 'PASS' : 'FIX',
      label: 'Notifications & Exact Alarms',
      sub: granted ? 'Permission active' : 'Tap to grant required access',
      onPress: granted ? undefined : onGrantPermissions,
    },
    {
      index: '02',
      state: hasScheduled ? 'pass' : 'warn',
      badge: hasScheduled ? 'PASS' : 'IDLE',
      label: 'Scheduled Rings',
      sub: hasScheduled
        ? `${diag.scheduledCount} triggers queued`
        : 'Add an alarm to arm scheduler',
      onPress: undefined,
    },
    ...(isAndroid
      ? [
          {
            index: '03',
            state: 'check',
            badge: 'MANUAL',
            label: 'Battery: Unrestricted',
            sub: 'Open App Info → Battery → Unrestricted',
            onPress: openSystemSettings,
          },
        ]
      : []),
  ];

  const autoPassed = (granted ? 1 : 0) + (hasScheduled ? 1 : 0);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: granted
            ? withAlpha(successColor, isLight ? 0.34 : 0.38)
            : withAlpha(warningColor, isLight ? 0.38 : 0.44),
        },
      ]}
    >
      {/* Top Diagnostic Signal Strip */}
      <LinearGradient
        pointerEvents="none"
        colors={
          granted ? [successColor, infoColor] : [warningColor, theme.accent]
        }
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.topStrip}
      />

      {/* Console Header */}
      <View style={styles.header}>
        <View
          style={[
            styles.iconWrap,
            {
              backgroundColor: withAlpha(statusColor, isLight ? 0.12 : 0.16),
              borderColor: withAlpha(statusColor, 0.4),
            },
          ]}
        >
          <Ionicons
            name={granted ? 'shield-checkmark-outline' : 'shield-outline'}
            size={20}
            color={statusColor}
          />
        </View>
        <View style={styles.headerText}>
          <View style={styles.eyebrowRow}>
            <View
              style={[
                styles.statusLed,
                {
                  backgroundColor: statusColor,
                  shadowColor: statusColor,
                  shadowOpacity: 0.75,
                  shadowRadius: 4,
                  shadowOffset: { width: 0, height: 0 },
                },
              ]}
            />
            <Text style={[styles.eyebrow, { color: statusColor }]}>
              SYSTEM DIAGNOSTICS
            </Text>
          </View>
          <Text style={[styles.title, { color: theme.text }]}>
            Alarm Reliability Check
          </Text>
          <Text style={[styles.sub, { color: theme.textSecondary }]}>
            Make sure Mornix rings even when locked or on Silent
          </Text>
        </View>
        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: withAlpha(statusColor, isLight ? 0.12 : 0.15),
              borderColor: withAlpha(statusColor, 0.42),
            },
          ]}
        >
          <Text style={[styles.statusPillText, { color: statusColor }]}>
            {granted ? 'OK' : 'WARN'}
          </Text>
        </View>
      </View>

      {/* Segmented Readiness Progress Rail */}
      <View
        style={[
          styles.railPanel,
          { backgroundColor: sunkenBg, borderColor: borderCol },
        ]}
      >
        <View style={styles.railMeta}>
          <Text style={[styles.railTitle, { color: theme.textMuted }]}>
            READINESS RAIL
          </Text>
          <Text style={[styles.railCount, { color: theme.text }]}>
            {autoPassed}/2 AUTO PASS
          </Text>
        </View>
        <View style={styles.railSegments}>
          {steps.map((step) => {
            const segColor =
              step.state === 'pass'
                ? successColor
                : step.state === 'fail'
                  ? dangerColor
                  : step.state === 'warn'
                    ? warningColor
                    : infoColor;
            return (
              <View
                key={step.index}
                style={[
                  styles.railSeg,
                  {
                    backgroundColor:
                      step.state === 'check'
                        ? withAlpha(segColor, 0.35)
                        : segColor,
                  },
                ]}
              />
            );
          })}
        </View>
      </View>

      {/* Numbered Diagnostic Step Cards */}
      <View style={styles.checks}>
        {steps.map((step) => (
          <CheckRow
            key={step.index}
            index={step.index}
            state={step.state}
            badge={step.badge}
            label={step.label}
            sub={step.sub}
            onPress={step.onPress}
            theme={theme}
            sunkenBg={sunkenBg}
            borderCol={borderCol}
            isLight={isLight}
          />
        ))}
      </View>

      {/* Android OEM Battery Optimization One-Tap Guide */}
      {isAndroid && (
        <View
          style={[
            styles.railPanel,
            { backgroundColor: sunkenBg, borderColor: borderCol, gap: 8 },
          ]}
        >
          <View style={styles.railMeta}>
            <Text style={[styles.railTitle, { color: theme.textMuted }]}>
              OEM BATTERY GUIDE
            </Text>
            <Text style={[styles.railCount, { color: theme.accent }]}>
              {activeOem.label.toUpperCase()}
            </Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {OEM_GUIDES.map((guide) => {
              const selected = guide.key === oemKey;
              return (
                <Pressable
                  key={guide.key}
                  onPress={() => {
                    haptic?.('light');
                    setOemKey(guide.key);
                  }}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: selected ? withAlpha(theme.accent, 0.2) : 'transparent',
                    borderWidth: 1,
                    borderColor: selected ? withAlpha(theme.accent, 0.5) : borderCol,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: 'Ubuntu_700Bold',
                      fontSize: 11,
                      color: selected ? theme.accent : theme.textSecondary,
                    }}
                  >
                    {guide.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Text
            style={{
              fontFamily: 'Ubuntu_400Regular',
              fontSize: 12,
              lineHeight: 17,
              color: theme.textSecondary,
            }}
          >
            {activeOem.steps}
          </Text>
        </View>
      )}

      {/* Hardware Action Controls */}
      <View style={styles.actions}>
        <Pressable
          onPress={onTestAlarm}
          accessibilityRole="button"
          accessibilityLabel="Test Lock-Screen Alarm (5s)"
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              opacity: pressed ? 0.88 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <LinearGradient
            colors={[theme.accent, accentEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.primaryGrad}
          >
            <Ionicons name="notifications-outline" size={16} color={textOnAccent} />
            <Text style={[styles.primaryText, { color: textOnAccent }]}>
              Test Lock-Screen Alarm (5s)
            </Text>
          </LinearGradient>
        </Pressable>

        {(!granted || isAndroid) && (
          <View style={styles.secondaryRow}>
            {!granted && (
              <Pressable
                onPress={onGrantPermissions}
                accessibilityRole="button"
                accessibilityLabel="Grant Alarm Permissions"
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  {
                    backgroundColor: withAlpha(theme.accent, isLight ? 0.1 : 0.14),
                    borderColor: withAlpha(theme.accent, 0.45),
                    opacity: pressed ? 0.72 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                <Ionicons name="key-outline" size={14} color={theme.accent} />
                <Text style={[styles.secondaryText, { color: theme.accent }]}>
                  Grant Access
                </Text>
              </Pressable>
            )}
            {isAndroid && (
              <Pressable
                onPress={openSystemSettings}
                accessibilityRole="button"
                accessibilityLabel="Open System Settings"
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  {
                    backgroundColor: sunkenBg,
                    borderColor: borderCol,
                    opacity: pressed ? 0.72 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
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
        )}
      </View>
    </View>
  );
}

function CheckRow({
  index,
  state,
  badge,
  label,
  sub,
  onPress,
  theme,
  sunkenBg,
  borderCol,
  isLight,
}) {
  const tone =
    state === 'pass'
      ? theme.success
      : state === 'fail'
        ? theme.danger
        : state === 'warn'
          ? theme.warning
          : theme.info;

  const content = (
    <>
      <View style={styles.stepLeft}>
        <View
          style={[
            styles.stepLed,
            {
              backgroundColor: tone,
              shadowColor: tone,
              shadowOpacity: state === 'pass' || state === 'fail' ? 0.7 : 0,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 0 },
            },
          ]}
        />
        <Text style={[styles.stepIndex, { color: theme.textMuted }]}>{index}</Text>
      </View>

      <View style={styles.checkBody}>
        <Text style={[styles.checkLabel, { color: theme.text }]}>{label}</Text>
        <Text style={[styles.checkSub, { color: theme.textMuted }]}>{sub}</Text>
      </View>

      <View
        style={[
          styles.stepBadge,
          {
            backgroundColor: withAlpha(tone, isLight ? 0.11 : 0.15),
            borderColor: withAlpha(tone, 0.38),
          },
        ]}
      >
        <Text style={[styles.stepBadgeText, { color: tone }]}>{badge}</Text>
      </View>

      {onPress && (
        <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
      )}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${sub}`}
        style={({ pressed }) => [
          styles.checkRow,
          {
            backgroundColor: sunkenBg,
            borderColor:
              state === 'fail' ? withAlpha(theme.danger, 0.4) : borderCol,
            opacity: pressed ? 0.72 : 1,
          },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.checkRow,
        {
          backgroundColor: sunkenBg,
          borderColor: borderCol,
        },
      ]}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  topStrip: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  statusLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.4,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15.5,
    letterSpacing: -0.3,
  },
  sub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 16,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignSelf: 'flex-start',
  },
  statusPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1,
  },
  railPanel: {
    marginHorizontal: 14,
    marginBottom: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 7,
  },
  railMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  railTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
  },
  railCount: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },
  railSegments: {
    flexDirection: 'row',
    gap: 5,
  },
  railSeg: {
    flex: 1,
    height: 5,
    borderRadius: 2.5,
  },
  checks: {
    gap: 7,
    paddingHorizontal: 14,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 30,
  },
  stepLed: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  stepIndex: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.6,
  },
  checkBody: {
    flex: 1,
    minWidth: 0,
  },
  checkLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
  checkSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 1,
  },
  stepBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.9,
  },
  actions: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 8,
  },
  primaryBtn: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  primaryGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  primaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 0.3,
  },
});
