import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LiquidGlass, isLightSurface } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function resolveIsLight(theme) {
  if (typeof theme?.isDark === 'boolean') return !theme.isDark;
  if (theme?.card) return isLightSurface(theme.card);
  if (theme?.bg) return isLightSurface(theme.bg);
  return false;
}

/**
 * Apple iOS 26 Liquid Glass skeleton shimmer block.
 */
export function Skeleton({
  width,
  height,
  borderRadius = 12,
  theme,
  color,
  style,
  animationDuration = 1250,
}) {
  const shimmer = useRef(new Animated.Value(0)).current;
  const numericWidth = typeof width === 'number' && width > 0 ? width : null;
  const [measuredWidth, setMeasuredWidth] = useState(numericWidth || 220);

  const isLight = resolveIsLight(theme);

  const handleLayout = useCallback(
    (e) => {
      if (numericWidth !== null) return;
      const w = e?.nativeEvent?.layout?.width;
      if (typeof w === 'number' && w > 0) setMeasuredWidth(w);
    },
    [numericWidth]
  );

  useEffect(() => {
    shimmer.setValue(0);
    const loop = Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: animationDuration,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer, animationDuration]);

  const effectiveWidth = numericWidth || measuredWidth;
  const bandWidth = Math.max(48, Math.round(effectiveWidth * 0.56));
  const translateX = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-bandWidth * 1.15, effectiveWidth + bandWidth * 0.35],
  });

  const baseFill =
    color ||
    (isLight ? 'rgba(118, 118, 128, 0.14)' : 'rgba(255, 255, 255, 0.08)');

  const shimmerColors = isLight
    ? [
        'rgba(255,255,255,0)',
        'rgba(255,255,255,0.45)',
        'rgba(255,255,255,0.82)',
        'rgba(255,255,255,0.45)',
        'rgba(255,255,255,0)',
      ]
    : [
        'rgba(255,255,255,0)',
        'rgba(255,255,255,0.08)',
        'rgba(255,255,255,0.16)',
        'rgba(255,255,255,0.08)',
        'rgba(255,255,255,0)',
      ];

  return (
    <Animated.View
      importantForAccessibility="no-hide-descendants"
      onLayout={handleLayout}
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          backgroundColor: baseFill,
        },
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerBeam,
          { width: bandWidth, transform: [{ translateX }] },
        ]}
      >
        <LinearGradient
          colors={shimmerColors}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
}

export function AlarmCardSkeleton({ theme }) {
  const isLight = resolveIsLight(theme);
  return (
    <LiquidGlass
      tint={isLight ? '#FFFFFF' : theme?.card || '#1C1C1E'}
      intensity="subtle"
      radius={26}
      style={styles.alarmCard}
      accessibilityLabel="Loading alarm"
    >
      <View style={styles.skeletonRow}>
        <Skeleton width={92} height={12} borderRadius={999} theme={theme} />
        <Skeleton width={56} height={18} borderRadius={999} theme={theme} />
      </View>
      <View style={[styles.skeletonRow, styles.skeletonMainRow]}>
        <Skeleton width={140} height={40} borderRadius={14} theme={theme} />
        <Skeleton width={52} height={31} borderRadius={999} theme={theme} />
      </View>
      <View style={[styles.skeletonRow, { marginTop: 8 }]}>
        <Skeleton width={132} height={18} borderRadius={999} theme={theme} />
        <Skeleton width={76} height={12} borderRadius={999} theme={theme} />
      </View>
    </LiquidGlass>
  );
}

export function ListItemSkeleton({ theme, showAvatar = true }) {
  return (
    <View style={styles.listItem} accessibilityLabel="Loading item">
      {showAvatar && <Skeleton width={40} height={40} borderRadius={13} theme={theme} />}
      <View style={styles.listItemContent}>
        <Skeleton width="62%" height={14} borderRadius={999} theme={theme} />
        <Skeleton width="40%" height={11} borderRadius={999} theme={theme} style={{ marginTop: 4 }} />
      </View>
      <Skeleton width={50} height={20} borderRadius={999} theme={theme} />
    </View>
  );
}

export function StatCardSkeleton({ theme, minWidth = '46%' }) {
  const isLight = resolveIsLight(theme);
  return (
    <LiquidGlass
      tint={isLight ? '#FFFFFF' : theme?.card || '#1C1C1E'}
      intensity="subtle"
      radius={22}
      style={[styles.statCard, { minWidth }]}
      accessibilityLabel="Loading statistic"
    >
      <View style={styles.skeletonRow}>
        <Skeleton width={72} height={11} borderRadius={999} theme={theme} />
        <Skeleton width={20} height={20} borderRadius={10} theme={theme} />
      </View>
      <Skeleton width={78} height={28} borderRadius={10} theme={theme} style={{ marginTop: 6 }} />
      <Skeleton width={96} height={11} borderRadius={999} theme={theme} style={{ marginTop: 4 }} />
    </LiquidGlass>
  );
}

export function TimerRingSkeleton({ theme }) {
  const isLight = resolveIsLight(theme);
  const ringBorder = isLight ? 'rgba(118,118,128,0.16)' : 'rgba(255,255,255,0.10)';
  return (
    <LiquidGlass
      tint={isLight ? '#FFFFFF' : theme?.card || '#1C1C1E'}
      intensity="regular"
      radius={28}
      style={styles.timerCard}
      accessibilityLabel="Loading timer"
    >
      <Skeleton width={104} height={12} borderRadius={999} theme={theme} />
      <View style={[styles.ringFrame, { borderColor: ringBorder }]}>
        <Skeleton width={128} height={42} borderRadius={14} theme={theme} />
        <Skeleton width={68} height={11} borderRadius={999} theme={theme} style={{ marginTop: 8 }} />
      </View>
      <View style={styles.skeletonActions}>
        <Skeleton width={50} height={50} borderRadius={25} theme={theme} />
        <Skeleton width={138} height={50} borderRadius={999} theme={theme} />
        <Skeleton width={50} height={50} borderRadius={25} theme={theme} />
      </View>
    </LiquidGlass>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
    position: 'relative',
  },
  shimmerBeam: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  alarmCard: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginBottom: 12,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skeletonMainRow: {
    marginVertical: 10,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  listItemContent: {
    flex: 1,
    gap: 4,
  },
  statCard: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 4,
  },
  timerCard: {
    padding: 24,
    alignItems: 'center',
  },
  ringFrame: {
    width: 218,
    height: 218,
    borderRadius: 109,
    borderWidth: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    marginBottom: 4,
  },
  skeletonActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
  },
});
