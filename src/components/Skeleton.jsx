import React from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';

/**
 * A skeleton loading placeholder with shimmer animation
 */
export function Skeleton({ 
  width, 
  height, 
  borderRadius = 8, 
  style,
  animationDuration = 1500 
}) {
  const shimmer = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: animationDuration,
          useNativeDriver: true,
          easing: Easing.linear,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [shimmer]);

  const baseColor = '#1E2434';
  const highlightColor = '#2A3348';

  const background = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [baseColor, highlightColor],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width, height, borderRadius, backgroundColor: background },
        style,
      ]}
    />
  );
}

/**
 * Skeleton for alarm card
 */
export function AlarmCardSkeleton({ theme }) {
  return (
    <View style={[
      styles.alarmCard,
      { backgroundColor: theme.card, borderColor: theme.cardBorder },
    ]}>
      <View style={styles.skeletonRow}>
        <Skeleton width={100} height={16} borderRadius={8} />
        <Skeleton width={60} height={16} borderRadius={8} />
      </View>
      <Skeleton width={120} height={44} borderRadius={12} style={styles.skeletonTime} />
      <View style={styles.skeletonRow}>
        <Skeleton width={80} height={12} borderRadius={6} />
        <Skeleton width={80} height={12} borderRadius={6} />
        <Skeleton width={80} height={12} borderRadius={6} />
      </View>
      <Skeleton width={100} height={12} borderRadius={6} style={styles.skeletonBottom} />
    </View>
  );
}

/**
 * Skeleton for list item
 */
export function ListItemSkeleton({ theme, showAvatar = true }) {
  return (
    <View style={styles.listItem}>
      {showAvatar && <Skeleton width={48} height={48} borderRadius={24} />}
      <View style={styles.listItemContent}>
        <Skeleton width="60%" height={18} borderRadius={8} />
        <Skeleton width="40%" height={14} borderRadius={6} style={styles.mt4} />
      </View>
      <Skeleton width={60} height={20} borderRadius={8} />
    </View>
  );
}

/**
 * Skeleton for stats card
 */
export function StatCardSkeleton({ theme }) {
  return (
    <View style={[
      styles.statCard,
      { backgroundColor: theme.card, borderColor: theme.cardBorder },
    ]}>
      <Skeleton width={36} height={36} borderRadius={12} />
      <Skeleton width={80} height={28} borderRadius={8} style={styles.mt8} />
      <Skeleton width={60} height={12} borderRadius={6} style={styles.mt4} />
      <Skeleton width={100} height={10} borderRadius={5} style={styles.mt4} />
    </View>
  );
}

/**
 * Skeleton for timer ring
 */
export function TimerRingSkeleton({ theme }) {
  return (
    <View style={[
      styles.timerCard,
      { backgroundColor: theme.card, borderColor: theme.cardBorder },
    ]}>
      <Skeleton width={228} height={228} borderRadius={114} style={styles.ringSkeleton} />
      <Skeleton width={100} height={44} borderRadius={8} style={styles.mt16} />
      <View style={styles.skeletonActions}>
        <Skeleton width={48} height={48} borderRadius={24} />
        <Skeleton width={140} height={50} borderRadius={25} />
        <Skeleton width={48} height={48} borderRadius={24} />
      </View>
    </View>
  );
}

// Need to import useRef
import { useRef } from 'react';

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
  },
  alarmCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 15,
    marginBottom: 11,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  skeletonTime: {
    alignSelf: 'flex-start',
    marginVertical: 2,
  },
  skeletonBottom: {
    alignSelf: 'flex-end',
    marginTop: 8,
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
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  timerCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  ringSkeleton: {
    marginBottom: 22,
  },
  skeletonActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 22,
  },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt16: { marginTop: 16 },
});