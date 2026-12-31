import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore, useMinuteClock } from '../../context/AlarmContext';
import { useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import { showAlert } from '../../components/AppAlert';
import WeatherCard from '../../components/WeatherCard';
import { WORLD_CITIES } from '../../constants/worldCities';
import { getCityTimeInfo } from '../../utils/time';
import {
  GlassButton,
  GlassHeaderBar,
  GlassIconButton,
  GlassPress,
  GlassSeparator,
  GlassSheet,
  GlassStagger,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from '../../components/LiquidGlass';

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

const getSolarPhase = (hour24, theme) => {
  if (hour24 >= 5 && hour24 < 8) return { label: 'Dawn', icon: 'partly-sunny-outline', color: theme.warning };
  if (hour24 >= 8 && hour24 < 17) return { label: 'Day', icon: 'sunny-outline', color: theme.secondary };
  if (hour24 >= 17 && hour24 < 20) return { label: 'Dusk', icon: 'cloudy-night-outline', color: theme.warning };
  return { label: 'Night', icon: 'moon-outline', color: theme.info || theme.accent };
};

export default function WorldTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';
  const localTz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', []);
  const previewDate = useMemo(() => new Date(now.getTime() + offsetMinutes * 60 * 1000), [now, offsetMinutes]);
  const selectedCities = useMemo(() => WORLD_CITIES.filter((c) => worldCityIds.includes(c.id)), [worldCityIds]);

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

  const localInfo = useMemo(() => getCityTimeInfo(localTz, previewDate, settings.use24Hour), [localTz, previewDate, settings.use24Hour]);
  const utcInfo = useMemo(() => getCityTimeInfo('UTC', previewDate, true), [previewDate]);
  const isPreviewing = offsetMinutes !== 0;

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

  const floatingBottomPad = Math.max(insets.bottom, 12) + 104;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: 4,
            paddingBottom: floatingBottomPad,
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <GlassHeaderBar
          title={t('world.title')}
          subtitle={isPreviewing ? `Previewing ${formatOffsetLabel(offsetMinutes)}` : localInfo.dateLabel}
          theme={theme}
          onBack={() => {
            haptic('light');
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/alarms');
          }}
          trailing={
            <>
              <GlassIconButton
                icon="time-outline"
                size={18}
                diameter={40}
                theme={theme}
                active={isPreviewing}
                color={theme.text}
                onPress={() => {
                  haptic('light');
                  setScrubberOpen(true);
                }}
                accessibilityLabel="Time scrubber"
              />
              <GlassIconButton
                icon="add"
                size={22}
                diameter={40}
                theme={theme}
                active
                onPress={() => {
                  haptic('light');
                  setCityModalOpen(true);
                }}
                accessibilityLabel={t('world.addCity')}
              />
            </>
          }
        />

        {/* Dual Local & UTC Glass Card */}
        <GlassStagger index={0}>
          <LiquidGlass
            tint={isDark ? theme.card : '#FFFFFF'}
            intensity="elevated"
            radius={28}
            accentColor={isPreviewing ? theme.accent : theme.success}
            useBlur
          >
            <View style={styles.refInner}>
              <View style={styles.refCol}>
                <Text style={[styles.refLabel, { color: isPreviewing ? theme.accent : theme.success }]}>
                  {isPreviewing ? `Preview ${formatOffsetLabel(offsetMinutes)}` : t('world.localTime')}
                </Text>
                <View style={styles.refClockRow}>
                  <Text style={[styles.refClock, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
                    {localInfo.time}
                  </Text>
                  {!!localInfo.period && (
                    <Text style={[styles.refPeriod, { color: theme.textMuted }]}>
                      {localInfo.period}
                    </Text>
                  )}
                </View>
                <Text style={[styles.refSub, { color: theme.textMuted }]} numberOfLines={1}>
                  {localInfo.dateLabel}
                </Text>
              </View>

              <View style={[styles.refDivider, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.10)' }]} />

              <View style={styles.refCol}>
                <Text style={[styles.refLabel, { color: theme.info || theme.accent }]}>UTC</Text>
                <Text style={[styles.refClock, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
                  {utcInfo.time}
                </Text>
                <Text style={[styles.refSub, { color: theme.textMuted }]} numberOfLines={1}>
                  {utcInfo.dateLabel}
                </Text>
              </View>
            </View>

            {isPreviewing && (
              <View style={styles.resetBar}>
                <GlassButton
                  label="Back to Live Time"
                  icon="refresh"
                  size="sm"
                  variant="secondary"
                  theme={theme}
                  onPress={() => {
                    haptic('light');
                    setOffsetMinutes(0);
                  }}
                />
              </View>
            )}
          </LiquidGlass>
        </GlassStagger>

        {/* City Cards or Empty State */}
        {selectedCities.length === 0 ? (
          <GlassStagger index={1}>
            <LiquidGlass tint={isDark ? theme.card : '#FFFFFF'} intensity="regular" radius={28}>
              <View style={styles.emptyInner}>
                <View style={[styles.emptyIcon, { backgroundColor: withAlpha(theme.accent, 0.16) }]}>
                  <Ionicons name="globe-outline" size={28} color={theme.accent} />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>No cities added</Text>
                <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                  Compare times and weather around the world
                </Text>
                <GlassButton
                  label={t('world.addCity')}
                  icon="add"
                  theme={theme}
                  onPress={() => setCityModalOpen(true)}
                  style={{ marginTop: 16 }}
                />
              </View>
            </LiquidGlass>
          </GlassStagger>
        ) : (
          <View style={styles.cityStack}>
            {selectedCities.map((city, idx) => {
              const info = getCityTimeInfo(city.tz, previewDate, settings.use24Hour);
              const phase = getSolarPhase(info.hour24, theme);
              return (
                <GlassStagger key={city.id} index={idx + 1}>
                  <GlassPress
                    onLongPress={() => handleConfirmRemove(city)}
                    activeScale={0.975}
                    accessibilityLabel={`${city.city}, ${info.time} ${info.period || ''}`}
                    accessibilityHint="Hold to remove city"
                  >
                    <LiquidGlass
                      tint={isDark ? theme.card : '#FFFFFF'}
                      intensity="regular"
                      radius={26}
                      accentColor={phase.color}
                    >
                      <View style={styles.cityInner}>
                        <View style={styles.cityTop}>
                          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                            <View style={styles.cityMetaRow}>
                              <Ionicons name={phase.icon} size={13} color={phase.color} />
                              <Text style={[styles.cityMeta, { color: theme.textMuted }]} numberOfLines={1}>
                                {translateDayLabel(info.dayLabel)} · {info.offsetLabel}
                              </Text>
                            </View>
                            <Text style={[styles.cityName, { color: theme.text }]} numberOfLines={1}>
                              {city.city}
                            </Text>
                            <Text style={[styles.cityCountry, { color: theme.textSecondary }]} numberOfLines={1}>
                              {city.country}
                            </Text>
                          </View>

                          <View style={styles.clockCol}>
                            <Text style={[styles.cityClock, { color: theme.text }]}>
                              {info.time}
                            </Text>
                            {!!info.period && (
                              <Text style={[styles.cityPeriod, { color: theme.textMuted }]}>
                                {info.period}
                              </Text>
                            )}
                            <GlassIconButton
                              icon="close"
                              size={14}
                              diameter={28}
                              theme={theme}
                              color={theme.textMuted}
                              onPress={() => handleConfirmRemove(city)}
                              accessibilityLabel={`Remove ${city.city}`}
                              style={{ marginLeft: 8 }}
                            />
                          </View>
                        </View>

                        <GlassSeparator theme={theme} />
                        <View style={styles.weatherWrap}>
                          <WeatherCard location={{ city: city.city }} theme={theme} compact />
                        </View>
                      </View>
                    </LiquidGlass>
                  </GlassPress>
                </GlassStagger>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Time Scrubber Sheet */}
      <GlassSheet
        visible={scrubberOpen}
        onClose={() => setScrubberOpen(false)}
        title="Time Preview"
        subtitle={`Currently: ${formatOffsetLabel(offsetMinutes)}`}
        theme={theme}
        bottomInset={insets.bottom}
      >
        <View style={styles.sheetBody}>
          <View style={styles.scrubGrid}>
            {SCRUB_STEPS.map((step) => (
              <GlassPress
                key={step}
                activeScale={0.92}
                onPress={() => {
                  haptic('light');
                  setOffsetMinutes((prev) => prev + step);
                }}
                style={[styles.scrubPill, { backgroundColor: pillSurface }]}
              >
                <Text style={[styles.scrubText, { color: theme.text }]}>
                  {formatOffsetLabel(step)}
                </Text>
              </GlassPress>
            ))}
          </View>
          <GlassButton
            label="Reset to Live Time"
            variant="secondary"
            theme={theme}
            fullWidth
            onPress={() => {
              haptic('light');
              setOffsetMinutes(0);
              setScrubberOpen(false);
            }}
            style={{ marginTop: 14 }}
          />
        </View>
      </GlassSheet>

      {/* Add City Sheet */}
      <GlassSheet
        visible={cityModalOpen}
        onClose={() => {
          setCityModalOpen(false);
          setSearch('');
        }}
        title={t('world.addCity')}
        subtitle="Select cities to track"
        theme={theme}
        bottomInset={insets.bottom}
        keyboardAware
      >
        <View style={styles.sheetBody}>
          <View style={[styles.searchBar, { backgroundColor: pillSurface }]}>
            <Ionicons name="search" size={16} color={theme.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search city or country..."
              placeholderTextColor={theme.textMuted}
              style={[styles.searchInput, { color: theme.text }]}
            />
          </View>

          <ScrollView style={{ maxHeight: 380, marginTop: 12 }} showsVerticalScrollIndicator={false}>
            <LiquidGlass tint={isDark ? theme.card : '#FFFFFF'} intensity="subtle" radius={22}>
              {filteredModalCities.map((city, idx) => {
                const added = worldCityIds.includes(city.id);
                return (
                  <View key={city.id}>
                    <Pressable
                      onPress={() => {
                        haptic('light');
                        toggleWorldCity(city.id);
                      }}
                      style={({ pressed }) => [styles.modalCityRow, { opacity: pressed ? 0.65 : 1 }]}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.modalCityName, { color: theme.text }]}>
                          {city.city}
                        </Text>
                        <Text style={[styles.modalCitySub, { color: theme.textMuted }]}>
                          {city.country} · {city.region}
                        </Text>
                      </View>
                      <Ionicons
                        name={added ? 'checkmark-circle' : 'add-circle-outline'}
                        size={24}
                        color={added ? theme.accent : theme.textMuted}
                      />
                    </Pressable>
                    {idx < filteredModalCities.length - 1 && (
                      <GlassSeparator insetLeft={16} theme={theme} />
                    )}
                  </View>
                );
              })}
            </LiquidGlass>
          </ScrollView>
        </View>
      </GlassSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { gap: 14 },
  refInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
  refCol: {
    flex: 1,
    gap: 3,
  },
  refDivider: {
    width: StyleSheet.hairlineWidth,
    height: 54,
    marginHorizontal: 16,
  },
  refLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
  },
  refClockRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  refClock: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 28,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  refPeriod: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  refSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  resetBar: {
    paddingBottom: 14,
    paddingHorizontal: 18,
    alignItems: 'flex-start',
  },
  emptyInner: {
    paddingVertical: 32,
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
  },
  emptySub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    marginTop: 5,
    textAlign: 'center',
  },
  cityStack: { gap: 12 },
  cityInner: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 10,
    gap: 10,
  },
  cityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cityMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cityMeta: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  cityName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    letterSpacing: -0.45,
  },
  cityCountry: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  clockCol: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  cityClock: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 38,
    letterSpacing: -1.6,
    fontVariant: ['tabular-nums'],
  },
  cityPeriod: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  weatherWrap: {
    marginTop: -2,
  },
  sheetBody: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  scrubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  scrubPill: {
    width: '30%',
    flexGrow: 1,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  scrubText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    paddingVertical: 0,
  },
  modalCityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 10,
  },
  modalCityName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15.5,
  },
  modalCitySub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    marginTop: 1,
  },
});
