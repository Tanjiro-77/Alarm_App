import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatCountdown, formatTimeParts, pad2 } from '../utils/time';
import { audioEngine } from '../services/audioEngine';
import { useCompactMetrics } from '../hooks/useResponsive';
import { withAlpha } from './LiquidGlass';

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

let LightSensor = null;
try {
  LightSensor = require('expo-sensors').LightSensor;
} catch {
  LightSensor = null;
}

const NIGHTSTAND_KEY = '@mornix_nightstand_v1';
const DIM_LEVELS = [0.25, 0.5, 0.75, 1.0];
const ACCENT_OPTIONS = [
  { key: 'theme', label: 'Theme', color: null },
  { key: 'amber', label: 'Amber', color: '#FF9F1C' },
  { key: 'vermilion', label: 'Blue', color: '#0A84FF' },
  { key: 'ice', label: 'Ice', color: '#6CD4FF' },
  { key: 'crimson', label: 'Dim Red', color: '#D93848' },
];
const ACCENT_KEYS = ACCENT_OPTIONS.map((a) => a.key);
const SCALE_TICKS = Array.from({ length: 17 }, (_, i) => i);

export default function NightstandModal({
  visible,
  onClose,
  now,
  use24Hour,
  nextAlarmInfo,
  theme,
}) {
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const [dimLevel, setDimLevel] = useState(0.75);
  const [autoDim, setAutoDim] = useState(false);
  const [accentKey, setAccentKey] = useState('theme');
  const [rainActive, setRainActive] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);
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
      setDockVisible(true);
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

  // Ambient Light-Sensor Bedside Auto-Dim (graceful fallback if unavailable)
  useEffect(() => {
    if (!visible || !autoDim || Platform.OS === 'web' || !LightSensor) return;
    let sub = null;
    try {
      LightSensor.setUpdateInterval(1000);
      sub = LightSensor.addListener(({ illuminance }) => {
        if (typeof illuminance !== 'number') return;
        const target =
          illuminance < 5 ? 0.12 : illuminance < 25 ? 0.25 : illuminance < 120 ? 0.5 : 0.78;
        setDimLevel((prev) => (Math.abs(prev - target) >= 0.08 ? target : prev));
      });
    } catch {
      // Sensor unavailable on this device
    }
    return () => sub?.remove?.();
  }, [visible, autoDim]);

  const themeAccent = theme?.accent || '#0A84FF';
  const activePreset =
    ACCENT_OPTIONS.find((opt) => opt.key === accentKey) || ACCENT_OPTIONS[0];
  const displayAccent = activePreset.color || themeAccent;

  const parts = formatTimeParts(now.getHours(), now.getMinutes(), use24Hour);
  const secs = pad2(now.getSeconds());
  const dateStr = now
    .toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    })
    .toUpperCase();

  const nextAlarmLabel = useMemo(() => {
    if (!nextAlarmInfo) return null;
    const p = formatTimeParts(
      nextAlarmInfo.alarm.hour,
      nextAlarmInfo.alarm.minute,
      use24Hour
    );
    const timeStr = `${p.time}${p.period ? ` ${p.period}` : ''}`;
    return `${timeStr} · ${formatCountdown(nextAlarmInfo.nextDate, now)}`;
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

  const clockSize = ui.isTiny ? 68 : ui.isSmall ? 80 : 94;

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
            paddingTop: Math.max(insets.top, 20) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 16,
          },
        ]}
      >
        {/* Subtle razor horizon rules (pitch #000000 OLED interior) */}
        <View
          pointerEvents="none"
          style={[
            styles.topHorizonLine,
            { backgroundColor: withAlpha(displayAccent, 0.24) },
          ]}
        />

        {/* Top Instrument Header */}
        <View style={styles.topBar}>
          <View style={styles.statusTag}>
            <View
              style={[
                styles.liveLed,
                { backgroundColor: displayAccent },
              ]}
            />
            <Text style={styles.statusText}>BEDSIDE · DOCK</Text>
          </View>

          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close bedside clock"
            style={({ pressed }) => [
              styles.closeKey,
              {
                opacity: pressed ? 0.65 : 1,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
          >
            <Ionicons name="close" size={19} color="rgba(255,255,255,0.82)" />
          </Pressable>
        </View>

        {/* Pitch-OLED Braun Bedside Clock Face (tap to toggle dock) */}
        <Pressable
          onPress={() => setDockVisible((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={dockVisible ? 'Hide bedside controls' : 'Show bedside controls'}
          style={[
            styles.clockCenter,
            { transform: [{ translateX: driftX }, { translateY: driftY }] },
          ]}
        >
          <Text style={styles.dateText}>{dateStr}</Text>

          <View style={styles.timeRow}>
            <Text
              style={[
                styles.hugeTime,
                {
                  color: displayAccent,
                  fontSize: clockSize,
                  lineHeight: Math.round(clockSize * 1.04),
                },
              ]}
            >
              {parts.time}
            </Text>
            <View style={styles.sideCol}>
              <Text style={[styles.secsText, { color: withAlpha(displayAccent, 0.68) }]}>
                {secs}
              </Text>
              <View
                style={[
                  styles.sideDivider,
                  { backgroundColor: withAlpha(displayAccent, 0.24) },
                ]}
              />
              {!!parts.period ? (
                <Text style={styles.periodText}>{parts.period}</Text>
              ) : (
                <Text style={styles.periodText}>24H</Text>
              )}
            </View>
          </View>

          {/* Precision calibration tick ruler */}
          <View style={styles.tickRule} pointerEvents="none">
            {SCALE_TICKS.map((idx) => {
              const isMajor = idx % 4 === 0;
              const isCenter = idx === 8;
              return (
                <View
                  key={idx}
                  style={[
                    styles.tickMark,
                    {
                      height: isCenter ? 10 : isMajor ? 7 : 4,
                      backgroundColor: isCenter
                        ? displayAccent
                        : isMajor
                        ? 'rgba(255,255,255,0.22)'
                        : 'rgba(255,255,255,0.09)',
                    },
                  ]}
                />
              );
            })}
          </View>

          {/* Next Alarm Telemetry Badge */}
          {nextAlarmLabel ? (
            <View
              style={[
                styles.alarmBadge,
                { borderColor: withAlpha(displayAccent, 0.3) },
              ]}
            >
              <View
                style={[styles.alarmLedRail, { backgroundColor: displayAccent }]}
              />
              <Ionicons
                name="alarm-outline"
                size={13}
                color={withAlpha(displayAccent, 0.9)}
              />
              <Text style={[styles.alarmPrefix, { color: withAlpha(displayAccent, 0.85) }]}>
                NEXT
              </Text>
              <View style={styles.alarmSep} />
              <Text style={styles.nextAlarmText}>{nextAlarmLabel}</Text>
            </View>
          ) : (
            <View style={styles.noAlarmBadge}>
              <View style={styles.noAlarmDot} />
              <Text style={styles.noAlarmText}>NO ACTIVE ALARM</Text>
            </View>
          )}
        </Pressable>

        {/* Bottom Braun Dock Console */}
        {dockVisible ? (
          <View style={styles.bottomDock}>
            <View
              pointerEvents="none"
              style={[
                styles.dockAccentStrip,
                { backgroundColor: withAlpha(displayAccent, 0.65) },
              ]}
            />

            {/* Dimness Rocker */}
            <View style={styles.controlBlock}>
              <View style={styles.blockHeader}>
                <Text style={styles.blockEyebrow}>BRIGHTNESS</Text>
                <Text style={[styles.blockValue, { color: displayAccent }]}>
                  {Math.round(dimLevel * 100)}%
                </Text>
              </View>
              <View style={styles.dimTrack}>
                {DIM_LEVELS.map((lvl) => {
                  const active = !autoDim && Math.abs(dimLevel - lvl) < 0.05;
                  return (
                    <Pressable
                      key={lvl}
                      onPress={() => {
                        setAutoDim(false);
                        setDimLevel(lvl);
                      }}
                      hitSlop={4}
                      accessibilityRole="button"
                      accessibilityLabel={`Brightness ${Math.round(lvl * 100)} percent`}
                      style={({ pressed }) => [
                        styles.dimKey,
                        active && {
                          backgroundColor: withAlpha(displayAccent, 0.16),
                          borderColor: withAlpha(displayAccent, 0.56),
                        },
                        {
                          opacity: pressed ? 0.65 : 1,
                          transform: [{ scale: pressed ? 0.97 : 1 }],
                        },
                      ]}
                    >
                      {active && (
                        <View
                          style={[styles.keyLed, { backgroundColor: displayAccent }]}
                        />
                      )}
                      <Text
                        style={[
                          styles.dimKeyText,
                          active && { color: displayAccent },
                        ]}
                      >
                        {Math.round(lvl * 100)}%
                      </Text>
                    </Pressable>
                  );
                })}
                {LightSensor && Platform.OS !== 'web' && (
                  <Pressable
                    onPress={() => setAutoDim((prev) => !prev)}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel="Auto brightness from light sensor"
                    style={({ pressed }) => [
                      styles.dimKey,
                      autoDim && {
                        backgroundColor: withAlpha(displayAccent, 0.16),
                        borderColor: withAlpha(displayAccent, 0.56),
                      },
                      {
                        opacity: pressed ? 0.65 : 1,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    {autoDim && (
                      <View
                        style={[styles.keyLed, { backgroundColor: displayAccent }]}
                      />
                    )}
                    <Text
                      style={[
                        styles.dimKeyText,
                        autoDim && { color: displayAccent },
                      ]}
                    >
                      AUTO
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>

            <View style={styles.dockDivider} />

            {/* Phosphor Color Presets */}
            <View style={styles.controlBlock}>
              <View style={styles.blockHeader}>
                <Text style={styles.blockEyebrow}>PHOSPHOR</Text>
                <Text style={[styles.blockValue, { color: displayAccent }]}>
                  {activePreset.label.toUpperCase()}
                </Text>
              </View>
              <View style={styles.swatchRow}>
                {ACCENT_OPTIONS.map((opt) => {
                  const swatchColor = opt.color || themeAccent;
                  const active = accentKey === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setAccentKey(opt.key)}
                      hitSlop={4}
                      accessibilityRole="button"
                      accessibilityLabel={`Bedside accent ${opt.label}`}
                      style={({ pressed }) => [
                        styles.swatchChip,
                        active && {
                          borderColor: withAlpha(swatchColor, 0.72),
                          backgroundColor: withAlpha(swatchColor, 0.16),
                        },
                        {
                          opacity: pressed ? 0.65 : 1,
                          transform: [{ scale: pressed ? 0.96 : 1 }],
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.swatchBar,
                          { backgroundColor: swatchColor },
                        ]}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.dockDivider} />

            {/* Hardware Action Keys */}
            <View style={styles.actionRow}>
              <Pressable
                onPress={toggleRain}
                accessibilityRole="button"
                accessibilityLabel={
                  rainActive ? 'Stop rain ambience' : 'Start sleep rain ambience'
                }
                style={({ pressed }) => [
                  styles.rainKey,
                  rainActive && {
                    borderColor: withAlpha(displayAccent, 0.56),
                    backgroundColor: withAlpha(displayAccent, 0.14),
                  },
                  {
                    opacity: pressed ? 0.72 : 1,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                  },
                ]}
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
                  {rainActive ? 'RAIN · 45M' : 'SLEEP RAIN'}
                </Text>
              </Pressable>

              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Dismiss bedside mode"
                style={({ pressed }) => [
                  styles.exitKey,
                  {
                    opacity: pressed ? 0.72 : 1,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                  },
                ]}
              >
                <Ionicons
                  name="chevron-down"
                  size={15}
                  color="rgba(255,255,255,0.82)"
                />
                <Text style={styles.exitText}>EXIT</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => setDockVisible(true)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Show bedside controls"
            style={styles.hiddenHintWrap}
          >
            <View style={styles.hiddenHintBar} />
            <Text style={styles.hiddenHintText}>TAP CLOCK FOR CONTROLS</Text>
          </Pressable>
        )}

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
    paddingHorizontal: 18,
  },
  topHorizonLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: '#0A0A0D',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.11)',
  },
  liveLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    color: 'rgba(255,255,255,0.72)',
    letterSpacing: 1.6,
  },
  closeKey: {
    width: 40,
    height: 40,
    borderRadius: 18,
    backgroundColor: '#121215',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockCenter: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  dateText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    color: 'rgba(255,255,255,0.44)',
    letterSpacing: 2.0,
    marginBottom: 10,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hugeTime: {
    fontFamily: 'Ubuntu_700Bold',
    letterSpacing: -3.5,
    fontVariant: ['tabular-nums'],
  },
  sideCol: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 6,
  },
  secsText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 21,
    fontVariant: ['tabular-nums'],
  },
  sideDivider: {
    width: 24,
    height: 1,
  },
  periodText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 1.2,
    color: 'rgba(255,255,255,0.48)',
  },
  tickRule: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    width: 210,
    marginTop: 18,
    marginBottom: 22,
  },
  tickMark: {
    width: 1,
    borderRadius: 1,
  },
  alarmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingLeft: 12,
    paddingRight: 14,
    borderRadius: 999,
    backgroundColor: '#0A0A0D',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  alarmLedRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  alarmPrefix: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
  },
  alarmSep: {
    width: 1,
    height: 11,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  nextAlarmText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.78)',
    fontVariant: ['tabular-nums'],
  },
  noAlarmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#000000',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  noAlarmDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  noAlarmText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.5,
    color: 'rgba(255,255,255,0.34)',
  },
  bottomDock: {
    borderRadius: 22,
    backgroundColor: '#09090C',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.11)',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  dockAccentStrip: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 2,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  controlBlock: {
    gap: 8,
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  blockEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.5,
    color: 'rgba(255,255,255,0.42)',
  },
  blockValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  dimTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    padding: 3,
    borderRadius: 24,
    backgroundColor: '#050507',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  dimKey: {
    flex: 1,
    height: 32,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  keyLed: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dimKeyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    color: 'rgba(255,255,255,0.44)',
    fontVariant: ['tabular-nums'],
  },
  dockDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  swatchChip: {
    flex: 1,
    height: 30,
    borderRadius: 14,
    backgroundColor: '#111116',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchBar: {
    width: 18,
    height: 6,
    borderRadius: 3,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rainKey: {
    flex: 1,
    height: 44,
    borderRadius: 18,
    backgroundColor: '#111116',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
  },
  rainText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 1.3,
    color: 'rgba(255,255,255,0.72)',
  },
  exitKey: {
    height: 44,
    borderRadius: 18,
    backgroundColor: '#16161C',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 20,
  },
  exitText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 1.3,
    color: 'rgba(255,255,255,0.86)',
  },
  hiddenHintWrap: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  hiddenHintBar: {
    width: 36,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  hiddenHintText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.6,
    color: 'rgba(255,255,255,0.28)',
  },
});
