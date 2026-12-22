import React, { useCallback, useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { pad2 } from '../utils/time';

const ITEM_HEIGHT = 50;
const VISIBLE_COUNT = 3;

const HOURS_24 = Array.from({ length: 24 }, (_, i) => pad2(i));
const HOURS_12 = Array.from({ length: 12 }, (_, i) => pad2(i === 0 ? 12 : i));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => pad2(i));

function WheelColumn({ items, selectedIndex, onSelect, theme, width = 88, labelPrefix }) {
  const scrollRef = useRef(null);
  const isUserScrolling = useRef(false);
  const isMomentum = useRef(false);
  const settleTimerRef = useRef(null);

  const safeIndex = Math.max(0, Math.min(items.length - 1, selectedIndex));

  const clearSettleTimer = () => {
    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!isUserScrolling.current && scrollRef.current) {
      scrollRef.current.scrollTo({ y: safeIndex * ITEM_HEIGHT, animated: false });
    }
  }, [safeIndex]);

  useEffect(() => {
    return () => clearSettleTimer();
  }, []);

  const commitOffset = useCallback(
    (y) => {
      clearSettleTimer();
      isUserScrolling.current = false;
      isMomentum.current = false;
      const idx = Math.max(0, Math.min(items.length - 1, Math.round(y / ITEM_HEIGHT)));
      if (idx !== safeIndex) {
        onSelect(idx);
      }
    },
    [items.length, onSelect, safeIndex]
  );

  return (
    <View style={[styles.colWrap, { width, height: ITEM_HEIGHT * VISIBLE_COUNT }]}>
      <View
        pointerEvents="none"
        style={[
          styles.centerBand,
          {
            top: ITEM_HEIGHT,
            height: ITEM_HEIGHT,
            backgroundColor: `${theme.accent}1A`,
            borderTopColor: `${theme.accent}44`,
            borderBottomColor: `${theme.accent}44`,
            borderRadius: 14,
          },
        ]}
      />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        nestedScrollEnabled
        contentContainerStyle={{ paddingVertical: ITEM_HEIGHT }}
        onScrollBeginDrag={() => {
          clearSettleTimer();
          isUserScrolling.current = true;
          isMomentum.current = false;
        }}
        onMomentumScrollBegin={() => {
          clearSettleTimer();
          isMomentum.current = true;
        }}
        onMomentumScrollEnd={(e) => {
          commitOffset(e.nativeEvent.contentOffset.y);
        }}
        onScrollEndDrag={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          clearSettleTimer();
          settleTimerRef.current = setTimeout(() => {
            if (isUserScrolling.current && !isMomentum.current) {
              commitOffset(y);
            }
          }, 90);
        }}
      >
        {items.map((item, idx) => {
          const active = idx === safeIndex;
          return (
            <Pressable
              key={`${item}-${idx}`}
              onPress={() => {
                clearSettleTimer();
                isUserScrolling.current = false;
                scrollRef.current?.scrollTo({ y: idx * ITEM_HEIGHT, animated: true });
                if (idx !== safeIndex) {
                  onSelect(idx);
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={`${labelPrefix} ${item}`}
              accessibilityState={{ selected: active }}
              style={styles.wheelItem}
            >
              <Text
                style={[
                  styles.wheelText,
                  {
                    color: active ? theme.text : theme.textMuted,
                    fontSize: active ? 42 : 20,
                    fontFamily: active ? 'Ubuntu_700Bold' : 'Ubuntu_400Regular',
                    opacity: active ? 1 : 0.26,
                    letterSpacing: active ? -1.4 : 0,
                  },
                ]}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function TimeWheelPicker({
  hour,
  minute,
  use24Hour = false,
  onChange,
  theme,
  onTick,
}) {
  const safeHour = ((Number(hour) || 0) % 24 + 24) % 24;
  const safeMinute = ((Number(minute) || 0) % 60 + 60) % 60;
  const isPM = safeHour >= 12;

  const hourItems = use24Hour ? HOURS_24 : HOURS_12;
  const selectedHourIdx = use24Hour ? safeHour : safeHour % 12;

  const handleHourSelect = useCallback(
    (idx) => {
      onTick?.();
      if (use24Hour) {
        onChange(idx, safeMinute);
      } else {
        const nextHour = isPM ? idx + 12 : idx;
        onChange(nextHour, safeMinute);
      }
    },
    [isPM, onChange, onTick, safeMinute, use24Hour]
  );

  const handleMinuteSelect = useCallback(
    (idx) => {
      onTick?.();
      onChange(safeHour, idx);
    },
    [onChange, onTick, safeHour]
  );

  const setPeriod = (pm) => {
    if (pm === isPM) return;
    onTick?.();
    onChange(pm ? (safeHour % 12) + 12 : safeHour % 12, safeMinute);
  };

  return (
    <View style={styles.container}>
      <WheelColumn
        items={hourItems}
        selectedIndex={selectedHourIdx}
        onSelect={handleHourSelect}
        theme={theme}
        width={86}
        labelPrefix="Hour"
      />

      <Text style={[styles.colon, { color: theme.textMuted }]}>:</Text>

      <WheelColumn
        items={MINUTES_60}
        selectedIndex={safeMinute}
        onSelect={handleMinuteSelect}
        theme={theme}
        width={86}
        labelPrefix="Minute"
      />

      {!use24Hour && (
        <View
          style={[
            styles.periodCol,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Pressable
            onPress={() => setPeriod(false)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="AM"
            accessibilityState={{ selected: !isPM }}
            style={({ pressed }) => [
              styles.periodBtn,
              !isPM && { backgroundColor: theme.accent },
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            <Text
              style={[
                styles.periodText,
                { color: !isPM ? '#FFFFFF' : theme.textMuted },
              ]}
            >
              AM
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setPeriod(true)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="PM"
            accessibilityState={{ selected: isPM }}
            style={({ pressed }) => [
              styles.periodBtn,
              isPM && { backgroundColor: theme.accent },
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            <Text
              style={[
                styles.periodText,
                { color: isPM ? '#FFFFFF' : theme.textMuted },
              ]}
            >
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
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 6,
  },
  colWrap: {
    position: 'relative',
    overflow: 'hidden',
  },
  centerBand: {
    position: 'absolute',
    left: 4,
    right: 4,
    borderRadius: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    opacity: 0.55,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelText: {
    fontFamily: 'Ubuntu_500Medium',
    fontVariant: ['tabular-nums'],
  },
  colon: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 28,
    opacity: 0.45,
    marginBottom: 4,
  },
  periodCol: {
    marginLeft: 10,
    padding: 4,
    gap: 4,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  periodBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    letterSpacing: 0.4,
  },
});