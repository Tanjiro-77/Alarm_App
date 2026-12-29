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

export default function WorldTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
  const now = useMinuteClock();
  const { settings, theme, worldCityIds, toggleWorldCity, haptic } = useAlarmStore();

  const [offsetMinutes, setOffsetMinutes] = useState(0);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [scrubberOpen, setScrubberOpen] = useState(false);
  const [search, setSearch] = useState('');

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

  const isPreviewing = offsetMinutes !== 0;
  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;

  const headerSubText = isPreviewing
    ? `Previewing ${formatOffsetLabel(offsetMinutes)} · ${localInfo.dateLabel}`
    : localInfo.dateLabel;

  const handleConfirmRemove = (city) => {
    haptic('medium');
    showAlert('Remove City', `Remove ${city.city} from your world clock?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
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
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.accent}1A`, `${theme.secondary}0A`, 'transparent']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 14,
            paddingBottom: dockHeight + 28,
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
          <View style={[styles.headerLeft, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <Pressable
              onPress={() => {
                haptic('light');
                if (router.canGoBack()) router.back();
                else router.replace('/(tabs)/alarms');
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
              <Ionicons name="chevron-back" size={19} color={theme.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>World</Text>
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
                styles.iconBtn,
                {
                  backgroundColor: isPreviewing ? `${theme.accent}1A` : theme.card,
                  borderColor: isPreviewing ? theme.accent : theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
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
              accessibilityLabel="Add city"
              style={({ pressed }) => [
                styles.addBtn,
                {
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.22)',
                  backgroundColor: theme.accent,
                  shadowColor: theme.accent,
                  shadowOpacity: 0.42,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 5,
                  opacity: pressed ? 0.84 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="add" size={19} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Local Anchor Hero Card */}
        <View
          style={[
            styles.localCard,
            {
              backgroundColor: theme.card,
              borderColor: isPreviewing ? theme.accent : `${theme.accent}42`,
              overflow: 'hidden',
              position: 'relative',
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}24`, `${theme.accentGradEnd || theme.secondary}10`, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}36`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1 }}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}1C`, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.localCardLeft}>
            <View style={styles.localLabelRow}>
              <View
                style={[
                  styles.liveDot,
                  { backgroundColor: isPreviewing ? theme.accent : theme.success },
                ]}
              />
              <Text style={[styles.localLabel, { color: theme.textMuted }]}>
                {isPreviewing ? `PREVIEW (${formatOffsetLabel(offsetMinutes)})` : 'LOCAL TIME'}
              </Text>
            </View>
            <Text style={[styles.localTz, { color: theme.textSecondary }]} numberOfLines={1}>
              {localTz.replace(/_/g, ' ')}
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
                  { backgroundColor: `${theme.accent}1F`, opacity: pressed ? 0.6 : 1 },
                ]}
              >
                <Text style={[styles.resetPillText, { color: theme.accent }]}>Reset</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* City List / Empty State */}
        {selectedCities.length === 0 ? (
          <View style={styles.emptyState}>
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <Ionicons name="globe-outline" size={26} color={theme.textMuted} />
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
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.22)',
                  backgroundColor: theme.accent,
                  shadowColor: theme.accent,
                  shadowOpacity: 0.44,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 5 },
                  elevation: 6,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="add" size={17} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>Add City</Text>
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

            <View
              style={[
                styles.listCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  borderWidth: 1,
                  borderRadius: 24,
                  overflow: 'hidden',
                  position: 'relative',
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', `${theme.text}2E`, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1, zIndex: 2 }}
              />
              {selectedCities.map((city, idx) => {
                const info = getCityTimeInfo(city.tz, previewDate, settings.use24Hour);
                const isLast = idx === selectedCities.length - 1;
                const skyTint = info.isDaytime ? `${theme.secondary}14` : 'rgba(99,102,241,0.12)';
                return (
                  <Pressable
                    key={city.id}
                    onLongPress={() => handleConfirmRemove(city)}
                    style={({ pressed }) => [
                      styles.cityItem,
                      { overflow: 'hidden', position: 'relative' },
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.cardBorder,
                      },
                      { opacity: pressed ? 0.72 : 1 },
                    ]}
                  >
                    <LinearGradient
                      pointerEvents="none"
                      colors={[skyTint, 'transparent']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.cityMainContent}>
                      <View style={styles.cityLeft}>
                        <View style={styles.cityNameRow}>
                          <View
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 8,
                              backgroundColor: info.isDaytime ? `${theme.secondary}22` : '#6366F122',
                              borderWidth: 1,
                              borderColor: info.isDaytime ? `${theme.secondary}44` : '#6366F144',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Ionicons
                              name={info.isDaytime ? 'sunny' : 'moon'}
                              size={13}
                              color={info.isDaytime ? theme.secondary : '#818CF8'}
                            />
                          </View>
                          <Text style={[styles.cityName, { color: theme.text }]} numberOfLines={1}>
                            {city.city}
                          </Text>
                        </View>
                        <Text style={[styles.cityMeta, { color: theme.textMuted }]} numberOfLines={1}>
                          {info.dayLabel} • {info.offsetLabel}
                        </Text>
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
                borderColor: theme.cardBorder,
                paddingBottom: sheetBottomPad,
              },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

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
                  style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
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
                      backgroundColor: theme.card,
                      borderColor: theme.cardBorder,
                      opacity: pressed ? 0.55 : 1,
                    },
                  ]}
                >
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
                { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
              ]}
            >
              <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Cities</Text>
                <Pressable
                  onPress={closeCityModal}
                  hitSlop={10}
                  style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
                >
                  <Ionicons name="close" size={20} color={theme.textSecondary} />
                </Pressable>
              </View>

              <View
                style={[
                  styles.searchWrap,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.cardBorder,
                  },
                ]}
              >
                <Ionicons name="search-outline" size={16} color={theme.textMuted} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search city, country, or region..."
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
                            backgroundColor: selected ? theme.card : 'transparent',
                            borderColor: selected ? theme.cardBorder : 'transparent',
                            opacity: pressed ? 0.6 : 1,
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
                          size={20}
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
  content: { paddingHorizontal: 18, gap: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  headerLeft: {
    flex: 1,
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
    opacity: 0.8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  localCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  localCardLeft: {
    flex: 1,
    gap: 3,
  },
  localLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  localLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
    letterSpacing: 0.7,
    opacity: 0.75,
  },
  localTz: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  localCardRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  localTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 26,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  resetPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  resetPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  listSection: {
    gap: 8,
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
    letterSpacing: 0.8,
    opacity: 0.7,
  },
  hintText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.6,
  },
  listCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
  },
  cityItem: {
    paddingVertical: 14,
    gap: 8,
  },
  cityMainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cityLeft: {
    flex: 1,
    paddingRight: 8,
  },
  cityNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cityName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    flexShrink: 1,
  },
  cityMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 3,
    opacity: 0.75,
  },
  cityRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  cityTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 26,
    letterSpacing: -0.7,
    fontVariant: ['tabular-nums'],
  },
  cityPeriod: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  weatherRow: {
    alignSelf: 'flex-start',
  },
  emptyState: {
    marginTop: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 19,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
  },
  emptyBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
    opacity: 0.55,
  },
  scrubberSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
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
    opacity: 0.75,
  },
  resetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  localReadout: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 34,
    letterSpacing: -1,
    marginVertical: 16,
    fontVariant: ['tabular-nums'],
  },
  localPeriod: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 16,
  },
  stepControls: {
    flexDirection: 'row',
    gap: 6,
  },
  stepChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  stepChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  modalSheet: {
    height: '78%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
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
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  modalCity: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  modalSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.75,
  },
});