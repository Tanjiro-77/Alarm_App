import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getShakeConfig, SHAKE_DIFFICULTY } from '../../constants/challenges';

let Accelerometer = null;
try {
  Accelerometer = require('expo-sensors').Accelerometer;
} catch {
  Accelerometer = null;
}

export default function ShakeChallenge({ 
  difficulty = 'Medium', 
  onComplete, 
  theme,
  onTick 
}) {
  const [progress, setProgress] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  
  const configRef = useRef(getShakeConfig(difficulty));
  const subscriptionRef = useRef(null);
  const lastShakeRef = useRef(0);
  const shakeAnimRef = useRef(new Animated.Value(0)).current;
  const pulseAnimRef = useRef(new Animated.Value(0)).current;
  const progressAnimRef = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    configRef.current = getShakeConfig(difficulty);
    setProgress(0);
    setShakeCount(0);
    setShowSuccess(false);
    progressAnimRef.current.setValue(0);
    
    if (!Accelerometer) {
      // Fallback for web/no sensors - simulate with button
      return;
    }
    
    try {
      Accelerometer.setUpdateInterval(100);
      subscriptionRef.current = Accelerometer.addListener(handleAccelerometer);
    } catch (e) {
      console.warn('Accelerometer not available:', e);
    }
    
    // Start pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimRef.current, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulseAnimRef.current, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ])
    ).start();
    
    return () => {
      subscriptionRef.current?.remove?.();
      pulseAnimRef.current.stopAnimation();
    };
  }, [difficulty]);

  const handleAccelerometer = useCallback(({ x, y, z }) => {
    const now = Date.now();
    if (now - lastShakeRef.current < 200) return; // Debounce
    
    // Calculate magnitude of acceleration (excluding gravity ~9.8)
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    const gravity = 9.8;
    const shakeMagnitude = Math.abs(magnitude - gravity);
    
    const { threshold } = configRef.current;
    if (shakeMagnitude > threshold) {
      lastShakeRef.current = now;
      onTick?.();
      
      // Trigger shake animation
      Animated.sequence([
        Animated.timing(shakeAnimRef.current, { toValue: 10, duration: 30, useNativeDriver: true }),
        Animated.timing(shakeAnimRef.current, { toValue: -10, duration: 30, useNativeDriver: true }),
        Animated.timing(shakeAnimRef.current, { toValue: 0, duration: 30, useNativeDriver: true }),
      ]).start();
      
      setShakeCount((prev) => prev + 1);
      const newProgress = Math.min(1, (prev + 1) / (configRef.current.duration / 200));
      setProgress(newProgress);
      Animated.timing(progressAnimRef.current, {
        toValue: newProgress,
        duration: 200,
        useNativeDriver: true,
      }).start();
      
      if (newProgress >= 1) {
        setShowSuccess(true);
        setTimeout(() => onComplete?.(), 500);
      }
    }
  }, []);

  const handleManualShake = () => {
    // Fallback for web/testing
    onTick?.();
    setShakeCount((prev) => {
      const next = prev + 1;
      const newProgress = Math.min(1, next / (configRef.current.duration / 200));
      setProgress(newProgress);
      Animated.timing(progressAnimRef.current, {
        toValue: newProgress,
        duration: 200,
        useNativeDriver: true,
      }).start();
      
      if (newProgress >= 1) {
        setShowSuccess(true);
        setTimeout(() => onComplete?.(), 500);
      }
      return next;
    });
  };

  const { threshold, duration } = configRef.current || SHAKE_DIFFICULTY.Medium;
  const intensityLabel = difficulty === 'Light' ? 'Gentle' : difficulty === 'Medium' ? 'Moderate' : 'Vigorous';
  const estimatedShakes = Math.ceil(duration / 200);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Progress Ring */}
      <View style={styles.progressRingContainer}>
        <Animated.View
          style={[
            styles.progressRing,
            { transform: [{ translateX: shakeAnimRef.current }] },
          ]}
        >
          <Animated.View
            style={[
              styles.ringTrack,
              { borderColor: theme.cardBorder },
            ]}
          />
          <Animated.View
            style={[
              styles.ringProgress,
              { borderColor: theme.accent },
              { strokeDasharray: 283, strokeDashoffset: 283 * (1 - progress) },
            ]}
          />
          <View style={styles.ringCenter}>
            <Animated.Text
              style={[
                styles.progressNumber,
                { color: theme.text },
              ]}
            >
              {Math.round(progress * 100)}%
            </Animated.Text>
            <Text style={[styles.shakeCount, { color: theme.textSecondary }]}>
              {shakeCount} / ~{estimatedShakes} shakes
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* Instructions */}
      <View style={styles.instructionsCard}>
        <Animated.View
          style={[
            styles.iconWrapper,
            { backgroundColor: theme.accentSoft },
            { transform: [{ scale: pulseAnimRef.current.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] },
          ]}
        >
          <Ionicons name="sparkles" size={36} color={theme.accent} />
        </Animated.View>
        <Text style={[styles.instructionTitle, { color: theme.text }]}>Shake to Wake Up</Text>
        <Text style={[styles.instructionSub, { color: theme.textSecondary }]}>
          {intensityLabel} shaking for ~{Math.ceil(duration / 1000)} seconds
        </Text>
        <Text style={[styles.instructionHint, { color: theme.textMuted }]}>
          Hold phone firmly and shake horizontally
        </Text>
      </View>

      {/* Visual Feedback */}
      <View style={styles.feedbackContainer}>
        <Animated.View
          style={[
            styles.feedbackBar,
            { backgroundColor: theme.accent },
            { width: `${progress * 100}%` },
          ]}
        />
        {isShaking && (
          <Animated.View
            style={[
              styles.shakeIndicator,
              { transform: [{ translateX: shakeAnimRef.current }] },
            ]}
          >
            <Ionicons name="flash" size={20} color={theme.accent} />
          </Animated.View>
        )}
      </View>

      {/* Manual button for testing/web */}
      {!Accelerometer && (
        <Pressable
          onPress={handleManualShake}
          style={[
            styles.manualBtn,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Text style={[styles.manualBtnText, { color: theme.text }]}>Simulate Shake (Web)</Text>
        </Pressable>
      )}

      {/* Success Animation */}
      {showSuccess && (
        <Animated.View style={styles.successOverlay}>
          <Ionicons name="checkmark-circle" size={80} color={theme.success} />
          <Text style={[styles.successText, { color: theme.text }]}>Shake complete! Alarm dismissed.</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    gap: 24,
  },
  progressRingContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  progressRing: {
    width: 200,
    height: 200,
    borderRadius: 100,
    position: 'relative',
  },
  ringTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 100,
    borderWidth: 12,
  },
  ringProgress: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 100,
    borderWidth: 12,
    borderStyle: 'solid',
  },
  ringCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  progressNumber: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 42,
    fontVariant: ['tabular-nums'],
  },
  shakeCount: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  instructionsCard: {
    backgroundColor: '#151924',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    gap: 10,
  },
  iconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  instructionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    textAlign: 'center',
  },
  instructionSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
    textAlign: 'center',
  },
  instructionHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  feedbackContainer: {
    height: 12,
    borderRadius: 6,
    backgroundColor: '#1E2434',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    position: 'relative',
  },
  feedbackBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    borderRadius: 6,
  },
  shakeIndicator: {
    position: 'absolute',
    top: -8,
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  manualBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    marginTop: 16,
  },
  manualBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9, 11, 16, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  successText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginTop: 16,
    textAlign: 'center',
  },
});