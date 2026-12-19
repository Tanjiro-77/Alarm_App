import React, { useRef, useState, useEffect } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export default function SlideToDismiss({ onDismiss, label = 'Slide to Wake Up' }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const thumbWidth = 48;
  const maxSlideRef = useRef(0);

  const panX = useRef(new Animated.Value(0)).current;

  // Update maxSlideRef when trackWidth changes
  useEffect(() => {
    if (trackWidth > 0) {
      maxSlideRef.current = Math.max(100, trackWidth - thumbWidth - 10);
    }
  }, [trackWidth]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        const clamped = Math.max(0, Math.min(maxSlideRef.current, gs.dx));
        panX.setValue(clamped);
      },
      onPanResponderRelease: (_, gs) => {
        const threshold = maxSlideRef.current * 0.78;
        if (gs.dx >= threshold) {
          Animated.timing(panX, {
            toValue: maxSlideRef.current,
            duration: 140,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start(() => {
            onDismiss?.();
          });
        } else {
          Animated.spring(panX, {
            toValue: 0,
            friction: 6,
            tension: 70,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start();
        }
      },
    })
  ).current;

  const labelOpacity = panX.interpolate({
    inputRange: [0, maxSlideRef.current * 0.5 || 150],
    outputRange: [1, 0.15],
    extrapolate: 'clamp',
  });

  return (
    <View
      style={styles.track}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0) setTrackWidth(w);
      }}
    >
      <Animated.View style={[styles.labelWrap, { opacity: labelOpacity }]}>
        <Text style={styles.label}>{label}</Text>
        <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.4)" />
      </Animated.View>

      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.thumb,
          {
            width: thumbWidth,
            transform: [{ translateX: panX }],
          },
        ]}
      >
        <Ionicons name="arrow-forward" size={20} color="#0A0A0C" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    height: 58,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    justifyContent: 'center',
    padding: 5,
    overflow: 'hidden',
  },
  labelWrap: {
    position: 'absolute',
    left: 58,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  label: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.65)',
    letterSpacing: 0.3,
  },
  thumb: {
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});