import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  RefreshControl,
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
import { useAlarmStore, useClock, useMinuteClock } from '../../context/AlarmContext';
import { showToast } from '../../components/Toast';
import { showAlert } from '../../components/AppAlert';
import AlarmCard from '../../components/AlarmCard';
import NightstandModal from '../../components/NightstandModal';
import BreathingModal from '../../components/BreathingModal';
import WakeTimelineCard from '../../components/WakeTimelineCard';
import AlarmProfileSelector from '../../components/AlarmProfileSelector';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import {
  formatCountdown,
  formatTimeParts,
  formatTimerRemaining,
  getNextEnabledAlarm,
  pad2,
} from '../../utils/time';

const NAP_PRESETS = [10, 15, 25, 30, 45, 60, 90];

const ALARM_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'missions', label: 'Missions' },
  { id: 'once', label: 'One-time' },
];

// Isolated 1-second ticker so the rest of AlarmsTabScreen only re-renders once per minute!
const LiveSecondsPill = React.memo(function LiveSecondsPill({ theme }) {
  const now = useClock();
  return (
    <View style={[styles.liveSecPill, { borderColor: `${theme.text}1A` }]}>
      <Text style={[styles.liveSecText, { color: theme.textSecondary }]}>
        {pad2(now.getSeconds())}s
      </Text>
    </View>
  );
});

const LiveNightstandModal = React.memo(function LiveNightstandModal(props) {
  const now = useClock();
  return <NightstandModal {...props} now={now} />;
});

const LiveSnoozeBanner = React.memo(function LiveSnoozeBanner({
  activeSnooze,
  theme,
  onCancel,
}) {
  const now = useClock();
  const remainingSecs = activeSnooze
    ? Math.max(0, Math.ceil((activeSnooze.targetAt - now.getTime()) / 1000))
    : 0;
  if (!activeSnooze || remainingSecs <= 0) return null;

  return (
    <View
      style={[
        styles.snoozeBanner,
        {
          backgroundColor: theme.card,
          borderColor: theme.accent,
        },
      ]}
    >
      <View style={styles.snoozeBannerLeft}>
        <View style={[styles.snoozeIconWrap, { backgroundColor: `${theme.accent}1F` }]}>
          <Ionicons name="bed-outline" size={17} color={theme.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.snoozeBannerTitle, { color: theme.text }]} numberOfLines={1}>
            Snoozed • {activeSnooze.alarm?.label || 'Alarm'}
          </Text>
          <Text style={[styles.snoozeBannerSub, { color: theme.textSecondary }]}>
            Ringing again in {formatTimerRemaining(remainingSecs)}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onCancel}
        style={({ pressed }) => [
          styles.dismissSnoozeBtn,
          {
            backgroundColor: `${theme.accent}1F`,
            opacity: pressed ? 0.55 : 1,
          },
        ]}
      >
        <Text style={[styles.dismissSnoozeText, { color: theme.accent }]}>
          Turn Off
        </Text>
      </Pressable>
    </View>
  );
});

export default function AlarmsTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { columns, contentPadding, maxContentWidth } = useResponsiveLayout();
  const now = useMinuteClock();
  const {
    alarms,
    settings,
    activeSnooze,
    theme,
    haptic,
    addAlarm,
    updateAlarm,
    toggleAlarm,
    toggleSkipNext,
    duplicateAlarm,
    deleteAlarm,
    createQuickNap,
    triggerRinging,
    cancelSnooze,
    updateSettings,
    setAllAlarmsEnabled,
    reloadFromStorage,
  } = useAlarmStore();

  const [refreshing, setRefreshing] = useState(false);

  const [nightstandOpen, setNightstandOpen] = useState(false);
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [napModalOpen, setNapModalOpen] = useState(false);
  const [actionAlarm, setActionAlarm] = useState(null);
  const [activeProfile, setActiveProfile] = useState(null);
  const [listFilter, setListFilter] = useState('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Subtle native-driver breathing pulse for the live status dot
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  // Restore the persisted alarm profile once settings have loaded.
  useEffect(() => {
    if (settings.activeProfile) setActiveProfile(settings.activeProfile);
  }, [settings.activeProfile]);

  const handleProfileChange = (profile) => {
    if (!profile) return;
    haptic('light');
    setActiveProfile(profile);
    updateSettings({ activeProfile: profile });
  };

  const bedtimeMarker = useMemo(
    () =>
      settings.bedtimeReminderEnabled
        ? { hour: settings.bedtimeHour, minute: settings.bedtimeMinute }
        : null,
    [settings.bedtimeReminderEnabled, settings.bedtimeHour, settings.bedtimeMinute]
  );

  const nextAlarmInfo = useMemo(() => getNextEnabledAlarm(alarms, now), [alarms, now]);

  const sortedAlarms = useMemo(
    () => [...alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)),
    [alarms]
  );

  // The active profile filters the list to alarms that repeat on its days.
  // One-time alarms (no repeat days) are always shown; an empty profile shows all.
  const profileDays = activeProfile?.days;
  const visibleAlarms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedAlarms.filter((a) => {
      if (profileDays && profileDays.length > 0) {
        const repeat = Array.isArray(a.repeatDays) ? a.repeatDays : [];
        if (repeat.length > 0 && !repeat.some((d) => profileDays.includes(d))) {
          return false;
        }
      }
      if (listFilter === 'active' && !a.enabled) return false;
      if (listFilter === 'missions' && (!a.challengeId || a.challengeId === 'none')) return false;
      if (listFilter === 'once' && Array.isArray(a.repeatDays) && a.repeatDays.length > 0) {
        return false;
      }
      if (q) {
        const label = (a.label || '').toLowerCase();
        const sound = (a.soundId || '').toLowerCase();
        if (!label.includes(q) && !sound.includes(q)) return false;
      }
      return true;
    });
  }, [sortedAlarms, profileDays, listFilter, searchQuery]);

  const enabledCount = useMemo(
    () => alarms.filter((a) => a.enabled).length,
    [alarms]
  );

  const greetingLabel = useMemo(() => {
    const h = now.getHours();
    const part = h < 12 ? 'GOOD MORNING' : h < 17 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
    const datePart = now.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).toUpperCase();
    return `${part} · ${datePart}`;
  }, [now]);

  const liveClock = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);

  const nextSubtitle = useMemo(() => {
    if (!nextAlarmInfo) return 'No active alarms';
    const p = formatTimeParts(
      nextAlarmInfo.alarm.hour,
      nextAlarmInfo.alarm.minute,
      settings.use24Hour
    );
    const timeStr = `${p.time}${p.period ? ` ${p.period}` : ''}`;
    return `Next ring ${formatCountdown(nextAlarmInfo.nextDate, now)} • ${timeStr}`;
  }, [nextAlarmInfo, now, settings.use24Hour]);

  const handleCardToggle = useCallback((id) => toggleAlarm(id), [toggleAlarm]);
  const handleCardEdit = useCallback(
    (id) => router.push({ pathname: '/set-alarm', params: { id } }),
    [router]
  );
  const handleCardMore = useCallback(
    (alarm) => {
      haptic('light');
      setActionAlarm(alarm);
    },
    [haptic]
  );

  const isMultiCol = columns >= 2;
  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;

  const handleRefresh = async () => {
    haptic('light');
    setRefreshing(true);
    try {
      await reloadFromStorage();
      showToast('Alarms synced', 'success', 1800);
    } finally {
      setRefreshing(false);
    }
  };

  const handleQuickNap = async (mins) => {
    haptic('success');
    setNapModalOpen(false);
    await createQuickNap(mins);
    showToast(`${mins}m Power Nap set`, 'success', 2200);
  };

  const handleConfirmDelete = async (target) => {
    setActionAlarm(null);
    haptic('warning');
    const snapshot = { ...target };
    delete snapshot.id;
    await deleteAlarm(target.id);
    showToast(`Deleted "${target.label || 'Alarm'}"`, 'info', 4500, {
      label: 'UNDO',
      onPress: async () => {
        haptic('success');
        await addAlarm(snapshot);
        showToast('Alarm restored', 'success', 2000);
      },
    });
  };

  const handleNudgeAlarm = async (target, deltaMinutes) => {
    haptic('light');
    setActionAlarm(null);
    const total = ((target.hour * 60 + target.minute + deltaMinutes) % 1440 + 1440) % 1440;
    const nextHour = Math.floor(total / 60);
    const nextMinute = total % 60;
    await updateAlarm(target.id, { hour: nextHour, minute: nextMinute, enabled: true });
    const p = formatTimeParts(nextHour, nextMinute, settings.use24Hour);
    showToast(
      `Moved ${deltaMinutes > 0 ? `+${deltaMinutes}m` : `${deltaMinutes}m`} · ${p.time}${p.period ? ` ${p.period}` : ''}`,
      'success',
      2200
    );
  };

  const getNapTargetLabel = (mins) => {
    const target = new Date(now.getTime() + mins * 60000);
    const p = formatTimeParts(target.getHours(), target.getMinutes(), settings.use24Hour);
    return `${p.time}${p.period ? ` ${p.period}` : ''}`;
  };

  const contentStyle = {
    paddingHorizontal: contentPadding,
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    width: '100%',
  };

  const dockHeight = Math.max(insets.bottom, 10) + ui.dockHeight;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Ambient OLED Top Horizon Aura */}
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.accent}1C`, `${theme.accent}06`, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.topAura}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          contentStyle,
          { paddingTop: Math.max(insets.top, 12) + 12, paddingBottom: dockHeight + 88 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.accent}
            colors={[theme.accent]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 3 }}>
              <Image
                source={require('../../../assets/icon.png')}
                style={{
                  width: 19,
                  height: 19,
                  borderRadius: 6,
                  borderWidth: 1,
                  borderColor: `${theme.accent}55`,
                }}
                resizeMode="cover"
              />
              <Text style={[styles.eyebrowLabel, { color: theme.accent, marginBottom: 0 }]} numberOfLines={1}>
                {greetingLabel}
              </Text>
            </View>
            <Text style={[styles.pageTitle, { color: theme.text, fontSize: ui.pageTitle }]}>Alarms</Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptic('light');
                setNapModalOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Quick power nap"
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
              <Ionicons name="flash-outline" size={18} color={theme.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setNightstandOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Nightstand clock"
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
              <Ionicons name="moon-outline" size={18} color={theme.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/settings');
              }}
              testID="open-settings-button"
              accessibilityRole="button"
              accessibilityLabel="Settings"
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.55 : 1,
                },
              ]}
            >
              <Ionicons name="settings-outline" size={18} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Monumental Live Command Center Card */}
        <Pressable
          onPress={() => {
            if (nextAlarmInfo) {
              haptic('light');
              router.push({ pathname: '/set-alarm', params: { id: nextAlarmInfo.alarm.id } });
            } else {
              haptic('medium');
              router.push('/set-alarm');
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={
            nextAlarmInfo
              ? `Next alarm ${nextAlarmInfo.alarm.label || 'Alarm'}`
              : 'Create your first alarm'
          }
          style={({ pressed }) => [
            styles.commandCard,
            {
              backgroundColor: theme.card,
              borderColor: nextAlarmInfo ? `${theme.accent}48` : theme.cardBorder,
              transform: [{ scale: pressed ? 0.988 : 1 }],
              shadowColor: nextAlarmInfo ? theme.accent : '#000',
              shadowOpacity: nextAlarmInfo ? 0.18 : 0.08,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}36`, `${theme.accentGradEnd || theme.secondary}1C`, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}3E`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.commandTopRim}
          />
          <View
            pointerEvents="none"
            style={[styles.commandGlowOrb, { backgroundColor: theme.accent }]}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: -58,
              left: -46,
              width: 154,
              height: 154,
              borderRadius: 77,
              backgroundColor: theme.secondary,
              opacity: 0.14,
            }}
          />

          <View style={styles.commandTopRow}>
            <View style={styles.commandStatusPill}>
              <Animated.View
                style={[
                  styles.pulseDot,
                  {
                    backgroundColor: nextAlarmInfo ? theme.accent : theme.textMuted,
                    opacity: nextAlarmInfo ? pulseAnim : 0.6,
                  },
                ]}
              />
              <Text
                style={[
                  styles.commandStatusText,
                  { color: nextAlarmInfo ? theme.accent : theme.textMuted },
                ]}
              >
                {nextAlarmInfo
                  ? `NEXT IN ${formatCountdown(nextAlarmInfo.nextDate, now).toUpperCase()}`
                  : 'NO ARMED ALARMS'}
              </Text>
            </View>

            <LiveSecondsPill theme={theme} />
          </View>

          <View style={styles.commandClockRow}>
            <Text style={[styles.commandClock, { color: theme.text, fontSize: ui.heroClock, lineHeight: ui.heroClockLine }]}>
              {liveClock.time}
            </Text>
            {!!liveClock.period && (
              <View
                style={{
                  marginLeft: 8,
                  marginBottom: ui.isSmall ? 6 : 9,
                  paddingHorizontal: 9,
                  paddingVertical: 3,
                  borderRadius: 10,
                  backgroundColor: `${theme.accent}22`,
                  borderWidth: 1,
                  borderColor: `${theme.accent}48`,
                }}
              >
                <Text style={[styles.commandPeriod, { color: theme.accent, marginLeft: 0, marginBottom: 0 }]}>
                  {liveClock.period}
                </Text>
              </View>
            )}
          </View>

          <Text style={[styles.commandSub, { color: theme.textSecondary }]} numberOfLines={1}>
            {nextAlarmInfo
              ? (() => {
                  const p = formatTimeParts(
                    nextAlarmInfo.alarm.hour,
                    nextAlarmInfo.alarm.minute,
                    settings.use24Hour
                  );
                  return `${p.time}${p.period ? ` ${p.period}` : ''} · ${nextAlarmInfo.alarm.label || 'Alarm'}`;
                })()
              : nextSubtitle}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.commandQuickRow,
              { borderTopColor: `${theme.text}14`, gap: 8 },
            ]}
          >
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                haptic('light');
                setNapModalOpen(true);
              }}
              style={({ pressed }) => [
                styles.commandActionChip,
                {
                  backgroundColor: `${theme.text}0D`,
                  borderColor: `${theme.text}14`,
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <Ionicons name="flash" size={13} color={theme.secondary} />
              <Text style={[styles.commandActionText, { color: theme.text }]}>Power Nap</Text>
            </Pressable>

            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                haptic('light');
                setBreathingOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Open breathing studio"
              style={({ pressed }) => [
                styles.commandActionChip,
                {
                  backgroundColor: `${theme.success}18`,
                  borderColor: `${theme.success}3D`,
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <Ionicons name="leaf" size={13} color={theme.success} />
              <Text style={[styles.commandActionText, { color: theme.text }]}>Breathe</Text>
            </Pressable>

            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                haptic('light');
                setNightstandOpen(true);
              }}
              style={({ pressed }) => [
                styles.commandActionChip,
                {
                  backgroundColor: `${theme.text}0D`,
                  borderColor: `${theme.text}14`,
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <Ionicons name="moon" size={13} color={theme.accent} />
              <Text style={[styles.commandActionText, { color: theme.text }]}>Nightstand</Text>
            </Pressable>

            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                haptic('light');
                router.push('/(tabs)/world');
              }}
              accessibilityRole="button"
              accessibilityLabel="Open world clock"
              style={({ pressed }) => [
                styles.commandActionChip,
                {
                  backgroundColor: `${theme.text}0D`,
                  borderColor: `${theme.text}14`,
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <Ionicons name="globe-outline" size={13} color={theme.info || theme.accent} />
              <Text style={[styles.commandActionText, { color: theme.text }]}>World</Text>
            </Pressable>

            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                haptic('light');
                router.push('/(tabs)/stopwatch');
              }}
              accessibilityRole="button"
              accessibilityLabel="Open stopwatch"
              style={({ pressed }) => [
                styles.commandActionChip,
                {
                  backgroundColor: `${theme.text}0D`,
                  borderColor: `${theme.text}14`,
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <Ionicons name="stopwatch-outline" size={13} color={theme.accentGradEnd || theme.accent} />
              <Text style={[styles.commandActionText, { color: theme.text }]}>Stopwatch</Text>
            </Pressable>
          </ScrollView>
        </Pressable>

        {/* Live 24-Hour Wake Timeline */}
        <WakeTimelineCard
          alarms={alarms}
          now={now}
          use24Hour={settings.use24Hour}
          theme={theme}
          bedtime={bedtimeMarker}
          onSelectAlarm={handleCardEdit}
        />

        {/* Alarm Profile Selector */}
        <View style={styles.profileWrap}>
          <AlarmProfileSelector
            profile={activeProfile?.id || 'all'}
            onProfileChange={handleProfileChange}
            theme={theme}
          />
        </View>

        {/* Instant Filter Chips + Collapsible Search */}
        {sortedAlarms.length >= 2 && (
          <View style={styles.filterBlock}>
            <View style={styles.filterRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 7, alignItems: 'center' }}
                style={{ flex: 1 }}
              >
                {ALARM_FILTERS.map((chip) => {
                  const active = listFilter === chip.id;
                  return (
                    <Pressable
                      key={chip.id}
                      onPress={() => {
                        haptic('light');
                        setListFilter(chip.id);
                      }}
                      style={({ pressed }) => [
                        styles.filterChip,
                        {
                          overflow: 'hidden',
                          backgroundColor: active ? theme.accent : theme.card,
                          borderColor: active ? 'rgba(255,255,255,0.22)' : theme.cardBorder,
                          opacity: pressed ? 0.72 : 1,
                        },
                      ]}
                    >
                      {active && (
                        <LinearGradient
                          colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                      )}
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: active ? '#FFFFFF' : theme.textSecondary },
                        ]}
                      >
                        {chip.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Pressable
                onPress={() => {
                  haptic('light');
                  setSearchOpen((prev) => {
                    if (prev) setSearchQuery('');
                    return !prev;
                  });
                }}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Search alarms"
                style={({ pressed }) => [
                  styles.searchToggleBtn,
                  {
                    backgroundColor: searchOpen ? `${theme.accent}24` : theme.card,
                    borderColor: searchOpen ? `${theme.accent}55` : theme.cardBorder,
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={searchOpen ? 'close' : 'search'}
                  size={15}
                  color={searchOpen ? theme.accent : theme.textSecondary}
                />
              </Pressable>
            </View>

            {searchOpen && (
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: theme.card, borderColor: `${theme.accent}42` },
                ]}
              >
                <Ionicons name="search" size={15} color={theme.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search by label or sound…"
                  placeholderTextColor={theme.textMuted}
                  autoFocus
                  style={[styles.searchInput, { color: theme.text }]}
                />
                {!!searchQuery && (
                  <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                    <Ionicons name="close-circle" size={16} color={theme.textMuted} />
                  </Pressable>
                )}
              </View>
            )}
          </View>
        )}

        {/* Active Snooze Strip (isolated 1s ticker) */}
        {activeSnooze && (
          <LiveSnoozeBanner
            activeSnooze={activeSnooze}
            theme={theme}
            onCancel={() => {
              haptic('medium');
              cancelSnooze();
            }}
          />
        )}

        {/* Section Count Header */}
        {visibleAlarms.length > 0 && (
          <View style={styles.listMetaRow}>
            <Text style={[styles.listMetaText, { color: theme.textMuted }]}>
              SCHEDULED ({visibleAlarms.length})
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={[styles.listMetaText, { color: theme.textMuted }]}>
                {enabledCount} active
              </Text>
              {alarms.length >= 2 && (
                <Pressable
                  onPress={() => {
                    if (enabledCount > 0) {
                      showAlert(
                        'Turn Off All Alarms',
                        `Disable all ${enabledCount} active alarms?`,
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Turn Off All',
                            style: 'destructive',
                            onPress: () => {
                              setAllAlarmsEnabled(false);
                              showToast('All alarms turned off', 'info', 2000);
                            },
                          },
                        ]
                      );
                    } else {
                      setAllAlarmsEnabled(true);
                    showToast('All alarms enabled', 'success', 2000);
                    }
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={enabledCount > 0 ? 'Turn off all alarms' : 'Enable all alarms'}
                  style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
                >
                  <Text
                    style={[
                      styles.listMetaText,
                      { color: enabledCount > 0 ? theme.accent : theme.success, opacity: 1 },
                    ]}
                  >
                    {enabledCount > 0 ? 'Disable All' : 'Enable All'}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {/* Alarm List / Responsive Grid */}
        {visibleAlarms.length === 0 ? (
          <View style={styles.emptyState}>
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <Ionicons name="alarm-outline" size={28} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {sortedAlarms.length > 0 ? 'No alarms in this profile' : 'No alarms scheduled'}
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
              {sortedAlarms.length > 0
                ? 'This profile hides alarms that do not repeat on its days. Switch profiles to see them.'
                : 'Tap + to create your first alarm or start a quick power nap'}
            </Text>
            <Pressable
              onPress={() => {
                haptic('medium');
                router.push('/set-alarm');
              }}
              testID="add-alarm-empty-button"
              accessibilityRole="button"
              accessibilityLabel="Add your first alarm"
              style={({ pressed }) => [
                styles.emptyBtn,
                {
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.22)',
                  backgroundColor: theme.accent,
                  shadowColor: theme.accent,
                  shadowOpacity: 0.45,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 6 },
                  elevation: 6,
                  opacity: pressed ? 0.86 : 1,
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
              <Text style={styles.emptyBtnText}>Add Alarm</Text>
            </Pressable>
          </View>
        ) : (
          <View style={isMultiCol ? styles.alarmGrid : styles.alarmList}>
            {visibleAlarms.map((alarm) => (
              <View key={alarm.id} style={isMultiCol ? styles.gridItem : undefined}>
                <AlarmCard
                  alarm={alarm}
                  now={now}
                  use24Hour={settings.use24Hour}
                  theme={theme}
                  onToggle={handleCardToggle}
                  onEdit={handleCardEdit}
                  onMore={handleCardMore}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <Pressable
        onPress={() => {
          haptic('medium');
          router.push('/set-alarm');
        }}
        testID="add-alarm-fab"
        accessibilityRole="button"
        accessibilityLabel="Add alarm"
        style={({ pressed }) => [
          styles.fab,
          {
            width: ui.fabSize,
            height: ui.fabSize,
            borderRadius: ui.isSmall ? 18 : 21,
            backgroundColor: theme.accent,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.28)',
            shadowColor: theme.accent,
            shadowOpacity: 0.56,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 8 },
            elevation: 10,
            bottom: dockHeight + 14,
            overflow: 'hidden',
            transform: [{ scale: pressed ? 0.92 : 1 }],
            opacity: pressed ? 0.92 : 1,
          },
        ]}
      >
        <LinearGradient
          colors={[theme.accent, theme.accentGradEnd || theme.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="add" size={ui.isSmall ? 25 : 28} color="#FFFFFF" />
        </LinearGradient>
      </Pressable>

      {/* Quick Nap Modal Sheet */}
      {napModalOpen && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={() => setNapModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setNapModalOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              {
                backgroundColor: theme.bgSecondary,
                borderColor: theme.cardBorder,
                paddingBottom: sheetBottomPad,
              },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            <Text style={[styles.sheetTitle, { color: theme.text }]}>Quick Power Nap</Text>
            <Text style={[styles.sheetSub, { color: theme.textMuted }]}>
              One-time alarm starting from now
            </Text>
            <View style={styles.napGrid}>
              {NAP_PRESETS.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => handleQuickNap(m)}
                  style={({ pressed }) => [
                    styles.napBtn,
                    {
                      backgroundColor: `${theme.accent}14`,
                      borderColor: `${theme.accent}38`,
                      borderWidth: 1,
                      borderRadius: 18,
                      transform: [{ scale: pressed ? 0.95 : 1 }],
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Ionicons name="flash" size={14} color={theme.accent} style={{ marginBottom: 2 }} />
                  <Text style={[styles.napBtnVal, { color: theme.text }]}>{m}m</Text>
                  <Text style={[styles.napBtnTime, { color: theme.accent }]}>
                    {getNapTargetLabel(m)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Alarm Row Action Sheet */}
      {!!actionAlarm && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={() => setActionAlarm(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setActionAlarm(null)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              {
                backgroundColor: theme.bgSecondary,
                borderColor: theme.cardBorder,
                paddingBottom: sheetBottomPad,
              },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            {actionAlarm && (
              <>
                <Text style={[styles.sheetTitle, { color: theme.text, marginBottom: 12 }]}>
                  {actionAlarm.label || 'Alarm'}
                </Text>

                {/* Quick Time Nudge Controls */}
                <View style={styles.nudgeRow}>
                  {[-30, -15, 15, 30].map((delta) => (
                    <Pressable
                      key={delta}
                      onPress={() => handleNudgeAlarm(actionAlarm, delta)}
                      style={({ pressed }) => [
                        styles.nudgeBtn,
                        {
                          backgroundColor: `${theme.accent}16`,
                          borderColor: `${theme.accent}38`,
                          opacity: pressed ? 0.65 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.nudgeBtnText, { color: theme.accent }]}>
                        {delta > 0 ? `+${delta}m` : `${delta}m`}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  onPress={() => {
                    haptic('light');
                    const target = actionAlarm;
                    setActionAlarm(null);
                    router.push({ pathname: '/set-alarm', params: { id: target.id } });
                  }}
                  style={({ pressed }) => [styles.sheetRow, { opacity: pressed ? 0.5 : 1 }]}
                >
                  <Ionicons name="create-outline" size={19} color={theme.textSecondary} />
                  <Text style={[styles.sheetRowText, { color: theme.text }]}>Edit Alarm</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    haptic('light');
                    const target = actionAlarm;
                    setActionAlarm(null);
                    triggerRinging(target);
                  }}
                  testID="preview-alarm-action"
                  accessibilityRole="button"
                  accessibilityLabel="Preview Alarm Ring"
                  style={({ pressed }) => [styles.sheetRow, { opacity: pressed ? 0.5 : 1 }]}
                >
                  <Ionicons name="notifications-outline" size={19} color={theme.accent} />
                  <Text style={[styles.sheetRowText, { color: theme.text }]}>
                    Preview Alarm Ring
                  </Text>
                </Pressable>

                {Array.isArray(actionAlarm.repeatDays) &&
                  actionAlarm.repeatDays.length > 0 &&
                  actionAlarm.enabled && (
                    <Pressable
                      onPress={() => {
                        haptic('light');
                        const target = actionAlarm;
                        setActionAlarm(null);
                        toggleSkipNext(target.id);
                        showToast(
                          target.skipNext ? 'Skip cancelled' : 'Skipping next ring',
                          'info',
                          2000
                        );
                      }}
                      style={({ pressed }) => [styles.sheetRow, { opacity: pressed ? 0.5 : 1 }]}
                    >
                      <Ionicons
                        name="skip-forward-outline"
                        size={19}
                        color={theme.secondary}
                      />
                      <Text style={[styles.sheetRowText, { color: theme.text }]}>
                        {actionAlarm.skipNext ? 'Cancel Skip Next' : 'Skip Next Ring'}
                      </Text>
                    </Pressable>
                  )}

                <Pressable
                  onPress={() => {
                    haptic('light');
                    const target = actionAlarm;
                    setActionAlarm(null);
                    duplicateAlarm(target.id);
                    showToast('Alarm duplicated', 'success', 2000);
                  }}
                  style={({ pressed }) => [styles.sheetRow, { opacity: pressed ? 0.5 : 1 }]}
                >
                  <Ionicons name="copy-outline" size={19} color={theme.textSecondary} />
                  <Text style={[styles.sheetRowText, { color: theme.text }]}>Duplicate</Text>
                </Pressable>

                <View style={[styles.sheetDivider, { backgroundColor: theme.cardBorder }]} />

                <Pressable
                  onPress={() => handleConfirmDelete(actionAlarm)}
                  style={({ pressed }) => [styles.sheetRow, { opacity: pressed ? 0.5 : 1 }]}
                >
                  <Ionicons name="trash-outline" size={19} color={theme.danger} />
                  <Text style={[styles.sheetRowText, { color: theme.danger }]}>Delete Alarm</Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {nightstandOpen && (
        <LiveNightstandModal
          visible={nightstandOpen}
          onClose={() => setNightstandOpen(false)}
          use24Hour={settings.use24Hour}
          nextAlarmInfo={nextAlarmInfo}
          theme={theme}
        />
      )}

      {breathingOpen && (
        <BreathingModal
          visible={breathingOpen}
          onClose={() => setBreathingOpen(false)}
          theme={theme}
          haptic={haptic}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingHorizontal: 18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
    letterSpacing: -0.8,
  },
  liveClockText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.65,
    fontVariant: ['tabular-nums'],
  },
  nextSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  nextSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    opacity: 0.9,
    flexShrink: 1,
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
  profileWrap: {
    marginBottom: 12,
  },
  filterBlock: {
    gap: 10,
    marginBottom: 14,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  searchToggleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    paddingVertical: 0,
  },
  nudgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  nudgeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  nudgeBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  snoozeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 16,
  },
  snoozeBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  snoozeIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snoozeBannerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  snoozeBannerSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  dismissSnoozeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  dismissSnoozeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  listMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  listMetaText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.7,
    opacity: 0.7,
  },
  alarmList: {
    gap: 2,
  },
  alarmGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    width: '48.5%',
  },
  emptyState: {
    marginTop: 56,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 58,
    height: 58,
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
    marginBottom: 22,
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
  topAura: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 240,
  },
  eyebrowLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.6,
    marginBottom: 2,
  },
  commandCard: {
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    marginBottom: 18,
    overflow: 'hidden',
    position: 'relative',
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  commandTopRim: {
    position: 'absolute',
    top: 0,
    left: 26,
    right: 26,
    height: 1,
  },
  commandGlowOrb: {
    position: 'absolute',
    top: -60,
    right: -45,
    width: 170,
    height: 170,
    borderRadius: 85,
    opacity: 0.14,
  },
  commandTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  commandStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  commandStatusText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  liveSecPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  liveSecText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  commandClockRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  commandClock: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 64,
    lineHeight: 70,
    letterSpacing: -2.4,
    fontVariant: ['tabular-nums'],
  },
  commandPeriod: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: 0.6,
  },
  commandSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    marginTop: 2,
    marginBottom: 14,
  },
  commandQuickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  commandActionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  commandActionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.42,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 9,
  },
  nextHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 16,
  },
  nextHeroIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextHeroEyebrow: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  nextHeroTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
    opacity: 0.6,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    marginBottom: 2,
  },
  sheetSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginBottom: 18,
  },
  napGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  napBtn: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: 2,
  },
  napBtnVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  napBtnTime: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
    opacity: 0.75,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
  },
  sheetRowText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
  },
  sheetDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 6,
  },
});