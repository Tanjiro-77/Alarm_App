import React, { useEffect, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import TimeWheelPicker from '../components/TimeWheelPicker';
import GlowSwitch from '../components/GlowSwitch';
import ChallengeSelector from '../components/challenges/ChallengeSelector';
import SmartAlarmSettings from '../components/SmartAlarmSettings';
import CustomSoundImporter from '../components/CustomSoundImporter';
import { ALARM_SOUNDS, getAlarmSound } from '../constants/sounds';
import { audioEngine } from '../services/audioEngine';
import { WEEKDAYS, formatRepeatDays } from '../utils/time';

const VIBRATION_MODES = ['pulse', 'heartbeat', 'sos', 'intense'];
const SNOOZE_MINS = [3, 5, 10, 15];

export default function SetAlarmScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams();
  const { alarms, settings, theme, haptic, addAlarm, updateAlarm, deleteAlarm } = useAlarmStore();

  const existing = id ? alarms.find((a) => a.id === String(id)) : null;

  const [hour, setHour] = useState(existing?.hour ?? 7);
  const [minute, setMinute] = useState(existing?.minute ?? 0);
  const [label, setLabel] = useState(existing?.label ?? '');
  const [repeatDays, setRepeatDays] = useState(existing?.repeatDays ?? []);
  const [soundId, setSoundId] = useState(existing?.soundId ?? settings.defaultSound ?? 'morning_clock');
  const [volume, setVolume] = useState(existing?.volume ?? 0.9);
  const [crescendo, setCrescendo] = useState(existing?.crescendo ?? settings.defaultCrescendo);
  const [vibrate, setVibrate] = useState(existing?.vibrate ?? true);
  const [vibrationPattern, setVibrationPattern] = useState(existing?.vibrationPattern ?? 'pulse');
  const [sunriseGlow, setSunriseGlow] = useState(existing?.sunriseGlow ?? true);
  const [flipToSnooze, setFlipToSnooze] = useState(existing?.flipToSnooze ?? true);
  const [snoozeOnStop, setSnoozeOnStop] = useState(existing?.snoozeOnStop ?? settings.snoozeOnStop ?? true);
  const [snoozeMinutes, setSnoozeMinutes] = useState(existing?.snoozeMinutes ?? settings.defaultSnooze ?? 3);
  const [challengeId, setChallengeId] = useState(existing?.challengeId ?? 'none');
  const [challengeDifficulty, setChallengeDifficulty] = useState(existing?.challengeDifficulty ?? null);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [soundSheetOpen, setSoundSheetOpen] = useState(false);
  const [previewingId, setPreviewingId] = useState(null);

  useEffect(() => {
    return () => {
      audioEngine.stopAlarmSound();
    };
  }, []);

  const toggleDay = (idx) => {
    haptic('light');
    setRepeatDays((prev) =>
      prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const handlePreviewSound = async (sId) => {
    haptic('light');
    if (previewingId === sId) {
      await audioEngine.stopAlarmSound();
      setPreviewingId(null);
      return;
    }
    setPreviewingId(sId);
    await audioEngine.previewAlarmSound(sId, volume);
  };

  const handleSave = async () => {
    haptic('success');
    await audioEngine.stopAlarmSound();
    const payload = {
      hour,
      minute,
      label: label.trim() || 'Alarm',
      category: 'Schedule',
      enabled: true,
      skipNext: false,
      repeatDays,
      soundId,
      volume,
      crescendo,
      vibrate,
      vibrationPattern,
      sunriseGlow,
      flipToSnooze,
      snoozeOnStop,
      snoozeMinutes,
      maxSnoozes: 5,
      challengeId,
      challengeDifficulty,
    };

    if (existing) {
      await updateAlarm(existing.id, payload);
    } else {
      await addAlarm(payload);
    }
    router.back();
  };

  const handleDelete = async () => {
    if (!existing) return;
    await audioEngine.stopAlarmSound();
    await deleteAlarm(existing.id);
    router.back();
  };

  const selectedSound = getAlarmSound(soundId);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Borderless Floating Header */}
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 12) + 10 },
        ]}
      >
        <Pressable
          onPress={() => {
            audioEngine.stopAlarmSound();
            router.back();
          }}
          hitSlop={12}
          style={({ pressed }) => ({ opacity: pressed ? 0.45 : 1 })}
        >
          <Text style={[styles.cancelText, { color: theme.textSecondary }]}>Cancel</Text>
        </Pressable>

        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {existing ? 'Edit Alarm' : 'New Alarm'}
        </Text>

        <Pressable
          onPress={handleSave}
          hitSlop={12}
          style={({ pressed }) => [
            styles.saveBtn,
            { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <TimeWheelPicker
          hour={hour}
          minute={minute}
          use24Hour={settings.use24Hour}
          theme={theme}
          onTick={() => haptic('light')}
          onChange={(h, m) => {
            setHour(h);
            setMinute(m);
          }}
        />

        {/* Repeat Row */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionLabel, { color: theme.text }]}>Repeat</Text>
            <Text style={[styles.sectionValue, { color: theme.textMuted }]}>
              {formatRepeatDays(repeatDays)}
            </Text>
          </View>

          <View style={styles.daysGrid}>
            {WEEKDAYS.map((wd) => {
              const active = repeatDays.includes(wd.index);
              return (
                <Pressable
                  key={wd.index}
                  onPress={() => toggleDay(wd.index)}
                  style={({ pressed }) => [
                    styles.dayBtn,
                    {
                      backgroundColor: active ? theme.accent : 'transparent',
                      borderColor: active ? theme.accent : theme.cardBorder,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayBtnText,
                      { color: active ? '#FFFFFF' : theme.textSecondary },
                    ]}
                  >
                    {wd.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Core Options Group */}
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Label</Text>
            <TextInput
              value={label}
              onChangeText={setLabel}
              placeholder="Alarm name"
              placeholderTextColor={theme.textMuted}
              style={[styles.inlineInput, { color: theme.text }]}
              textAlign="right"
            />
          </View>

          <Pressable
            onPress={() => setSoundSheetOpen(true)}
            style={({ pressed }) => [
              styles.listRow,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Sound</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.textSecondary }]}>
                {selectedSound.name}
              </Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Safety Snooze on Stop</Text>
              <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                Pressing Stop arms a {snoozeMinutes}m repeat
              </Text>
            </View>
            <GlowSwitch
              value={snoozeOnStop}
              onValueChange={() => setSnoozeOnStop((v) => !v)}
              theme={theme}
            />
          </View>

          <Pressable
            onPress={() => setShowAdvanced((v) => !v)}
            style={({ pressed }) => [
              styles.listRow,
              {
                borderBottomWidth: showAdvanced ? StyleSheet.hairlineWidth : 0,
                borderBottomColor: theme.cardBorder,
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Text style={[styles.rowTitle, { color: theme.textMuted }]}>
              More Options
            </Text>
            <Ionicons
              name={showAdvanced ? 'chevron-up' : 'chevron-down'}
              size={15}
              color={theme.textMuted}
            />
          </Pressable>

          {showAdvanced && (
            <>
              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Volume</Text>
                <View style={styles.segRow}>
                  {[0.4, 0.7, 0.9, 1.0].map((v) => {
                    const active = volume === v;
                    return (
                      <Pressable
                        key={v}
                        onPress={() => setVolume(v)}
                        style={({ pressed }) => [
                          styles.segChip,
                          {
                            backgroundColor: active ? theme.accent : 'transparent',
                            borderColor: active ? theme.accent : theme.cardBorder,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segText,
                            { color: active ? '#FFFFFF' : theme.textSecondary },
                          ]}
                        >
                          {Math.round(v * 100)}%
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Snooze</Text>
                <View style={styles.segRow}>
                  {SNOOZE_MINS.map((m) => {
                    const active = snoozeMinutes === m;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setSnoozeMinutes(m)}
                        style={({ pressed }) => [
                          styles.segChip,
                          {
                            backgroundColor: active ? theme.accent : 'transparent',
                            borderColor: active ? theme.accent : theme.cardBorder,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segText,
                            { color: active ? '#FFFFFF' : theme.textSecondary },
                          ]}
                        >
                          {m}m
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Volume Fade-In</Text>
                <GlowSwitch value={crescendo} onValueChange={() => setCrescendo((v) => !v)} theme={theme} />
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Sunrise Glow</Text>
                <GlowSwitch value={sunriseGlow} onValueChange={() => setSunriseGlow((v) => !v)} theme={theme} />
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Flip to Snooze</Text>
                <GlowSwitch value={flipToSnooze} onValueChange={() => setFlipToSnooze((v) => !v)} theme={theme} />
              </View>

              <View style={[styles.listRow, { borderBottomColor: vibrate ? 'transparent' : theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Vibration</Text>
                <GlowSwitch value={vibrate} onValueChange={() => setVibrate((v) => !v)} theme={theme} />
              </View>

              {vibrate && (
                <View style={[styles.subSegRow, { borderBottomColor: theme.cardBorder }]}>
                  {VIBRATION_MODES.map((m) => {
                    const active = vibrationPattern === m;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setVibrationPattern(m)}
                        style={({ pressed }) => [
                          styles.segChip,
                          {
                            flex: 1,
                            backgroundColor: active ? theme.accent : 'transparent',
                            borderColor: active ? theme.accent : theme.cardBorder,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segText,
                            {
                              color: active ? '#FFFFFF' : theme.textSecondary,
                              textTransform: 'capitalize',
                            },
                          ]}
                        >
                          {m}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {/* Wake-Up Challenge */}
              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <ChallengeSelector
                  challengeId={challengeId}
                  difficulty={challengeDifficulty}
                  onChange={setChallengeId}
                  onDifficultyChange={setChallengeDifficulty}
                  theme={theme}
                />
              </View>

              {/* Smart Alarm / Sleep Phase Detection */}
              <View style={[styles.listRow, { borderBottomWidth: 0 }]}>
                <SmartAlarmSettings
                  alarm={{
                    id: existing?.id || 'new',
                    smartAlarm: existing?.smartAlarm,
                  }}
                  onUpdate={updateAlarm}
                  theme={theme}
                  haptic={haptic}
                />
              </View>
            </>
          )}
        </View>

        {existing && (
          <Pressable
            onPress={handleDelete}
            style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.5 : 1 }]}
          >
            <Text style={[styles.deleteText, { color: theme.danger }]}>Delete Alarm</Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Dedicated Sound Picker Modal Sheet */}
      <Modal
        visible={soundSheetOpen}
        animationType="fade"
        transparent
        onRequestClose={() => {
          audioEngine.stopAlarmSound();
          setPreviewingId(null);
          setSoundSheetOpen(false);
        }}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => {
            audioEngine.stopAlarmSound();
            setPreviewingId(null);
            setSoundSheetOpen(false);
          }}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.soundSheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={styles.soundHeader}>
              <Text style={[styles.soundSheetTitle, { color: theme.text }]}>Ringtone</Text>
              <Pressable
                onPress={() => {
                  audioEngine.stopAlarmSound();
                  setPreviewingId(null);
                  setSoundSheetOpen(false);
                }}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
              >
                <Text style={[styles.doneText, { color: theme.accent }]}>Done</Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.soundList}
            >
              {ALARM_SOUNDS.map((s) => {
                const selected = soundId === s.id;
                const isPreview = previewingId === s.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      haptic('light');
                      setSoundId(s.id);
                    }}
                    style={({ pressed }) => [
                      styles.soundItem,
                      {
                        backgroundColor: selected ? theme.card : 'transparent',
                        borderColor: selected ? theme.cardBorder : 'transparent',
                        opacity: pressed ? 0.6 : 1,
                      },
                    ]}
                  >
                    <View style={styles.checkCol}>
                      {selected && (
                        <Ionicons name="checkmark" size={18} color={theme.accent} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.soundName,
                          { color: selected ? theme.text : theme.textSecondary },
                        ]}
                      >
                        {s.name}
                      </Text>
                      <Text style={[styles.soundMeta, { color: theme.textMuted }]}>
                        {s.tag} • {s.intensity}
                      </Text>
                    </View>
                    {s.asset && (
                      <Pressable
                        onPress={() => handlePreviewSound(s.id)}
                        hitSlop={10}
                        style={({ pressed }) => [
                          styles.previewBtn,
                          { opacity: pressed ? 0.45 : 1 },
                        ]}
                      >
                        <Ionicons
                          name={isPreview ? 'stop' : 'play-outline'}
                          size={17}
                          color={isPreview ? theme.accent : theme.textSecondary}
                        />
                      </Pressable>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Custom Sound Importer */}
            <CustomSoundImporter
              theme={theme}
              haptic={haptic}
              onSoundImported={(sound) => {
                setSoundId(sound.id);
                setSoundSheetOpen(false);
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  cancelText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
  },
  headerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
  saveText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#FFFFFF',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 4,
    gap: 14,
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  sectionValue: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.75,
  },
  daysGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  dayBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  groupCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  rowHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.75,
  },
  inlineInput: {
    flex: 1,
    marginLeft: 16,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    paddingVertical: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowVal: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  segRow: {
    flexDirection: 'row',
    gap: 6,
  },
  subSegRow: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  segChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  segText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  deleteBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  deleteText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  soundSheet: {
    height: '76%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
    opacity: 0.6,
  },
  soundHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  soundSheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  doneText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  soundList: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 4,
  },
  soundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  checkCol: {
    width: 26,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  soundName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  soundMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 1,
    opacity: 0.7,
  },
  previewBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});