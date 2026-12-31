import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { pad2 } from '../utils/time';
import { isLightSurface, withAlpha as rgbaAlpha } from './LiquidGlass';

const ITEM_HEIGHT = 48;
const VISIBLE_COUNT = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT;
const SIDE_PADDING = ITEM_HEIGHT * Math.floor(VISIBLE_COUNT / 2);
const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const TICK_INDEXES = [0, 1, 2, 3, 4];

const HOURS_24 = Array.from({ length: 24 }, (_, i) => pad2(i));
const HOURS_12 = Array.from({ length: 12 }, (_, i) => pad2(i === 0 ? 12 : i));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => pad2(i));

// Keep each wheel lean (single copy) so opening Set Alarm stays instant on Android/Expo Go.
const HOUR_12_LOOPS = 1; // 12 items
const HOUR_24_LOOPS = 1; // 24 items
const MINUTE_LOOPS = 1; // 60 items

/**
 * Single cylindrical drum numeral driven entirely by UI-thread Animated interpolation.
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
    (index - 2) * ITEM_HEIGHT,
    (index - 1) * ITEM_HEIGHT,
    index * ITEM_HEIGHT,
    (index + 1) * ITEM_HEIGHT,
    (index + 2) * ITEM_HEIGHT,
  ];

  const scale = scrollY.interpolate({
    inputRange,
    outputRange: [0.68, 0.82, 1.0, 0.82, 0.68],
    extrapolate: 'clamp',
  });

  const opacity = scrollY.interpolate({
    inputRange,
    outputRange: [0.16, 0.38, 1.0, 0.38, 0.16],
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
          transform: [{ scale }],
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
 * Precision drum wheel column powered by Animated.ScrollView.
 * Supports looping, magnetic snapping, mechanical tick haptics,
 * zero-flicker interpolation, and silent recentering.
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
  fontSize = 44,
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
    listRef.current?.scrollTo?.({
      y: vIdx * ITEM_HEIGHT,
      animated,
    });
  }, []);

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

  // Sync only on external value changes (e.g., tapping a quick template or delta key).
  useEffect(() => {
    if (isInteractingRef.current) return;
    if (safeBaseIdx !== lastCommittedBaseRef.current) {
      lastCommittedBaseRef.current = safeBaseIdx;
      const target = middleCopy * baseLen + safeBaseIdx;
      scrollToVirtual(target, true);
    }
  }, [baseLen, middleCopy, safeBaseIdx, scrollToVirtual]);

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
    [
      baseLen,
      clearSettleTimer,
      data.length,
      isLooping,
      loopCount,
      onSelect,
      recenterIfNeeded,
      scrollToVirtual,
      setActive,
    ]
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
      if (isLooping) {
        settleTimerRef.current = setTimeout(() => {
          recenterIfNeeded(vIdx);
        }, 360);
      }
    },
    [
      baseLen,
      clearSettleTimer,
      isLooping,
      onSelect,
      onTick,
      recenterIfNeeded,
      scrollToVirtual,
      setActive,
    ]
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

  return (
    <View
      style={[styles.colWrap, { width, height: WHEEL_HEIGHT }]}
      onTouchStart={() => setActive(true)}
      onTouchCancel={() => {
        if (!isMomentumRef.current) setActive(false);
      }}
    >
      <Animated.ScrollView
        ref={listRef}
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
      >
        {data.map((item, index) => (
          <WheelItem
            key={`${labelPrefix}-${item}-${index}`}
            item={item}
            index={index}
            scrollY={scrollY}
            onPress={handlePressItem}
            textColor={theme.text}
            fontSize={fontSize}
            labelPrefix={labelPrefix}
          />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

/**
 * Tactile rectangular hardware AM / PM rocker switch.
 */
function PeriodRocker({ isPM, onSelect, onTick, theme, isLight }) {
  const accent = theme.accent;
  const accentEnd = theme.accentGradEnd || accent;
  const textOnAccent = theme.textOnAccent || '#FFFFFF';
  const wellBg = isLight
    ? theme.card || '#FFFFFF'
    : theme.bgSecondary || theme.card;
  const borderCol = theme.cardBorder || (isLight ? 'rgba(60, 60, 67, 0.10)' : 'rgba(255,255,255,0.10)');

  const options = [
    { label: 'AM', idx: 0, active: !isPM },
    { label: 'PM', idx: 1, active: isPM },
  ];

  return (
    <View
      style={[
        styles.rockerHousing,
        {
          backgroundColor: wellBg,
          borderColor: borderCol,
        },
      ]}
    >
      {options.map((opt) => (
        <Pressable
          key={opt.label}
          onPress={() => {
            if (!opt.active) {
              onTick?.();
              onSelect(opt.idx);
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={`Period ${opt.label}`}
          accessibilityState={{ selected: opt.active }}
          style={({ pressed }) => [
            styles.rockerKey,
            {
              backgroundColor: opt.active ? accent : 'transparent',
              transform: [{ scale: pressed ? 0.96 : 1 }],
              opacity: pressed && !opt.active ? 0.72 : 1,
            },
          ]}
        >
          {opt.active && (
            <LinearGradient
              colors={[accent, accentEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          )}
          <Text
            style={[
              styles.rockerText,
              {
                color: opt.active ? textOnAccent : theme.textMuted,
              },
            ]}
          >
            {opt.label}
          </Text>
          <View
            style={[
              styles.rockerLed,
              {
                backgroundColor: opt.active
                  ? rgbaAlpha(textOnAccent, 0.82)
                  : rgbaAlpha(theme.textMuted, 0.2),
              },
            ]}
          />
        </Pressable>
      ))}
    </View>
  );
}

/**
 * Vertical edge calibration ticks aligned to the 5 visible drum rows.
 */
function EdgeCalibrationTicks({ side, accent, mutedColor }) {
  const isLeft = side === 'left';
  return (
    <View
      pointerEvents="none"
      style={[styles.edgeTickRail, isLeft ? styles.edgeTickLeft : styles.edgeTickRight]}
    >
      {TICK_INDEXES.map((i) => {
        const isCenter = i === 2;
        return (
          <View
            key={i}
            style={[
              styles.edgeTickCell,
              { alignItems: isLeft ? 'flex-start' : 'flex-end' },
            ]}
          >
            <View
              style={{
                width: isCenter ? 8 : i === 1 || i === 3 ? 5 : 3,
                height: isCenter ? 2 : 1,
                borderRadius: 1,
                backgroundColor: isCenter ? accent : mutedColor,
                opacity: isCenter ? 0.95 : i === 1 || i === 3 ? 0.4 : 0.2,
              }}
            />
          </View>
        );
      })}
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
  const safeHour = ((Number(hour) || 0) % 24 + 24) % 24;
  const safeMinute = ((Number(minute) || 0) % 60 + 60) % 60;
  const isPM = safeHour >= 12;

  const hourItems = use24Hour ? HOURS_24 : HOURS_12;
  const hourLoops = use24Hour ? HOUR_24_LOOPS : HOUR_12_LOOPS;
  const selectedHourIdx = use24Hour ? safeHour : safeHour % 12;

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

  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.surfaceSunken || theme?.card || theme?.bg);
  const accent = theme.accent;
  const housingBg = theme.surfaceSunken || (isLight ? 'rgba(118,118,128,0.12)' : '#0C0C0E');
  const outerBorder = theme.cardBorder || (isLight ? 'rgba(60, 60, 67, 0.10)' : 'rgba(255,255,255,0.095)');
  const fadeTransparent = rgbaAlpha(housingBg, 0, 'rgba(11,11,15,0)');
  const colWidth = use24Hour ? 104 : 90;

  return (
    <View
      style={[
        styles.drumHousing,
        {
          backgroundColor: housingBg,
          borderColor: outerBorder,
        },
      ]}
    >
      {/* Subtle Top Axis Header Strip */}
      <View
        style={[
          styles.axisStrip,
          { borderBottomColor: outerBorder },
        ]}
      >
        <View style={[styles.axisCell, { width: colWidth }]}>
          <Text style={[styles.axisLabel, { color: theme.textMuted }]}>
            {use24Hour ? 'HR · 24' : 'HR · 12'}
          </Text>
        </View>
        <View style={styles.axisColonSpacer} />
        <View style={[styles.axisCell, { width: colWidth }]}>
          <Text style={[styles.axisLabel, { color: theme.textMuted }]}>MIN</Text>
        </View>
        {!use24Hour && (
          <View style={styles.axisPeriodSpacer}>
            <Text style={[styles.axisLabel, { color: theme.textMuted }]}>AM/PM</Text>
          </View>
        )}
      </View>

      {/* Main Drum Viewport */}
      <View style={styles.drumViewport}>
        {/* Precision Center Selection Rail */}
        <View
          pointerEvents="none"
          style={[
            styles.selectionRail,
            {
              top: SIDE_PADDING,
              height: ITEM_HEIGHT,
              backgroundColor: rgbaAlpha(accent, isLight ? 0.08 : 0.10),
              borderColor: rgbaAlpha(accent, isLight ? 0.44 : 0.38),
            },
          ]}
        >
          {/* Top Accent Hairline Tick */}
          <View style={styles.railTickTopRow}>
            <View style={[styles.railTickH, { backgroundColor: accent }]} />
          </View>
          {/* Bottom Accent Hairline Tick */}
          <View style={styles.railTickBottomRow}>
            <View style={[styles.railTickH, { backgroundColor: accent }]} />
          </View>
          {/* Side Index Pointers */}
          <View style={[styles.railPointerLeft, { backgroundColor: accent }]} />
          <View style={[styles.railPointerRight, { backgroundColor: accent }]} />
        </View>

        {/* Left & Right Housing Calibration Ticks */}
        <EdgeCalibrationTicks side="left" accent={accent} mutedColor={theme.textMuted} />
        <EdgeCalibrationTicks side="right" accent={accent} mutedColor={theme.textMuted} />

        {/* Columns Row */}
        <View style={styles.columnsRow}>
          <WheelColumn
            baseItems={hourItems}
            loopCount={hourLoops}
            selectedIndex={selectedHourIdx}
            onSelect={handleHourSelect}
            onTick={onTick}
            onScrollActiveChange={onScrollActiveChange}
            theme={theme}
            width={colWidth}
            fontSize={44}
            labelPrefix="Hour"
          />

          {/* Crisp Precision Colon Pips */}
          <View
            style={styles.colonWrap}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <View style={[styles.colonPip, { backgroundColor: accent }]} />
            <View style={[styles.colonPip, { backgroundColor: accent }]} />
          </View>

          <WheelColumn
            baseItems={MINUTES_60}
            loopCount={MINUTE_LOOPS}
            selectedIndex={safeMinute}
            onSelect={handleMinuteSelect}
            onTick={onTick}
            onScrollActiveChange={onScrollActiveChange}
            theme={theme}
            width={colWidth}
            fontSize={44}
            labelPrefix="Minute"
          />

          {!use24Hour && (
            <View style={styles.periodWrap}>
              <View style={[styles.periodDivider, { backgroundColor: outerBorder }]} />
              <PeriodRocker
                isPM={isPM}
                onSelect={handlePeriodSelect}
                onTick={onTick}
                theme={theme}
                isLight={isLight}
              />
            </View>
          )}
        </View>

        {/* Seamless Cylindrical Top & Bottom Fade Masks */}
        <LinearGradient
          pointerEvents="none"
          colors={[housingBg, rgbaAlpha(housingBg, 0.86), fadeTransparent]}
          locations={[0, 0.48, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[styles.edgeFade, styles.edgeFadeTop]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[fadeTransparent, rgbaAlpha(housingBg, 0.86), housingBg]}
          locations={[0, 0.52, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[styles.edgeFade, styles.edgeFadeBottom]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  drumHousing: {
    width: '100%',
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  axisStrip: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  axisCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  axisColonSpacer: {
    width: 18,
  },
  axisPeriodSpacer: {
    width: 75,
    paddingLeft: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  axisLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 1.5,
    opacity: 0.85,
  },
  drumViewport: {
    position: 'relative',
    width: '100%',
    height: WHEEL_HEIGHT,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  selectionRail: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    zIndex: 0,
  },
  railTickTopRow: {
    position: 'absolute',
    top: -1,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  railTickBottomRow: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  railTickH: {
    width: 24,
    height: 2,
    borderRadius: 1,
  },
  railPointerLeft: {
    position: 'absolute',
    left: -1,
    top: 15,
    bottom: 15,
    width: 3,
    borderRadius: 1.5,
  },
  railPointerRight: {
    position: 'absolute',
    right: -1,
    top: 15,
    bottom: 15,
    width: 3,
    borderRadius: 1.5,
  },
  edgeTickRail: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 10,
    zIndex: 3,
  },
  edgeTickLeft: {
    left: 4,
  },
  edgeTickRight: {
    right: 4,
  },
  edgeTickCell: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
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
    letterSpacing: -1.8,
    includeFontPadding: false,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  colonWrap: {
    height: WHEEL_HEIGHT,
    width: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  colonPip: {
    width: 5,
    height: 5,
    borderRadius: 1.5,
  },
  periodWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: WHEEL_HEIGHT,
  },
  periodDivider: {
    width: StyleSheet.hairlineWidth,
    height: ITEM_HEIGHT * 2.2,
    marginHorizontal: 10,
  },
  rockerHousing: {
    width: 56,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    gap: 3,
  },
  rockerKey: {
    height: 44,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    gap: 3,
  },
  rockerText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    letterSpacing: 1.1,
    includeFontPadding: false,
  },
  rockerLed: {
    width: 12,
    height: 2,
    borderRadius: 1,
  },
  edgeFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ITEM_HEIGHT * 1.82,
    zIndex: 2,
  },
  edgeFadeTop: {
    top: 0,
  },
  edgeFadeBottom: {
    bottom: 0,
  },
});
