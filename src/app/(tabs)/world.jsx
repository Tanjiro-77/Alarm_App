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
import WeatherCard from '../../components/WeatherCard';
import { WORLD_CITIES } from '../../constants/worldCities';
import { getCityTimeInfo } from '../../utils/time';

export default function WorldTabScreen() {
  const insets = useSafeAreaInsets();
  const { now, settings, theme, worldCityIds, toggleWorldCity, haptic } = useAlarmStore();

  const [offsetMinutes, setOffsetMinutes] = useState(0);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [scrubberOpen, setScrubberOpen] = useState(false);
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

  const offsetText =
    offsetMinutes === 0
      ? localInfo.dateLabel
      : `Previewing ${offsetMinutes > 0 ? '+' : '-'}${Math.floor(Math.abs(offsetMinutes) / 60)}h ${
          Math.abs(offsetMinutes) % 60
        }m`;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 12) + 12, paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>World</Text>
            <Text style={[styles.pageSub, { color: offsetMinutes === 0 ? theme.textSecondary : theme.accent }]}>
              {offsetText}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptic('light');
                setScrubberOpen(true);
              }}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: offsetMinutes !== 0 ? theme.accentSoft : theme.card,
                  borderColor: offsetMinutes !== 0 ? theme.accent : theme.cardBorder,
                },
              ]}
            >
              <Ionicons
                name="time-outline"
                size={19}
                color={offsetMinutes !== 0 ? theme.accent : theme.text}
              />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setCityModalOpen(true);
              }}
              style={[styles.addBtn, { backgroundColor: theme.accent }]}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Clean City List */}
        <View style={[styles.listCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          {selectedCities.map((city, idx) => {
            const info = getCityTimeInfo(city.tz, previewDate, settings.use24Hour);
            const isLast = idx === selectedCities.length - 1;
            return (
              <View
                key={city.id}
                style={[
                  styles.cityRow,
                  !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.cardBorder },
                ]}
              >
                <Pressable
                  onLongPress={() => toggleWorldCity(city.id)}
                  style={styles.cityMainContent}
                >
                  <View style={styles.cityLeft}>
                    <View style={styles.cityNameRow}>
                      <Ionicons
                        name={info.isDaytime ? 'sunny-outline' : 'moon-outline'}
                        size={14}
                        color={info.isDaytime ? theme.secondary : theme.textMuted}
                      />
                      <Text style={[styles.cityName, { color: theme.text }]}>{city.city}</Text>
                    </View>
                    <Text style={[styles.cityMeta, { color: theme.textMuted }]}>
                      {info.dayLabel} • {info.offsetLabel}
                    </Text>
                  </View>

                  <View style={styles.cityRight}>
                    <Text style={[styles.cityTime, { color: theme.text }]}>{info.time}</Text>
                    {!!info.period && (
                      <Text style={[styles.cityPeriod, { color: theme.textSecondary }]}>
                        {info.period}
                      </Text>
                    )}
                  </View>
                </Pressable>

                <WeatherCard
                  location={{ city: city.city }}
                  theme={theme}
                  compact={true}
                />
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Time Converter Sheet */}
      <Modal
        visible={scrubberOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setScrubberOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setScrubberOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[styles.scrubberSheet, { backgroundColor: theme.bgSecondary }]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Meeting Time Scrubber</Text>
              {offsetMinutes !== 0 && (
                <Pressable onPress={() => setOffsetMinutes(0)}>
                  <Text style={[styles.resetText, { color: theme.accent }]}>Reset</Text>
                </Pressable>
              )}
            </View>
            <Text style={[styles.localReadout, { color: theme.text }]}>
              {localInfo.time} {localInfo.period}
            </Text>
            <View style={styles.stepControls}>
              {[-180, -60, -30, 30, 60, 180].map((delta) => (
                <Pressable
                  key={delta}
                  onPress={() => {
                    haptic('light');
                    setOffsetMinutes((v) => Math.max(-720, Math.min(720, v + delta)));
                  }}
                  style={[styles.stepChip, { backgroundColor: theme.card }]}
                >
                  <Text style={[styles.stepChipText, { color: theme.text }]}>
                    {delta > 0 ? `+${delta >= 60 ? `${delta / 60}h` : `${delta}m`}` : `${delta <= -60 ? `${delta / 60}h` : `${delta}m`}`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* City Picker Modal */}
      <Modal visible={cityModalOpen} animationType="slide" transparent>
        <View style={styles.backdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.bgSecondary }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Select Cities</Text>
              <Pressable onPress={() => setCityModalOpen(false)}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search city or country..."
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
    marginBottom: 18,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 30,
    letterSpacing: -0.6,
  },
  pageSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 3,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    gap: 12,
  },
  cityMainContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cityLeft: {
    flex: 1,
    paddingRight: 10,
  },
  cityNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cityName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  cityMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 3,
  },
  cityRight: {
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
    fontSize: 12,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  scrubberSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  localReadout: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 28,
    marginVertical: 12,
    fontVariant: ['tabular-nums'],
  },
  stepControls: {
    flexDirection: 'row',
    gap: 8,
  },
  stepChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  stepChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  modalSheet: {
    height: '76%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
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
    fontSize: 18,
  },
  searchInput: {
    borderRadius: 14,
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
    borderRadius: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
