import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import AlarmCard from '../../components/AlarmCard';
import NightstandModal from '../../components/NightstandModal';
import AlarmProfileSelector from '../../components/AlarmProfileSelector';
import { useResponsiveLayout, useBreakpoint } from '../../hooks/useResponsive';
import {
  formatCountdown,
  formatTimeParts,
  formatTimerRemaining,
  getNextEnabledAlarm,
  pad2,
} from '../../utils/time';

const NAP_PRESETS = [15, 25, 30, 45, 60];

export default function AlarmsTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isTablet, isLandscape, columns, contentPadding, maxContentWidth, useSidebar } = useResponsiveLayout();
  const breakpoint = useBreakpoint();
  const {
    now,
    alarms,
    settings,
    activeSnooze,
    theme,
    haptic,
    toggleAlarm,
    toggleSkipNext,
    duplicateAlarm,
    deleteAlarm,
    createQuickNap,
    triggerRinging,
    cancelSnooze,
  } = useAlarmStore();

  const [nightstandOpen, setNightstandOpen] = useState(false);
  const [napModalOpen, setNapModalOpen] = useState(false);
  const [actionAlarm, setActionAlarm] = useState(null);
  const [activeProfile, setActiveProfile] = useState('work');

  const nextAlarmInfo = useMemo(() => getNextEnabledAlarm(alarms, now), [alarms, now]);

  const sortedAlarms = useMemo(
    () => [...alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)),
    [alarms]
  );

  const liveClock = formatTimeParts(now.getHours(), now.getMinutes(), settings.use24Hour);
  const liveSecs = pad2(now.getSeconds());

  const nextSubtitle = useMemo(() => {
    if (!nextAlarmInfo) return 'No active alarms';
    const p = formatTimeParts(
      nextAlarmInfo.alarm.hour,
      nextAlarmInfo.alarm.minute,
      settings.use24Hour
    );
    return `Next ring ${formatCountdown(nextAlarmInfo.nextDate, now)} • ${p.time} ${p.period}`.trim();
  }, [nextAlarmInfo, now, settings.use24Hour]);

  const snoozeRemainingSecs = activeSnooze
    ? Math.max(0, Math.ceil((activeSnooze.targetAt - now.getTime()) / 1000))
    : 0;

  const handleQuickNap = async (mins) => {
    setNapModalOpen(false);
    await createQuickNap(mins);
  };

  const contentStyle = {
    paddingHorizontal: contentPadding,
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    width: '100%',
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          contentStyle,
          { paddingTop: Math.max(insets.top, 12) + 12, paddingBottom: 96 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Flagship Editorial Header */}
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <View style={styles.titleRow}>
              <Text style={[styles.pageTitle, { color: theme.text }]}>Alarm</Text>
              <View style={[styles.liveClockChip, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.liveClockText, { color: theme.textSecondary }]}>
                  {liveClock.time}:{liveSecs} {liveClock.period}
                </Text>
              </View>
            </View>
            <Text
              style={[
                styles.nextSub,
                { color: nextAlarmInfo ? theme.accent : theme.textMuted },
              ]}
              numberOfLines={1}
            >
              {nextSubtitle}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptic('light');
                setNapModalOpen(true);
              }}
              style={[
                styles.iconBtn,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <Ionicons name="flash-outline" size={19} color={theme.text} />
            </Pressable>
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
              <Ionicons name="moon-outline" size={18} color={theme.text} />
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

        {/* Alarm Profile Selector */}
        <AlarmProfileSelector
          profile={activeProfile}
          onProfileChange={setActiveProfile}
          theme={theme}
        />

        {/* Active 3-Minute Snooze Live Strip */}
        {activeSnooze && snoozeRemainingSecs > 0 && (
          <View
            style={[
              styles.snoozeBanner,
              { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}66` },
            ]}
          >
            <View style={styles.snoozeBannerLeft}>
              <Ionicons name="bed-outline" size={18} color={theme.accent} />
              <View>
                <Text style={[styles.snoozeBannerTitle, { color: theme.text }]}>
                  Snoozed • {activeSnooze.alarm?.label || 'Alarm'}
                </Text>
                <Text style={[styles.snoozeBannerSub, { color: theme.accent }]}>
                  Ringing again in {formatTimerRemaining(snoozeRemainingSecs)}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={cancelSnooze}
              style={[styles.dismissSnoozeBtn, { backgroundColor: theme.card }]}
            >
              <Text style={[styles.dismissSnoozeText, { color: theme.text }]}>Turn Off</Text>
            </Pressable>
          </View>
        )}

        {/* Alarm List */}
        {sortedAlarms.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.emptyIconWrap, { backgroundColor: theme.accentSoft }]}>
              <Ionicons name="alarm-outline" size={32} color={theme.accent} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No alarms scheduled</Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              Add an alarm with custom ringtones, gradual volume fade-in, and 3-minute safety snooze.
            </Text>
            <Pressable
              onPress={() => router.push('/set-alarm')}
              style={[styles.emptyBtn, { backgroundColor: theme.accent }]}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>Add Alarm</Text>
            </Pressable>
          </View>
        ) : (
          sortedAlarms.map((alarm) => (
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
              onMore={() => {
                haptic('light');
                setActionAlarm(alarm);
              }}
            />
          ))
        )}
      </ScrollView>

      {/* Clean Matte FAB */}
      <Pressable
        onPress={() => {
          haptic('medium');
          router.push('/set-alarm');
        }}
        style={[
          styles.fab,
          {
            backgroundColor: theme.accent,
            shadowColor: theme.accent,
          },
        ]}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>

      {/* Quick Nap Modal Sheet */}
      <Modal
        visible={napModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNapModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setNapModalOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <Text style={[styles.sheetTitle, { color: theme.text }]}>Quick Power Nap</Text>
            <Text style={[styles.sheetSub, { color: theme.textSecondary }]}>
              Schedules a one-time alarm starting now
            </Text>
            <View style={styles.napGrid}>
              {NAP_PRESETS.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => handleQuickNap(m)}
                  style={[
                    styles.napBtn,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}
                >
                  <Text style={[styles.napBtnVal, { color: theme.accent }]}>{m}m</Text>
                  <Text style={[styles.napBtnLabel, { color: theme.textSecondary }]}>Nap</Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Alarm Row Action Sheet */}
      <Modal
        visible={!!actionAlarm}
        transparent
        animationType="fade"
        onRequestClose={() => setActionAlarm(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setActionAlarm(null)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            {actionAlarm && (
              <>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>
                  {actionAlarm.label || 'Alarm'}
                </Text>

                <Pressable
                  onPress={() => {
                    const target = actionAlarm;
                    setActionAlarm(null);
                    router.push({ pathname: '/set-alarm', params: { id: target.id } });
                  }}
                  style={[styles.sheetRow, { borderBottomColor: theme.cardBorder }]}
                >
                  <Ionicons name="create-outline" size={19} color={theme.text} />
                  <Text style={[styles.sheetRowText, { color: theme.text }]}>Edit Alarm</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    const target = actionAlarm;
                    setActionAlarm(null);
                    triggerRinging(target);
                  }}
                  style={[styles.sheetRow, { borderBottomColor: theme.cardBorder }]}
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
                        const target = actionAlarm;
                        setActionAlarm(null);
                        toggleSkipNext(target.id);
                      }}
                      style={[styles.sheetRow, { borderBottomColor: theme.cardBorder }]}
                    >
                      <Ionicons
                        name="play-skip-forward-outline"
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
                    const target = actionAlarm;
                    setActionAlarm(null);
                    duplicateAlarm(target.id);
                  }}
                  style={[styles.sheetRow, { borderBottomColor: theme.cardBorder }]}
                >
                  <Ionicons name="copy-outline" size={19} color={theme.text} />
                  <Text style={[styles.sheetRowText, { color: theme.text }]}>Duplicate</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    const target = actionAlarm;
                    setActionAlarm(null);
                    deleteAlarm(target.id);
                  }}
                  style={[styles.sheetRow, { borderBottomWidth: 0 }]}
                >
                  <Ionicons name="trash-outline" size={19} color={theme.danger} />
                  <Text style={[styles.sheetRowText, { color: theme.danger }]}>Delete Alarm</Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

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
  root: { flex: 1 },
  scrollContent: { paddingHorizontal: 18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 30,
    letterSpacing: -0.6,
  },
  liveClockChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  liveClockText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  nextSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    marginTop: 5,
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
  snoozeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  snoozeBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  snoozeBannerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  snoozeBannerSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  dismissSnoozeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  dismissSnoozeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  emptyCard: {
    marginTop: 28,
    borderRadius: 22,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  emptyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 20,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  emptyBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.38,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    padding: 20,
    paddingBottom: 34,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginBottom: 4,
  },
  sheetSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginBottom: 16,
  },
  napGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  napBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  napBtnVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  napBtnLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetRowText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
});
