import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Platform,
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore, useClock, useMinuteClock } from '../../context/AlarmContext';
import { showToast } from '../../components/Toast';
import { showAlert } from '../../components/AppAlert';
import AlarmCard from '../../components/AlarmCard';
import AlarmTimeline24h from '../../components/AlarmTimeline24h';
import QuickToolsModal from '../../components/QuickToolsModal';
import NightstandModal from '../../components/NightstandModal';
import BreathingModal from '../../components/BreathingModal';
import WakeTimelineCard from '../../components/WakeTimelineCard';
import AlarmProfileSelector from '../../components/AlarmProfileSelector';
import MorningChecklistCard from '../../components/MorningChecklistCard';
import {
  AppleLargeHeader,
  GlassIconButton,
  GlassListRow,
  GlassPress,
  GlassReveal,
  GlassScreenEnter,
  GlassSegmentedControl,
  GlassSheet,
  GlassStagger,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from '../../components/LiquidGlass';
import { useCompactMetrics, useResponsiveLayout } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import {
  formatCountdown,
  formatTimeParts,
  formatTimerRemaining,
  getNextEnabledAlarm,
} from '../../utils/time';

const NAP_PRESETS = [10, 15, 25, 30, 45, 60, 90];

const ALARM_FILTERS = [
  { id: 'all', labelKey: 'alarms.filters.all' },
  { id: 'active', labelKey: 'alarms.filters.enabled' },
  { id: 'missions', labelKey: 'alarms.filters.missions' },
  { id: 'once', labelKey: 'setAlarm.once' },
];

const LiveNightstandModal = React.memo(function LiveNightstandModal(props) {
  const now = useClock();
  return <NightstandModal {...props} now={now} />;
});

const LiveSnoozeBanner = React.memo(function LiveSnoozeBanner({
  activeSnooze,
  theme,
  onCancel,
  t,
}) {
  const now = useClock();
  const remainingSecs = activeSnooze
    ? Math.max(0, Math.ceil((activeSnooze.targetAt - now.getTime()) / 1000))
    : 0;
  if (!activeSnooze || remainingSecs <= 0) return null;

  const isDark = theme.isDark !== false;
  const signalColor = theme.warning || theme.accent;

  return (
    <LiquidGlass
      tint={isDark ? theme.card : '#FFFFFF'}
      intensity="regular"
      radius={24}
      accentColor={signalColor}
      borderColor={withAlpha(signalColor, 0.38)}
      style={styles.snoozeBanner}
    >
      <View style={styles.snoozeBannerBody}>
        <View style={styles.snoozeBannerLeft}>
          <View
            style={[
              styles.snoozeIconWrap,
              { backgroundColor: withAlpha(signalColor, isDark ? 0.22 : 0.14) },
            ]}
          >
            <Ionicons name="bed" size={18} color={signalColor} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.snoozeBannerTitle, { color: theme.text }]} numberOfLines={1}>
              Snoozed · {activeSnooze.alarm?.label || 'Alarm'}
            </Text>
            <Text style={[styles.snoozeBannerSub, { color: theme.textSecondary }]}>
              Ringing again in {formatTimerRemaining(remainingSecs)}
            </Text>
          </View>
        </View>

        <GlassPress
          onPress={onCancel}
          activeScale={0.92}
          style={[
            styles.dismissSnoozeBtn,
            { backgroundColor: withAlpha(signalColor, isDark ? 0.24 : 0.16) },
          ]}
        >
          <Text style={[styles.dismissSnoozeText, { color: signalColor }]}>
            {t('ringing.turnOff')}
          </Text>
        </GlassPress>
      </View>
    </LiquidGlass>
  );
});

export default function AlarmsTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { columns, contentPadding, maxContentWidth } = useResponsiveLayout();
  const { t } = useTranslation();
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
  const [quickToolsOpen, setQuickToolsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const heroLastTapRef = useRef(0);
  const heroTapTimerRef = useRef(null);
  const heroLongPressedRef = useRef(false);

  const isDark = theme.isDark !== false;
  const accentGradEnd = theme.accentGradEnd || theme.accent;
  const accentSoft = theme.accentSoft || withAlpha(theme.accent, isDark ? 0.18 : 0.12);
  const textOnAccent = theme.textOnAccent || '#FFFFFF';
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';
  const groupBg = isDark ? 'rgba(44, 44, 46, 0.54)' : 'rgba(255,255,255,0.88)';
  const borderBase = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.08)';

  useEffect(() => {
    return () => {
      if (heroTapTimerRef.current) clearTimeout(heroTapTimerRef.current);
    };
  }, []);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.35, duration: 1100, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1100, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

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

  const enabledCount = useMemo(() => alarms.filter((a) => a.enabled).length, [alarms]);

  const greetingLabel = useMemo(() => {
    const h = now.getHours();
    const part =
      h < 5
        ? t('alarms.greetingNight')
        : h < 12
          ? t('alarms.greetingMorning')
          : h < 17
            ? t('alarms.greetingAfternoon')
            : t('alarms.greetingEvening');
    const datePart = now.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    return `${part} · ${datePart}`;
  }, [now, t]);

  const liveClock = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);

  const nextAlarmLabel = useMemo(() => {
    if (!nextAlarmInfo) return t('alarms.noUpcoming');
    const p = formatTimeParts(
      nextAlarmInfo.alarm.hour,
      nextAlarmInfo.alarm.minute,
      settings.use24Hour
    );
    return `${p.time}${p.period ? ` ${p.period}` : ''} · ${nextAlarmInfo.alarm.label || 'Alarm'}`;
  }, [nextAlarmInfo, settings.use24Hour, t]);

  const filterOptions = useMemo(
    () => ALARM_FILTERS.map((f) => ({ key: f.id, label: t(f.labelKey) })),
    [t]
  );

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

  const handleCardLongPress = useCallback(
    (alarm) => {
      const hasRepeat = Array.isArray(alarm.repeatDays) && alarm.repeatDays.length > 0;
      if (hasRepeat && alarm.enabled) {
        haptic('medium');
        toggleSkipNext(alarm.id);
        showToast(
          alarm.skipNext ? t('alarms.resumedToast') : t('alarms.skippedToast'),
          'info',
          2400
        );
        return;
      }

      haptic('light');
      showAlert(
        alarm.label || 'Alarm',
        alarm.enabled
          ? 'Quick actions for this one-time alarm:'
          : 'This alarm is turned off. What would you like to do?',
        [
          {
            text: alarm.enabled ? 'Duplicate' : 'Turn On',
            onPress: () => {
              haptic('success');
              if (alarm.enabled) {
                duplicateAlarm(alarm.id);
                showToast(t('alarms.duplicatedToast'), 'success', 2000);
              } else {
                toggleAlarm(alarm.id);
                showToast(t('alarms.resumedToast'), 'success', 2000);
              }
            },
          },
          { text: 'More Actions', onPress: () => setActionAlarm(alarm) },
          {
            text: t('common.delete'),
            style: 'destructive',
            onPress: async () => {
              haptic('warning');
              const snapshot = { ...alarm };
              delete snapshot.id;
              await deleteAlarm(alarm.id);
              showToast(t('alarms.deletedToast'), 'info', 4500, {
                label: 'UNDO',
                onPress: async () => {
                  haptic('success');
                  await addAlarm(snapshot);
                  showToast(t('alarms.resumedToast'), 'success', 2000);
                },
              });
            },
          },
          { text: t('common.cancel'), style: 'cancel' },
        ]
      );
    },
    [addAlarm, deleteAlarm, duplicateAlarm, haptic, t, toggleAlarm, toggleSkipNext]
  );

  const handleHeroPress = useCallback(() => {
    if (heroLongPressedRef.current) {
      heroLongPressedRef.current = false;
      return;
    }
    const nowMs = Date.now();
    const delta = nowMs - heroLastTapRef.current;
    if (delta > 0 && delta < 270) {
      if (heroTapTimerRef.current) {
        clearTimeout(heroTapTimerRef.current);
        heroTapTimerRef.current = null;
      }
      heroLastTapRef.current = 0;
      haptic('medium');
      setNightstandOpen(true);
      return;
    }
    heroLastTapRef.current = nowMs;
    if (heroTapTimerRef.current) clearTimeout(heroTapTimerRef.current);
    heroTapTimerRef.current = setTimeout(() => {
      heroTapTimerRef.current = null;
      if (nextAlarmInfo) {
        haptic('light');
        router.push({ pathname: '/set-alarm', params: { id: nextAlarmInfo.alarm.id } });
      } else {
        haptic('medium');
        router.push('/set-alarm');
      }
    }, 250);
  }, [haptic, nextAlarmInfo, router]);

  const getNapTargetLabel = useCallback(
    (mins) => {
      const target = new Date(now.getTime() + mins * 60000);
      const p = formatTimeParts(target.getHours(), target.getMinutes(), settings.use24Hour);
      return `${p.time}${p.period ? ` ${p.period}` : ''}`;
    },
    [now, settings.use24Hour]
  );

  const handleHeroLongPress = useCallback(() => {
    heroLongPressedRef.current = true;
    heroLastTapRef.current = 0;
    if (heroTapTimerRef.current) {
      clearTimeout(heroTapTimerRef.current);
      heroTapTimerRef.current = null;
    }
    haptic('medium');
    showAlert(t('quickNap.title'), 'Start a one-time nap alarm right now?', [
      {
        text: '15 min Nap',
        onPress: () => {
          haptic('success');
          createQuickNap(15);
          showToast(t('quickNap.toastSet', { time: getNapTargetLabel(15) }), 'success', 2200);
        },
      },
      {
        text: '25 min Nap',
        onPress: () => {
          haptic('success');
          createQuickNap(25);
          showToast(t('quickNap.toastSet', { time: getNapTargetLabel(25) }), 'success', 2200);
        },
      },
      { text: 'All Presets', onPress: () => setNapModalOpen(true) },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  }, [createQuickNap, getNapTargetLabel, haptic, t]);

  const isMultiCol = columns >= 2;
  const floatingTabBottomPad = Math.max(insets.bottom, 12) + 104;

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
    showToast(t('quickNap.toastSet', { time: getNapTargetLabel(mins) }), 'success', 2200);
  };

  const handleConfirmDelete = async (target) => {
    setActionAlarm(null);
    haptic('warning');
    const snapshot = { ...target };
    delete snapshot.id;
    await deleteAlarm(target.id);
    showToast(t('alarms.deletedToast'), 'info', 4500, {
      label: 'UNDO',
      onPress: async () => {
        haptic('success');
        await addAlarm(snapshot);
        showToast(t('alarms.resumedToast'), 'success', 2000);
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

  const contentStyle = {
    paddingHorizontal: contentPadding,
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    width: '100%',
  };

  const actionTimeBadge = actionAlarm
    ? formatTimeParts(actionAlarm.hour, actionAlarm.minute, settings.use24Hour)
    : null;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          contentStyle,
          { paddingTop: 4, paddingBottom: floatingTabBottomPad },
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
        {/* Clean Apple iOS 26 Large Header (no redundant icons or duplicate FAB) */}
        <AppleLargeHeader
          title={t('tabs.alarms')}
          subtitle={greetingLabel}
          theme={theme}
          trailing={
            <>
              {sortedAlarms.length >= 2 && (
                <GlassIconButton
                  icon={searchOpen ? 'close' : 'search'}
                  size={18}
                  diameter={40}
                  theme={theme}
                  active={searchOpen}
                  color={theme.text}
                  onPress={() => {
                    haptic('light');
                    setSearchOpen((prev) => {
                      if (prev) setSearchQuery('');
                      return !prev;
                    });
                  }}
                  accessibilityLabel="Search alarms"
                />
              )}
              <GlassIconButton
                icon="sparkles-outline"
                size={18}
                diameter={40}
                theme={theme}
                color={theme.accent}
                onPress={() => {
                  haptic('light');
                  setQuickToolsOpen(true);
                }}
                accessibilityLabel="Quick text alarm and exam countdown"
              />
              <GlassIconButton
                icon="settings-outline"
                size={19}
                diameter={40}
                theme={theme}
                color={theme.text}
                testID="open-settings-button"
                onPress={() => {
                  haptic('light');
                  router.push('/settings');
                }}
                accessibilityLabel="Settings"
              />
              <GlassIconButton
                icon="add"
                size={23}
                diameter={40}
                theme={theme}
                active
                testID="add-alarm-fab"
                onPress={() => {
                  haptic('medium');
                  router.push('/set-alarm');
                }}
                accessibilityLabel="Add alarm"
              />
            </>
          }
        />

        {/* Animated Search Bar Reveal */}
        <GlassReveal visible={searchOpen} style={{ marginBottom: 12 }}>
          <LiquidGlass
            tint={isDark ? theme.card : '#FFFFFF'}
            intensity="pill"
            radius={999}
            borderColor={withAlpha(theme.accent, 0.36)}
          >
            <View style={styles.searchPill}>
              <Ionicons name="search" size={16} color={theme.accent} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('alarms.searchPlaceholder')}
                placeholderTextColor={theme.textMuted}
                autoFocus
                style={[styles.searchInput, { color: theme.text }]}
              />
              {!!searchQuery && (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={theme.textMuted} />
                </Pressable>
              )}
            </View>
          </LiquidGlass>
        </GlassReveal>

        {/* Ultra-Clean Hero Apple Liquid Glass Clock Card */}
        <GlassStagger index={0}>
          <GlassPress
            onPress={handleHeroPress}
            onLongPress={handleHeroLongPress}
            delayLongPress={420}
            activeScale={0.98}
            accessibilityLabel={
              nextAlarmInfo
                ? `Next alarm ${nextAlarmInfo.alarm.label || 'Alarm'}`
                : 'Create your first alarm'
            }
            accessibilityHint="Double-tap for nightstand clock, hold for quick power nap"
            containerStyle={{ marginTop: 2, marginBottom: 14 }}
          >
            <LiquidGlass
              tint={isDark ? theme.card : '#FFFFFF'}
              intensity="elevated"
              radius={32}
              accentColor={theme.accent}
              useBlur
            >
              <View style={styles.heroInner}>
                <LinearGradient
                  pointerEvents="none"
                  colors={[
                    withAlpha(theme.accent, isDark ? 0.24 : 0.12),
                    withAlpha(accentGradEnd, isDark ? 0.08 : 0.04),
                    'transparent',
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />

                <View style={styles.heroStatusRow}>
                  <View
                    style={[
                      styles.countdownPill,
                      { backgroundColor: nextAlarmInfo ? accentSoft : pillSurface },
                    ]}
                  >
                    <Animated.View
                      style={[
                        styles.liveDot,
                        {
                          backgroundColor: nextAlarmInfo ? theme.accent : theme.textMuted,
                          opacity: nextAlarmInfo ? pulseAnim : 0.55,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.countdownPillText,
                        { color: nextAlarmInfo ? theme.accent : theme.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {nextAlarmInfo
                        ? t('alarms.ringsIn', {
                            time: formatCountdown(nextAlarmInfo.nextDate, now),
                          })
                        : t('alarms.noUpcoming')}
                    </Text>
                  </View>

                  {enabledCount > 0 && (
                    <Text style={[styles.heroActiveMeta, { color: theme.textMuted }]}>
                      {enabledCount} active
                    </Text>
                  )}
                </View>

                <View style={styles.heroClockRow}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[
                      styles.heroClock,
                      {
                        color: theme.text,
                        fontSize: ui.heroClock + 6,
                        lineHeight: ui.heroClockLine + 8,
                      },
                    ]}
                  >
                    {liveClock.time}
                  </Text>
                  {!!liveClock.period && (
                    <Text style={[styles.heroPeriodClean, { color: theme.accent }]}>
                      {liveClock.period}
                    </Text>
                  )}
                </View>

                <Text
                  style={[styles.heroNextValue, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {nextAlarmInfo ? nextAlarmLabel : 'Tap to create your first alarm'}
                </Text>
              </View>
            </LiquidGlass>
          </GlassPress>
        </GlassStagger>

        {/* Single Clean Row of Floating Quick Glass Pills */}
        <GlassStagger index={1}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickPillsRow}
            style={{ marginBottom: 16 }}
          >
            {[
              { key: 'nap', label: t('alarms.powerNap'), icon: 'flash', color: theme.secondary, onPress: () => setNapModalOpen(true) },
              { key: 'night', label: t('alarms.nightstand'), icon: 'moon', color: theme.accent, onPress: () => setNightstandOpen(true) },
              { key: 'breathe', label: 'Breathe', icon: 'leaf', color: theme.success, onPress: () => setBreathingOpen(true) },
              { key: 'world', label: t('world.title'), icon: 'globe-outline', color: theme.info || theme.accent, onPress: () => router.push('/(tabs)/world') },
              { key: 'stopwatch', label: t('stopwatch.title'), icon: 'stopwatch-outline', color: accentGradEnd, onPress: () => router.push('/(tabs)/stopwatch') },
            ].map((item) => (
              <GlassPress
                key={item.key}
                onPress={() => {
                  haptic('light');
                  item.onPress();
                }}
                activeScale={0.92}
                accessibilityLabel={item.label}
              >
                <LiquidGlass
                  tint={isDark ? theme.card : '#FFFFFF'}
                  intensity="pill"
                  radius={999}
                  specular
                  borderColor={isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.07)'}
                >
                  <View style={styles.quickPill}>
                    <Ionicons name={item.icon} size={14} color={item.color} />
                    <Text style={[styles.quickPillText, { color: theme.text }]}>
                      {item.label}
                    </Text>
                  </View>
                </LiquidGlass>
              </GlassPress>
            ))}
          </ScrollView>
        </GlassStagger>

        {/* Active Snooze Banner */}
        {activeSnooze && (
          <GlassStagger index={1}>
            <LiveSnoozeBanner
              activeSnooze={activeSnooze}
              theme={theme}
              t={t}
              onCancel={() => {
                haptic('medium');
                cancelSnooze();
              }}
            />
          </GlassStagger>
        )}

        {/* 24-Hour Liquid Glass Timeline */}
        <GlassStagger index={2}>
          <WakeTimelineCard
            alarms={alarms}
            now={now}
            use24Hour={settings.use24Hour}
            theme={theme}
            bedtime={bedtimeMarker}
            onSelectAlarm={handleCardEdit}
          />
        </GlassStagger>

        {/* Mercury-Droplet Sliding Filter Control */}
        {sortedAlarms.length >= 2 && (
          <GlassStagger index={2}>
            <View style={styles.filterBlock}>
              <GlassSegmentedControl
                options={filterOptions}
                value={listFilter}
                onChange={(val) => {
                  haptic('light');
                  setListFilter(val);
                }}
                theme={theme}
                height={42}
              />
            </View>
          </GlassStagger>
        )}

        {/* Clean Apple Section Header */}
        {visibleAlarms.length > 0 && (
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Schedule
              <Text style={[styles.sectionCountInline, { color: theme.textMuted }]}>
                {`  ${visibleAlarms.length}`}
              </Text>
            </Text>

            {alarms.length >= 2 && (
              <GlassPress
                onPress={() => {
                  if (enabledCount > 0) {
                    showAlert(
                      'Turn Off All Alarms',
                      `Disable all ${enabledCount} active alarms?`,
                      [
                        { text: t('common.cancel'), style: 'cancel' },
                        {
                          text: t('alarms.disableAll'),
                          style: 'destructive',
                          onPress: () => {
                            setAllAlarmsEnabled(false);
                            showToast(t('alarms.allDisabledToast'), 'info', 2000);
                          },
                        },
                      ]
                    );
                  } else {
                    setAllAlarmsEnabled(true);
                    showToast(t('alarms.allEnabledToast'), 'success', 2000);
                  }
                }}
                activeScale={0.92}
                accessibilityLabel={
                  enabledCount > 0 ? 'Turn off all alarms' : 'Enable all alarms'
                }
                style={styles.bulkBtn}
              >
                <Text
                  style={[
                    styles.bulkBtnText,
                    { color: enabledCount > 0 ? theme.accent : theme.success },
                  ]}
                >
                  {enabledCount > 0 ? t('alarms.disableAll') : t('alarms.enableAll')}
                </Text>
              </GlassPress>
            )}
          </View>
        )}

        {/* Alarm Cards / Empty State */}
        <GlassScreenEnter triggerKey={listFilter}>
        {visibleAlarms.length === 0 ? (
          <GlassStagger index={3}>
            <LiquidGlass
              tint={isDark ? theme.card : '#FFFFFF'}
              intensity="regular"
              radius={30}
              accentColor={theme.accent}
              style={styles.emptyCard}
            >
              <View style={styles.emptyInner}>
                <View style={[styles.emptyIconCircle, { backgroundColor: accentSoft }]}>
                  <Ionicons name="alarm-outline" size={30} color={theme.accent} />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  {sortedAlarms.length > 0 ? t('alarms.noFilterMatches') : t('alarms.emptyTitle')}
                </Text>
                <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
                  {sortedAlarms.length > 0 ? t('alarms.longPressHint') : t('alarms.emptyDesc')}
                </Text>
                <GlassPress
                  onPress={() => {
                    haptic('medium');
                    router.push('/set-alarm');
                  }}
                  activeScale={0.93}
                  testID="add-alarm-empty-button"
                  accessibilityLabel="Add your first alarm"
                  style={styles.emptyBtn}
                >
                  <LinearGradient
                    colors={[theme.accent, accentGradEnd]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.emptyBtnFill}
                  >
                    <Ionicons name="add" size={18} color={textOnAccent} />
                    <Text style={[styles.emptyBtnText, { color: textOnAccent }]}>
                      {t('alarms.newAlarm')}
                    </Text>
                  </LinearGradient>
                </GlassPress>
              </View>
            </LiquidGlass>
          </GlassStagger>
        ) : (
          <>
            <AlarmTimeline24h
              alarms={visibleAlarms}
              settings={settings}
              now={now}
              theme={theme}
              onSelectAlarm={handleCardEdit}
            />
            <View style={isMultiCol ? styles.alarmGrid : undefined}>
              {visibleAlarms.map((alarm, idx) => (
                <GlassStagger
                  key={alarm.id}
                  index={idx + 2}
                  style={isMultiCol ? styles.gridItem : undefined}
                >
                  <AlarmCard
                    alarm={alarm}
                    now={now}
                    use24Hour={settings.use24Hour}
                    theme={theme}
                    onToggle={handleCardToggle}
                    onEdit={handleCardEdit}
                    onMore={handleCardMore}
                    onLongPress={handleCardLongPress}
                  />
                </GlassStagger>
              ))}
            </View>
          </>
        )}
        </GlassScreenEnter>

        {/* Profiles Selector (compact below schedule, secondary filtering) */}
        <GlassStagger index={4}>
          <View style={{ marginTop: 6, marginBottom: 14 }}>
            <AlarmProfileSelector
              profile={activeProfile?.id || 'all'}
              onProfileChange={handleProfileChange}
              theme={theme}
            />
          </View>
        </GlassStagger>

        <GlassStagger index={5}>
          <MorningChecklistCard theme={theme} haptic={haptic} />
        </GlassStagger>
      </ScrollView>

      {/* Quick Nap Animated Glass Sheet */}
      <GlassSheet
        visible={napModalOpen}
        onClose={() => setNapModalOpen(false)}
        title={t('quickNap.title')}
        subtitle={t('quickNap.subtitle')}
        theme={theme}
        bottomInset={insets.bottom}
      >
        <View style={styles.sheetBody}>
          <View style={styles.napGrid}>
            {NAP_PRESETS.map((m) => {
              const isFeatured = m === 25;
              return (
                <GlassPress
                  key={m}
                  activeScale={0.92}
                  onPress={() => handleQuickNap(m)}
                  style={[
                    styles.napBtn,
                    {
                      backgroundColor: isFeatured ? accentSoft : groupBg,
                      borderColor: isFeatured ? withAlpha(theme.accent, 0.44) : borderBase,
                    },
                  ]}
                >
                  <Ionicons
                    name="flash"
                    size={15}
                    color={isFeatured ? theme.accent : theme.textMuted}
                  />
                  <Text style={[styles.napBtnVal, { color: theme.text }]}>{m}m</Text>
                  <Text style={[styles.napBtnTime, { color: theme.accent }]}>
                    {getNapTargetLabel(m)}
                  </Text>
                </GlassPress>
              );
            })}
          </View>
        </View>
      </GlassSheet>

      {/* Alarm Actions Animated Inset-Grouped Glass Sheet */}
      <GlassSheet
        visible={Boolean(actionAlarm)}
        onClose={() => setActionAlarm(null)}
        title={actionAlarm?.label || 'Alarm'}
        subtitle={
          actionTimeBadge
            ? `${actionTimeBadge.time}${actionTimeBadge.period ? ` ${actionTimeBadge.period}` : ''}`
            : undefined
        }
        theme={theme}
        bottomInset={insets.bottom}
      >
        {actionAlarm && (
          <View style={styles.sheetBody}>
            <View style={styles.nudgeRow}>
              {[-30, -15, 15, 30].map((delta) => (
                <GlassPress
                  key={delta}
                  activeScale={0.92}
                  onPress={() => handleNudgeAlarm(actionAlarm, delta)}
                  style={[
                    styles.nudgePill,
                    {
                      backgroundColor: delta > 0 ? accentSoft : groupBg,
                      borderColor: delta > 0 ? withAlpha(theme.accent, 0.34) : borderBase,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.nudgeText,
                      { color: delta > 0 ? theme.accent : theme.textSecondary },
                    ]}
                  >
                    {delta > 0 ? `+${delta}m` : `${delta}m`}
                  </Text>
                </GlassPress>
              ))}
            </View>

            <LiquidGlass tint={groupBg} intensity="subtle" radius={24} borderColor={borderBase}>
              <GlassListRow
                icon="create-outline"
                iconBg={theme.info || '#0A84FF'}
                title={t('alarms.editAlarm')}
                showChevron
                showSeparator
                theme={theme}
                onPress={() => {
                  haptic('light');
                  const target = actionAlarm;
                  setActionAlarm(null);
                  router.push({ pathname: '/set-alarm', params: { id: target.id } });
                }}
              />
              <GlassListRow
                icon="notifications"
                iconBg={theme.accent}
                title={t('alarms.preview')}
                showChevron
                showSeparator
                theme={theme}
                testID="preview-alarm-action"
                accessibilityLabel="Preview Alarm Ring"
                onPress={() => {
                  haptic('light');
                  const target = actionAlarm;
                  setActionAlarm(null);
                  triggerRinging(target);
                }}
              />
              {Array.isArray(actionAlarm.repeatDays) &&
                actionAlarm.repeatDays.length > 0 &&
                actionAlarm.enabled && (
                  <GlassListRow
                    icon="play-skip-forward"
                    iconBg={theme.secondary}
                    title={
                      actionAlarm.skipNext
                        ? t('alarms.resumeAlarm')
                        : t('alarms.skipNext')
                    }
                    showChevron
                    showSeparator
                    theme={theme}
                    onPress={() => {
                      haptic('light');
                      const target = actionAlarm;
                      setActionAlarm(null);
                      toggleSkipNext(target.id);
                      showToast(
                        target.skipNext
                          ? t('alarms.resumedToast')
                          : t('alarms.skippedToast'),
                        'info',
                        2000
                      );
                    }}
                  />
                )}
              <GlassListRow
                icon="copy-outline"
                iconBg="#5E5CE6"
                title="Duplicate"
                showChevron
                theme={theme}
                onPress={() => {
                  haptic('light');
                  const target = actionAlarm;
                  setActionAlarm(null);
                  duplicateAlarm(target.id);
                  showToast(t('alarms.duplicatedToast'), 'success', 2000);
                }}
              />
            </LiquidGlass>

            <GlassPress
              onPress={() => handleConfirmDelete(actionAlarm)}
              activeScale={0.96}
              style={[
                styles.deletePill,
                { backgroundColor: withAlpha(theme.danger, isDark ? 0.18 : 0.12) },
              ]}
            >
              <Ionicons name="trash-outline" size={17} color={theme.danger} />
              <Text style={[styles.deletePillText, { color: theme.danger }]}>
                {t('setAlarm.deleteAlarm')}
              </Text>
            </GlassPress>
          </View>
        )}
      </GlassSheet>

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
      <QuickToolsModal
        visible={quickToolsOpen}
        onClose={() => setQuickToolsOpen(false)}
        theme={theme}
        use24Hour={settings.use24Hour}
        onCreateAlarm={addAlarm}
        haptic={haptic}
        bottomInset={insets.bottom}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingHorizontal: 16 },
  appIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderCurve: Platform.OS === 'ios' ? 'continuous' : undefined,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  appIconImg: {
    width: '100%',
    height: '100%',
  },
  heroInner: {
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  heroStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  countdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    flexShrink: 1,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  countdownPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  countChipPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  countChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  heroClockRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginVertical: 2,
  },
  heroClock: {
    fontFamily: 'Ubuntu_700Bold',
    letterSpacing: -2.4,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  heroPeriodPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  heroPeriodText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },
  heroFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 10,
    marginBottom: 14,
  },
  heroNextCaption: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  heroNextValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    marginTop: 1,
  },
  heroAddBtn: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  heroAddBtnFill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  heroAddBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },
  quickPillsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 2,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  quickPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  heroActiveMeta: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
  },
  heroPeriodClean: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    marginBottom: 9,
  },
  sectionCountInline: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  sheetBody: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  filterBlock: {
    marginBottom: 14,
    gap: 10,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
    paddingVertical: 0,
  },
  snoozeBanner: {
    marginBottom: 14,
  },
  snoozeBannerBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  snoozeBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minWidth: 0,
  },
  snoozeIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snoozeBannerTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
  },
  snoozeBannerSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  dismissSnoozeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  dismissSnoozeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    letterSpacing: -0.4,
  },
  sectionCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  sectionCountText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
  },
  bulkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  bulkBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
  },
  alarmGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    width: '48.5%',
  },
  emptyCard: {
    marginTop: 4,
  },
  emptyInner: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 22,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    textAlign: 'center',
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  emptyBtn: {
    marginTop: 18,
    borderRadius: 999,
    overflow: 'hidden',
  },
  emptyBtnFill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
  },
  fabWrap: {
    position: 'absolute',
    right: 20,
    bottom: 18,
  },
  fab: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    overflow: 'hidden',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  fabGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  sheet: {
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 4,
    overflow: 'hidden',
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    letterSpacing: -0.4,
  },
  sheetSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    marginTop: 2,
  },
  napGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  napBtn: {
    width: '31%',
    flexGrow: 1,
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 4,
  },
  napBtnVal: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  napBtnTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  nudgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  nudgePill: {
    flex: 1,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    alignItems: 'center',
  },
  nudgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  actionRowText: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15.5,
  },
  deletePill: {
    marginTop: 14,
    borderRadius: 999,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deletePillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
  },
});
