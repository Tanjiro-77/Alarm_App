import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import TimeWheelPicker from '../components/TimeWheelPicker';
import GlowSwitch from '../components/GlowSwitch';
import { ALARM_SOUNDS } from '../constants/sounds';
import { audioEngine } from '../services/audioEngine';
import { WEEKDAYS, formatTimeParts } from '../utils/time';

const CATEGORIES = ['Schedule', 'Meetings', 'Fitness', 'Nap', 'Sleep', 'Custom'];
const VIBRATION_MODES = ['pulse', 'heartbeat', 'sos', 'intense'];
const SNOOZE_MINS = [5, 10, 15, 20];
const MAX_SNOOZES = [1, 3, 5, 99];
const MISSIONS = [
  { id: 'random', label: 'Random Mix (New Each Time)', icon: 'shuffle-outline' },
  { id: 'shake30', label: '30s Active Move', icon: 'flash-outline' },
  { id: 'reflex30', label: '30s Reflex Targets', icon: 'locate-outline' },
  { id: 'balance30', label: '30s Focus Balance', icon: 'compass-outline' },
  { id: 'math', label: 'Math Sprint', icon: 'calculator-outline' },
  { id: 'memory', label: 'Memory Path', icon: 'grid-outline' },
  { id: 'typing', label: 'Random Code', icon: 'key-outline' },
  { id: 'none', label: 'Instant Stop', icon: 'arrow-forward-circle-outline' },
];
const DIFFICULTIES = ['easy', 'medium', 'hard'];

export default function SetAlarmScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams();
  const {
    alarms,
    settings,
    theme,
    haptic,
    addAlarm,
    updateAlarm,
    deleteAlarm,
  } = useAlarmStore();

  const existing = id ? alarms.find((a) => a.id === String(id)) : null;

  const [hour, setHour] = useState(existing?.hour ?? 7);
  const [minute, setMinute] = useState(existing?.minute ?? 0);
  const [label, setLabel] = useState(existing?.label ?? '');
  const [category, setCategory] = useState(existing?.category ?? 'Schedule');
  const [repeatDays, setRepeatDays] = useState(existing?.repeatDays ?? [1, 2, 3, 4, 5]);
  const [soundId, setSoundId] = useState(existing?.soundId ?? settings.defaultSound ?? 'radar');
  const [volume, setVolume] = useState(existing?.volume ?? 0.9);
  const [crescendo, setCrescendo] = useState(existing?.crescendo ?? settings.defaultCrescendo);
  const [vibrate, setVibrate] = useState(existing?.vibrate ?? true);
  const [vibrationPattern, setVibrationPattern] = useState(existing?.vibrationPattern ?? 'pulse');
  const [sunriseGlow, setSunriseGlow] = useState(existing?.sunriseGlow ?? true);
  const [flipToSnooze, setFlipToSnooze] = useState(existing?.flipToSnooze ?? true);
  const [snoozeMinutes, setSnoozeMinutes] = useState(existing?.snoozeMinutes ?? settings.defaultSnooze ?? 5);
  const [maxSnoozes, setMaxSnoozes] = useState(existing?.maxSnoozes ?? 3);
  const [missionType, setMissionType] = useState(existing?.challenge?.type ?? 'random');
  const [difficulty, setDifficulty] = useState(existing?.challenge?.difficulty ?? 'medium');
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

  const applyQuickOffset = (minsFromNow) => {
    haptic('light');
    const target = new Date(Date.now() + minsFromNow * 60 * 1000);
    setHour(target.getHours());
    setMinute(target.getMinutes());
    setRepeatDays([]);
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
      label: label.trim() || `${category} Alarm`,
      category,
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
      snoozeMinutes,
      maxSnoozes,
      challenge: { type: missionType, difficulty },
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

  const timeParts = formatTimeParts(hour, minute, settings.use24Hour);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 14) + 6,
            borderBottomColor: theme.cardBorder,
          },
        ]}
      >
        <Pressable
          onPress={() => {
            audioEngine.stopAlarmSound();
            router.back();
          }}
          style={[styles.headerBtn, { backgroundColor: theme.card }]}
        >
          <Ionicons name="close" size={20} color={theme.text} />
        </Pressable>

        <View style={{ alignItems: 'center' }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {existing ? 'Edit Alarm' : 'New Alarm'}
          </Text>
          <Text style={[styles.headerSub, { color: theme.accent }]}>
            {timeParts.time} {timeParts.period}
          </Text>
        </View>

        <Pressable
          onPress={handleSave}
          style={[styles.saveHeaderBtn, { backgroundColor: theme.accent }]}
        >
          <Text style={styles.saveHeaderText}>Save</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Time Picker */}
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

        {/* Quick Time Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickRow}
        >
          <Pressable
            onPress={() => applyQuickOffset(1)}
            style={[styles.quickChip, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
          >
            <Text style={[styles.quickText, { color: theme.accent }]}>+1m Test</Text>
          </Pressable>
          <Pressable
            onPress={() => applyQuickOffset(15)}
            style={[styles.quickChip, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
          >
            <Text style={[styles.quickText, { color: theme.text }]}>+15m</Text>
          </Pressable>
          <Pressable
            onPress={() => applyQuickOffset(30)}
            style={[styles.quickChip, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
          >
            <Text style={[styles.quickText, { color: theme.text }]}>+30m</Text>
          </Pressable>
          {[
            { label: '6:00 AM', h: 6, m: 0 },
            { label: '7:00 AM', h: 7, m: 0 },
            { label: '8:00 AM', h: 8, m: 0 },
          ].map((q) => (
            <Pressable
              key={q.label}
              onPress={() => {
                haptic('light');
                setHour(q.h);
                setMinute(q.m);
              }}
              style={[styles.quickChip, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            >
              <Text style={[styles.quickText, { color: theme.text }]}>{q.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Label & Category */}
        <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.labelTitle, { color: theme.textSecondary }]}>Alarm Label</Text>
          <TextInput
            value={label}
            onChangeText={setLabel}
            placeholder="e.g. Morning Workout, Standup Meeting..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.textInput,
              {
                backgroundColor: theme.cardElevated,
                color: theme.text,
                borderColor: theme.cardBorder,
              },
            ]}
          />

          <Text style={[styles.labelTitle, { color: theme.textSecondary, marginTop: 14 }]}>
            Category
          </Text>
          <View style={styles.wrapRow}>
            {CATEGORIES.map((c) => {
              const active = category === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    haptic('light');
                    setCategory(c);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.accentSoft : theme.cardElevated,
                      borderColor: active ? theme.accent : theme.cardBorder,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? theme.accent : theme.textSecondary }]}>
                    {c}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Repeat Days */}
        <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Repeat Schedule</Text>
            <View style={styles.miniPresetRow}>
              <Pressable onPress={() => setRepeatDays([1, 2, 3, 4, 5])}>
                <Text style={[styles.miniLink, { color: theme.accent }]}>Weekdays</Text>
              </Pressable>
              <Pressable onPress={() => setRepeatDays([0, 1, 2, 3, 4, 5, 6])}>
                <Text style={[styles.miniLink, { color: theme.accent }]}>Daily</Text>
              </Pressable>
              <Pressable onPress={() => setRepeatDays([])}>
                <Text style={[styles.miniLink, { color: theme.textMuted }]}>Once</Text>
              </Pressable>
            </View>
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
                    {
                      backgroundColor: active ? theme.accent : theme.cardElevated,
                      borderColor: active ? theme.accent : theme.cardBorder,
                    },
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

        {/* Wake-Up Mission */}
        <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Wake-Up Mission</Text>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Require a brain or movement challenge before dismissing
          </Text>

          <View style={[styles.wrapRow, { marginTop: 12 }]}>
            {MISSIONS.map((m) => {
              const active = missionType === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    haptic('light');
                    setMissionType(m.id);
                  }}
                  style={[
                    styles.missionChip,
                    {
                      backgroundColor: active ? theme.accentSoft : theme.cardElevated,
                      borderColor: active ? theme.accent : theme.cardBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name={m.icon}
                    size={15}
                    color={active ? theme.accent : theme.textSecondary}
                  />
                  <Text style={[styles.chipText, { color: active ? theme.accent : theme.textSecondary }]}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {missionType !== 'none' && (
            <View style={{ marginTop: 12 }}>
              <Text style={[styles.labelTitle, { color: theme.textSecondary }]}>Difficulty</Text>
              <View style={styles.pillRow}>
                {DIFFICULTIES.map((d) => {
                  const active = difficulty === d;
                  return (
                    <Pressable
                      key={d}
                      onPress={() => {
                        haptic('light');
                        setDifficulty(d);
                      }}
                      style={[
                        styles.flexChip,
                        {
                          backgroundColor: active ? theme.secondarySoft : theme.cardElevated,
                          borderColor: active ? theme.secondary : theme.cardBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? theme.secondary : theme.textSecondary, textTransform: 'capitalize' },
                        ]}
                      >
                        {d}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>

        {/* Ringtone & Audio */}
        <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Ringtone & Sound</Text>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Tap any sound to select • tap play to preview
          </Text>

          <View style={{ marginTop: 12, gap: 8 }}>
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
                      backgroundColor: selected ? theme.accentSoft : theme.cardElevated,
                      borderColor: selected ? theme.accent : theme.cardBorder,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.soundName, { color: theme.text }]}>{s.name}</Text>
                    <Text style={[styles.soundMeta, { color: theme.textSecondary }]}>
                      {s.tag} • {s.intensity}
                    </Text>
                  </View>
                  {s.asset && (
                    <Pressable
                      onPress={() => handlePreviewSound(s.id)}
                      style={[styles.previewBtn, { backgroundColor: theme.card }]}
                    >
                      <Ionicons
                        name={isPreview ? 'stop' : 'play'}
                        size={15}
                        color={theme.accent}
                      />
                    </Pressable>
                  )}
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.labelTitle, { color: theme.textSecondary, marginTop: 14 }]}>
            Alarm Volume
          </Text>
          <View style={styles.pillRow}>
            {[0.4, 0.7, 0.9, 1.0].map((v) => (
              <Pressable
                key={v}
                onPress={() => setVolume(v)}
                style={[
                  styles.flexChip,
                  {
                    backgroundColor: volume === v ? theme.accentSoft : theme.cardElevated,
                    borderColor: volume === v ? theme.accent : theme.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: volume === v ? theme.accent : theme.textSecondary }]}>
                  {Math.round(v * 100)}%
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.toggleRow, { borderTopColor: theme.cardBorder }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.toggleTitle, { color: theme.text }]}>Gradual Crescendo</Text>
              <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
                Slowly fade volume in over 25 seconds
              </Text>
            </View>
            <GlowSwitch value={crescendo} onValueChange={() => setCrescendo((v) => !v)} theme={theme} />
          </View>

          <View style={[styles.toggleRow, { borderTopColor: theme.cardBorder }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.toggleTitle, { color: theme.text }]}>Sunrise Screen Glow</Text>
              <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
                Gradually illuminate screen with warm dawn light
              </Text>
            </View>
            <GlowSwitch value={sunriseGlow} onValueChange={() => setSunriseGlow((v) => !v)} theme={theme} />
          </View>

          <View style={[styles.toggleRow, { borderTopColor: theme.cardBorder }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.toggleTitle, { color: theme.text }]}>Vibration Pattern</Text>
              <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
                Tactile motor pulse alongside ringtone
              </Text>
            </View>
            <GlowSwitch value={vibrate} onValueChange={() => setVibrate((v) => !v)} theme={theme} />
          </View>

          {vibrate && (
            <View style={[styles.pillRow, { marginTop: 8 }]}>
              {VIBRATION_MODES.map((mode) => (
                <Pressable
                  key={mode}
                  onPress={() => setVibrationPattern(mode)}
                  style={[
                    styles.flexChip,
                    {
                      backgroundColor: vibrationPattern === mode ? theme.accentSoft : theme.cardElevated,
                      borderColor: vibrationPattern === mode ? theme.accent : theme.cardBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: vibrationPattern === mode ? theme.accent : theme.textSecondary,
                        textTransform: 'capitalize',
                      },
                    ]}
                  >
                    {mode}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Snooze Settings */}
        <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Snooze Rules</Text>

          <Text style={[styles.labelTitle, { color: theme.textSecondary, marginTop: 10 }]}>
            Snooze Duration
          </Text>
          <View style={styles.pillRow}>
            {SNOOZE_MINS.map((m) => (
              <Pressable
                key={m}
                onPress={() => setSnoozeMinutes(m)}
                style={[
                  styles.flexChip,
                  {
                    backgroundColor: snoozeMinutes === m ? theme.accentSoft : theme.cardElevated,
                    borderColor: snoozeMinutes === m ? theme.accent : theme.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: snoozeMinutes === m ? theme.accent : theme.textSecondary }]}>
                  {m}m
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.labelTitle, { color: theme.textSecondary, marginTop: 12 }]}>
            Max Snoozes Allowed
          </Text>
          <View style={styles.pillRow}>
            {MAX_SNOOZES.map((n) => (
              <Pressable
                key={n}
                onPress={() => setMaxSnoozes(n)}
                style={[
                  styles.flexChip,
                  {
                    backgroundColor: maxSnoozes === n ? theme.accentSoft : theme.cardElevated,
                    borderColor: maxSnoozes === n ? theme.accent : theme.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: maxSnoozes === n ? theme.accent : theme.textSecondary }]}>
                  {n === 99 ? 'Unlimited' : `${n}x`}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.toggleRow, { borderTopColor: theme.cardBorder }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.toggleTitle, { color: theme.text }]}>Flip Phone to Snooze</Text>
              <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
                Turn phone face-down while ringing to snooze
              </Text>
            </View>
            <GlowSwitch
              value={flipToSnooze}
              onValueChange={() => setFlipToSnooze((v) => !v)}
              theme={theme}
            />
          </View>
        </View>

        {/* Bottom CTA Buttons */}
        <Pressable onPress={handleSave}>
          <LinearGradient
            colors={[theme.accent, theme.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.bigSaveBtn}
          >
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
            <Text style={styles.bigSaveText}>
              {existing ? 'Update Alarm' : 'Save & Schedule Alarm'}
            </Text>
          </LinearGradient>
        </Pressable>

        {existing && (
          <Pressable
            onPress={handleDelete}
            style={[styles.deleteBtn, { borderColor: `${theme.danger}55` }]}
          >
            <Ionicons name="trash-outline" size={18} color={theme.danger} />
            <Text style={[styles.deleteText, { color: theme.danger }]}>Delete Alarm</Text>
          </Pressable>
        )}
      </ScrollView>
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
    borderBottomWidth: 1,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  headerSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    marginTop: 1,
  },
  saveHeaderBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  saveHeaderText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  content: {
    padding: 18,
    gap: 14,
  },
  quickRow: {
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  sectionCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
  },
  cardTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  cardSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  labelTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    marginBottom: 8,
  },
  textInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  missionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniPresetRow: {
    flexDirection: 'row',
    gap: 10,
  },
  miniLink: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  daysGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  dayBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flexChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  soundItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  toggleTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  toggleSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  bigSaveBtn: {
    borderRadius: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bigSaveText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  deleteBtn: {
    borderRadius: 18,
    paddingVertical: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
});
