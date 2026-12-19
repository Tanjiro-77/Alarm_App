import React from 'react';
import { View, Text, Pressable, Switch, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAlarmStore } from '../context/AlarmContext';
import { getAccessibilityProps, A11Y_CONFIGS, useScreenReader } from '../hooks/useAccessibility';

// Theme type from context
type Theme = {
  accent: string;
  card: string;
  cardBorder: string;
  danger: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  switchOff: string;
};

/**
- Accessible Button Component
 */
export function AccessibleButton({
  children,
  onPress,
  onLongPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: any;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  [key: string]: any;
}) {
  const { theme, haptic } = useAlarmStore();
  const screenReader = useScreenReader();

  const baseStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    borderRadius: 999,
    paddingVertical: size === 'sm' ? 8 : size === 'lg' ? 14 : 11,
    paddingHorizontal: size === 'sm' ? 14 : size === 'lg' ? 24 : 18,
    ...(fullWidth && { width: '100%' as const }),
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

  const a11yProps = A11Y_CONFIGS.button(
    accessibilityLabel || (typeof children === 'string' ? children : ''),
    accessibilityHint,
    disabled
  );

  return (
    <Pressable
      onPress={() => {
        if (!disabled && !loading) {
          haptic('light');
          onPress?.();
        }
      }}
      onLongPress={onLongPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        baseStyle,
        variantStyles[variant],
        style,
        (disabled || loading) && { opacity: 0.45 },
        pressed && !disabled && !loading && { opacity: 0.72 },
      ]}
      hitSlop={12}
      {...a11yProps}
      {...props}
    >
      {loading ? (
        <>
          <AccessibleActivityIndicator
            size="small"
            color={variant === 'primary' || variant === 'danger' ? '#FFFFFF' : theme.accent}
          />
          {children}
        </>
      ) : (
        <>
          {leftIcon && <View>{leftIcon}</View>}
          <Text
            style={[
              styles.buttonText,
              { fontSize: size === 'sm' ? 13 : size === 'lg' ? 15 : 14 },
              textStyles[variant],
            ]}
          >
            {children}
          </Text>
          {rightIcon && <View>{rightIcon}</View>}
        </>
      )}
    </Pressable>
  );
}

/**
- Accessible Activity Indicator
 */
export function AccessibleActivityIndicator({
  size = 'large',
  color,
}: {
  size?: 'small' | 'large';
  color?: string;
}) {
  const { theme } = useAlarmStore();
  return (
    <View style={styles.activityIndicator} accessibilityLiveRegion="polite" accessibilityLabel="Loading">
      <Ionicons
        name="refresh"
        size={size === 'large' ? 20 : 15}
        color={color || theme.accent}
        style={styles.spinner}
      />
    </View>
  );
}

/**
- Accessible Card Component
 */
export function AccessibleCard({
  children,
  onPress,
  onLongPress,
  variant = 'default',
  padding = 'md',
  accessibilityLabel,
  accessibilityHint,
  style,
  ...props
}: {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: 'sm' | 'md' | 'lg';
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: any;
  [key: string]: any;
}) {
  const { theme, haptic } = useAlarmStore();

  const variantStyles = {
    default: {
      backgroundColor: theme.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.cardBorder,
    },
    elevated: {
      backgroundColor: theme.cardElevated,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.cardBorder,
      shadowColor: '#000',
      shadowOpacity: 0.12,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 3 },
      elevation: 3,
    },
    outlined: {
      backgroundColor: 'transparent',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.cardBorder,
    },
  };

  const paddingStyles = {
    sm: 12,
    md: 16,
    lg: 22,
  };

  const a11yProps = onPress ? A11Y_CONFIGS.button(accessibilityLabel || 'Card', accessibilityHint) : {};

  return (
    <Pressable
      onPress={() => {
        if (onPress) {
          haptic('light');
          onPress();
        }
      }}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.card,
        variantStyles[variant],
        { padding: paddingStyles[padding] },
        style,
        pressed && onPress && { opacity: 0.75 },
      ]}
      hitSlop={8}
      {...a11yProps}
      {...props}
    >
      {children}
    </Pressable>
  );
}

/**
- Accessible Switch Component
 */
export function AccessibleSwitch({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  ...props
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: any;
  [key: string]: any;
}) {
  const { theme } = useAlarmStore();

  const a11yProps = A11Y_CONFIGS.switch(accessibilityLabel || '', value, disabled);

  return (
    <Pressable
      onPress={() => {
        if (!disabled) onValueChange(!value);
      }}
      disabled={disabled}
      style={[
        styles.switchTrack,
        {
          backgroundColor: value ? theme.accent : theme.switchOff,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
      hitSlop={12}
      {...a11yProps}
      {...props}
    >
      <View
        style={[
          styles.switchThumb,
          { transform: [{ translateX: value ? 20 : 0 }] },
        ]}
      />
    </Pressable>
  );
}

/**
- Accessible Slider Component (using custom implementation since Slider is not in react-native core)
- TODO: Install @react-native-community/slider or react-native-gesture-handler for native slider
 */
export function AccessibleSlider({
  value,
  onValueChange,
  minimumValue = 0,
  maximumValue = 1,
  step = 0.01,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  ...props
}: {
  value: number;
  onValueChange: (value: number) => void;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: any;
  [key: string]: any;
}) {
  const { theme } = useAlarmStore();
  const screenReader = useScreenReader();

  const a11yProps = A11Y_CONFIGS.slider(
    accessibilityLabel || '',
    value,
    minimumValue,
    maximumValue,
    disabled
  );

  // Custom slider implementation using Pressable
  const handlePress = (event: { nativeEvent: { locationX: number; layout?: { width: number } } }) => {
    if (disabled) return;
    const { locationX } = event.nativeEvent;
    const layout = event.nativeEvent.layout || { width: 300 }; // fallback width
    const ratio = Math.max(0, Math.min(1, locationX / layout.width));
    const newValue = minimumValue + ratio * (maximumValue - minimumValue);
    // Snap to step
    const steppedValue = Math.round(newValue / step) * step;
    const clampedValue = Math.max(minimumValue, Math.min(maximumValue, steppedValue));
    onValueChange(clampedValue);
  };

  const progress = (value - minimumValue) / (maximumValue - minimumValue);

  return (
    <View style={[styles.sliderContainer, { opacity: disabled ? 0.45 : 1 }, style]} {...props}>
      <Pressable
        onPress={handlePress}
        disabled={disabled}
        style={styles.sliderTrackWrapper}
        hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
        {...a11yProps}
      >
        <View style={styles.sliderTrack}>
          <View
            style={[
              styles.sliderActiveTrack,
              { width: `${progress * 100}%`, backgroundColor: theme.accent },
            ]}
          />
        </View>
        <View
          style={[
            styles.sliderThumb,
            {
              left: `calc(${progress * 100}% - 9px)` as any,
              borderColor: theme.accent,
            },
          ]}
        />
      </Pressable>
      {screenReader && (
        <Text style={[styles.sliderValue, { color: theme.textMuted }]}>
          {Math.round(value)}%
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  buttonText: {
    fontFamily: 'Ubuntu_500Medium',
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  card: {
    borderRadius: 16,
  },
  switchTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  activityIndicator: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    // Animation handled by Animated API or CSS-in-JS in web
  },
  sliderContainer: {
    flexDirection: 'column',
    gap: 6,
  },
  sliderTrackWrapper: {
    height: 24,
    justifyContent: 'center',
  },
  sliderTrack: {
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  sliderActiveTrack: {
    height: '100%',
    borderRadius: 1.5,
  },
  sliderThumb: {
    position: 'absolute',
    top: '50%',
    width: 18,
    height: 18,
    marginTop: -9,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  sliderValue: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});