import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LiquidGlass, isLightSurface, withAlpha } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function resolveIsLight(theme) {
  if (typeof theme?.isDark === 'boolean') return !theme.isDark;
  if (theme?.card) return isLightSurface(theme.card);
  if (theme?.bg) return isLightSurface(theme.bg);
  return false;
}

/**
 * Translucent Apple Liquid Glass skeleton placeholder with smooth diagonal
 * shimmer sweep calibrated for both dark and light themes.
 */
export function Skeleton({
  width,
  height,
  borderRadius = 8,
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
      if (typeof w === 'number' && w > 0) {
        setMeasuredWidth(w);
      }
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
  const bandWidth = Math.max(56, Math.round(effectiveWidth * 0.62));

  const translateX = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-bandWidth * 1.1, effectiveWidth + bandWidth * 0.35],
  });

  const baseFill =
    color ||
    (isLight
      ? 'rgba(100, 116, 139, 0.12)'
      : 'rgba(186, 210, 255, 0.10)');

  const borderColor = isLight
    ? 'rgba(255, 255, 255, 0.72)'
    : 'rgba(220, 234, 255, 0.13)';

  const shimmerColors = isLight
    ? [
        'rgba(255,255,255,0)',
        'rgba(255,255,255,0.48)',
        'rgba(255,255,255,0.82)',
        'rgba(255,255,255,0.48)',
        'rgba(255,255,255,0)',
      ]
    : [
        'rgba(255,255,255,0)',
        'rgba(218,234,255,0.14)',
        'rgba(244,248,255,0.26)',
        'rgba(218,234,255,0.14)',
        'rgba(255,255,255,0)',
      ];

  const baseOpacity = shimmer.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.84, 1, 0.84],
  });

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
          borderColor,
          opacity: baseOpacity,
        },
        style,
      ]}
    >
      {/* Subtle top glass hairline sheen */}
      <View
        pointerEvents="none"
        style={[
          styles.topSheen,
          {
            backgroundColor: isLight
              ? 'rgba(255,255,255,0.68)'
              : 'rgba(232,242,255,0.16)',
          },
        ]}
      />

      {/* Sweeping translucent shimmer beam */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerBeam,
          {
            width: bandWidth,
            transform: [{ translateX }],
          },
        ]}
      >
        <LinearGradient
          colors={shimmerColors}
          start={{ x: 0, y: 0.2 }}
          end={{ x: 1, y: 0.8 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
}

function GlassSkeletonCard({ theme, radius = 16, style, accessibilityLabel, children }) {
  const isLight = resolveIsLight(theme);
  const tint = theme?.card
    ? withAlpha(theme.card, isLight ? 0.78 : 0.74)
    : isLight
      ? 'light'
      : 'dark';

  return (
    <LiquidGlass
      tint={tint}
      intensity="subtle"
      radius={radius}
      borderColor={theme?.cardBorder}
      style={style}
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </LiquidGlass>
  );
}

/**
 * Skeleton matching AlarmCard layout
 */
export function AlarmCardSkeleton({ theme }) {
  return (
    <GlassSkeletonCard
      theme={theme}
      radius={16}
      style={styles.alarmCard}
      accessibilityLabel="Loading alarm"
    >
      <View style={styles.skeletonRow}>
        <Skeleton width={96} height={14} borderRadius={7} theme={theme} />
        <Skeleton width={56} height={16} borderRadius={8} theme={theme} />
      </View>

      <View style={[styles.skeletonRow, styles.skeletonMainRow]}>
        <Skeleton width={132} height={40} borderRadius={10} theme={theme} />
        <Skeleton width={52} height={30} borderRadius={15} theme={theme} />
      </View>

      <View style={[styles.skeletonRow, styles.mt8]}>
        <Skeleton width={118} height={12} borderRadius={6} theme={theme} />
        <Skeleton width={84} height={12} borderRadius={6} theme={theme} />
      </View>
    </GlassSkeletonCard>
  );
}

/**
 * Skeleton for list item
 */
export function ListItemSkeleton({ theme, showAvatar = true }) {
  return (
    <View style={styles.listItem} accessibilityLabel="Loading item">
      {showAvatar && <Skeleton width={40} height={40} borderRadius={12} theme={theme} />}
      <View style={styles.listItemContent}>
        <Skeleton width="62%" height={15} borderRadius={7} theme={theme} />
        <Skeleton width="40%" height={12} borderRadius={6} theme={theme} style={styles.mt4} />
      </View>
      <Skeleton width={52} height={18} borderRadius={8} theme={theme} />
    </View>
  );
}

/**
 * Skeleton matching StatsTabScreen StatCard layout
 */
export function StatCardSkeleton({ theme, minWidth = '46%' }) {
  return (
    <GlassSkeletonCard
      theme={theme}
      radius={16}
      style={[styles.statCard, { minWidth }]}
      accessibilityLabel="Loading statistic"
    >
      <View style={styles.skeletonRow}>
        <Skeleton width={64} height={12} borderRadius={6} theme={theme} />
        <Skeleton width={16} height={16} borderRadius={8} theme={theme} />
      </View>
      <Skeleton width={76} height={28} borderRadius={8} theme={theme} style={styles.mt4} />
      <Skeleton width={96} height={11} borderRadius={5} theme={theme} style={styles.mt4} />
    </GlassSkeletonCard>
  );
}

/**
 * Skeleton for focus / timer ring
 */
export function TimerRingSkeleton({ theme }) {
  return (
    <GlassSkeletonCard
      theme={theme}
      radius={16}
      style={styles.timerCard}
      accessibilityLabel="Loading timer"
    >
      <Skeleton width={110} height={14} borderRadius={7} theme={theme} />
      <Skeleton width={228} height={228} borderRadius={114} theme={theme} style={styles.ringSkeleton} />
      <View style={styles.skeletonActions}>
        <Skeleton width={44} height={44} borderRadius={15} theme={theme} />
        <Skeleton width={132} height={48} borderRadius={24} theme={theme} />
        <Skeleton width={44} height={44} borderRadius={15} theme={theme} />
      </View>
    </GlassSkeletonCard>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    position: 'relative',
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: StyleSheet.hairlineWidth,
  },
  shimmerBeam: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  alarmCard: {
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 10,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skeletonMainRow: {
    marginVertical: 8,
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
    paddingVertical: 14,
    gap: 6,
  },
  timerCard: {
    padding: 24,
    alignItems: 'center',
  },
  ringSkeleton: {
    marginTop: 18,
    marginBottom: 4,
  },
  skeletonActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 22,
  },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
});
