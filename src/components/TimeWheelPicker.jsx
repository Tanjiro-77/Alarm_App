import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pad2 } from '../utils/time';

export default function TimeWheelPicker({
  hour,
  minute,
  use24Hour = false,
  onChange,
  theme,
  onTick,
}) {
  const isPM = hour >= 12;
  const displayHour = use24Hour ? hour : hour % 12 === 0 ? 12 : hour % 12;

  const stepHour = (delta) => {
    onTick?.();
    const nextHour = (hour + delta + 24) % 24;
    onChange(nextHour, minute);
  };

  const stepMinute = (delta) => {
    onTick?.();
    const nextMin = (minute + delta + 60) % 60;
    onChange(hour, nextMin);
  };

  const setPeriod = (pm) => {
    if (pm === isPM) return;
    onTick?.();
    const nextHour = pm ? (hour % 12) + 12 : hour % 12;
    onChange(nextHour, minute);
  };

  const prevHour = use24Hour
    ? (hour + 23) % 24
    : (displayHour + 10) % 12 + 1;
  const nextHourDisp = use24Hour
    ? (hour + 1) % 24
    : (displayHour % 12) + 1;
  const prevMin = (minute + 59) % 60;
  const nextMin = (minute + 1) % 60;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
        },
      ]}
    >
      {/* Hour Column */}
      <View style={styles.col}>
        <Pressable onPress={() => stepHour(-1)} style={styles.arrowBtn} hitSlop={10}>
          <Ionicons name="chevron-up" size={22} color={theme.textSecondary} />
        </Pressable>
        <Pressable onPress={() => stepHour(-1)}>
          <Text style={[styles.fadedNum, { color: theme.textMuted }]}>{pad2(prevHour)}</Text>
        </Pressable>
        <View style={[styles.activeBox, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}>
          <Text style={[styles.activeNum, { color: theme.text }]}>{pad2(displayHour)}</Text>
        </View>
        <Pressable onPress={() => stepHour(1)}>
          <Text style={[styles.fadedNum, { color: theme.textMuted }]}>{pad2(nextHourDisp)}</Text>
        </Pressable>
        <Pressable onPress={() => stepHour(1)} style={styles.arrowBtn} hitSlop={10}>
          <Ionicons name="chevron-down" size={22} color={theme.textSecondary} />
        </Pressable>
      </View>

      <Text style={[styles.colon, { color: theme.accent }]}>:</Text>

      {/* Minute Column */}
      <View style={styles.col}>
        <Pressable onPress={() => stepMinute(-1)} style={styles.arrowBtn} hitSlop={10}>
          <Ionicons name="chevron-up" size={22} color={theme.textSecondary} />
        </Pressable>
        <Pressable onPress={() => stepMinute(-1)}>
          <Text style={[styles.fadedNum, { color: theme.textMuted }]}>{pad2(prevMin)}</Text>
        </Pressable>
        <View style={[styles.activeBox, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}>
          <Text style={[styles.activeNum, { color: theme.text }]}>{pad2(minute)}</Text>
        </View>
        <Pressable onPress={() => stepMinute(1)}>
          <Text style={[styles.fadedNum, { color: theme.textMuted }]}>{pad2(nextMin)}</Text>
        </Pressable>
        <Pressable onPress={() => stepMinute(1)} style={styles.arrowBtn} hitSlop={10}>
          <Ionicons name="chevron-down" size={22} color={theme.textSecondary} />
        </Pressable>
      </View>

      {/* AM / PM Column */}
      {!use24Hour && (
        <View style={styles.periodCol}>
          <Pressable
            onPress={() => setPeriod(false)}
            style={[
              styles.periodBtn,
              {
                backgroundColor: !isPM ? theme.accent : theme.cardElevated,
                borderColor: !isPM ? theme.accent : theme.cardBorder,
              },
            ]}
          >
            <Text style={[styles.periodText, { color: !isPM ? '#FFF' : theme.textSecondary }]}>
              AM
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setPeriod(true)}
            style={[
              styles.periodBtn,
              {
                backgroundColor: isPM ? theme.accent : theme.cardElevated,
                borderColor: isPM ? theme.accent : theme.cardBorder,
              },
            ]}
          >
            <Text style={[styles.periodText, { color: isPM ? '#FFF' : theme.textSecondary }]}>
              PM
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 18,
    gap: 10,
  },
  col: {
    alignItems: 'center',
    width: 92,
  },
  arrowBtn: {
    padding: 4,
  },
  fadedNum: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 20,
    opacity: 0.55,
    marginVertical: 2,
    fontVariant: ['tabular-nums'],
  },
  activeBox: {
    width: 86,
    height: 68,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  activeNum: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 42,
    fontVariant: ['tabular-nums'],
  },
  colon: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 38,
    marginBottom: 4,
  },
  periodCol: {
    marginLeft: 6,
    gap: 10,
  },
  periodBtn: {
    width: 58,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    letterSpacing: 0.6,
  },
});
