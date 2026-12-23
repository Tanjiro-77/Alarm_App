import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useCompactMetrics } from '../hooks/useResponsive';
import { pad2 } from '../utils/time';

const ITEM_HEIGHT = 44;
const VISIBLE_COUNT = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT;
const SIDE_PADDING = ITEM_HEIGHT * Math.floor(VISIBLE_COUNT / 2);
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const HOURS_24 = Array.from({ length: 24 }, (_, i) => pad2(i));
const HOURS_12 = Array.from({ length: 12 }, (_, i) => pad2(i === 0 ? 12 : i));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => pad2(i));
const PERIODS = ['AM', 'PM'];

// Repeat counts for seamless infinite looping (always odd so middle copy is exact center).
const HOUR_12_LOOPS = 5; // 60 items total
const HOUR_24_LOOPS = 3; // 72 items total
const MINUTE_LOOPS = 3; // 180 items total

const withAlpha = (color, hexAlpha) =>
  typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color)
    ? `${color}${hexAlpha}`
    : color;

/**
 * Single cylindrical drum item driven entirely by UI-thread Animated interpolation.
 * Keeping fontFamily and color constant eliminates any mid-scroll or post-snap flicker.
 */
const WheelItem = React.memo(function WheelItem({
  item,
  index,
  scrollY,
  onPress,
  textColor,
  fontSize,
  labelPrefix,
}) {
  const inputRange = [
    (index - 3) * ITEM_HEIGHT,
    (index - 2) * ITEM_HEIGHT,
    (index - 1) * ITEM_HEIGHT,
    index * ITEM_HEIGHT,
    (index + 1) * ITEM_HEIGHT,
    (index + 2) * ITEM_HEIGHT,
    (index + 3) * ITEM_HEIGHT,
  ];

  const scale = scrollY.interpolate({
    inputRange,
    outputRange: [0.62, 0.74, 0.86, 1.08, 0.86, 0.74, 0.62],
    extrapolate: 'clamp',
  });

  const opacity = scrollY.interpolate({
    inputRange,
    outputRange: [0.0, 0.2, 0.46, 1.0, 0.46, 0.2, 0.0],
    extrapolate: 'clamp',
  });

  const translateY = scrollY.interpolate({
    inputRange,
    outputRange: [12, 6, 2, 0, -2, -6, -12],
    extrapolate: 'clamp',
  });

  return (
    <Pressable
      onPress={() => onPress(index)}
      accessibilityRole="button"
      accessibilityLabel={`${labelPrefix} ${item}`}
      style={styles.wheelItem}
    >
      <Animated.View
        style={{
          opacity,
          transform: [{ translateY }, { scale }],
        }}
      >
        <Text
          style={[
            styles.wheelText,
            {
              color: textColor,
              fontSize,
            },
          ]}
        >
          {item}
        </Text>
      </Animated.View>
    </Pressable>
  );
});

/**
 * Alarmy-style silky looping wheel column powered by Animated.FlatList.
 * Supports infinite looping, magnetic snapping, mechanical tick haptics,
 * zero-flicker 3D drum interpolation, and seamless silent recentering.
 */
function WheelColumn({
  baseItems,
  loopCount = 1,
  selectedIndex,
  onSelect,
  onTick,
  onScrollActiveChange,
  theme,
  width = 92,
  fontSize = 36,
  labelPrefix,
}) {
  const baseLen = baseItems.length;
  const isLooping = loopCount > 1;
  const middleCopy = Math.floor(loopCount / 2);

  const data = useMemo(() => {
    if (!isLooping) return baseItems;
    const out = [];
    for (let c = 0; c < loopCount; c += 1) {
      for (let i = 0; i < baseLen; i += 1) {
        out.push(baseItems[i]);
      }
    }
    return out;
  }, [baseItems, baseLen, isLooping, loopCount]);

  const safeBaseIdx = Math.max(0, Math.min(baseLen - 1, selectedIndex));
  const initialVirtualIdx = middleCopy * baseLen + safeBaseIdx;

  const listRef = useRef(null);
  const scrollY = useRef(new Animated.Value(initialVirtualIdx * ITEM_HEIGHT)).current;
  const isInteractingRef = useRef(false);
  const isMomentumRef = useRef(false);
  const settleTimerRef = useRef(null);
  const didInitialPositionRef = useRef(false);
  const lastTickVirtualRef = useRef(initialVirtualIdx);
  const lastCommittedBaseRef = useRef(safeBaseIdx);
  const currentVirtualRef = useRef(initialVirtualIdx);

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  const setActive = useCallback(
    (active) => {
      if (isInteractingRef.current !== active) {
        isInteractingRef.current = active;
        onScrollActiveChange?.(active);
      }
    },
    [onScrollActiveChange]
  );

  const scrollToVirtual = useCallback((vIdx, animated = false) => {
    currentVirtualRef.current = vIdx;
    lastTickVirtualRef.current = vIdx;
    listRef.current?.scrollToOffset({
      offset: vIdx * ITEM_HEIGHT,
      animated,
    });
  }, []);

  // Re-center silently into the middle copy when looping drifts near either end.
  const recenterIfNeeded = useCallback(
    (vIdx) => {
      if (!isLooping) return vIdx;
      const minSafe = baseLen;
      const maxSafe = (loopCount - 1) * baseLen - 1;
      if (vIdx < minSafe || vIdx > maxSafe) {
        const mod = ((vIdx % baseLen) + baseLen) % baseLen;
        const centered = middleCopy * baseLen + mod;
        scrollToVirtual(centered, false);
        scrollY.setValue(centered * ITEM_HEIGHT);
        return centered;
      }
      return vIdx;
    },
    [baseLen, isLooping, loopCount, middleCopy, scrollToVirtual, scrollY]
  );

  // Sync only on external value changes (e.g., tapping a quick template chip).
  useEffect(() => {
    if (isInteractingRef.current) return;
    if (safeBaseIdx !== lastCommittedBaseRef.current) {
      lastCommittedBaseRef.current = safeBaseIdx;
      const target = middleCopy * baseLen + safeBaseIdx;
      scrollToVirtual(target, true);
    }
  }, [baseLen, middleCopy, safeBaseIdx, scrollToVirtual]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      clearSettleTimer();
      onScrollActiveChange?.(false);
    };
  }, [clearSettleTimer, onScrollActiveChange]);

  const commitOffset = useCallback(
    (y) => {
      clearSettleTimer();
      isMomentumRef.current = false;
      setActive(false);

      const rawVIdx = Math.max(0, Math.min(data.length - 1, Math.round(y / ITEM_HEIGHT)));
      const targetOffset = rawVIdx * ITEM_HEIGHT;
      const baseIdx = ((rawVIdx % baseLen) + baseLen) % baseLen;
      currentVirtualRef.current = rawVIdx;
      lastTickVirtualRef.current = rawVIdx;

      // Guarantee dead-center magnetic snap if a slow drag stopped between items.
      if (Math.abs(y - targetOffset) > 0.5) {
        scrollToVirtual(rawVIdx, true);
      }

      const willRecenter =
        isLooping && (rawVIdx < baseLen || rawVIdx > (loopCount - 1) * baseLen - 1);
      if (willRecenter) {
        settleTimerRef.current = setTimeout(() => {
          recenterIfNeeded(rawVIdx);
        }, Math.abs(y - targetOffset) > 0.5 ? 240 : 0);
      }

      if (baseIdx !== lastCommittedBaseRef.current) {
        lastCommittedBaseRef.current = baseIdx;
        onSelect(baseIdx);
      }
    },
    [baseLen, clearSettleTimer, data.length, isLooping, loopCount, onSelect, recenterIfNeeded, scrollToVirtual, setActive]
  );

  const handlePressItem = useCallback(
    (vIdx) => {
      clearSettleTimer();
      isMomentumRef.current = false;
      setActive(false);
      const baseIdx = ((vIdx % baseLen) + baseLen) % baseLen;
      scrollToVirtual(vIdx, true);
      if (baseIdx !== lastCommittedBaseRef.current) {
        lastCommittedBaseRef.current = baseIdx;
        onTick?.();
        onSelect(baseIdx);
      }
      // Recenter smoothly after animated tap glide completes.
      if (isLooping) {
        settleTimerRef.current = setTimeout(() => {
          recenterIfNeeded(vIdx);
        }, 360);
      }
    },
    [baseLen, clearSettleTimer, isLooping, onSelect, onTick, recenterIfNeeded, scrollToVirtual, setActive]
  );

  const handleScrollEvent = useMemo(
    () =>
      Animated.event(
        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
        {
          useNativeDriver: USE_NATIVE_DRIVER,
          listener: (e) => {
            if (!isInteractingRef.current && !isMomentumRef.current) return;
            const y = e?.nativeEvent?.contentOffset?.y ?? 0;
            const vIdx = Math.max(0, Math.min(data.length - 1, Math.round(y / ITEM_HEIGHT)));
            if (vIdx !== lastTickVirtualRef.current) {
              lastTickVirtualRef.current = vIdx;
              currentVirtualRef.current = vIdx;
              onTick?.();
            }
          },
        }
      ),
    [data.length, onTick, scrollY]
  );

  const getItemLayout = useCallback(
    (_, index) => ({
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index,
      index,
    }),
    []
  );

  const renderItem = useCallback(
    ({ item, index }) => (
      <WheelItem
        item={item}
        index={index}
        scrollY={scrollY}
        onPress={handlePressItem}
        textColor={theme.text}
        fontSize={fontSize}
        labelPrefix={labelPrefix}
      />
    ),
    [fontSize, handlePressItem, labelPrefix, scrollY, theme.text]
  );

  const keyExtractor = useCallback((item, index) => `${labelPrefix}-${item}-${index}`, [labelPrefix]);

  return (
    <View
      style={[styles.colWrap, { width, height: WHEEL_HEIGHT }]}
      onTouchStart={() => setActive(true)}
      onTouchCancel={() => {
        if (!isMomentumRef.current) setActive(false);
      }}
    >
      <Animated.FlatList
        ref={listRef}
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        contentOffset={
          Platform.OS === 'ios'
            ? { x: 0, y: initialVirtualIdx * ITEM_HEIGHT }
            : undefined
        }
        onLayout={() => {
          if (!didInitialPositionRef.current) {
            didInitialPositionRef.current = true;
            scrollToVirtual(initialVirtualIdx, false);
            scrollY.setValue(initialVirtualIdx * ITEM_HEIGHT);
          }
        }}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        snapToAlignment="start"
        disableIntervalMomentum={false}
        decelerationRate={Platform.OS === 'ios' ? 'fast' : 0.945}
        nestedScrollEnabled
        overScrollMode="never"
        bounces={!isLooping}
        scrollEventThrottle={16}
        windowSize={7}
        initialNumToRender={15}
        maxToRenderPerBatch={15}
        removeClippedSubviews={false}
        contentContainerStyle={{ paddingVertical: SIDE_PADDING }}
        onScroll={handleScrollEvent}
        onScrollBeginDrag={() => {
          clearSettleTimer();
          isMomentumRef.current = false;
          setActive(true);
        }}
        onMomentumScrollBegin={() => {
          clearSettleTimer();
          isMomentumRef.current = true;
          setActive(true);
        }}
        onMomentumScrollEnd={(e) => {
          commitOffset(e.nativeEvent.contentOffset.y);
        }}
        onScrollEndDrag={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          clearSettleTimer();
          settleTimerRef.current = setTimeout(() => {
            if (!isMomentumRef.current) {
              commitOffset(y);
            }
          }, 95);
        }}
      />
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
  onScrollActiveChange,
}) {
  const ui = useCompactMetrics();
  const safeHour = ((Number(hour) || 0) % 24 + 24) % 24;
  const safeMinute = ((Number(minute) || 0) % 60 + 60) % 60;
  const isPM = safeHour >= 12;

  const hourItems = use24Hour ? HOURS_24 : HOURS_12;
  const hourLoops = use24Hour ? HOUR_24_LOOPS : HOUR_12_LOOPS;
  const selectedHourIdx = use24Hour ? safeHour : safeHour % 12;
  const selectedPeriodIdx = isPM ? 1 : 0;

  const handleHourSelect = useCallback(
    (idx) => {
      if (use24Hour) {
        onChange(idx, safeMinute);
      } else {
        onChange(isPM ? idx + 12 : idx, safeMinute);
      }
    },
    [isPM, onChange, safeMinute, use24Hour]
  );

  const handleMinuteSelect = useCallback(
    (idx) => {
      onChange(safeHour, idx);
    },
    [onChange, safeHour]
  );

  const handlePeriodSelect = useCallback(
    (idx) => {
      const nextPM = idx === 1;
      if (nextPM === isPM) return;
      onChange(nextPM ? (safeHour % 12) + 12 : safeHour % 12, safeMinute);
    },
    [isPM, onChange, safeHour, safeMinute]
  );

  const fadeColor = theme.card || '#1D222E';
  const fadeTransparent = withAlpha(fadeColor, '00');

  return (
    <View style={[styles.drumRoot, { backgroundColor: fadeColor }]}>
      {/* Unified Selection Band */}
      <View
        pointerEvents="none"
        style={[
          styles.unifiedBand,
          {
            top: SIDE_PADDING,
            height: ITEM_HEIGHT,
            backgroundColor: withAlpha(theme.accent, '16'),
            borderColor: withAlpha(theme.accent, '3E'),
          },
        ]}
      >
        <View style={[styles.bandTopHighlight, { backgroundColor: withAlpha(theme.accent, '52') }]} />
        <View style={[styles.bandTickLeft, { backgroundColor: theme.accent }]} />
        <View style={[styles.bandTickRight, { backgroundColor: theme.accent }]} />
      </View>

      <View style={styles.columnsRow}>
        {/* Hours Wheel (Infinite Loop) */}
        <WheelColumn
          baseItems={hourItems}
          loopCount={hourLoops}
          selectedIndex={selectedHourIdx}
          onSelect={handleHourSelect}
          onTick={onTick}
          onScrollActiveChange={onScrollActiveChange}
          theme={theme}
          width={ui.wheelWidth}
          fontSize={ui.wheelFontSize}
          labelPrefix="Hour"
        />

        {/* Crisp Centered Colon */}
        <View style={styles.colonWrap} pointerEvents="none">
          <Text style={[styles.colon, { color: theme.accent, fontSize: ui.isSmall ? 26 : 30 }]}>:</Text>
        </View>

        {/* Minutes Wheel (Infinite Loop) */}
        <WheelColumn
          baseItems={MINUTES_60}
          loopCount={MINUTE_LOOPS}
          selectedIndex={safeMinute}
          onSelect={handleMinuteSelect}
          onTick={onTick}
          onScrollActiveChange={onScrollActiveChange}
          theme={theme}
          width={ui.wheelWidth}
          fontSize={ui.wheelFontSize}
          labelPrefix="Minute"
        />

        {/* AM / PM Drum Wheel (12h mode) */}
        {!use24Hour && (
          <View style={styles.periodWrap}>
            <View style={[styles.periodDivider, { backgroundColor: theme.cardBorder }]} />
            <WheelColumn
              baseItems={PERIODS}
              loopCount={1}
              selectedIndex={selectedPeriodIdx}
              onSelect={handlePeriodSelect}
              onTick={onTick}
              onScrollActiveChange={onScrollActiveChange}
              theme={theme}
              width={ui.wheelPeriodWidth}
              fontSize={ui.isSmall ? 18 : 20}
              labelPrefix="Period"
            />
          </View>
        )}
      </View>

      {/* Seamless Top & Bottom Cylindrical Fade Masks */}
      <LinearGradient
        pointerEvents="none"
        colors={[fadeColor, withAlpha(fadeColor, 'CC'), fadeTransparent]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.edgeFade, styles.edgeFadeTop]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[fadeTransparent, withAlpha(fadeColor, 'CC'), fadeColor]}
        locations={[0, 0.55, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.edgeFade, styles.edgeFadeBottom]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  drumRoot: {
    position: 'relative',
    width: '100%',
    height: WHEEL_HEIGHT,
    overflow: 'hidden',
    borderRadius: 18,
    justifyContent: 'center',
  },
  unifiedBand: {
    position: 'absolute',
    left: 10,
    right: 10,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    zIndex: 0,
  },
  bandTopHighlight: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1,
    opacity: 0.6,
  },
  bandTickLeft: {
    position: 'absolute',
    left: 0,
    top: 14,
    bottom: 14,
    width: 3,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
    opacity: 0.85,
  },
  bandTickRight: {
    position: 'absolute',
    right: 0,
    top: 14,
    bottom: 14,
    width: 3,
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
    opacity: 0.85,
  },
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: WHEEL_HEIGHT,
    zIndex: 1,
  },
  colWrap: {
    height: WHEEL_HEIGHT,
    overflow: 'hidden',
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelText: {
    fontFamily: 'Ubuntu_700Bold',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
    includeFontPadding: false,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  colonWrap: {
    height: WHEEL_HEIGHT,
    width: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colon: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 32,
    includeFontPadding: false,
    textAlignVertical: 'center',
    opacity: 0.9,
  },
  periodWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: WHEEL_HEIGHT,
    marginLeft: 6,
  },
  periodDivider: {
    width: StyleSheet.hairlineWidth,
    height: ITEM_HEIGHT * 2.4,
    opacity: 0.5,
    marginRight: 4,
  },
  edgeFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ITEM_HEIGHT * 1.9,
    zIndex: 2,
  },
  edgeFadeTop: {
    top: 0,
  },
  edgeFadeBottom: {
    bottom: 0,
  },
});
