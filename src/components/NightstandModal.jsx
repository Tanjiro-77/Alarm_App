import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatCountdown, formatTimeParts, pad2 } from '../utils/time';
import { audioEngine } from '../services/audioEngine';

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
  const [rainActive, setRainActive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const originalBrightnessRef = useRef(null);

  // Load persisted dim level on mount
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(NIGHTSTAND_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw);
        if (typeof parsed.dimLevel === 'number' && DIM_LEVELS.includes(parsed.dimLevel)) {
          setDimLevel(parsed.dimLevel);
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

  // Persist dim level when changed
  useEffect(() => {
    if (loaded) {
      AsyncStorage.setItem(NIGHTSTAND_KEY, JSON.stringify({ dimLevel })).catch(() => {});
    }
  }, [loaded, dimLevel]);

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
            paddingTop: Math.max(insets.top, 20) + 16,
            paddingBottom: Math.max(insets.bottom, 20) + 20,
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[`${theme.accent}16`, 'transparent', `${theme.accent}10`]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.statusRow}>
            <Ionicons name="moon-outline" size={13} color="rgba(255,255,255,0.45)" />
            <Text style={styles.statusText}>Bedside</Text>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close bedside clock"
            style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.35 : 0.7 }]}
          >
            <Ionicons name="close" size={22} color="#FFFFFF" />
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
            <Text style={[styles.hugeTime, { color: theme.accent }]}>{parts.time}</Text>
            <View style={styles.sideCol}>
              <Text style={[styles.secsText, { color: theme.accent }]}>{secs}</Text>
              {!!parts.period && <Text style={styles.periodText}>{parts.period}</Text>}
            </View>
          </View>

          <Text style={styles.dateText}>{dateStr}</Text>

          {nextAlarmLabel ? (
            <View style={styles.nextAlarmRow}>
              <Ionicons name="alarm-outline" size={14} color="rgba(255,255,255,0.48)" />
              <Text style={styles.nextAlarmText}>{nextAlarmLabel}</Text>
            </View>
          ) : (
            <Text style={styles.noAlarmText}>No active alarm</Text>
          )}
        </View>

        {/* Bottom Controls Glass Capsule */}
        <View
          style={[
            styles.bottomControls,
            {
              borderRadius: 28,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.12)',
              backgroundColor: 'rgba(255,255,255,0.05)',
              paddingVertical: 14,
              paddingHorizontal: 18,
              alignSelf: 'stretch',
            },
          ]}
        >
          <View style={styles.dimRow}>
            <Ionicons name="sunny-outline" size={14} color="rgba(255,255,255,0.35)" />
            {DIM_LEVELS.map((lvl) => {
              const active = dimLevel === lvl;
              return (
                <Pressable
                  key={lvl}
                  onPress={() => setDimLevel(lvl)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Brightness ${Math.round(lvl * 100)} percent`}
                  style={({ pressed }) => [
                    styles.dimChip,
                    active && { backgroundColor: `${theme.accent}22` },
                    { opacity: pressed ? 0.5 : 1 },
                  ]}
                >
                  <Text
                    style={[
                      styles.dimChipText,
                      active && { color: theme.accent, opacity: 1 },
                    ]}
                  >
                    {Math.round(lvl * 100)}%
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={toggleRain}
            accessibilityRole="button"
            accessibilityLabel={rainActive ? 'Stop rain ambience' : 'Start sleep rain ambience'}
            style={({ pressed }) => [
              styles.rainBtn,
              {
                borderColor: rainActive ? `${theme.accent}66` : 'rgba(255,255,255,0.12)',
                backgroundColor: rainActive ? `${theme.accent}14` : 'transparent',
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Ionicons
              name={rainActive ? 'rainy' : 'rainy-outline'}
              size={16}
              color={rainActive ? theme.accent : 'rgba(255,255,255,0.5)'}
            />
            <Text style={[styles.rainText, rainActive && { color: theme.accent }]}>
              {rainActive ? 'Rain Ambience • 45m' : 'Sleep Rain Ambience'}
            </Text>
          </Pressable>
        </View>

        {/* Software Dim Overlay (rendered last so it visibly dims OLED/Web content) */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#000000', opacity: Math.max(0, (1 - dimLevel) * 0.72) },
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
    paddingHorizontal: 28,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 0.4,
  },
  closeBtn: {
    width: 36,
    height: 36,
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
  nextAlarmRow: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  nextAlarmText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.58)',
    fontVariant: ['tabular-nums'],
  },
  noAlarmText: {
    marginTop: 22,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.3)',
  },
  bottomControls: {
    alignItems: 'center',
    gap: 18,
  },
  dimRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  dimChip: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  dimChipText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.38)',
    fontVariant: ['tabular-nums'],
  },
  rainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rainText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
  },
});