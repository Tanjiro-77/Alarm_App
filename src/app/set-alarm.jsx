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
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 12) + 8,
            borderBottomColor: theme.cardBorder,
          },
        ]}
      >
        <Pressable
          onPress={() => {
            audioEngine.stopAlarmSound();
            router.back();
          }}
          hitSlop={10}
        >
          <Text style={[styles.cancelText, { color: theme.textSecondary }]}>Cancel</Text>
        </Pressable>

        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {existing ? 'Edit Alarm' : 'Add Alarm'}
        </Text>

        <Pressable
          onPress={handleSave}
          style={[styles.saveBtn, { backgroundColor: theme.accent }]}
        >
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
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
            <Text style={[styles.sectionValue, { color: theme.accent }]}>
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
                  style={[
                    styles.dayBtn,
                    { backgroundColor: active ? theme.accent : theme.cardElevated },
                  ]}
                >
                  <Text style={[styles.dayBtnText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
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
            style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Sound</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.accent }]}>{selectedSound.name}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          </Pressable>

          <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>3-Min Snooze on Stop</Text>
              <Text style={[styles.rowHint, { color: theme.textMuted }]}>
                Pressing Stop arms a {snoozeMinutes}m safety repeat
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
            style={[styles.listRow, { borderBottomWidth: showAdvanced ? StyleSheet.hairlineWidth : 0, borderBottomColor: theme.cardBorder }]}
          >
            <Text style={[styles.rowTitle, { color: theme.textSecondary }]}>
              More Options (Volume, Sunrise, Vibration)
            </Text>
            <Ionicons
              name={showAdvanced ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={theme.textMuted}
            />
          </Pressable>

          {showAdvanced && (
            <>
              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Volume</Text>
                <View style={styles.segRow}>
                  {[0.4, 0.7, 0.9, 1.0].map((v) => (
                    <Pressable
                      key={v}
                      onPress={() => setVolume(v)}
                      style={[
                        styles.segChip,
                        { backgroundColor: volume === v ? theme.accent : theme.cardElevated },
                      ]}
                    >
                      <Text style={[styles.segText, { color: volume === v ? '#FFF' : theme.textSecondary }]}>
                        {Math.round(v * 100)}%
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Snooze Duration</Text>
                <View style={styles.segRow}>
                  {SNOOZE_MINS.map((m) => (
                    <Pressable
                      key={m}
                      onPress={() => setSnoozeMinutes(m)}
                      style={[
                        styles.segChip,
                        { backgroundColor: snoozeMinutes === m ? theme.accent : theme.cardElevated },
                      ]}
                    >
                      <Text style={[styles.segText, { color: snoozeMinutes === m ? '#FFF' : theme.textSecondary }]}>
                        {m}m
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Volume Fade-In</Text>
                <GlowSwitch value={crescendo} onValueChange={() => setCrescendo((v) => !v)} theme={theme} />
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Sunrise Screen Glow</Text>
                <GlowSwitch value={sunriseGlow} onValueChange={() => setSunriseGlow((v) => !v)} theme={theme} />
              </View>

              <View style={[styles.listRow, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Flip Phone to Snooze</Text>
                <GlowSwitch value={flipToSnooze} onValueChange={() => setFlipToSnooze((v) => !v)} theme={theme} />
              </View>

              <View style={[styles.listRow, { borderBottomColor: vibrate ? theme.cardBorder : 'transparent' }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Vibration</Text>
                <GlowSwitch value={vibrate} onValueChange={() => setVibrate((v) => !v)} theme={theme} />
              </View>

              {vibrate && (
                <View style={styles.subSegRow}>
                  {VIBRATION_MODES.map((m) => (
                    <Pressable
                      key={m}
                      onPress={() => setVibrationPattern(m)}
                      style={[
                        styles.segChip,
                        {
                          flex: 1,
                          backgroundColor: vibrationPattern === m ? theme.accentSoft : theme.cardElevated,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segText,
                          {
                            color: vibrationPattern === m ? theme.accent : theme.textSecondary,
                            textTransform: 'capitalize',
                          },
                        ]}
                      >
                        {m}
                      </Text>
                    </Pressable>
                  ))}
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
                    smartAlarm: existing?.smartAlarm 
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
            style={[styles.deleteBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
          >
            <Text style={[styles.deleteText, { color: theme.danger }]}>Delete Alarm</Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Dedicated Sound Picker Modal Sheet */}
      <Modal
        visible={soundSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => {
          audioEngine.stopAlarmSound();
          setPreviewingId(null);
          setSoundSheetOpen(false);
        }}
      >
        <View style={styles.backdrop}>
          <View style={[styles.soundSheet, { backgroundColor: theme.bgSecondary }]}>
            <View style={[styles.soundHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.soundSheetTitle, { color: theme.text }]}>Alarm Ringtone</Text>
              <Pressable
                onPress={() => {
                  audioEngine.stopAlarmSound();
                  setPreviewingId(null);
                  setSoundSheetOpen(false);
                }}
              >
                <Text style={[styles.doneText, { color: theme.accent }]}>Done</Text>
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: 8 }}>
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
                    style={[
                      styles.soundItem,
                      {
                        backgroundColor: selected ? theme.accentSoft : theme.card,
                        borderColor: selected ? theme.accent : theme.cardBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={selected ? theme.accent : theme.textMuted}
                      style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.soundName, { color: theme.text }]}>{s.name}</Text>
                      <Text style={[styles.soundMeta, { color: theme.textSecondary }]}>
                        {s.tag} • {s.intensity}
                      </Text>
                    </View>
                    {s.asset && (
                      <Pressable
                        onPress={() => handlePreviewSound(s.id)}
                        style={[styles.previewBtn, { backgroundColor: theme.cardElevated }]}
                      >
                        <Ionicons name={isPreview ? 'stop' : 'play'} size={15} color={theme.accent} />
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
            
          </View>
        </View>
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
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cancelText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  headerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  saveText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  content: {
    padding: 16,
    gap: 12,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  sectionValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  daysGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  dayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  groupCard: {
    borderRadius: 18,
    borderWidth: 1,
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
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  rowHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  inlineInput: {
    flex: 1,
    marginLeft: 16,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
    paddingVertical: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  segRow: {
    flexDirection: 'row',
    gap: 6,
  },
  subSegRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 12,
  },
  segChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
  },
  segText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  deleteBtn: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 15,
    alignItems: 'center',
  },
  deleteText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  soundSheet: {
    height: '76%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  soundHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  soundSheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  doneText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  soundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  soundName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  soundMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  previewBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
