import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { WORLD_CITIES } from '../../constants/worldCities';
import { getCityTimeInfo } from '../../utils/time';

export default function WorldTabScreen() {
  const insets = useSafeAreaInsets();
  const { now, settings, theme, worldCityIds, toggleWorldCity, haptic } = useAlarmStore();

  const [offsetMinutes, setOffsetMinutes] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');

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
    () =>
      getCityTimeInfo(
        Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        previewDate,
        settings.use24Hour
      ),
    [previewDate, settings.use24Hour]
  );

  const formatOffsetBadge = () => {
    if (offsetMinutes === 0) return 'Live Now';
    const sign = offsetMinutes > 0 ? '+' : '-';
    const abs = Math.abs(offsetMinutes);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `${sign}${h}h${m > 0 ? ` ${m}m` : ''}`;
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 14) + 10, paddingBottom: 112 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>World Clock</Text>
            <Text style={[styles.pageSub, { color: theme.textSecondary }]}>
              Live global time & meeting time scrubber
            </Text>
          </View>
          <Pressable
            onPress={() => {
              haptic('light');
              setModalOpen(true);
            }}
            style={[styles.addCityBtn, { backgroundColor: theme.accent }]}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addCityText}>City</Text>
          </Pressable>
        </View>

        {/* Time Travel Scrubber Card */}
        <View
          style={[
            styles.scrubberCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.scrubberLabel, { color: theme.textSecondary }]}>
                Time Travel Preview
              </Text>
              <Text style={[styles.localReadout, { color: theme.text }]}>
                {localInfo.time} {localInfo.period}{' '}
                <Text style={{ color: theme.accent, fontSize: 14 }}>
                  ({formatOffsetBadge()})
                </Text>
              </Text>
            </View>
            {offsetMinutes !== 0 && (
              <Pressable
                onPress={() => {
                  haptic('light');
                  setOffsetMinutes(0);
                }}
                style={[styles.resetPill, { backgroundColor: theme.accentSoft }]}
              >
                <Text style={[styles.resetPillText, { color: theme.accent }]}>Reset</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.stepControls}>
            <Pressable
              onPress={() => {
                haptic('light');
                setOffsetMinutes((v) => Math.max(-720, v - 60));
              }}
              style={[styles.stepChip, { backgroundColor: theme.cardElevated }]}
            >
              <Text style={[styles.stepChipText, { color: theme.text }]}>-1h</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setOffsetMinutes((v) => Math.max(-720, v - 30));
              }}
              style={[styles.stepChip, { backgroundColor: theme.cardElevated }]}
            >
              <Text style={[styles.stepChipText, { color: theme.text }]}>-30m</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setOffsetMinutes((v) => Math.min(720, v + 30));
              }}
              style={[styles.stepChip, { backgroundColor: theme.cardElevated }]}
            >
              <Text style={[styles.stepChipText, { color: theme.text }]}>+30m</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setOffsetMinutes((v) => Math.min(720, v + 60));
              }}
              style={[styles.stepChip, { backgroundColor: theme.cardElevated }]}
            >
              <Text style={[styles.stepChipText, { color: theme.text }]}>+1h</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setOffsetMinutes((v) => Math.min(720, v + 180));
              }}
              style={[styles.stepChip, { backgroundColor: theme.cardElevated }]}
            >
              <Text style={[styles.stepChipText, { color: theme.text }]}>+3h</Text>
            </Pressable>
          </View>
        </View>

        {/* City List */}
        {selectedCities.map((city) => {
          const info = getCityTimeInfo(city.tz, previewDate, settings.use24Hour);
          return (
            <View
              key={city.id}
              style={[
                styles.cityCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <View style={styles.cityLeft}>
                <View style={styles.cityTitleRow}>
                  <Ionicons
                    name={info.isDaytime ? 'sunny' : 'moon'}
                    size={15}
                    color={info.isDaytime ? theme.secondary : '#818CF8'}
                  />
                  <Text style={[styles.cityName, { color: theme.text }]}>{city.city}</Text>
                </View>
                <Text style={[styles.cityMeta, { color: theme.textSecondary }]}>
                  {city.country} • {info.offsetLabel}
                </Text>
                <Text style={[styles.cityDate, { color: theme.textMuted }]}>
                  {info.dayLabel} • {info.dateLabel}
                </Text>
              </View>

              <View style={styles.cityRight}>
                <View style={styles.cityTimeLine}>
                  <Text style={[styles.cityTime, { color: theme.text }]}>{info.time}</Text>
                  {!!info.period && (
                    <Text style={[styles.cityPeriod, { color: theme.textSecondary }]}>
                      {info.period}
                    </Text>
                  )}
                </View>
                <Pressable
                  onPress={() => toggleWorldCity(city.id)}
                  hitSlop={8}
                  style={styles.removeBtn}
                >
                  <Ionicons name="close-circle-outline" size={18} color={theme.textMuted} />
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* City Picker Modal */}
      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.bgSecondary }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Select Cities</Text>
              <Pressable onPress={() => setModalOpen(false)} style={styles.modalClose}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search city, country or region..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.searchInput,
                {
                  backgroundColor: theme.card,
                  color: theme.text,
                  borderColor: theme.cardBorder,
                },
              ]}
            />

            <ScrollView showsVerticalScrollIndicator={false}>
              {filteredModalCities.map((c) => {
                const selected = worldCityIds.includes(c.id);
                const info = getCityTimeInfo(c.tz, now, settings.use24Hour);
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => toggleWorldCity(c.id)}
                    style={[
                      styles.modalRow,
                      {
                        borderBottomColor: theme.cardBorder,
                        backgroundColor: selected ? theme.accentSoft : 'transparent',
                      },
                    ]}
                  >
                    <View>
                      <Text style={[styles.modalCity, { color: theme.text }]}>
                        {c.city}, {c.country}
                      </Text>
                      <Text style={[styles.modalSub, { color: theme.textSecondary }]}>
                        {info.time} {info.period} • {info.offsetLabel}
                      </Text>
                    </View>
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                      size={22}
                      color={selected ? theme.accent : theme.textMuted}
                    />
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 26,
    letterSpacing: -0.4,
  },
  pageSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 4,
  },
  addCityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  addCityText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  scrubberCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scrubberLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  localReadout: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  resetPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  resetPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  stepControls: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  stepChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
  },
  stepChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  cityCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cityLeft: {
    flex: 1,
    paddingRight: 12,
  },
  cityTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cityName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  cityMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 3,
  },
  cityDate: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  cityRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  cityTimeLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  cityTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 28,
    fontVariant: ['tabular-nums'],
  },
  cityPeriod: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  removeBtn: {
    padding: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    height: '78%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
  },
  modalClose: {
    padding: 4,
  },
  searchInput: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    marginBottom: 12,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderBottomWidth: 1,
  },
  modalCity: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  modalSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
});
