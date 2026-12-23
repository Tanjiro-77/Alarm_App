import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAlarmStore } from '../context/AlarmContext';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function usePressScale({ scale = 0.96, duration = 100, disabled = false }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const animateTo = useCallback(
    (toValue) => {
      if (!mountedRef.current) return;
      Animated.timing(scaleAnim, {
        toValue,
        duration,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    },
    [duration, scaleAnim]
  );

  const onPressIn = useCallback(() => {
    if (!disabled) animateTo(scale);
  }, [animateTo, disabled, scale]);

  const onPressOut = useCallback(() => {
    animateTo(1);
  }, [animateTo]);

  return { scaleAnim, onPressIn, onPressOut };
}

/**
 * A Pressable wrapper that provides smooth scale animation on press.
 * Works on both native and web.
 */
export function PressableScale({
  children,
  onPress,
  onLongPress,
  onPressIn,
  onPressOut,
  disabled = false,
  style,
  hitSlop,
  scale = 0.96,
  duration = 100,
  ...props
}) {
  const { scaleAnim, onPressIn: scaleIn, onPressOut: scaleOut } = usePressScale({
    scale,
    duration,
    disabled,
  });
  const [pressed, setPressed] = useState(false);

  return (
    <AnimatedPressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      onPressIn={(e) => {
        setPressed(true);
        scaleIn();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        scaleOut();
        onPressOut?.(e);
      }}
      style={[
        style,
        { transform: [{ scale: scaleAnim }] },
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
      hitSlop={hitSlop}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}

/**
 * A button component with built-in press animation and haptic feedback.
 */
export function AnimatedButton({
  children,
  onPress,
  onLongPress,
  onPressIn,
  onPressOut,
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
  const isDisabled = disabled || loading;

  const { scaleAnim, onPressIn: scaleIn, onPressOut: scaleOut } = usePressScale({
    scale,
    duration: 100,
    disabled: isDisabled,
  });
  const [pressed, setPressed] = useState(false);

  const baseStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: size === 'sm' ? 10 : size === 'lg' ? 16 : 12,
    paddingVertical: size === 'sm' ? 10 : size === 'lg' ? 15 : 12,
    paddingHorizontal: size === 'sm' ? 14 : size === 'lg' ? 24 : 18,
    ...(fullWidth && { width: '100%' }),
  };

  const variantStyles = {
    primary: { backgroundColor: theme.accent },
    secondary: {
      backgroundColor: theme.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.cardBorder,
    },
    ghost: { backgroundColor: 'transparent' },
    danger: { backgroundColor: theme.danger },
  };

  const textStyles = {
    primary: { color: '#FFFFFF' },
    secondary: { color: theme.text },
    ghost: { color: theme.accent },
    danger: { color: '#FFFFFF' },
  };

  const iconColor =
    variant === 'primary' || variant === 'danger' ? '#FFFFFF' : theme.accent;
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 20 : 18;
  const textSize = size === 'sm' ? 13 : size === 'lg' ? 15 : 14;
  const isPrimitiveLabel =
    typeof children === 'string' || typeof children === 'number';

  const renderLabel = () =>
    isPrimitiveLabel ? (
      <Text style={[styles.buttonText, { fontSize: textSize }, textStyles[variant]]}>
        {children}
      </Text>
    ) : (
      children
    );

  return (
    <AnimatedPressable
      onPress={(e) => {
        if (!isDisabled) {
          haptic?.(hapticType);
          onPress?.(e);
        }
      }}
      onLongPress={isDisabled ? undefined : onLongPress}
      onPressIn={(e) => {
        setPressed(true);
        scaleIn();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        scaleOut();
        onPressOut?.(e);
      }}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        baseStyle,
        variantStyles[variant],
        style,
        {
          transform: [{ scale: scaleAnim }],
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
        },
      ]}
      hitSlop={hitSlop}
      {...props}
    >
      {loading ? (
        <>
          <ActivityIndicator size="small" color={iconColor} />
          {renderLabel()}
        </>
      ) : (
        <>
          {leftIcon && <Ionicons name={leftIcon} size={iconSize} color={iconColor} />}
          {renderLabel()}
          {rightIcon && <Ionicons name={rightIcon} size={iconSize} color={iconColor} />}
        </>
      )}
    </AnimatedPressable>
  );
}

/**
 * A card component with subtle press animation.
 */
export function AnimatedCard({
  children,
  onPress,
  onLongPress,
  onPressIn,
  onPressOut,
  disabled = false,
  style,
  hitSlop = 12,
  scale = 0.99,
  ...props
}) {
  const { scaleAnim, onPressIn: scaleIn, onPressOut: scaleOut } = usePressScale({
    scale,
    duration: 100,
    disabled,
  });
  const [pressed, setPressed] = useState(false);

  return (
    <AnimatedPressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      onPressIn={(e) => {
        setPressed(true);
        scaleIn();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        scaleOut();
        onPressOut?.(e);
      }}
      style={[
        style,
        { transform: [{ scale: scaleAnim }] },
        disabled && styles.disabled,
        pressed && !disabled && styles.cardPressed,
      ]}
      hitSlop={hitSlop}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.8,
  },
  cardPressed: {
    opacity: 0.9,
  },
  buttonText: {
    fontFamily: 'Ubuntu_500Medium',
  },
});