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
import { useResponsiveLayout } from '../../hooks/useResponsive';
import WeatherCard from '../../components/WeatherCard';
import { WORLD_CITIES } from '../../constants/worldCities';
import { getCityTimeInfo } from '../../utils/time';

export default function WorldTabScreen() {
  const insets = useSafeAreaInsets();
  const { contentPadding, maxContentWidth } = useResponsiveLayout();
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
          {
            paddingTop: Math.max(insets.top, 12) + 16,
            paddingBottom: 36,
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Floating Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={[styles.pageTitle, { color: theme.text }]}>World</Text>
            <Text
              style={[
                styles.pageSub,
                { color: offsetMinutes === 0 ? theme.textMuted : theme.accent },
              ]}
              numberOfLines={1}
            >
              {offsetText}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptic('light');
                setScrubberOpen(true);
              }}
              hitSlop={8}
              style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.45 : 1 }]}
            >
              <Ionicons
                name="time-outline"
                size={20}
                color={offsetMinutes !== 0 ? theme.accent : theme.textSecondary}
              />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setCityModalOpen(true);
              }}
              hitSlop={8}
              style={({ pressed }) => [
                styles.addBtn,
                { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Ionicons name="add" size={19} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Clean Hairline City List */}
        <View style={[styles.listCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          {selectedCities.map((city, idx) => {
            const info = getCityTimeInfo(city.tz, previewDate, settings.use24Hour);
            const isLast = idx === selectedCities.length - 1;
            return (
              <View
                key={city.id}
                style={[
                  styles.cityRow,
                  !isLast && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.cardBorder,
                  },
                ]}
              >
                <Pressable
                  onLongPress={() => toggleWorldCity(city.id)}
                  style={({ pressed }) => [
                    styles.cityMainContent,
                    { opacity: pressed ? 0.65 : 1 },
                  ]}
                >
                  <View style={styles.cityLeft}>
                    <View style={styles.cityNameRow}>
                      <Ionicons
                        name={info.isDaytime ? 'sunny-outline' : 'moon-outline'}
                        size={13}
                        color={info.isDaytime ? theme.secondary : theme.textMuted}
                        style={{ opacity: 0.85 }}
                      />
                      <Text style={[styles.cityName, { color: theme.text }]} numberOfLines={1}>
                        {city.city}
                      </Text>
                    </View>
                    <Text style={[styles.cityMeta, { color: theme.textMuted }]}>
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
            style={[
              styles.scrubberSheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Time Scrubber</Text>
              {offsetMinutes !== 0 && (
                <Pressable
                  onPress={() => setOffsetMinutes(0)}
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
              {[-180, -60, -30, 30, 60, 180].map((delta) => (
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

      {/* City Picker Modal */}
      <Modal
        visible={cityModalOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setCityModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setCityModalOpen(false)}>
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
                onPress={() => setCityModalOpen(false)}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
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

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalList}>
              {filteredModalCities.map((c) => {
                const selected = worldCityIds.includes(c.id);
                const info = getCityTimeInfo(c.tz, now, settings.use24Hour);
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => toggleWorldCity(c.id)}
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
                        {info.time} {info.period} • {info.offsetLabel}
                      </Text>
                    </View>
                    <Ionicons
                      name={selected ? 'checkmark' : 'add'}
                      size={18}
                      color={selected ? theme.accent : theme.textMuted}
                    />
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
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
    marginBottom: 24,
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
    fontSize: 13,
    marginTop: 4,
    opacity: 0.85,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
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
    fontSize: 28,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  cityPeriod: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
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
    marginBottom: 12,
    opacity: 0.6,
  },
  scrubberSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resetText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  localReadout: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 34,
    letterSpacing: -1,
    marginVertical: 14,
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
    borderRadius: 10,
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
  searchInput: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    marginBottom: 12,
  },
  modalList: {
    paddingBottom: 32,
    gap: 4,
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