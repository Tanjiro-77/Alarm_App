import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import GlowSwitch from '../../components/GlowSwitch';
import NightstandModal from '../../components/NightstandModal';
import { audioEngine } from '../../services/audioEngine';
import {
  computeSleepCycles,
  formatTimeParts,
  getNextEnabledAlarm,
} from '../../utils/time';

export default function SleepTabScreen() {
  const insets = useSafeAreaInsets();
  const { now, alarms, settings, theme, haptic, addAlarm, updateSettings } = useAlarmStore();

  const [nightstandOpen, setNightstandOpen] = useState(false);
  const [cyclesOpen, setCyclesOpen] = useState(false);
  const [rainPlaying, setRainPlaying] = useState(false);
  const [rainMins, setRainMins] = useState(30);

  const nextAlarmInfo = useMemo(() => getNextEnabledAlarm(alarms, now), [alarms, now]);
  const wakeParts = formatTimeParts(
    settings.wakeTargetHour,
    settings.wakeTargetMinute,
    settings.use24Hour
  );
  const bedParts = formatTimeParts(
    settings.bedtimeHour,
    settings.bedtimeMinute,
    settings.use24Hour
  );

  const cycles = useMemo(
    () =>
      computeSleepCycles(
        settings.wakeTargetHour,
        settings.wakeTargetMinute,
        settings.use24Hour
      ),
    [settings.use24Hour, settings.wakeTargetHour, settings.wakeTargetMinute]
  );

  const stepWakeTarget = (deltaMins) => {
    haptic('light');
    let total = settings.wakeTargetHour * 60 + settings.wakeTargetMinute + deltaMins;
    total = ((total % 1440) + 1440) % 1440;
    updateSettings({
      wakeTargetHour: Math.floor(total / 60),
      wakeTargetMinute: total % 60,
    });
  };

  const stepBedtime = (deltaMins) => {
    haptic('light');
    let total = settings.bedtimeHour * 60 + settings.bedtimeMinute + deltaMins;
    total = ((total % 1440) + 1440) % 1440;
    updateSettings({
      bedtimeHour: Math.floor(total / 60),
      bedtimeMinute: total % 60,
    });
  };

  const toggleRain = async () => {
    haptic('medium');
    if (rainPlaying) {
      await audioEngine.stopSleepAmbience();
      setRainPlaying(false);
    } else {
      await audioEngine.startSleepAmbience(0.5, rainMins);
      setRainPlaying(true);
    }
  };

  const createWakeAlarm = async () => {
    setCyclesOpen(false);
    haptic('success');
    await addAlarm({
      hour: settings.wakeTargetHour,
      minute: settings.wakeTargetMinute,
      label: 'Morning Wake',
      repeatDays: [1, 2, 3, 4, 5],
      soundId: 'sunrise',
      crescendo: true,
      sunriseGlow: true,
      snoozeMinutes: 3,
      snoozeOnStop: true,
    });
    Alert.alert('Alarm Created', `Scheduled for ${wakeParts.time} ${wakeParts.period}`.trim());
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 12) + 12, paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Clean Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Sleep</Text>
            <Text style={[styles.pageSub, { color: theme.textSecondary }]}>
              Bedside clock & wind-down
            </Text>
          </View>
          <Pressable
            onPress={() => {
              haptic('light');
              setCyclesOpen(true);
            }}
            style={[styles.pillBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
          >
            <Ionicons name="analytics-outline" size={16} color={theme.accent} />
            <Text style={[styles.pillBtnText, { color: theme.text }]}>Sleep Cycles</Text>
          </Pressable>
        </View>

        {/* Primary Card 1: OLED Nightstand Mode */}
        <Pressable
          onPress={() => setNightstandOpen(true)}
          style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.leftRow}>
              <View style={[styles.iconCircle, { backgroundColor: theme.accentSoft }]}>
                <Ionicons name="moon" size={22} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Nightstand Clock</Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                  Pure black dimmable bedside display
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </View>
        </Pressable>

        {/* Primary Card 2: Bedtime Schedule & Rain Ambience */}
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.groupRow, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Bedtime Reminder</Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                Daily wind-down alert at {bedParts.time} {bedParts.period}
              </Text>
            </View>
            <GlowSwitch
              value={settings.bedtimeReminderEnabled}
              onValueChange={() => {
                haptic('medium');
                updateSettings({ bedtimeReminderEnabled: !settings.bedtimeReminderEnabled });
              }}
              theme={theme}
            />
          </View>

          <View style={[styles.groupRow, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>Adjust Bedtime</Text>
            <View style={styles.stepRow}>
              <Pressable
                onPress={() => stepBedtime(-15)}
                style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.stepText, { color: theme.text }]}>-15m</Text>
              </Pressable>
              <Text style={[styles.timeVal, { color: theme.text }]}>
                {bedParts.time} {bedParts.period}
              </Text>
              <Pressable
                onPress={() => stepBedtime(15)}
                style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.stepText, { color: theme.text }]}>+15m</Text>
              </Pressable>
            </View>
          </View>

          <View style={[styles.groupRow, { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Rain Ambience</Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                {rainPlaying ? `Playing (${rainMins}m timer)` : 'Filtered pink & rain noise'}
              </Text>
            </View>

            <View style={styles.rainControls}>
              <Pressable
                onPress={() => setRainMins((m) => (m === 30 ? 45 : m === 45 ? 60 : 30))}
                style={[styles.minTag, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.minTagText, { color: theme.textSecondary }]}>{rainMins}m</Text>
              </Pressable>
              <Pressable
                onPress={toggleRain}
                style={[
                  styles.playCircle,
                  { backgroundColor: rainPlaying ? theme.accent : theme.cardElevated },
                ]}
              >
                <Ionicons
                  name={rainPlaying ? 'pause' : 'play'}
                  size={18}
                  color={rainPlaying ? '#FFFFFF' : theme.text}
                />
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sleep Cycle Calculator Modal Sheet */}
      <Modal
        visible={cyclesOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCyclesOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: theme.bgSecondary }]}>
            <View style={[styles.sheetHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>90-Min Cycle Calculator</Text>
              <Pressable onPress={() => setCyclesOpen(false)}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>

            <View style={styles.sheetBody}>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>Wake Target</Text>
                <View style={styles.stepRow}>
                  <Pressable
                    onPress={() => stepWakeTarget(-15)}
                    style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
                  >
                    <Ionicons name="remove" size={16} color={theme.text} />
                  </Pressable>
                  <Text style={[styles.timeVal, { color: theme.accent }]}>
                    {wakeParts.time} {wakeParts.period}
                  </Text>
                  <Pressable
                    onPress={() => stepWakeTarget(15)}
                    style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
                  >
                    <Ionicons name="add" size={16} color={theme.text} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.cyclesGrid}>
                {cycles.map((c) => (
                  <Pressable
                    key={c.cycles}
                    onPress={() => {
                      haptic('light');
                      updateSettings({
                        bedtimeHour: c.bedHour,
                        bedtimeMinute: c.bedMinute,
                        bedtimeReminderEnabled: true,
                      });
                      setCyclesOpen(false);
                    }}
                    style={[
                      styles.cycleChip,
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
                    ]}
                  >
                    <Text style={[styles.cycleTime, { color: theme.text }]}>{c.label}</Text>
                    <Text
                      style={[
                        styles.cycleMeta,
                        { color: c.quality === 'Optimal' ? theme.success : theme.textSecondary },
                      ]}
                    >
                      {c.cycles} cycles • {c.sleepHours}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={createWakeAlarm}
                style={[styles.ctaBtn, { backgroundColor: theme.accent }]}
              >
                <Text style={styles.ctaText}>
                  Set {wakeParts.time} {wakeParts.period} Wake Alarm
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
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
  content: { paddingHorizontal: 18, gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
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
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  cardSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  groupCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  stepText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  timeVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  rainControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  minTag: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  minTagText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  playCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 30,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  sheetBody: {
    padding: 20,
    gap: 16,
  },
  cyclesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cycleChip: {
    width: '48.5%',
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  cycleTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  cycleMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  ctaBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
});
