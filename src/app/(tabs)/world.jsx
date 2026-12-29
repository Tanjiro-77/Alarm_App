import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore, useMinuteClock } from '../../context/AlarmContext';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import { showAlert } from '../../components/AppAlert';
import WeatherCard from '../../components/WeatherCard';
import { WORLD_CITIES } from '../../constants/worldCities';
import { getCityTimeInfo } from '../../utils/time';

const SCRUB_STEPS = [-180, -60, -30, 30, 60, 180];

const formatOffsetLabel = (mins) => {
  if (mins === 0) return 'Live time';
  const sign = mins > 0 ? '+' : '-';
  const abs = Math.abs(mins);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h > 0 && m > 0) return `${sign}${h}h ${m}m`;
  if (h > 0) return `${sign}${h}h`;
  return `${sign}${m}m`;
};

function getAtmosphere(hour24, isDark) {
  // Subtle Apple-style atmospheric glass palette based on local solar hour
  if (hour24 >= 5 && hour24 < 8) {
    // Dawn
    return {
      icon: 'partly-sunny',
      accent: '#F59E6C',
      colors: isDark
        ? ['rgba(245, 158, 108, 0.20)', 'rgba(186, 104, 152, 0.10)', 'transparent']
        : ['rgba(255, 196, 148, 0.26)', 'rgba(244, 168, 196, 0.12)', 'transparent'],
      badgeBg: 'rgba(245, 158, 108, 0.18)',
      badgeBorder: 'rgba(245, 158, 108, 0.42)',
      borderTint: 'rgba(245, 158, 108, 0.28)',
    };
  }
  if (hour24 >= 8 && hour24 < 17) {
    // Daylight
    return {
      icon: 'sunny',
      accent: isDark ? '#5CC2FF' : '#2589D8',
      colors: isDark
        ? ['rgba(72, 168, 255, 0.18)', 'rgba(240, 190, 98, 0.08)', 'transparent']
        : ['rgba(120, 196, 255, 0.22)', 'rgba(255, 224, 150, 0.12)', 'transparent'],
      badgeBg: isDark ? 'rgba(92, 194, 255, 0.18)' : 'rgba(56, 152, 236, 0.14)',
      badgeBorder: isDark ? 'rgba(92, 194, 255, 0.42)' : 'rgba(56, 152, 236, 0.34)',
      borderTint: isDark ? 'rgba(92, 194, 255, 0.24)' : 'rgba(56, 152, 236, 0.20)',
    };
  }
  if (hour24 >= 17 && hour24 < 20) {
    // Sunset / Dusk
    return {
      icon: 'cloudy-night',
      accent: '#F09458',
      colors: isDark
        ? ['rgba(240, 148, 88, 0.20)', 'rgba(130, 98, 220, 0.12)', 'transparent']
        : ['rgba(252, 182, 128, 0.26)', 'rgba(168, 138, 240, 0.12)', 'transparent'],
      badgeBg: 'rgba(240, 148, 88, 0.18)',
      badgeBorder: 'rgba(240, 148, 88, 0.42)',
      borderTint: 'rgba(240, 148, 88, 0.26)',
    };
  }
  // Night
  return {
    icon: 'moon',
    accent: isDark ? '#97A4FF' : '#5B6BE1',
    colors: isDark
      ? ['rgba(99, 102, 241, 0.22)', 'rgba(56, 72, 148, 0.10)', 'transparent']
      : ['rgba(124, 134, 245, 0.18)', 'rgba(99, 102, 241, 0.06)', 'transparent'],
    badgeBg: isDark ? 'rgba(129, 140, 248, 0.18)' : 'rgba(99, 102, 241, 0.12)',
    badgeBorder: isDark ? 'rgba(129, 140, 248, 0.40)' : 'rgba(99, 102, 241, 0.28)',
    borderTint: isDark ? 'rgba(129, 140, 248, 0.24)' : 'rgba(99, 102, 241, 0.18)',
  };
}

export default function WorldTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const now = useMinuteClock();
  const { settings, theme, worldCityIds, toggleWorldCity, haptic } = useAlarmStore();
  const { t } = useTranslation();

  const translateDayLabel = (dayLabel) => {
    if (dayLabel === 'Today') return t('world.today');
    if (dayLabel === 'Tomorrow') return t('world.tomorrow');
    if (dayLabel === 'Yesterday') return t('world.yesterday');
    return dayLabel;
  };

  const [offsetMinutes, setOffsetMinutes] = useState(0);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [scrubberOpen, setScrubberOpen] = useState(false);
  const [search, setSearch] = useState('');

  const isDark = theme.isDark !== false;
  const specularPeak = isDark ? 'rgba(255,255,255,0.46)' : 'rgba(255,255,255,0.98)';
  const specularSoft = isDark ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.92)';
  const innerRefraction = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.88)';
  const glassSheenTop = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.84)';
  const glassPillBg = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.78)';
  const glassBorder = theme.rim || theme.cardBorder;
  const primaryGlowEnd = theme.accentGradEnd || theme.accent;

  const localTz = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    []
  );

  const previewDate = useMemo(
    () => new Date(now.getTime() + offsetMinutes * 60 * 1000),
    [now, offsetMinutes]
  );

  const selectedCities = useMemo(
    () => WORLD_CITIES.filter((c) => worldCityIds.includes(c.id)),
    [worldCityIds]
  );

  const filteredModalCities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return WORLD_CITIES;
    return WORLD_CITIES.filter(
      (c) =>
        c.city.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
    );
  }, [search]);

  const localInfo = useMemo(
    () => getCityTimeInfo(localTz, previewDate, settings.use24Hour),
    [localTz, previewDate, settings.use24Hour]
  );

  const localAtmo = useMemo(
    () => getAtmosphere(localInfo.hour24, isDark),
    [localInfo.hour24, isDark]
  );

  const isPreviewing = offsetMinutes !== 0;
  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;

  const headerSubText = isPreviewing
    ? `Previewing ${formatOffsetLabel(offsetMinutes)} · ${localInfo.dateLabel}`
    : localInfo.dateLabel;

  const handleConfirmRemove = (city) => {
    haptic('medium');
    showAlert('Remove City', `Remove ${city.city} from your world clock?`, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => toggleWorldCity(city.id),
      },
    ]);
  };

  const closeCityModal = () => {
    setCityModalOpen(false);
    setSearch('');
  };

  const dockHeight = Math.max(insets.bottom, 10) + ui.dockHeight;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Lightweight atmospheric glass wash */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          `${theme.accent}${isDark ? '22' : '12'}`,
          `${primaryGlowEnd}${isDark ? '0E' : '08'}`,
          'transparent',
        ]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={styles.ambientTop}
      />
      <View
        pointerEvents="none"
        style={[
          styles.ambientOrb,
          {
            backgroundColor: localAtmo.accent,
            opacity: isDark ? 0.08 : 0.05,
          },
        ]}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 14,
            paddingBottom: 28,
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={() => {
                haptic('light');
                if (router.canGoBack()) router.back();
                else router.replace('/(tabs)/alarms');
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              style={({ pressed }) => [
                styles.iconGlassBtn,
                {
                  backgroundColor: glassPillBg,
                  borderColor: glassBorder,
                  opacity: pressed ? 0.6 : 1,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[glassSheenTop, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="chevron-back" size={19} color={theme.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>
                {t('world.title')}
              </Text>
              <Text
                style={[
                  styles.pageSub,
                  { color: isPreviewing ? theme.accent : theme.textMuted },
                ]}
                numberOfLines={1}
              >
                {headerSubText}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptic('light');
                setScrubberOpen(true);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Time scrubber"
              style={({ pressed }) => [
                styles.iconGlassBtn,
                {
                  backgroundColor: isPreviewing ? `${theme.accent}22` : glassPillBg,
                  borderColor: isPreviewing ? `${theme.accent}66` : glassBorder,
                  opacity: pressed ? 0.6 : 1,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[glassSheenTop, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons
                name="time-outline"
                size={18}
                color={isPreviewing ? theme.accent : theme.textSecondary}
              />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setCityModalOpen(true);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('world.addCity')}
              style={({ pressed }) => [
                styles.addBtn,
                {
                  backgroundColor: theme.accent,
                  borderColor: 'rgba(255,255,255,0.3)',
                  shadowColor: theme.accent,
                  opacity: pressed ? 0.85 : 1,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, primaryGlowEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0.38)', 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.55 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Local Anchor Liquid Glass Hero Card */}
        <View
          style={[
            styles.localCard,
            {
              backgroundColor: theme.card,
              borderColor: isPreviewing ? `${theme.accent}68` : localAtmo.borderTint,
              shadowColor: isPreviewing ? theme.accent : '#000000',
              shadowOpacity: isDark ? (isPreviewing ? 0.24 : 0.3) : 0.08,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: 10 },
              elevation: 7,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={localAtmo.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[glassSheenTop, 'transparent']}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 0.65 }}
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="none"
            style={[styles.innerFrame24, { borderColor: innerRefraction }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', specularPeak, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.topSpecular}
          />

          <View style={styles.localCardLeft}>
            <View style={styles.localBadgeRow}>
              <View
                style={[
                  styles.statusGlassPill,
                  {
                    backgroundColor: isPreviewing
                      ? `${theme.accent}22`
                      : `${theme.success}${isDark ? '1E' : '16'}`,
                    borderColor: isPreviewing ? `${theme.accent}52` : `${theme.success}46`,
                  },
                ]}
              >
                <View
                  style={[
                    styles.liveDot,
                    { backgroundColor: isPreviewing ? theme.accent : theme.success },
                  ]}
                />
                <Text
                  style={[
                    styles.localLabel,
                    { color: isPreviewing ? theme.accent : theme.success },
                  ]}
                >
                  {isPreviewing
                    ? `PREVIEW ${formatOffsetLabel(offsetMinutes)}`
                    : t('world.localTime').toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={[styles.localTz, { color: theme.text }]} numberOfLines={1}>
              {localTz.replace(/_/g, ' ')}
            </Text>
            <Text style={[styles.localSubDate, { color: theme.textMuted }]} numberOfLines={1}>
              {localInfo.dateLabel}
            </Text>
          </View>

          <View style={styles.localCardRight}>
            <View style={styles.cityRight}>
              <Text style={[styles.localTime, { color: theme.text }]}>{localInfo.time}</Text>
              {!!localInfo.period && (
                <Text style={[styles.cityPeriod, { color: theme.textMuted }]}>
                  {localInfo.period}
                </Text>
              )}
            </View>
            {isPreviewing && (
              <Pressable
                onPress={() => {
                  haptic('light');
                  setOffsetMinutes(0);
                }}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.resetPill,
                  {
                    backgroundColor: `${theme.accent}24`,
                    borderColor: `${theme.accent}52`,
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}
              >
                <Text style={[styles.resetPillText, { color: theme.accent }]}>Reset</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* City List / Empty State */}
        {selectedCities.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              {
                backgroundColor: theme.card,
                borderColor: glassBorder,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[glassSheenTop, 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', specularSoft, 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.topSpecular}
            />
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: glassPillBg, borderColor: glassBorder },
              ]}
            >
              <Ionicons name="globe-outline" size={28} color={theme.accent} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No cities added</Text>
            <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
              Track time zones and compare schedules across the globe
            </Text>
            <Pressable
              onPress={() => {
                haptic('light');
                setCityModalOpen(true);
              }}
              style={({ pressed }) => [
                styles.emptyBtn,
                {
                  backgroundColor: theme.accent,
                  borderColor: 'rgba(255,255,255,0.28)',
                  shadowColor: theme.accent,
                  opacity: pressed ? 0.86 : 1,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, primaryGlowEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0.32)', 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.55 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="add" size={17} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>{t('world.addCity')}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.listSection}>
            <View style={styles.listMetaRow}>
              <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                SAVED CITIES ({selectedCities.length})
              </Text>
              <Text style={[styles.hintText, { color: theme.textMuted }]}>
                Hold a city to remove
              </Text>
            </View>

            <View style={styles.cityCardsStack}>
              {selectedCities.map((city) => {
                const info = getCityTimeInfo(city.tz, previewDate, settings.use24Hour);
                const atmo = getAtmosphere(info.hour24, isDark);
                return (
                  <Pressable
                    key={city.id}
                    onLongPress={() => handleConfirmRemove(city)}
                    style={({ pressed }) => [
                      styles.cityCard,
                      {
                        backgroundColor: theme.card,
                        borderColor: atmo.borderTint,
                        shadowColor: '#000000',
                        shadowOpacity: isDark ? 0.24 : 0.07,
                        shadowRadius: 16,
                        shadowOffset: { width: 0, height: 8 },
                        elevation: 5,
                        opacity: pressed ? 0.78 : 1,
                        transform: [{ scale: pressed ? 0.985 : 1 }],
                      },
                    ]}
                  >
                    {/* Atmospheric daytime / twilight / nighttime liquid glass gradient */}
                    <LinearGradient
                      pointerEvents="none"
                      colors={atmo.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <LinearGradient
                      pointerEvents="none"
                      colors={[glassSheenTop, 'transparent']}
                      start={{ x: 0.2, y: 0 }}
                      end={{ x: 0.8, y: 0.55 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View
                      pointerEvents="none"
                      style={[styles.innerFrame24, { borderColor: innerRefraction }]}
                    />
                    <LinearGradient
                      pointerEvents="none"
                      colors={['transparent', specularSoft, 'transparent']}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.cityTopSpecular}
                    />

                    <View style={styles.cityMainContent}>
                      <View style={styles.cityLeft}>
                        <View style={styles.cityNameRow}>
                          <View
                            style={[
                              styles.atmoIconBadge,
                              {
                                backgroundColor: atmo.badgeBg,
                                borderColor: atmo.badgeBorder,
                              },
                            ]}
                          >
                            <Ionicons name={atmo.icon} size={13.5} color={atmo.accent} />
                          </View>
                          <Text style={[styles.cityName, { color: theme.text }]} numberOfLines={1}>
                            {city.city}
                          </Text>
                        </View>

                        {/* Clean frosted day & timezone offset pills */}
                        <View style={styles.pillsRow}>
                          <View
                            style={[
                              styles.metaPill,
                              {
                                backgroundColor: glassPillBg,
                                borderColor: glassBorder,
                              },
                            ]}
                          >
                            <Text style={[styles.metaPillText, { color: theme.textSecondary }]}>
                              {translateDayLabel(info.dayLabel)}
                            </Text>
                          </View>
                          {!!info.offsetLabel && (
                            <View
                              style={[
                                styles.metaPill,
                                {
                                  backgroundColor: atmo.badgeBg,
                                  borderColor: atmo.badgeBorder,
                                },
                              ]}
                            >
                              <Text style={[styles.offsetPillText, { color: atmo.accent }]}>
                                {info.offsetLabel}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>

                      <View style={styles.cityRight}>
                        <Text style={[styles.cityTime, { color: theme.text }]}>{info.time}</Text>
                        {!!info.period && (
                          <Text style={[styles.cityPeriod, { color: theme.textMuted }]}>
                            {info.period}
                          </Text>
                        )}
                      </View>
                    </View>

                    <View style={styles.weatherRow}>
                      <WeatherCard
                        location={{ city: city.city }}
                        theme={theme}
                        compact={true}
                      />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Time Converter Sheet */}
      {scrubberOpen && (
        <Modal
          visible
          animationType="slide"
          transparent
          onRequestClose={() => setScrubberOpen(false)}
        >
          <Pressable style={styles.backdrop} onPress={() => setScrubberOpen(false)}>
            <Pressable
              onPress={() => {}}
              style={[
                styles.scrubberSheet,
                {
                  backgroundColor: theme.bgSecondary,
                  borderColor: glassBorder,
                  paddingBottom: sheetBottomPad,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[glassSheenTop, 'transparent']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.45 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', specularPeak, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.sheetTopSpecular}
              />
              <View style={[styles.dragHandle, { backgroundColor: glassBorder }]} />

              <View style={styles.rowBetween}>
                <View>
                  <Text style={[styles.modalTitle, { color: theme.text }]}>Time Scrubber</Text>
                  <Text style={[styles.modalHint, { color: theme.textMuted }]}>
                    {formatOffsetLabel(offsetMinutes)} · {localInfo.dateLabel}
                  </Text>
                </View>
                {isPreviewing && (
                  <Pressable
                    onPress={() => {
                      haptic('light');
                      setOffsetMinutes(0);
                    }}
                    hitSlop={10}
                    style={({ pressed }) => [
                      styles.resetPill,
                      {
                        backgroundColor: `${theme.accent}22`,
                        borderColor: `${theme.accent}4E`,
                        opacity: pressed ? 0.6 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.resetText, { color: theme.accent }]}>Reset</Text>
                  </Pressable>
                )}
              </View>

              <Text style={[styles.localReadout, { color: theme.text }]}>
                {localInfo.time}
                {!!localInfo.period && (
                  <Text style={[styles.localPeriod, { color: theme.textMuted }]}>
                    {' '}
                    {localInfo.period}
                  </Text>
                )}
              </Text>

              <View style={styles.stepControls}>
                {SCRUB_STEPS.map((delta) => (
                  <Pressable
                    key={delta}
                    onPress={() => {
                      haptic('light');
                      setOffsetMinutes((v) => Math.max(-720, Math.min(720, v + delta)));
                    }}
                    style={({ pressed }) => [
                      styles.stepChip,
                      {
                        backgroundColor: glassPillBg,
                        borderColor: glassBorder,
                        opacity: pressed ? 0.6 : 1,
                        transform: [{ scale: pressed ? 0.94 : 1 }],
                      },
                    ]}
                  >
                    <LinearGradient
                      pointerEvents="none"
                      colors={[glassSheenTop, 'transparent']}
                      start={{ x: 0.5, y: 0 }}
                      end={{ x: 0.5, y: 0.7 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <Text style={[styles.stepChipText, { color: theme.text }]}>
                      {delta > 0
                        ? `+${delta >= 60 ? `${delta / 60}h` : `${delta}m`}`
                        : `${delta <= -60 ? `${delta / 60}h` : `${delta}m`}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}

      {/* City Picker Modal */}
      {cityModalOpen && (
        <Modal
          visible
          animationType="slide"
          transparent
          onRequestClose={closeCityModal}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <Pressable style={styles.backdrop} onPress={closeCityModal}>
              <Pressable
                onPress={() => {}}
                style={[
                  styles.modalSheet,
                  { backgroundColor: theme.bgSecondary, borderColor: glassBorder },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={[glassSheenTop, 'transparent']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 0.25 }}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  pointerEvents="none"
                  colors={['transparent', specularPeak, 'transparent']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.sheetTopSpecular}
                />
                <View style={[styles.dragHandle, { backgroundColor: glassBorder }]} />

                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: theme.text }]}>Cities</Text>
                  <Pressable
                    onPress={closeCityModal}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.close')}
                    style={({ pressed }) => [
                      styles.closeGlassBtn,
                      {
                        backgroundColor: glassPillBg,
                        borderColor: glassBorder,
                        opacity: pressed ? 0.55 : 0.9,
                      },
                    ]}
                  >
                    <Ionicons name="close" size={18} color={theme.textSecondary} />
                  </Pressable>
                </View>

                <View
                  style={[
                    styles.searchWrap,
                    {
                      backgroundColor: glassPillBg,
                      borderColor: glassBorder,
                    },
                  ]}
                >
                  <Ionicons name="search-outline" size={16} color={theme.textMuted} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder={t('world.searchCity')}
                    placeholderTextColor={theme.textMuted}
                    returnKeyType="search"
                    style={[styles.searchInput, { color: theme.text }]}
                  />
                  {search.length > 0 && (
                    <Pressable onPress={() => setSearch('')} hitSlop={8}>
                      <Ionicons name="close-circle" size={17} color={theme.textMuted} />
                    </Pressable>
                  )}
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={[
                    styles.modalList,
                    { paddingBottom: sheetBottomPad },
                  ]}
                >
                  {filteredModalCities.length === 0 ? (
                    <View style={styles.noResults}>
                      <Text style={[styles.noResultsText, { color: theme.textMuted }]}>
                        No cities matching "{search.trim()}"
                      </Text>
                    </View>
                  ) : (
                    filteredModalCities.map((c) => {
                      const selected = worldCityIds.includes(c.id);
                      const info = getCityTimeInfo(c.tz, now, settings.use24Hour);
                      return (
                        <Pressable
                          key={c.id}
                          onPress={() => {
                            haptic('light');
                            toggleWorldCity(c.id);
                          }}
                          style={({ pressed }) => [
                            styles.modalRow,
                            {
                              backgroundColor: selected ? `${theme.accent}${isDark ? '18' : '10'}` : 'transparent',
                              borderColor: selected ? `${theme.accent}42` : 'transparent',
                              opacity: pressed ? 0.65 : 1,
                            },
                          ]}
                        >
                          <View style={{ flex: 1, paddingRight: 10 }}>
                            <Text
                              style={[
                                styles.modalCity,
                                { color: selected ? theme.text : theme.textSecondary },
                              ]}
                              numberOfLines={1}
                            >
                              {c.city}, {c.country}
                            </Text>
                            <Text style={[styles.modalSub, { color: theme.textMuted }]}>
                              {info.time}
                              {info.period ? ` ${info.period}` : ''} • {info.offsetLabel}
                            </Text>
                          </View>
                          <Ionicons
                            name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                            size={21}
                            color={selected ? theme.accent : theme.textMuted}
                          />
                        </Pressable>
                      );
                    })
                  )}
                </ScrollView>
              </Pressable>
            </Pressable>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  ambientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 260,
  },
  ambientOrb: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  content: { paddingHorizontal: 18, gap: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingRight: 12,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
    letterSpacing: -0.8,
  },
  pageSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.85,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconGlassBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.44,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  topSpecular: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  cityTopSpecular: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1,
  },
  sheetTopSpecular: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1.2,
  },
  innerFrame24: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderRadius: 23,
    borderWidth: StyleSheet.hairlineWidth,
  },
  localCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  localCardLeft: {
    flex: 1,
    gap: 4,
  },
  localBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusGlassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  localLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 9.5,
    letterSpacing: 0.8,
  },
  localTz: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
    marginTop: 2,
  },
  localSubDate: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    opacity: 0.78,
  },
  localCardRight: {
    alignItems: 'flex-end',
    gap: 5,
  },
  localTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 30,
    letterSpacing: -0.9,
    fontVariant: ['tabular-nums'],
  },
  resetPill: {
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  resetPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  listSection: {
    gap: 10,
  },
  listMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.9,
    opacity: 0.72,
  },
  hintText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.65,
  },
  cityCardsStack: {
    gap: 12,
  },
  cityCard: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  cityMainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cityLeft: {
    flex: 1,
    gap: 7,
    paddingRight: 8,
  },
  cityNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  atmoIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  metaPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  offsetPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  cityRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  cityTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 28,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  cityPeriod: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  weatherRow: {
    alignSelf: 'flex-start',
  },
  emptyState: {
    marginTop: 28,
    paddingHorizontal: 24,
    paddingVertical: 34,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  emptyIconWrap: {
    width: 62,
    height: 62,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    letterSpacing: -0.2,
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 22,
    lineHeight: 19,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOpacity: 0.44,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  emptyBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
    opacity: 0.7,
  },
  scrubberSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
    overflow: 'hidden',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.78,
  },
  resetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  localReadout: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 36,
    letterSpacing: -1.1,
    marginVertical: 18,
    fontVariant: ['tabular-nums'],
  },
  localPeriod: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 16,
  },
  stepControls: {
    flexDirection: 'row',
    gap: 7,
  },
  stepChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  stepChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  modalSheet: {
    height: '78%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  closeGlassBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    letterSpacing: -0.3,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 11,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  modalList: {
    gap: 4,
  },
  noResults: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  noResultsText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    opacity: 0.75,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  modalCity: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  modalSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
    opacity: 0.78,
    fontVariant: ['tabular-nums'],
  },
});
