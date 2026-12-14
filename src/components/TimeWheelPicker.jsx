import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { pad2 } from '../utils/time';

const ITEM_HEIGHT = 50;
const VISIBLE_COUNT = 3;

function WheelColumn({ items, selectedIndex, onSelect, theme, width = 88 }) {
  const scrollRef = useRef(null);
  const isUserScrolling = useRef(false);

  useEffect(() => {
    if (!isUserScrolling.current && scrollRef.current) {
      scrollRef.current.scrollTo({ y: selectedIndex * ITEM_HEIGHT, animated: false });
    }
  }, [selectedIndex]);

  const commitOffset = (y) => {
    isUserScrolling.current = false;
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(y / ITEM_HEIGHT)));
    if (idx !== selectedIndex) {
      onSelect(idx);
    }
  };

  return (
    <View style={[styles.colWrap, { width, height: ITEM_HEIGHT * VISIBLE_COUNT }]}>
      <View
        pointerEvents="none"
        style={[
          styles.centerBand,
          {
            top: ITEM_HEIGHT,
            height: ITEM_HEIGHT,
            backgroundColor: theme.cardElevated,
            borderColor: theme.cardBorder,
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
          isUserScrolling.current = true;
        }}
        onMomentumScrollEnd={(e) => commitOffset(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(e) => {
          // On web or slow drags without momentum, commit after short settle
          const y = e.nativeEvent.contentOffset.y;
          setTimeout(() => {
            if (isUserScrolling.current) commitOffset(y);
          }, 80);
        }}
      >
        {items.map((item, idx) => {
          const active = idx === selectedIndex;
          return (
            <Pressable
              key={`${item}-${idx}`}
              onPress={() => {
                scrollRef.current?.scrollTo({ y: idx * ITEM_HEIGHT, animated: true });
                onSelect(idx);
              }}
              style={styles.wheelItem}
            >
              <Text
                style={[
                  styles.wheelText,
                  {
                    color: active ? theme.text : theme.textMuted,
                    fontSize: active ? 34 : 20,
                    opacity: active ? 1 : 0.45,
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
  const isPM = hour >= 12;
  const hourItems = use24Hour
    ? Array.from({ length: 24 }, (_, i) => pad2(i))
    : Array.from({ length: 12 }, (_, i) => pad2(i === 0 ? 12 : i));

  const minuteItems = Array.from({ length: 60 }, (_, i) => pad2(i));

  const selectedHourIdx = use24Hour ? hour : hour % 12;
  const selectedMinuteIdx = minute;

  const handleHourSelect = (idx) => {
    onTick?.();
    if (use24Hour) {
      onChange(idx, minute);
    } else {
      const nextHour = isPM ? idx + 12 : idx;
      onChange(nextHour, minute);
    }
  };

  const handleMinuteSelect = (idx) => {
    onTick?.();
    onChange(hour, idx);
  };

  const setPeriod = (pm) => {
    if (pm === isPM) return;
    onTick?.();
    onChange(pm ? (hour % 12) + 12 : hour % 12, minute);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}
    >
      <WheelColumn
        items={hourItems}
        selectedIndex={selectedHourIdx}
        onSelect={handleHourSelect}
        theme={theme}
        width={88}
      />

      <Text style={[styles.colon, { color: theme.textSecondary }]}>:</Text>

      <WheelColumn
        items={minuteItems}
        selectedIndex={selectedMinuteIdx}
        onSelect={handleMinuteSelect}
        theme={theme}
        width={88}
      />

      {!use24Hour && (
        <View style={styles.periodCol}>
          <Pressable
            onPress={() => setPeriod(false)}
            style={[
              styles.periodBtn,
              {
                backgroundColor: !isPM ? theme.accent : theme.cardElevated,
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
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  colWrap: {
    position: 'relative',
    overflow: 'hidden',
  },
  centerBand: {
    position: 'absolute',
    left: 2,
    right: 2,
    borderRadius: 12,
    borderWidth: 1,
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
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 30,
    marginBottom: 4,
  },
  periodCol: {
    marginLeft: 8,
    gap: 8,
  },
  periodBtn: {
    width: 54,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
});
