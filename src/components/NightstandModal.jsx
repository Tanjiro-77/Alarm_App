import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatCountdown, formatTimeParts, pad2 } from '../utils/time';
import { audioEngine } from '../services/audioEngine';
import AsyncStorage from '@react-native-async-storage/async-storage';

const getItem = (k) => AsyncStorage.getItem(k);
const setItem = (k, v) => AsyncStorage.setItem(k, v);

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

const NIGHTSTAND_KEY = '@bydrop_nightstand_v1';

export default function NightstandModal({
  visible,
  onClose,
  now,
  use24Hour,
  nextAlarmInfo,
  theme,
}) {
  const [dimLevel, setDimLevel] = useState(0.7); // 0.2 to 1.0
  const [rainActive, setRainActive] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Load persisted settings on mount
  useEffect(() => {
    let mounted = true;
    getItem(NIGHTSTAND_KEY).then((raw) => {
      if (!mounted) return;
      try {
        const parsed = raw ? JSON.parse(raw) : {};
        if (parsed.dimLevel !== undefined) setDimLevel(parsed.dimLevel);
        if (parsed.rainActive !== undefined) setRainActive(parsed.rainActive);
      } catch {
        // ignore parse errors
      } finally {
        setLoaded(true);
      }
    });
    return () => { mounted = false; };
  }, []);

  // Persist settings when they change
  useEffect(() => {
    if (loaded) {
      setItem(NIGHTSTAND_KEY, JSON.stringify({ dimLevel, rainActive }));
    }
  }, [loaded, dimLevel, rainActive]);

  useEffect(() => {
    if (!visible) {
      audioEngine.stopSleepAmbience();
      setRainActive(false);
      return;
    }

    if (Platform.OS !== 'web') {
      KeepAwake?.activateKeepAwakeAsync?.('nightstand').catch?.(() => {});
      Brightness?.setBrightnessAsync?.(dimLevel).catch?.(() => {});
    }

    return () => {
      if (Platform.OS !== 'web') {
        KeepAwake?.deactivateKeepAwake?.('nightstand').catch?.(() => {});
      }
    };
  }, [visible, dimLevel]);

  const parts = formatTimeParts(now.getHours(), now.getMinutes(), use24Hour);
  const secs = pad2(now.getSeconds());
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // Gentle anti-burn-in drift - smooth per-second movement within a small radius
  // Uses seconds for smooth animation, with a pseudo-random but deterministic pattern
  const totalSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const driftAngle = (totalSeconds % 300) / 300 * Math.PI * 2; // 5-minute cycle
  const driftRadius = 4; // max 4px drift
  const driftX = Math.sin(driftAngle) * driftRadius;
  const driftY = Math.cos(driftAngle * 1.3) * driftRadius; // Different frequency for Y

  const toggleRain = async () => {
    if (rainActive) {
      await audioEngine.stopSleepAmbience();
      setRainActive(false);
    } else {
      await audioEngine.startSleepAmbience(0.45, 45);
      setRainActive(true);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.root}>
        {/* Software dim overlay so dimming always works visibly even on Web/Expo Go */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#000000', opacity: Math.max(0, 0.85 - dimLevel * 0.85) },
          ]}
        />

        {/* Quiet Borderless Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.statusRow}>
            <Ionicons name="moon-outline" size={13} color="rgba(255,255,255,0.4)" />
            <Text style={styles.statusText}>Bedside</Text>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.35 : 0.65 }]}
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
              {!!parts.period && (
                <Text style={styles.periodText}>{parts.period}</Text>
              )}
            </View>
          </View>

          <Text style={styles.dateText}>{dateStr}</Text>

          {nextAlarmInfo ? (
            <View style={styles.nextAlarmRow}>
              <Ionicons name="alarm-outline" size={14} color="rgba(255,255,255,0.45)" />
              <Text style={styles.nextAlarmText}>
                {formatTimeParts(nextAlarmInfo.alarm.hour, nextAlarmInfo.alarm.minute, use24Hour).time}{' '}
                {formatTimeParts(nextAlarmInfo.alarm.hour, nextAlarmInfo.alarm.minute, use24Hour).period}{' '}
                • {formatCountdown(nextAlarmInfo.nextDate, now)}
              </Text>
            </View>
          ) : (
            <Text style={styles.noAlarmText}>No active alarm</Text>
          )}
        </View>

        {/* Minimal Bottom Controls */}
        <View style={styles.bottomControls}>
          {/* Borderless Brightness Steps */}
          <View style={styles.dimRow}>
            <Ionicons name="sunny-outline" size={14} color="rgba(255,255,255,0.3)" />
            {[0.25, 0.5, 0.75, 1.0].map((lvl) => {
              const active = dimLevel === lvl;
              return (
                <Pressable
                  key={lvl}
                  onPress={() => setDimLevel(lvl)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.dimChip, { opacity: pressed ? 0.5 : 1 }]}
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

          {/* Subtle Rain Toggle */}
          <Pressable
            onPress={toggleRain}
            style={({ pressed }) => [
              styles.rainBtn,
              {
                borderColor: rainActive ? `${theme.accent}66` : 'rgba(255,255,255,0.1)',
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Ionicons
              name={rainActive ? 'rainy' : 'rainy-outline'}
              size={16}
              color={rainActive ? theme.accent : 'rgba(255,255,255,0.45)'}
            />
            <Text style={[styles.rainText, rainActive && { color: theme.accent }]}>
              {rainActive ? 'Rain Ambience • 45m' : 'Sleep Rain Ambience'}
            </Text>
          </Pressable>
        </View>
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
    paddingTop: 56,
    paddingBottom: 40,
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
    color: 'rgba(255,255,255,0.4)',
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
    color: 'rgba(255,255,255,0.4)',
  },
  dateText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
    color: 'rgba(255,255,255,0.45)',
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
    color: 'rgba(255,255,255,0.55)',
    fontVariant: ['tabular-nums'],
  },
  noAlarmText: {
    marginTop: 22,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.28)',
  },
  bottomControls: {
    alignItems: 'center',
    gap: 20,
  },
  dimRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  dimChip: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  dimChipText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.35)',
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
    color: 'rgba(255,255,255,0.45)',
  },
});