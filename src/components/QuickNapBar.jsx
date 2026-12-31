import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GlassPress, LiquidGlass, withAlpha } from './LiquidGlass';
import { showToast } from './Toast';
import { formatTimeParts } from '../utils/time';
import { useTranslation } from '../hooks/useTranslation';

const PRESET_LABEL_KEYS = {
  10: 'quickNap.presets.refresh',
  20: 'quickNap.presets.nasa',
  30: 'quickNap.presets.recharge',
  45: 'quickNap.presets.deep',
  90: 'quickNap.presets.fullCycle',
};

export const QUICK_NAP_PRESETS = [
  {
    minutes: 10,
    label: 'Refresh',
    icon: 'flash-outline',
    color: '#32ADE6',
    detail: 'Quick reset',
  },
  {
    minutes: 20,
    label: 'NASA Nap',
    icon: 'planet-outline',
    color: '#FF9F0A',
    detail: 'Ideal boost',
    recommended: true,
  },
  {
    minutes: 30,
    label: 'Recharge',
    icon: 'battery-charging-outline',
    color: '#30D158',
    detail: 'Light rest',
  },
  {
    minutes: 45,
    label: 'Deep Boost',
    icon: 'sparkles-outline',
    color: '#BF5AF2',
    detail: 'Energy lift',
  },
  {
    minutes: 90,
    label: 'Full Cycle',
    icon: 'moon-outline',
    color: '#64D2FF',
    detail: 'Complete REM',
  },
];

const formatWakeLabel = (date, use24Hour) => {
  const parts = formatTimeParts(date.getHours(), date.getMinutes(), use24Hour);
  return `${parts.time}${parts.period ? ` ${parts.period}` : ''}`;
};

const getWakeDate = (baseMs, minutes) => new Date(baseMs + minutes * 60 * 1000);

/**
 * Apple iOS 26 Liquid Glass Quick Power-Nap Capsule Bar.
 */
export function QuickNapBar({
  onStartNap,
  theme,
  haptic,
  now,
  use24Hour = false,
  skipSuccessHaptic = false,
  style,
}) {
  const { t } = useTranslation();
  const isDark = theme?.isDark !== false;
  const getPresetLabel = (preset) =>
    PRESET_LABEL_KEYS[preset.minutes]
      ? t(PRESET_LABEL_KEYS[preset.minutes], preset.label)
      : preset.label;

  const accent = theme?.accent || '#0A84FF';
  const success = theme?.success || '#30D158';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textSecondary =
    theme?.textSecondary || (isDark ? 'rgba(235,235,245,0.82)' : '#2C2C30');
  const textMuted =
    theme?.textMuted || (isDark ? 'rgba(235,235,245,0.52)' : '#63636A');
  const resolvePresetColor = (preset) => (preset.recommended ? accent : preset.color || accent);

  const [selectedMinutes, setSelectedMinutes] = useState(20);
  const [busyMinutes, setBusyMinutes] = useState(null);
  const [confirmedMinutes, setConfirmedMinutes] = useState(null);
  const confirmTimerRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (confirmTimerRef.current) {
        clearTimeout(confirmTimerRef.current);
        confirmTimerRef.current = null;
      }
    };
  }, []);

  const minuteBucket = Math.floor((now?.getTime?.() ?? Date.now()) / 60000);
  const baseMs = minuteBucket * 60000;

  const wakeMap = useMemo(() => {
    const map = {};
    for (const preset of QUICK_NAP_PRESETS) {
      map[preset.minutes] = formatWakeLabel(getWakeDate(baseMs, preset.minutes), use24Hour);
    }
    return map;
  }, [baseMs, use24Hour]);

  const activePreset = useMemo(
    () =>
      QUICK_NAP_PRESETS.find((p) => p.minutes === selectedMinutes) || QUICK_NAP_PRESETS[1],
    [selectedMinutes]
  );

  const activeColor = resolvePresetColor(activePreset);
  const activeWakeLabel = wakeMap[activePreset.minutes] || '';

  const handleLaunchNap = async (preset) => {
    if (busyMinutes !== null) return;
    setSelectedMinutes(preset.minutes);
    setBusyMinutes(preset.minutes);

    try {
      if (typeof onStartNap === 'function') {
        await onStartNap(preset.minutes);
      }
      if (!skipSuccessHaptic) {
        haptic?.('success');
      }
      const exactWake = formatWakeLabel(
        getWakeDate(Date.now(), preset.minutes),
        use24Hour
      );
      showToast(
        t('quickNap.toastSet', { time: exactWake }),
        'success',
        2600
      );
      if (mountedRef.current) {
        setConfirmedMinutes(preset.minutes);
        if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
        confirmTimerRef.current = setTimeout(() => {
          if (mountedRef.current) {
            setConfirmedMinutes(null);
          }
        }, 2400);
      }
    } catch {
      haptic?.('error');
      showToast('Could not start power nap alarm', 'error', 2400);
    } finally {
      if (mountedRef.current) {
        setBusyMinutes(null);
      }
    }
  };

  return (
    <LiquidGlass
      tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'}
      intensity="regular"
      radius={24}
      accentColor={activeColor}
      style={style}
    >
      <View style={styles.inner}>
        <View style={styles.headerRow}>
          <View style={styles.titleCluster}>
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: withAlpha(activeColor, isLightSurfaceFallback(isDark) ? 0.14 : 0.20) },
              ]}
            >
              <Ionicons name="flash" size={14} color={activeColor} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
                {t('quickNap.title', 'Quick Nap')}
              </Text>
              <Text style={[styles.subtitle, { color: textMuted }]} numberOfLines={1}>
                {t('quickNap.subtitle', 'Pick a recharge window')}
              </Text>
            </View>
          </View>

          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.wakeBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(118,118,128,0.10)',
              },
            ]}
          >
            <Ionicons name="alarm-outline" size={11.5} color={activeColor} />
            <Text style={[styles.wakeText, { color: textColor }]} numberOfLines={1}>
              {t('quickNap.wakesAt', { time: activeWakeLabel })}
            </Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {QUICK_NAP_PRESETS.map((preset) => {
            const isSelected = selectedMinutes === preset.minutes;
            const isConfirmed = confirmedMinutes === preset.minutes;
            const isBusy = busyMinutes === preset.minutes;
            const wakeTime = wakeMap[preset.minutes];
            const tileAccent = resolvePresetColor(preset);
            const keyColor = isConfirmed ? success : tileAccent;

            return (
              <GlassPress
                key={preset.minutes}
                activeScale={0.93}
                onPress={() => handleLaunchNap(preset)}
                disabled={busyMinutes !== null && !isBusy}
                accessibilityLabel={`Start ${preset.minutes} minute ${getPresetLabel(preset)} alarm, ${t('quickNap.wakesAt', { time: wakeTime })}`}
                accessibilityState={{ selected: isSelected, busy: isBusy }}
                style={[
                  styles.napPill,
                  {
                    backgroundColor: isConfirmed
                      ? withAlpha(success, isDark ? 0.22 : 0.14)
                      : isSelected
                        ? withAlpha(tileAccent, isDark ? 0.22 : 0.12)
                        : isDark
                          ? 'rgba(255,255,255,0.06)'
                          : 'rgba(118,118,128,0.08)',
                    borderColor: isConfirmed
                      ? withAlpha(success, 0.45)
                      : isSelected
                        ? withAlpha(tileAccent, 0.45)
                        : isDark
                          ? 'rgba(255,255,255,0.10)'
                          : 'rgba(0,0,0,0.05)',
                    borderTopColor:
                      isSelected || isConfirmed
                        ? withAlpha(keyColor, 0.65)
                        : isDark
                          ? 'rgba(255,255,255,0.18)'
                          : 'rgba(255,255,255,0.9)',
                    opacity: busyMinutes !== null && !isBusy ? 0.55 : 1,
                  },
                ]}
              >
                <View style={styles.pillTopRow}>
                  <Ionicons
                    name={isConfirmed ? 'checkmark-circle' : preset.icon}
                    size={13}
                    color={keyColor}
                  />
                  {preset.recommended && !isConfirmed && (
                    <View style={[styles.bestBadge, { backgroundColor: withAlpha(tileAccent, 0.2) }]}>
                      <Text style={[styles.bestText, { color: tileAccent }]}>Best</Text>
                    </View>
                  )}
                  {isConfirmed && (
                    <View style={[styles.bestBadge, { backgroundColor: withAlpha(success, 0.2) }]}>
                      <Text style={[styles.bestText, { color: success }]}>
                        {t('quickNap.setBadge', 'Set')}
                      </Text>
                    </View>
                  )}
                </View>

                <Text
                  style={[
                    styles.napMinutes,
                    { color: isSelected || isConfirmed ? textColor : textSecondary },
                  ]}
                >
                  {preset.minutes}m
                </Text>
                <Text style={[styles.napLabel, { color: textMuted }]} numberOfLines={1}>
                  {getPresetLabel(preset)}
                </Text>
                <Text style={[styles.napWake, { color: keyColor }]} numberOfLines={1}>
                  {wakeTime}
                </Text>
              </GlassPress>
            );
          })}
        </ScrollView>
      </View>
    </LiquidGlass>
  );
}

function isLightSurfaceFallback(isDark) {
  return !isDark;
}

const styles = StyleSheet.create({
  inner: {
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  titleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    minWidth: 0,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
  },
  subtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 1,
  },
  wakeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    flexShrink: 0,
  },
  wakeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  scrollContent: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 2,
  },
  napPill: {
    minWidth: 92,
    borderRadius: 18,
    borderCurve: Platform.OS === 'ios' ? 'continuous' : undefined,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  pillTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 16,
    marginBottom: 2,
  },
  bestBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  bestText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
  },
  napMinutes: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  napLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
  },
  napWake: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
});

export default QuickNapBar;
