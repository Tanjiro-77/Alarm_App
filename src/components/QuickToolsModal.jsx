import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  GlassButton,
  GlassIconButton,
  GlassSegmentedControl,
  GlassSheet,
  LiquidGlass,
  withAlpha,
} from './LiquidGlass';
import { getItem, setItem } from '../services/storage';
import { parseQuickAlarmText } from '../utils/quickAlarmParser';
import { formatTimeParts } from '../utils/time';
import { showToast } from './Toast';

const EXAMS_KEY = '@mornix_exams_v1';

/**
 * Apple iOS 26 Liquid Glass Quick Tools Sheet:
 * 1) Natural-text Quick Alarm ("wake me in 45 min", "6:15 am study")
 * 2) Exam & Deadline Countdown tracker with 1-tap 5:30 AM Exam Alarm
 */
export default function QuickToolsModal({
  visible,
  onClose,
  theme,
  use24Hour = false,
  onCreateAlarm,
  haptic,
  bottomInset = 20,
}) {
  const [tab, setTab] = useState('quick');
  const [query, setQuery] = useState('');
  const [exams, setExams] = useState([]);
  const [examName, setExamName] = useState('');
  const [examDate, setExamDate] = useState('');

  const isDark = theme?.isDark !== false;
  const accent = theme?.accent || '#0A84FF';
  const warning = theme?.warning || '#FF9F0A';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textMuted = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.58)' : '#63636A');
  const inputBg = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';

  useEffect(() => {
    getItem(EXAMS_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setExams(parsed);
      })
      .catch(() => {});
  }, []);

  const persistExams = (next) => {
    setExams(next);
    setItem(EXAMS_KEY, JSON.stringify(next)).catch(() => {});
  };

  const parsed = useMemo(() => parseQuickAlarmText(query), [query]);
  const parsedTimeLabel = parsed
    ? (() => {
        const p = formatTimeParts(parsed.hour, parsed.minute, use24Hour);
        return `${p.time}${p.period ? ` ${p.period}` : ''}`;
      })()
    : '';

  const handleAddQuick = async () => {
    if (!parsed) return;
    haptic?.('success');
    await onCreateAlarm?.({
      hour: parsed.hour,
      minute: parsed.minute,
      label: parsed.label,
      repeatDays: [],
      enabled: true,
      category: 'Schedule',
    });
    setQuery('');
    showToast(`Alarm set for ${parsedTimeLabel}`, 'success', 2200);
    onClose?.();
  };

  const handleAddExam = () => {
    const title = examName.trim();
    const dateStr = examDate.trim();
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      showToast('Enter title and YYYY-MM-DD date', 'warning', 2200);
      return;
    }
    haptic?.('success');
    const next = [
      ...exams,
      { id: `ex_${Date.now().toString(36)}`, title, date: dateStr },
    ].sort((a, b) => a.date.localeCompare(b.date));
    persistExams(next);
    setExamName('');
    setExamDate('');
  };

  const getDaysLeft = (dateStr) => {
    const target = new Date(`${dateStr}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.ceil((target.getTime() - today.getTime()) / 86400000);
  };

  return (
    <GlassSheet
      visible={visible}
      onClose={onClose}
      title="Quick Alarm & Exams"
      subtitle="Smart text parser & exam countdowns"
      theme={theme}
      bottomInset={bottomInset}
      keyboardAware
    >
      <View style={styles.body}>
        <GlassSegmentedControl
          options={[
            { key: 'quick', label: 'Quick Text' },
            { key: 'exams', label: `Exams (${exams.length})` },
          ]}
          value={tab}
          onChange={setTab}
          theme={theme}
          height={38}
          accentTint
        />

        {tab === 'quick' ? (
          <View style={styles.section}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder='Try "in 45 min" or "6:15 am study"'
              placeholderTextColor={textMuted}
              style={[styles.input, { color: textColor, backgroundColor: inputBg }]}
              returnKeyType="done"
              onSubmitEditing={handleAddQuick}
            />

            {parsed ? (
              <LiquidGlass
                tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'}
                intensity="subtle"
                radius={20}
                accentColor={accent}
              >
                <View style={styles.previewRow}>
                  <View>
                    <Text style={[styles.previewTime, { color: accent }]}>{parsedTimeLabel}</Text>
                    <Text style={[styles.previewSub, { color: textColor }]}>
                      {parsed.label} · {parsed.summary}
                    </Text>
                  </View>
                  <GlassButton
                    label="Set"
                    size="sm"
                    theme={theme}
                    onPress={handleAddQuick}
                  />
                </View>
              </LiquidGlass>
            ) : (
              <Text style={[styles.hint, { color: textMuted }]}>
                Examples: “wake me in 30 min”, “in 2 hours nap”, “5:45 am gym”, “19:30 revision”
              </Text>
            )}
          </View>
        ) : (
          <ScrollView style={{ maxHeight: 300 }} contentContainerStyle={styles.section}>
            <View style={styles.examForm}>
              <TextInput
                value={examName}
                onChangeText={setExamName}
                placeholder="Exam / Goal (e.g. Physics Test)"
                placeholderTextColor={textMuted}
                style={[styles.input, { color: textColor, backgroundColor: inputBg }]}
              />
              <View style={styles.examRow}>
                <TextInput
                  value={examDate}
                  onChangeText={setExamDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={textMuted}
                  style={[styles.input, { flex: 1, color: textColor, backgroundColor: inputBg }]}
                />
                <GlassIconButton
                  icon="add"
                  size={20}
                  diameter={44}
                  theme={theme}
                  active
                  onPress={handleAddExam}
                  accessibilityLabel="Add exam countdown"
                />
              </View>
            </View>

            {exams.length === 0 ? (
              <Text style={[styles.hint, { color: textMuted }]}>
                No exams pinned yet. Add upcoming unit tests, boards, or mock tests.
              </Text>
            ) : (
              exams.map((ex) => {
                const days = getDaysLeft(ex.date);
                const label = days < 0 ? 'Done' : days === 0 ? 'Today!' : `${days}d left`;
                return (
                  <LiquidGlass
                    key={ex.id}
                    tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'}
                    intensity="subtle"
                    radius={20}
                  >
                    <View style={styles.examCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.examTitle, { color: textColor }]}>{ex.title}</Text>
                        <Text style={[styles.examSub, { color: textMuted }]}>{ex.date}</Text>
                      </View>
                      <View
                        style={[
                          styles.daysBadge,
                          { backgroundColor: withAlpha(days <= 3 ? '#FF453A' : warning, 0.18) },
                        ]}
                      >
                        <Text
                          style={[
                            styles.daysText,
                            { color: days <= 3 ? '#FF453A' : warning },
                          ]}
                        >
                          {label}
                        </Text>
                      </View>
                      <GlassIconButton
                        icon="alarm-outline"
                        size={16}
                        diameter={34}
                        theme={theme}
                        color={accent}
                        onPress={async () => {
                          haptic?.('medium');
                          await onCreateAlarm?.({
                            hour: 5,
                            minute: 30,
                            label: `${ex.title} Prep`,
                            repeatDays: [1, 2, 3, 4, 5, 6],
                            enabled: true,
                            category: 'Study',
                          });
                          showToast(`Added 5:30 AM alarm for ${ex.title}`, 'success', 2400);
                        }}
                        accessibilityLabel="Add study alarm"
                      />
                      <GlassIconButton
                        icon="trash-outline"
                        size={15}
                        diameter={34}
                        theme={theme}
                        color={theme?.danger || '#FF453A'}
                        onPress={() => persistExams(exams.filter((item) => item.id !== ex.id))}
                        accessibilityLabel="Remove exam"
                      />
                    </View>
                  </LiquidGlass>
                );
              })
            )}
          </ScrollView>
        )}
      </View>
    </GlassSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 18, gap: 14 },
  section: { gap: 10 },
  input: {
    height: 44,
    borderRadius: 16,
    paddingHorizontal: 14,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  hint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    paddingVertical: 8,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 10,
  },
  previewTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  previewSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  examForm: { gap: 8 },
  examRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  examCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
  },
  examTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 14.5 },
  examSub: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.5 },
  daysBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  daysText: { fontFamily: 'Ubuntu_700Bold', fontSize: 11.5 },
});
