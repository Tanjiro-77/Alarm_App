import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { withAlpha } from './LiquidGlass';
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
    color: '#38BDF8',
    detail: 'Quick reset',
  },
  {
    minutes: 20,
    label: 'NASA Nap',
    icon: 'planet-outline',
    color: '#8B7EF8',
    detail: 'Ideal boost',
    recommended: true,
  },
  {
    minutes: 30,
    label: 'Recharge',
    icon: 'battery-charging-outline',
    color: '#34D399',
    detail: 'Light rest',
  },
  {
    minutes: 45,
    label: 'Deep Boost',
    icon: 'sparkles-outline',
    color: '#F59E0B',
    detail: 'Energy lift',
  },
  {
    minutes: 90,
    label: 'Full Cycle',
    icon: 'moon-outline',
    color: '#A78BFA',
    detail: 'Complete REM',
  },
];

const formatWakeLabel = (date, use24Hour) => {
  const parts = formatTimeParts(date.getHours(), date.getMinutes(), use24Hour);
  return `${parts.time}${parts.period ? ` ${parts.period}` : ''}`;
};

const getWakeDate = (baseMs, minutes) => new Date(baseMs + minutes * 60 * 1000);

/**
 * Lightweight Apple Liquid Glass 1-tap Quick Power Nap launcher.
 * Uses layered LinearGradient frost sheen, refraction borders, and specular
 * hairline rims (no nested BlurViews) with full dark & light theme support.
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
  const accent = theme?.accent || '#8B7EF8';
  const secondary = theme?.secondary || '#38BDF8';
  const textColor = theme?.text || (isDark ? '#F8FAFC' : '#0F172A');
  const textSecondary = theme?.textSecondary || (isDark ? 'rgba(248,250,252,0.72)' : 'rgba(15,23,42,0.68)');
  const textMuted = theme?.textMuted || (isDark ? 'rgba(248,250,252,0.52)' : 'rgba(15,23,42,0.5)');
  const rimColor = theme?.rim || (isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.96)');
  const cardBorder = theme?.cardBorder || (isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.09)');
  const cardBg = isDark
    ? `${theme?.card || '#121828'}DC`
    : 'rgba(255,255,255,0.84)';
  const sunkenBg = theme?.surfaceSunken || (isDark ? 'rgba(4,6,14,0.44)' : 'rgba(15,23,42,0.045)');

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

  const activeWakeLabel = wakeMap[activePreset.minutes] || '';

  const shadowStyle =
    Platform.OS === 'web'
      ? {
          boxShadow: isDark
            ? '0px 8px 20px rgba(0,0,0,0.28)'
            : '0px 8px 18px rgba(15,23,42,0.08)',
        }
      : {
          shadowColor: isDark ? '#000000' : '#0F172A',
          shadowOpacity: isDark ? 0.28 : 0.07,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 3,
        };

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
    <View
      style={[
        styles.container,
        shadowStyle,
        {
          backgroundColor: cardBg,
          borderColor: withAlpha(activePreset.color, isDark ? 0.34 : 0.28, cardBorder),
        },
        style,
      ]}
    >
      {/* Layer 1: Primary liquid glass frost sheen */}
      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? ['rgba(255,255,255,0.085)', 'rgba(255,255,255,0.018)', 'transparent']
            : ['rgba(255,255,255,0.92)', 'rgba(244,248,255,0.34)', 'transparent']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0.9, y: 0.95 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Layer 2: Subtle chromatic caustic tint following active preset */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          withAlpha(activePreset.color, isDark ? 0.19 : 0.11),
          'transparent',
          withAlpha(secondary, isDark ? 0.08 : 0.05),
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Layer 3: Optical inner bevel rim */}
      <View
        pointerEvents="none"
        style={[
          styles.innerBevel,
          {
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.72)',
          },
        ]}
      />

      {/* Layer 4: Specular top hairline rim */}
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', rimColor, 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.specularTop}
      />

      {/* Layer 5: Specular bottom bounce hairline */}
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', withAlpha(activePreset.color, isDark ? 0.28 : 0.18), 'transparent']}
        start={{ x: 0.05, y: 0.5 }}
        end={{ x: 0.95, y: 0.5 }}
        style={styles.specularBottom}
      />

      {/* Header row with live wake-up preview pill */}
      <View style={styles.headerRow}>
        <View style={styles.titleCluster}>
          <View
            style={[
              styles.iconWell,
              {
                backgroundColor: withAlpha(activePreset.color, isDark ? 0.22 : 0.14),
                borderColor: withAlpha(activePreset.color, isDark ? 0.44 : 0.34),
              },
            ]}
          >
            <Ionicons name="flash" size={14} color={activePreset.color} />
          </View>
          <View style={styles.titleTextWrap}>
            <Text style={[styles.eyebrow, { color: activePreset.color }]}>
              {t('quickNap.title', 'Quick Nap').toUpperCase()}
            </Text>
            <Text style={[styles.subtitle, { color: textMuted }]} numberOfLines={1}>
              {t('quickNap.subtitle', 'Pick a science-backed recharge window')}
            </Text>
          </View>
        </View>

        <View
          accessibilityLiveRegion="polite"
          style={[
            styles.wakePreviewPill,
            {
              backgroundColor: isDark
                ? withAlpha(activePreset.color, 0.16, sunkenBg)
                : 'rgba(255,255,255,0.88)',
              borderColor: withAlpha(activePreset.color, isDark ? 0.4 : 0.3, cardBorder),
              borderTopColor: rimColor,
            },
          ]}
        >
          <Ionicons name="alarm-outline" size={11.5} color={activePreset.color} />
          <Text style={[styles.wakePreviewText, { color: textColor }]} numberOfLines={1}>
            {t('quickNap.wakesAt', { time: activeWakeLabel })}
          </Text>
        </View>
      </View>

      {/* Preset tiles */}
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
          const tileAccent = preset.color || accent;

          return (
            <Pressable
              key={preset.minutes}
              onPressIn={() => {
                setSelectedMinutes(preset.minutes);
                haptic?.('light');
              }}
              onPress={() => handleLaunchNap(preset)}
              disabled={busyMinutes !== null && !isBusy}
              accessibilityRole="button"
              accessibilityLabel={`Start ${preset.minutes} minute ${getPresetLabel(preset)} alarm, ${t('quickNap.wakesAt', { time: wakeTime })}`}
              accessibilityState={{ selected: isSelected, busy: isBusy }}
              style={({ pressed }) => [
                styles.napTile,
                {
                  backgroundColor: isConfirmed
                    ? withAlpha(theme?.success || '#34D399', isDark ? 0.24 : 0.16)
                    : isSelected
                      ? withAlpha(tileAccent, isDark ? 0.2 : 0.12)
                      : sunkenBg,
                  borderColor: isConfirmed
                    ? withAlpha(theme?.success || '#34D399', 0.65)
                    : isSelected
                      ? withAlpha(tileAccent, isDark ? 0.56 : 0.42)
                      : cardBorder,
                  borderTopColor: isSelected || isConfirmed ? rimColor : cardBorder,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                  opacity: busyMinutes !== null && !isBusy ? 0.62 : 1,
                },
              ]}
            >
              {/* Tile refraction sheen */}
              <LinearGradient
                pointerEvents="none"
                colors={
                  isSelected
                    ? [
                        withAlpha(tileAccent, isDark ? 0.28 : 0.16),
                        isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.65)',
                        'transparent',
                      ]
                    : [
                        isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.75)',
                        'transparent',
                      ]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Tile top specular glint */}
              {(isSelected || isConfirmed) && (
                <LinearGradient
                  pointerEvents="none"
                  colors={['transparent', rimColor, 'transparent']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.tileSpecularTop}
                />
              )}

              <View style={styles.tileTopRow}>
                <View
                  style={[
                    styles.tileIconWrap,
                    {
                      backgroundColor: withAlpha(
                        isConfirmed ? theme?.success || '#34D399' : tileAccent,
                        isDark ? 0.24 : 0.16
                      ),
                      borderColor: withAlpha(
                        isConfirmed ? theme?.success || '#34D399' : tileAccent,
                        isDark ? 0.46 : 0.32
                      ),
                    },
                  ]}
                >
                  <Ionicons
                    name={isConfirmed ? 'checkmark' : preset.icon}
                    size={13}
                    color={isConfirmed ? theme?.success || '#34D399' : tileAccent}
                  />
                </View>

                {preset.recommended && !isConfirmed && (
                  <View
                    style={[
                      styles.bestBadge,
                      {
                        backgroundColor: withAlpha(tileAccent, isDark ? 0.22 : 0.14),
                        borderColor: withAlpha(tileAccent, isDark ? 0.42 : 0.28),
                      },
                    ]}
                  >
                    <Text style={[styles.bestBadgeText, { color: tileAccent }]}>BEST</Text>
                  </View>
                )}

                {isConfirmed && (
                  <View
                    style={[
                      styles.bestBadge,
                      {
                        backgroundColor: withAlpha(theme?.success || '#34D399', isDark ? 0.24 : 0.15),
                        borderColor: withAlpha(theme?.success || '#34D399', 0.42),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.bestBadgeText,
                        { color: theme?.success || '#34D399' },
                      ]}
                    >
                      {t('quickNap.setBadge', 'Set').toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>

              <Text style={[styles.napMinutes, { color: textColor }]}>
                {preset.minutes}m
              </Text>
              <Text
                style={[
                  styles.napLabel,
                  { color: isSelected ? textColor : textSecondary },
                ]}
                numberOfLines={1}
              >
                {getPresetLabel(preset)}
              </Text>
              <Text
                style={[
                  styles.napWake,
                  { color: isSelected ? tileAccent : textMuted },
                ]}
                numberOfLines={1}
              >
                {wakeTime}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingTop: 14,
    paddingBottom: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  innerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 23,
    borderWidth: StyleSheet.hairlineWidth,
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1.2,
    zIndex: 2,
  },
  specularBottom: {
    position: 'absolute',
    bottom: 0,
    left: 28,
    right: 28,
    height: StyleSheet.hairlineWidth,
    zIndex: 2,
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
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  iconWell: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  subtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 1,
  },
  wakePreviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  wakePreviewText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.1,
  },
  scrollContent: {
    flexDirection: 'row',
    flexGrow: 1,
    gap: 8,
    paddingRight: 2,
  },
  napTile: {
    flex: 1,
    minWidth: 96,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    overflow: 'hidden',
    position: 'relative',
    gap: 2,
  },
  tileSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1,
  },
  tileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  tileIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bestBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  bestBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.45,
  },
  napMinutes: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    letterSpacing: -0.35,
    fontVariant: ['tabular-nums'],
  },
  napLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: -0.1,
  },
  napWake: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
});

export default QuickNapBar;
