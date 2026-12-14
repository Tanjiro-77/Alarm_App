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

const SLEEP_DURATIONS = [15, 30, 45, 60];

export default function SleepTabScreen() {
  const insets = useSafeAreaInsets();
  const {
    now,
    alarms,
    settings,
    theme,
    haptic,
    addAlarm,
    updateSettings,
  } = useAlarmStore();

  const [nightstandOpen, setNightstandOpen] = useState(false);
  const [rainPlaying, setRainPlaying] = useState(false);
  const [rainMins, setRainMins] = useState(30);
  const [rainVol, setRainVol] = useState(0.5);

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

  const scheduleWakeFromCalculator = async () => {
    haptic('success');
    await addAlarm({
      hour: settings.wakeTargetHour,
      minute: settings.wakeTargetMinute,
      label: 'Optimal Sleep Wake-Up',
      category: 'Sleep',
      repeatDays: [1, 2, 3, 4, 5],
      soundId: 'sunrise',
      crescendo: true,
      sunriseGlow: true,
      challenge: { type: 'math', difficulty: 'easy' },
    });
    Alert.alert(
      'Sleep Wake Alarm Created',
      `Scheduled for ${wakeParts.time} ${wakeParts.period}`.trim()
    );
  };

  const toggleRain = async () => {
    haptic('medium');
    if (rainPlaying) {
      await audioEngine.stopSleepAmbience();
      setRainPlaying(false);
    } else {
      await audioEngine.startSleepAmbience(rainVol, rainMins);
      setRainPlaying(true);
    }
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
        <Text style={[styles.pageTitle, { color: theme.text }]}>Sleep & Bedside</Text>
        <Text style={[styles.pageSub, { color: theme.textSecondary }]}>
          90-minute REM cycle calculator, rain ambience & OLED nightstand
        </Text>

        {/* Launch OLED Nightstand Mode */}
        <Pressable onPress={() => setNightstandOpen(true)}>
          <LinearGradient
            colors={theme.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.nightstandCard, { borderColor: theme.cardBorder }]}
          >
            <View style={[styles.moonCircle, { backgroundColor: theme.accentSoft }]}>
              <Ionicons name="moon" size={26} color={theme.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                OLED Nightstand Clock
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                True-black bedside display with brightness dimmer & keep-awake
              </Text>
            </View>
            <Ionicons name="enter-outline" size={22} color={theme.accent} />
          </LinearGradient>
        </Pressable>

        {/* Sleep Cycle Calculator */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Sleep Cycle Calculator
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                Target Wake-Up Time
              </Text>
            </View>
            <View style={styles.stepperRow}>
              <Pressable
                onPress={() => stepWakeTarget(-15)}
                style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Ionicons name="remove" size={18} color={theme.text} />
              </Pressable>
              <Text style={[styles.targetTime, { color: theme.accent }]}>
                {wakeParts.time} {wakeParts.period}
              </Text>
              <Pressable
                onPress={() => stepWakeTarget(15)}
                style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Ionicons name="add" size={18} color={theme.text} />
              </Pressable>
            </View>
          </View>

          <Text style={[styles.cycleHint, { color: theme.textMuted }]}>
            Includes 15m average time to fall asleep. Best bedtimes to wake refreshed:
          </Text>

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
                }}
                style={[
                  styles.cycleChip,
                  {
                    backgroundColor: theme.cardElevated,
                    borderColor:
                      c.quality === 'Optimal' ? `${theme.success}66` : theme.cardBorder,
                  },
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
            onPress={scheduleWakeFromCalculator}
            style={[styles.ctaBtn, { backgroundColor: theme.accent }]}
          >
            <Ionicons name="alarm-outline" size={17} color="#FFFFFF" />
            <Text style={styles.ctaText}>
              Create {wakeParts.time} {wakeParts.period} Wake Alarm
            </Text>
          </Pressable>
        </View>

        {/* Bedtime Reminder */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Daily Bedtime Reminder
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                Sends a gentle wind-down notification at {bedParts.time} {bedParts.period}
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

          <View style={[styles.stepperRow, { marginTop: 14, justifyContent: 'flex-start' }]}>
            <Pressable
              onPress={() => stepBedtime(-15)}
              style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
            >
              <Text style={[styles.stepLabel, { color: theme.text }]}>-15m</Text>
            </Pressable>
            <Text style={[styles.targetTime, { color: theme.text }]}>
              {bedParts.time} {bedParts.period}
            </Text>
            <Pressable
              onPress={() => stepBedtime(15)}
              style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
            >
              <Text style={[styles.stepLabel, { color: theme.text }]}>+15m</Text>
            </Pressable>
          </View>
        </View>

        {/* Sleep Soundscape Player */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Midnight Rain & Pink Noise
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                Offline ambient loop with auto shutoff timer
              </Text>
            </View>
            <Pressable
              onPress={toggleRain}
              style={[
                styles.playCircle,
                { backgroundColor: rainPlaying ? theme.accent : theme.cardElevated },
              ]}
            >
              <Ionicons
                name={rainPlaying ? 'pause' : 'play'}
                size={20}
                color={rainPlaying ? '#FFFFFF' : theme.text}
              />
            </Pressable>
          </View>

          <Text style={[styles.subHeading, { color: theme.textMuted }]}>Auto-Stop Timer</Text>
          <View style={styles.pillRow}>
            {SLEEP_DURATIONS.map((m) => (
              <Pressable
                key={m}
                onPress={() => {
                  haptic('light');
                  setRainMins(m);
                }}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: rainMins === m ? theme.accentSoft : theme.cardElevated,
                    borderColor: rainMins === m ? theme.accent : theme.cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.smallChipText,
                    { color: rainMins === m ? theme.accent : theme.textSecondary },
                  ]}
                >
                  {m}m
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.subHeading, { color: theme.textMuted }]}>Volume</Text>
          <View style={styles.pillRow}>
            {[0.25, 0.5, 0.8].map((v) => (
              <Pressable
                key={v}
                onPress={() => {
                  haptic('light');
                  setRainVol(v);
                  audioEngine.setSleepAmbienceVolume(v);
                }}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: rainVol === v ? theme.accentSoft : theme.cardElevated,
                    borderColor: rainVol === v ? theme.accent : theme.cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.smallChipText,
                    { color: rainVol === v ? theme.accent : theme.textSecondary },
                  ]}
                >
                  {Math.round(v * 100)}%
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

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
  content: { paddingHorizontal: 18 },
  pageTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 26,
    letterSpacing: -0.4,
  },
  pageSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  nightstandCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 14,
  },
  moonCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  cardSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 3,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  targetTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
  cycleHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 12,
    marginBottom: 10,
  },
  cyclesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cycleChip: {
    width: '48.5%',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  cycleTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  cycleMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 3,
  },
  ctaBtn: {
    marginTop: 14,
    borderRadius: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  playCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subHeading: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    marginTop: 14,
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  smallChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  smallChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
});
