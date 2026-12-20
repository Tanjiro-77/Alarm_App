import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const FALLBACK_BG = 'rgba(148, 163, 184, 0.24)';

/**
 * A skeleton loading placeholder with smooth native-driven pulse animation.
 */
export function Skeleton({
  width,
  height,
  borderRadius = 8,
  theme,
  color,
  style,
  animationDuration = 900,
}) {
  const pulse = useRef(new Animated.Value(0.38)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.85,
          duration: animationDuration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulse, {
          toValue: 0.38,
          duration: animationDuration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, animationDuration]);

  const fill = color || theme?.switchOff || theme?.cardBorder || FALLBACK_BG;

  return (
    <Animated.View
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          backgroundColor: fill,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

/**
 * Skeleton matching AlarmCard layout
 */
export function AlarmCardSkeleton({ theme }) {
  return (
    <View
      style={[
        styles.alarmCard,
        { backgroundColor: theme?.card, borderColor: theme?.cardBorder },
      ]}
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
    </View>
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
    <View
      style={[
        styles.statCard,
        {
          minWidth,
          backgroundColor: theme?.card,
          borderColor: theme?.cardBorder,
        },
      ]}
      accessibilityLabel="Loading statistic"
    >
      <View style={styles.skeletonRow}>
        <Skeleton width={64} height={12} borderRadius={6} theme={theme} />
        <Skeleton width={16} height={16} borderRadius={8} theme={theme} />
      </View>
      <Skeleton width={76} height={28} borderRadius={8} theme={theme} style={styles.mt4} />
      <Skeleton width={96} height={11} borderRadius={5} theme={theme} style={styles.mt4} />
    </View>
  );
}

/**
 * Skeleton for focus / timer ring
 */
export function TimerRingSkeleton({ theme }) {
  return (
    <View
      style={[
        styles.timerCard,
        { backgroundColor: theme?.card, borderColor: theme?.cardBorder },
      ]}
      accessibilityLabel="Loading timer"
    >
      <Skeleton width={110} height={14} borderRadius={7} theme={theme} />
      <Skeleton width={228} height={228} borderRadius={114} theme={theme} style={styles.ringSkeleton} />
      <View style={styles.skeletonActions}>
        <Skeleton width={44} height={44} borderRadius={15} theme={theme} />
        <Skeleton width={132} height={48} borderRadius={24} theme={theme} />
        <Skeleton width={44} height={44} borderRadius={15} theme={theme} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
  },
  alarmCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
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
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  timerCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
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