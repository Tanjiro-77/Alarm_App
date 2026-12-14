import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import AnalogDial from '../../components/AnalogDial';
import AlarmCard from '../../components/AlarmCard';
import NightstandModal from '../../components/NightstandModal';
import {
  formatCountdown,
  formatTimeParts,
  getNextEnabledAlarm,
  pad2,
} from '../../utils/time';

const CATEGORIES = ['All', 'Active', 'Schedule', 'Meetings', 'Fitness', 'Nap'];
const NAP_PRESETS = [15, 30, 45, 60];

export default function AlarmsTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    now,
    alarms,
    settings,
    history,
    theme,
    haptic,
    toggleAlarm,
    toggleSkipNext,
    duplicateAlarm,
    deleteAlarm,
    createQuickNap,
    triggerRinging,
  } = useAlarmStore();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [nightstandOpen, setNightstandOpen] = useState(false);

  const liveParts = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);
  const secs = pad2(now.getSeconds());
  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const nextAlarmInfo = useMemo(() => getNextEnabledAlarm(alarms, now), [alarms, now]);

  const filteredAlarms = useMemo(() => {
    const sorted = [...alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
    if (selectedCategory === 'All') return sorted;
    if (selectedCategory === 'Active') return sorted.filter((a) => a.enabled);
    return sorted.filter((a) => (a.category || 'Schedule') === selectedCategory);
  }, [alarms, selectedCategory]);

  const onTimeStreak = useMemo(() => {
    let streak = 0;
    for (const h of history) {
      if (h.onTime) streak += 1;
      else break;
    }
    return streak;
  }, [history]);

  const handleQuickNap = async (mins) => {
    const nap = await createQuickNap(mins);
    const p = formatTimeParts(nap.hour, nap.minute, settings.use24Hour);
    Alert.alert(
      'Power Nap Set',
      `${mins}m nap alarm scheduled for ${p.time} ${p.period}`.trim()
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top, 14) + 8, paddingBottom: 118 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={[styles.brandDot, { backgroundColor: theme.accent }]} />
            <Text style={[styles.brandTitle, { color: theme.text }]}>ByDrop</Text>
            {onTimeStreak > 0 && (
              <View style={[styles.streakPill, { backgroundColor: theme.secondarySoft }]}>
                <Ionicons name="flame" size={12} color={theme.secondary} />
                <Text style={[styles.streakText, { color: theme.secondary }]}>
                  {onTimeStreak} streak
                </Text>
              </View>
            )}
          </View>

          <View style={styles.topActions}>
            <Pressable
              onPress={() => {
                haptic('light');
                setNightstandOpen(true);
              }}
              style={[
                styles.iconBtn,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <Ionicons name="moon-outline" size={19} color={theme.text} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/settings');
              }}
              style={[
                styles.iconBtn,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <Ionicons name="settings-outline" size={19} color={theme.text} />
            </Pressable>
          </View>
        </View>

        {/* Hero Clock + Next Alarm Banner */}
        <LinearGradient
          colors={theme.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, { borderColor: theme.cardBorder }]}
        >
          <View style={styles.heroTop}>
            <View style={styles.heroLeft}>
              <Text style={[styles.dateText, { color: theme.textSecondary }]}>
                {dateLabel}
              </Text>
              <View style={styles.heroTimeRow}>
                <Text style={[styles.heroTime, { color: theme.text }]}>
                  {liveParts.time}
                </Text>
                <View style={styles.heroSubCol}>
                  <Text style={[styles.heroSecs, { color: theme.accent }]}>{secs}</Text>
                  {!!liveParts.period && (
                    <Text style={[styles.heroPeriod, { color: theme.textSecondary }]}>
                      {liveParts.period}
                    </Text>
                  )}
                </View>
              </View>

              {nextAlarmInfo ? (
                <View style={[styles.nextPill, { backgroundColor: theme.accentSoft }]}>
                  <Ionicons name="alarm" size={13} color={theme.accent} />
                  <Text style={[styles.nextText, { color: theme.accent }]} numberOfLines={1}>
                    Next {formatCountdown(nextAlarmInfo.nextDate, now)} •{' '}
                    {formatTimeParts(
                      nextAlarmInfo.alarm.hour,
                      nextAlarmInfo.alarm.minute,
                      settings.use24Hour
                    ).time}
                  </Text>
                </View>
              ) : (
                <View style={[styles.nextPill, { backgroundColor: theme.cardElevated }]}>
                  <Ionicons name="notifications-off-outline" size={13} color={theme.textMuted} />
                  <Text style={[styles.nextText, { color: theme.textMuted }]}>
                    All alarms paused
                  </Text>
                </View>
              )}
            </View>

            <AnalogDial date={now} size={104} theme={theme} />
          </View>

          <View style={[styles.heroFooter, { borderTopColor: theme.cardBorder }]}>
            <Pressable
              onPress={() => {
                haptic('medium');
                triggerRinging(nextAlarmInfo?.alarm || alarms[0]);
              }}
              style={[styles.heroMiniBtn, { backgroundColor: theme.cardElevated }]}
            >
              <Ionicons name="volume-high-outline" size={14} color={theme.accent} />
              <Text style={[styles.heroMiniText, { color: theme.text }]}>Preview Ring</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/settings');
              }}
              style={[styles.heroMiniBtn, { backgroundColor: theme.cardElevated }]}
            >
              <Ionicons name="shield-checkmark-outline" size={14} color={theme.success} />
              <Text style={[styles.heroMiniText, { color: theme.text }]}>
                Closed-App Engine
              </Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Quick 1-Tap Power Naps */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Power Nap</Text>
          <Text style={[styles.sectionSub, { color: theme.textMuted }]}>1-tap schedule</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.napRow}
        >
          {NAP_PRESETS.map((mins) => (
            <Pressable
              key={mins}
              onPress={() => handleQuickNap(mins)}
              style={[
                styles.napChip,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <Ionicons name="flash" size={13} color={theme.secondary} />
              <Text style={[styles.napText, { color: theme.text }]}>+{mins}m Nap</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Category Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => {
                  haptic('light');
                  setSelectedCategory(cat);
                }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.accent : theme.card,
                    borderColor: active ? theme.accent : theme.cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#FFFFFF' : theme.textSecondary },
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Alarm Cards */}
        <View style={styles.listHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Your Alarms ({filteredAlarms.length})
          </Text>
          <Pressable onPress={() => router.push('/set-alarm')}>
            <Text style={[styles.addLink, { color: theme.accent }]}>+ New Alarm</Text>
          </Pressable>
        </View>

        {filteredAlarms.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <Ionicons name="alarm-outline" size={38} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No alarms in {selectedCategory}
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              Tap the + button below to create a custom alarm with wake-up missions.
            </Text>
          </View>
        ) : (
          filteredAlarms.map((alarm) => (
            <AlarmCard
              key={alarm.id}
              alarm={alarm}
              now={now}
              use24Hour={settings.use24Hour}
              theme={theme}
              onToggle={() => toggleAlarm(alarm.id)}
              onEdit={() =>
                router.push({ pathname: '/set-alarm', params: { id: alarm.id } })
              }
              onSkipNext={() => toggleSkipNext(alarm.id)}
              onDuplicate={() => duplicateAlarm(alarm.id)}
              onTestRing={() => triggerRinging(alarm)}
              onDelete={() => deleteAlarm(alarm.id)}
            />
          ))
        )}
      </ScrollView>

      {/* Floating Add Button */}
      <Pressable
        onPress={() => {
          haptic('medium');
          router.push('/set-alarm');
        }}
        style={[
          styles.fab,
          {
            bottom: Math.max(insets.bottom, 10) + 78,
            shadowColor: theme.accent,
          },
        ]}
      >
        <LinearGradient
          colors={[theme.accent, theme.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fabGradient}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </LinearGradient>
      </Pressable>

      <NightstandModal
        visible={nightstandOpen}
        onClose={() => setNightstandOpen(false)}
        now={now}
        use24Hour={settings.use24Hour}
        nextAlarmInfo={nextAlarmInfo}
        theme={theme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  brandTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    letterSpacing: -0.3,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  streakText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 18,
    marginBottom: 18,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLeft: {
    flex: 1,
    paddingRight: 10,
  },
  dateText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    marginBottom: 2,
  },
  heroTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 44,
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
  heroSubCol: {
    justifyContent: 'center',
  },
  heroSecs: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  heroPeriod: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  nextPill: {
    marginTop: 10,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    maxWidth: '100%',
  },
  nextText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  heroFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 10,
  },
  heroMiniBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
  },
  heroMiniText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  sectionSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  napRow: {
    gap: 8,
    paddingBottom: 14,
  },
  napChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  napText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  addLink: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  fabGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
