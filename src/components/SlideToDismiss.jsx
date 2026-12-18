import React, { useRef, useState, useEffect } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export default function SlideToDismiss({ onDismiss, label = 'Slide to Wake Up' }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const thumbWidth = 66;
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
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.75)" />
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.45)" />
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
        <Ionicons name="alarm" size={24} color="#7F1D2E" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    padding: 5,
    overflow: 'hidden',
  },
  labelWrap: {
    position: 'absolute',
    left: 72,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  thumb: {
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
});
