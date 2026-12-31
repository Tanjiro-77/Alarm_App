import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  GlassButton,
  GlassIconButton,
  GlassPress,
  GlassSheet,
  withAlpha,
} from './LiquidGlass';
import { getDateKey } from '../utils/time';

/**
 * Apple iOS 26 Liquid Glass Holiday / Exam-Day Auto-Skip Calendar.
 * Any date toggled here automatically skips repeating alarms without disabling them.
 */
export default function HolidayCalendarSheet({
  visible,
  onClose,
  theme,
  holidayDates = [],
  onChangeDates,
  haptic,
  bottomInset = 20,
}) {
  const [customDate, setCustomDate] = useState('');
  const isDark = theme?.isDark !== false;
  const accent = theme?.accent || '#0A84FF';
  const warning = theme?.warning || '#FF9F0A';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textMuted = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.60)' : '#63636A');

  const selectedSet = useMemo(() => new Set(holidayDates || []), [holidayDates]);

  const upcomingDays = useMemo(() => {
    const list = [];
    const base = new Date();
    base.setHours(12, 0, 0, 0);
    for (let i = 0; i < 28; i += 1) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      list.push({
        key: getDateKey(d),
        dayNum: d.getDate(),
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        isSunday: d.getDay() === 0,
      });
    }
    return list;
  }, []);

  const toggleDate = (key) => {
    haptic?.('light');
    const next = new Set(selectedSet);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChangeDates?.([...next].sort());
  };

  const addCustomDate = () => {
    const cleaned = customDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return;
    const next = new Set(selectedSet);
    next.add(cleaned);
    onChangeDates?.([...next].sort());
    setCustomDate('');
    haptic?.('success');
  };

  return (
    <GlassSheet
      visible={visible}
      onClose={onClose}
      title="Holidays & Skip Days"
      subtitle="Repeating alarms auto-skip any selected date"
      theme={theme}
      bottomInset={bottomInset}
    >
      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.grid}>
          {upcomingDays.map((day) => {
            const selected = selectedSet.has(day.key);
            return (
              <GlassPress
                key={day.key}
                onPress={() => toggleDate(day.key)}
                style={[
                  styles.dayTile,
                  {
                    backgroundColor: selected
                      ? withAlpha(warning, isDark ? 0.28 : 0.2)
                      : isDark
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(0,0,0,0.04)',
                    borderColor: selected
                      ? withAlpha(warning, 0.7)
                      : day.isSunday
                        ? withAlpha(accent, 0.28)
                        : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.weekday,
                    { color: selected ? warning : day.isSunday ? accent : textMuted },
                  ]}
                >
                  {day.weekday}
                </Text>
                <Text style={[styles.dayNum, { color: selected ? warning : textColor }]}>
                  {day.dayNum}
                </Text>
                <Text style={[styles.month, { color: textMuted }]}>{day.month}</Text>
              </GlassPress>
            );
          })}
        </View>

        <View style={styles.addRow}>
          <TextInput
            value={customDate}
            onChangeText={setCustomDate}
            placeholder="YYYY-MM-DD (e.g. 2027-01-26)"
            placeholderTextColor={textMuted}
            style={[
              styles.input,
              {
                color: textColor,
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
              },
            ]}
          />
          <GlassIconButton
            icon="add"
            size={20}
            diameter={44}
            theme={theme}
            active
            onPress={addCustomDate}
            accessibilityLabel="Add skip date"
          />
        </View>

        {holidayDates.length > 0 && (
          <View style={styles.footerRow}>
            <View style={styles.countChip}>
              <Ionicons name="calendar-outline" size={14} color={warning} />
              <Text style={[styles.countText, { color: textColor }]}>
                {holidayDates.length} day{holidayDates.length === 1 ? '' : 's'} skipped
              </Text>
            </View>
            <GlassButton
              label="Clear All"
              variant="ghost"
              size="sm"
              theme={theme}
              onPress={() => {
                haptic?.('light');
                onChangeDates?.([]);
              }}
            />
          </View>
        )}
      </ScrollView>
    </GlassSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    gap: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayTile: {
    width: '13%',
    minWidth: 42,
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    gap: 2,
  },
  weekday: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
  },
  dayNum: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  month: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 9,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 16,
    paddingHorizontal: 14,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
});
