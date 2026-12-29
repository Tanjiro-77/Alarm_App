import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatCountdown, formatTimeParts, pad2 } from '../utils/time';
import { audioEngine } from '../services/audioEngine';
import { LiquidGlass, withAlpha } from './LiquidGlass';

let KeepAwake = null;
try {
  KeepAwake = require('expo-keep-awake');
} catch {
  KeepAwake = null;
}

let Brightness = null;
try {
  Brightness = require('expo-brightness');
} catch {
  Brightness = null;
}

const NIGHTSTAND_KEY = '@mornix_nightstand_v1';
const DIM_LEVELS = [0.25, 0.5, 0.75, 1.0];
const ACCENT_OPTIONS = [
  { key: 'theme', label: 'Theme', color: null },
  { key: 'amber', label: 'Amber', color: '#F5AD42' },
  { key: 'crimson', label: 'Red', color: '#FF5370' },
  { key: 'ice', label: 'Ice', color: '#7CC6FF' },
  { key: 'sage', label: 'Sage', color: '#4CC39B' },
];
const ACCENT_KEYS = ACCENT_OPTIONS.map((a) => a.key);

export default function NightstandModal({
  visible,
  onClose,
  now,
  use24Hour,
  nextAlarmInfo,
  theme,
}) {
  const insets = useSafeAreaInsets();
  const [dimLevel, setDimLevel] = useState(0.75);
  const [accentKey, setAccentKey] = useState('theme');
  const [rainActive, setRainActive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const originalBrightnessRef = useRef(null);

  // Load persisted nightstand preferences on mount
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(NIGHTSTAND_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw);
        if (typeof parsed.dimLevel === 'number' && DIM_LEVELS.includes(parsed.dimLevel)) {
          setDimLevel(parsed.dimLevel);
        }
        if (typeof parsed.accentKey === 'string' && ACCENT_KEYS.includes(parsed.accentKey)) {
          setAccentKey(parsed.accentKey);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist dim level and bedside accent when changed
  useEffect(() => {
    if (loaded) {
      AsyncStorage.setItem(
        NIGHTSTAND_KEY,
        JSON.stringify({ dimLevel, accentKey })
      ).catch(() => {});
    }
  }, [loaded, dimLevel, accentKey]);

  // Keep awake + capture/restore device brightness while visible
  useEffect(() => {
    if (!visible) {
      audioEngine.stopSleepAmbience();
      setRainActive(false);
      if (Platform.OS !== 'web' && originalBrightnessRef.current !== null) {
        Brightness?.setBrightnessAsync?.(originalBrightnessRef.current).catch?.(() => {});
        originalBrightnessRef.current = null;
      }
      return;
    }

    if (Platform.OS !== 'web') {
      KeepAwake?.activateKeepAwakeAsync?.('nightstand').catch?.(() => {});
      if (originalBrightnessRef.current === null && Brightness?.getBrightnessAsync) {
        Brightness.getBrightnessAsync()
          .then((val) => {
            originalBrightnessRef.current = val;
          })
          .catch(() => {});
      }
    }

    return () => {
      if (Platform.OS !== 'web') {
        KeepAwake?.deactivateKeepAwake?.('nightstand').catch?.(() => {});
        if (originalBrightnessRef.current !== null) {
          Brightness?.setBrightnessAsync?.(originalBrightnessRef.current).catch?.(() => {});
          originalBrightnessRef.current = null;
        }
      }
    };
  }, [visible]);

  // Apply brightness whenever dimLevel changes while open
  useEffect(() => {
    if (visible && Platform.OS !== 'web') {
      Brightness?.setBrightnessAsync?.(dimLevel).catch?.(() => {});
    }
  }, [visible, dimLevel]);

  const themeAccent = theme?.accent || '#6394FF';
  const activePreset =
    ACCENT_OPTIONS.find((opt) => opt.key === accentKey) || ACCENT_OPTIONS[0];
  const displayAccent = activePreset.color || themeAccent;

  const parts = formatTimeParts(now.getHours(), now.getMinutes(), use24Hour);
  const secs = pad2(now.getSeconds());
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const nextAlarmLabel = useMemo(() => {
    if (!nextAlarmInfo) return null;
    const p = formatTimeParts(
      nextAlarmInfo.alarm.hour,
      nextAlarmInfo.alarm.minute,
      use24Hour
    );
    const timeStr = `${p.time}${p.period ? ` ${p.period}` : ''}`;
    return `${timeStr} • ${formatCountdown(nextAlarmInfo.nextDate, now)}`;
  }, [nextAlarmInfo, now, use24Hour]);

  // Gentle anti-burn-in drift (5-minute cycle, max 4px radius)
  const totalSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const driftAngle = ((totalSeconds % 300) / 300) * Math.PI * 2;
  const driftX = Math.sin(driftAngle) * 4;
  const driftY = Math.cos(driftAngle * 1.3) * 4;

  const toggleRain = async () => {
    if (rainActive) {
      await audioEngine.stopSleepAmbience();
      setRainActive(false);
    } else {
      await audioEngine.startSleepAmbience('sleep_rain', 0.45, 45);
      setRainActive(true);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          {
            paddingTop: Math.max(insets.top, 20) + 14,
            paddingBottom: Math.max(insets.bottom, 20) + 18,
          },
        ]}
      >
        {/* Ultra-subtle OLED-safe top/bottom horizon tint (center stays pure #000000) */}
        <LinearGradient
          pointerEvents="none"
          colors={[
            withAlpha(displayAccent, 0.08),
            'transparent',
            'transparent',
            withAlpha(displayAccent, 0.06),
          ]}
          locations={[0, 0.28, 0.72, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Floating Top Liquid Glass Controls */}
        <View style={styles.topBar}>
          <LiquidGlass
            tint="oled"
            intensity="pill"
            accentColor={displayAccent}
            borderColor="rgba(255,255,255,0.12)"
            contentStyle={styles.statusPillContent}
          >
            <View
              style={[
                styles.liveDot,
                { backgroundColor: withAlpha(displayAccent, 0.85) },
              ]}
            />
            <Ionicons name="moon-outline" size={12} color="rgba(255,255,255,0.58)" />
            <Text style={styles.statusText}>Bedside</Text>
          </LiquidGlass>

          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close bedside clock"
            style={({ pressed }) => ({ opacity: pressed ? 0.55 : 1 })}
          >
            <LiquidGlass
              tint="oled"
              intensity="pill"
              borderColor="rgba(255,255,255,0.16)"
              style={styles.closePill}
              contentStyle={styles.closePillContent}
            >
              <Ionicons name="close" size={19} color="rgba(255,255,255,0.84)" />
            </LiquidGlass>
          </Pressable>
        </View>

        {/* Pure OLED Clock Center */}
        <View
          style={[
            styles.clockCenter,
            { transform: [{ translateX: driftX }, { translateY: driftY }] },
          ]}
        >
          <View style={styles.timeRow}>
            <Text style={[styles.hugeTime, { color: displayAccent }]}>
              {parts.time}
            </Text>
            <View style={styles.sideCol}>
              <Text style={[styles.secsText, { color: displayAccent }]}>{secs}</Text>
              {!!parts.period && <Text style={styles.periodText}>{parts.period}</Text>}
            </View>
          </View>

          <Text style={styles.dateText}>{dateStr}</Text>

          {nextAlarmLabel ? (
            <LiquidGlass
              tint="oled"
              intensity="pill"
              accentColor={displayAccent}
              borderColor={withAlpha(displayAccent, 0.22)}
              style={styles.alarmPill}
              contentStyle={styles.alarmPillContent}
            >
              <Ionicons
                name="alarm-outline"
                size={13}
                color={withAlpha(displayAccent, 0.85)}
              />
              <Text style={styles.nextAlarmText}>{nextAlarmLabel}</Text>
            </LiquidGlass>
          ) : (
            <Text style={styles.noAlarmText}>No active alarm</Text>
          )}
        </View>

        {/* Floating Bottom Liquid Glass Dock */}
        <LiquidGlass
          tint="oled"
          intensity="elevated"
          radius={28}
          accentColor={displayAccent}
          borderColor="rgba(255,255,255,0.13)"
          style={styles.bottomDock}
          contentStyle={styles.bottomDockContent}
        >
          {/* Dimming Row */}
          <View style={styles.dimRow}>
            <Ionicons
              name="sunny-outline"
              size={14}
              color="rgba(255,255,255,0.42)"
            />
            <View style={styles.dimTrack}>
              {DIM_LEVELS.map((lvl) => {
                const active = dimLevel === lvl;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => setDimLevel(lvl)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Brightness ${Math.round(lvl * 100)} percent`}
                    style={({ pressed }) => [
                      styles.dimChipPressable,
                      { opacity: pressed ? 0.55 : 1 },
                    ]}
                  >
                    {active ? (
                      <LiquidGlass
                        tint="oled"
                        intensity="pill"
                        accentColor={displayAccent}
                        borderColor={withAlpha(displayAccent, 0.42)}
                        style={styles.dimChipActiveBg}
                        contentStyle={styles.dimChipInner}
                      >
                        <Text
                          style={[
                            styles.dimChipText,
                            { color: displayAccent, opacity: 1 },
                          ]}
                        >
                          {Math.round(lvl * 100)}%
                        </Text>
                      </LiquidGlass>
                    ) : (
                      <View style={styles.dimChipInner}>
                        <Text style={styles.dimChipText}>
                          {Math.round(lvl * 100)}%
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.dockDivider} />

          {/* Bedside Accent Color Toggle Row */}
          <View style={styles.accentRow}>
            <View style={styles.accentLabelWrap}>
              <Ionicons
                name="color-palette-outline"
                size={13}
                color="rgba(255,255,255,0.42)"
              />
              <Text style={styles.accentLabel}>{activePreset.label}</Text>
            </View>
            <View style={styles.swatchRow}>
              {ACCENT_OPTIONS.map((opt) => {
                const swatchColor = opt.color || themeAccent;
                const active = accentKey === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setAccentKey(opt.key)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Bedside accent ${opt.label}`}
                    style={({ pressed }) => [
                      styles.swatchRing,
                      active && {
                        borderColor: withAlpha(swatchColor, 0.72),
                        backgroundColor: withAlpha(swatchColor, 0.16),
                      },
                      { opacity: pressed ? 0.55 : 1 },
                    ]}
                  >
                    <View
                      style={[
                        styles.swatchDot,
                        { backgroundColor: swatchColor },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Action Pills: Rain Ambience + Dismiss Pill */}
          <View style={styles.actionRow}>
            <Pressable
              onPress={toggleRain}
              accessibilityRole="button"
              accessibilityLabel={
                rainActive ? 'Stop rain ambience' : 'Start sleep rain ambience'
              }
              style={({ pressed }) => [
                styles.rainPressable,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <LiquidGlass
                tint="oled"
                intensity="pill"
                accentColor={rainActive ? displayAccent : undefined}
                borderColor={
                  rainActive
                    ? withAlpha(displayAccent, 0.5)
                    : 'rgba(255,255,255,0.14)'
                }
                contentStyle={styles.actionPillContent}
              >
                <Ionicons
                  name={rainActive ? 'rainy' : 'rainy-outline'}
                  size={15}
                  color={rainActive ? displayAccent : 'rgba(255,255,255,0.62)'}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.rainText,
                    rainActive && { color: displayAccent },
                  ]}
                >
                  {rainActive ? 'Rain • 45m' : 'Sleep Rain'}
                </Text>
              </LiquidGlass>
            </Pressable>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Dismiss bedside mode"
              style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
            >
              <LiquidGlass
                tint="oled"
                intensity="pill"
                borderColor="rgba(255,255,255,0.18)"
                contentStyle={styles.dismissPillContent}
              >
                <Ionicons
                  name="chevron-down"
                  size={15}
                  color="rgba(255,255,255,0.78)"
                />
                <Text style={styles.dismissText}>Exit</Text>
              </LiquidGlass>
            </Pressable>
          </View>
        </LiquidGlass>

        {/* Software Dim Overlay (rendered last so it visibly dims OLED/Web content) */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: '#000000',
              opacity: Math.max(0, (1 - dimLevel) * 0.72),
            },
          ]}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusPillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 13,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.68)',
    letterSpacing: 0.3,
  },
  closePill: {
    width: 38,
    height: 38,
  },
  closePillContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockCenter: {
    alignItems: 'center',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hugeTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 84,
    letterSpacing: -3,
    fontVariant: ['tabular-nums'],
  },
  sideCol: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 4,
  },
  secsText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 19,
    opacity: 0.45,
    fontVariant: ['tabular-nums'],
  },
  periodText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.42)',
  },
  dateText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
    color: 'rgba(255,255,255,0.48)',
    marginTop: 4,
    letterSpacing: 0.2,
  },
  alarmPill: {
    marginTop: 22,
  },
  alarmPillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  nextAlarmText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.68)',
    fontVariant: ['tabular-nums'],
  },
  noAlarmText: {
    marginTop: 22,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.3)',
  },
  bottomDock: {
    alignSelf: 'stretch',
  },
  bottomDockContent: {
    paddingVertical: 15,
    paddingHorizontal: 16,
    gap: 13,
  },
  dimRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dimTrack: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  dimChipPressable: {
    flex: 1,
  },
  dimChipActiveBg: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  dimChipInner: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    color: 'rgba(255,255,255,0.42)',
    fontVariant: ['tabular-nums'],
  },
  dockDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
  accentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  accentLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  accentLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.52)',
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  swatchRing: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rainPressable: {
    flex: 1,
  },
  actionPillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  rainText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: 'rgba(255,255,255,0.68)',
  },
  dismissPillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    paddingHorizontal: 18,
  },
  dismissText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: 'rgba(255,255,255,0.82)',
  },
});
