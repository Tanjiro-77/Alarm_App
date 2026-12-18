import React, { useRef, useEffect } from 'react';
import { Animated, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAlarmStore } from '../context/AlarmContext';

/**
 * A Pressable wrapper that provides smooth scale animation on press
 * Works on both native and web
 */
export function PressableScale({ 
  children, 
  onPress, 
  onLongPress,
  style, 
  hitSlop,
  scale = 0.96,
  duration = 100,
  ...props 
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const animateScale = (toValue) => {
    if (!mountedRef.current) return;
    Animated.timing(scaleAnim, {
      toValue,
      duration,
      useNativeDriver: false,
      easing: (t) => t * (2 - t),
    }).start();
  };

  const handlePressIn = () => animateScale(scale);
  const handlePressOut = () => animateScale(1);

  const animatedStyle = {
    transform: [{ scale: scaleAnim }],
  };

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

  return (
    <AnimatedPressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPressEnd={handlePressOut}
      style={({ pressed }) => [
        style,
        animatedStyle,
        pressed && { opacity: 0.8 },
      ]}
      hitSlop={hitSlop}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}

/**
 * A button component with built-in press animation and haptic feedback
 */
export function AnimatedButton({ 
  children, 
  onPress, 
  onLongPress,
  style, 
  hitSlop,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  hapticType = 'light',
  scale = 0.96,
  ...props 
}) {
  const { theme, haptic } = useAlarmStore();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const animateScale = (toValue) => {
    if (!mountedRef.current) return;
    Animated.timing(scaleAnim, {
      toValue,
      duration: 100,
      useNativeDriver: false,
      easing: (t) => t * (2 - t),
    }).start();
  };

  const handlePressIn = () => {
    if (!disabled && !loading) animateScale(scale);
  };
  const handlePressOut = () => {
    if (!disabled && !loading) animateScale(1);
  };

  const baseStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: size === 'sm' ? 10 : size === 'lg' ? 16 : 12,
    paddingVertical: size === 'sm' ? 10 : size === 'lg' ? 16 : 12,
    paddingHorizontal: size === 'sm' ? 14 : size === 'lg' ? 24 : 18,
    ...(fullWidth && { width: '100%' }),
  };

  const variantStyles = {
    primary: {
      backgroundColor: theme.accent,
    },
    secondary: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    ghost: {
      backgroundColor: 'transparent',
    },
    danger: {
      backgroundColor: theme.danger,
    },
  };

  const textStyles = {
    primary: { color: '#FFFFFF' },
    secondary: { color: theme.text },
    ghost: { color: theme.accent },
    danger: { color: '#FFFFFF' },
  };

  const animatedStyle = {
    transform: [{ scale: scaleAnim }],
    opacity: disabled || loading ? 0.5 : 1,
  };

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

  return (
    <AnimatedPressable
      onPress={() => {
        if (!disabled && !loading) {
          haptic(hapticType);
          onPress?.();
        }
      }}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPressEnd={handlePressOut}
      disabled={disabled || loading}
      style={({ pressed }) => [
        baseStyle,
        variantStyles[variant],
        animatedStyle,
        style,
        pressed && !disabled && !loading && { opacity: 0.85 },
      ]}
      hitSlop={hitSlop}
      {...props}
    >
      {loading ? (
        <>
          <ActivityIndicator size="small" color={variant === 'primary' || variant === 'danger' ? '#FFFFFF' : theme.accent} />
          {children}
        </>
      ) : (
        <>
          {leftIcon && <Ionicons name={leftIcon} size={size === 'sm' ? 16 : size === 'lg' ? 22 : 18} color={variant === 'primary' || variant === 'danger' ? '#FFFFFF' : theme.accent} />}
          <Text style={[
            { fontFamily: 'Ubuntu_500Medium', fontSize: size === 'sm' ? 13 : size === 'lg' ? 16 : 14 },
            textStyles[variant],
          ]}>
            {children}
          </Text>
          {rightIcon && <Ionicons name={rightIcon} size={size === 'sm' ? 16 : size === 'lg' ? 22 : 18} color={variant === 'primary' || variant === 'danger' ? '#FFFFFF' : theme.accent} />}
        </>
      )}
    </AnimatedPressable>
  );
}

/**
 * A card component with press animation
 */
export function AnimatedCard({ 
  children, 
  onPress, 
  onLongPress,
  style, 
  hitSlop = 12,
  scale = 0.99,
  ...props 
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const animateScale = (toValue) => {
    if (!mountedRef.current) return;
    Animated.timing(scaleAnim, {
      toValue,
      duration: 100,
      useNativeDriver: false,
      easing: (t) => t * (2 - t),
    }).start();
  };

  const handlePressIn = () => animateScale(scale);
  const handlePressOut = () => animateScale(1);

  const animatedStyle = {
    transform: [{ scale: scaleAnim }],
  };

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

  return (
    <AnimatedPressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPressEnd={handlePressOut}
      style={({ pressed }) => [
        style,
        animatedStyle,
        pressed && { opacity: 0.9 },
      ]}
      hitSlop={hitSlop}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}