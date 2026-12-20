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
          { paddingTop: Math.max(insets.top, 12) + 16, paddingBottom: 112 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Floating Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.titleRow}>
              <Text style={[styles.pageTitle, { color: theme.text }]}>Alarm</Text>
              <Text style={[styles.liveClockText, { color: theme.textMuted }]}>
                {liveClock.time}:{liveSecs} {liveClock.period}
              </Text>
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
              style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.45 : 1 }]}
            >
              <Ionicons name="flash-outline" size={20} color={theme.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                setNightstandOpen(true);
              }}
              style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.45 : 1 }]}
            >
              <Ionicons name="moon-outline" size={19} color={theme.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/settings');
              }}
              testID="open-settings-button"
              accessibilityRole="button"
              accessibilityLabel="Settings"
              style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.45 : 1 }]}
            >
              <Ionicons name="settings-outline" size={20} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Alarm Profile Selector */}
        <View style={styles.profileWrap}>
          <AlarmProfileSelector
            profile={activeProfile}
            onProfileChange={setActiveProfile}
            theme={theme}
          />
        </View>

        {/* Active 3-Minute Snooze Hairline Strip */}
        {activeSnooze && snoozeRemainingSecs > 0 && (
          <View
            style={[
              styles.snoozeBanner,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <View style={styles.snoozeBannerLeft}>
              <Ionicons name="bed-outline" size={17} color={theme.accent} />
              <View>
                <Text style={[styles.snoozeBannerTitle, { color: theme.text }]}>
                  Snoozed • {activeSnooze.alarm?.label || 'Alarm'}
                </Text>
                <Text style={[styles.snoozeBannerSub, { color: theme.textSecondary }]}>
                  Ringing again in {formatTimerRemaining(snoozeRemainingSecs)}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={cancelSnooze}
              style={({ pressed }) => [
                styles.dismissSnoozeBtn,
                { opacity: pressed ? 0.5 : 1 },
              ]}
            >
              <Text style={[styles.dismissSnoozeText, { color: theme.accent }]}>
                Turn Off
              </Text>
            </Pressable>
          </View>
        )}

        {/* Alarm List */}
        {sortedAlarms.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons
              name="alarm-outline"
              size={28}
              color={theme.textMuted}
              style={styles.emptyIcon}
            />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No alarms scheduled
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
              Tap + to create your first alarm
            </Text>
            <Pressable
              onPress={() => router.push('/set-alarm')}
              testID="add-alarm-empty-button"
              accessibilityRole="button"
              accessibilityLabel="Add your first alarm"
              style={({ pressed }) => [
                styles.emptyBtn,
                { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Ionicons name="add" size={17} color="#FFFFFF" />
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

      {/* Quiet Matte FAB */}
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
            backgroundColor: theme.accent,
            bottom: Math.max(insets.bottom, 20) + 8,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Ionicons name="add" size={26} color="#FFFFFF" />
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
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            <Text style={[styles.sheetTitle, { color: theme.text }]}>Quick Power Nap</Text>
            <Text style={[styles.sheetSub, { color: theme.textMuted }]}>
              One-time alarm starting now
            </Text>
            <View style={styles.napGrid}>
              {NAP_PRESETS.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => handleQuickNap(m)}
                  style={({ pressed }) => [
                    styles.napBtn,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.cardBorder,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.napBtnVal, { color: theme.text }]}>{m}m</Text>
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
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            {actionAlarm && (
              <>
                <Text style={[styles.sheetTitle, { color: theme.text, marginBottom: 12 }]}>
                  {actionAlarm.label || 'Alarm'}
                </Text>

                <Pressable
                  onPress={() => {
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
                    const target = actionAlarm;
                    setActionAlarm(null);
                    triggerRinging(target);
                  }}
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
                        const target = actionAlarm;
                        setActionAlarm(null);
                        toggleSkipNext(target.id);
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
                    const target = actionAlarm;
                    setActionAlarm(null);
                    duplicateAlarm(target.id);
                  }}
                  style={({ pressed }) => [styles.sheetRow, { opacity: pressed ? 0.5 : 1 }]}
                >
                  <Ionicons name="copy-outline" size={19} color={theme.textSecondary} />
                  <Text style={[styles.sheetRowText, { color: theme.text }]}>Duplicate</Text>
                </Pressable>

                <View style={[styles.sheetDivider, { backgroundColor: theme.cardBorder }]} />

                <Pressable
                  onPress={() => {
                    const target = actionAlarm;
                    setActionAlarm(null);
                    deleteAlarm(target.id);
                  }}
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
    marginBottom: 24,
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
  nextSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 4,
    opacity: 0.85,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileWrap: {
    marginBottom: 18,
  },
  snoozeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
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
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  dismissSnoozeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  emptyState: {
    marginTop: 64,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyIcon: {
    opacity: 0.55,
    marginBottom: 12,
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
  fab: {
    position: 'absolute',
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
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
    paddingBottom: 34,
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
    gap: 8,
  },
  napBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  napBtnVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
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