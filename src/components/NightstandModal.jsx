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

        <View style={styles.topBar}>
          <View style={styles.statusChip}>
            <Ionicons name="moon" size={14} color={theme.accent} />
            <Text style={styles.statusChipText}>OLED Bedside Mode</Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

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
            <View style={styles.nextAlarmPill}>
              <Ionicons name="alarm-outline" size={16} color={theme.secondary} />
              <Text style={styles.nextAlarmText}>
                Next: {formatTimeParts(nextAlarmInfo.alarm.hour, nextAlarmInfo.alarm.minute, use24Hour).time}{' '}
                {formatTimeParts(nextAlarmInfo.alarm.hour, nextAlarmInfo.alarm.minute, use24Hour).period}{' '}
                • {formatCountdown(nextAlarmInfo.nextDate, now)}
              </Text>
            </View>
          ) : (
            <Text style={styles.noAlarmText}>No active alarm scheduled</Text>
          )}
        </View>

        <View style={styles.bottomControls}>
          {/* Brightness Steps */}
          <View style={styles.dimRow}>
            <Ionicons name="sunny-outline" size={16} color="#64748B" />
            {[0.25, 0.5, 0.75, 1.0].map((lvl) => (
              <Pressable
                key={lvl}
                onPress={() => setDimLevel(lvl)}
                style={[
                  styles.dimChip,
                  dimLevel === lvl && { borderColor: theme.accent, backgroundColor: theme.accentSoft },
                ]}
              >
                <Text style={styles.dimChipText}>{Math.round(lvl * 100)}%</Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={toggleRain}
            style={[
              styles.rainBtn,
              rainActive && { borderColor: theme.accent, backgroundColor: theme.accentSoft },
            ]}
          >
            <Ionicons
              name={rainActive ? 'rainy' : 'rainy-outline'}
              size={18}
              color={rainActive ? theme.accent : '#94A3B8'}
            />
            <Text style={[styles.rainText, rainActive && { color: '#FFFFFF' }]}>
              {rainActive ? 'Rain Ambience Playing (45m)' : 'Play Sleep Rain Ambience'}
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
    paddingHorizontal: 24,
    paddingTop: 52,
    paddingBottom: 36,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  statusChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#CBD5E1',
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.1)',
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
    fontSize: 78,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  sideCol: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 4,
  },
  secsText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    opacity: 0.75,
    fontVariant: ['tabular-nums'],
  },
  periodText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#94A3B8',
  },
  dateText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 17,
    color: '#94A3B8',
    marginTop: 6,
  },
  nextAlarmPill: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  nextAlarmText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FDE68A',
  },
  noAlarmText: {
    marginTop: 20,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: '#64748B',
  },
  bottomControls: {
    gap: 14,
  },
  dimRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  dimChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  dimChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    color: '#CBD5E1',
  },
  rainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  rainText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#94A3B8',
  },
});
