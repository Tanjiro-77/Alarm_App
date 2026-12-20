import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAlarmStore } from '../context/AlarmContext';
import { A11Y_CONFIGS, useScreenReader } from '../hooks/useAccessibility';

/**
 * Accessible Button Component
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
  const isDisabled = disabled || loading;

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

  const textSize = size === 'sm' ? 13 : size === 'lg' ? 15 : 14;
  const isPrimitiveLabel = typeof children === 'string' || typeof children === 'number';

  const a11yProps = A11Y_CONFIGS.button(
    accessibilityLabel || (typeof children === 'string' ? children : ''),
    accessibilityHint,
    isDisabled
  );

  const renderLabel = () =>
    isPrimitiveLabel ? (
      <Text style={[styles.buttonText, { fontSize: textSize }, textStyles[variant]]}>
        {children}
      </Text>
    ) : (
      children
    );

  return (
    <Pressable
      onPress={() => {
        if (!isDisabled) {
          haptic('light');
          onPress?.();
        }
      }}
      onLongPress={isDisabled ? undefined : onLongPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        baseStyle,
        variantStyles[variant],
        style,
        isDisabled && { opacity: 0.45 },
        pressed && !isDisabled && { opacity: 0.72 },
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
          {renderLabel()}
        </>
      ) : (
        <>
          {leftIcon && <View>{leftIcon}</View>}
          {renderLabel()}
          {rightIcon && <View>{rightIcon}</View>}
        </>
      )}
    </Pressable>
  );
}

/**
 * Accessible Activity Indicator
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
    <View
      style={styles.activityIndicator}
      accessibilityRole="progressbar"
      accessibilityLiveRegion="polite"
      accessibilityLabel="Loading"
    >
      <ActivityIndicator size={size} color={color || theme.accent} />
    </View>
  );
}

/**
 * Accessible Card Component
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
      backgroundColor: theme.cardElevated || theme.card,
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

  const isInteractive = Boolean(onPress || onLongPress);
  const cardBase = [
    styles.card,
    variantStyles[variant],
    { padding: paddingStyles[padding] },
    style,
  ];

  if (!isInteractive) {
    return (
      <View
        style={cardBase}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        {...props}
      >
        {children}
      </View>
    );
  }

  const a11yProps = A11Y_CONFIGS.button(accessibilityLabel || 'Card', accessibilityHint);

  return (
    <Pressable
      onPress={() => {
        if (onPress) {
          haptic('light');
          onPress();
        }
      }}
      onLongPress={onLongPress}
      style={({ pressed }) => [...cardBase, pressed && { opacity: 0.75 }]}
      hitSlop={8}
      {...a11yProps}
      {...props}
    >
      {children}
    </Pressable>
  );
}

/**
 * Accessible Switch Component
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
  const { theme, haptic } = useAlarmStore();
  const thumbAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(thumbAnim, {
      toValue: value ? 1 : 0,
      duration: 160,
      useNativeDriver: true,
    }).start();
  }, [value, thumbAnim]);

  const translateX = thumbAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 20],
  });

  const a11yProps = A11Y_CONFIGS.switch(accessibilityLabel || '', value, disabled);

  return (
    <Pressable
      onPress={() => {
        if (!disabled) {
          haptic('light');
          onValueChange(!value);
        }
      }}
      disabled={disabled}
      style={[
        styles.switchTrack,
        {
          backgroundColor: value ? theme.accent : theme.switchOff || theme.cardBorder,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
      hitSlop={12}
      {...a11yProps}
      {...props}
    >
      <Animated.View style={[styles.switchThumb, { transform: [{ translateX }] }]} />
    </Pressable>
  );
}

/**
 * Accessible Slider Component
 * - Drag or tap anywhere on the track (PanResponder)
 * - 48dp touch target height
 * - accessibilityRole="adjustable" with increment/decrement actions
 */
export function AccessibleSlider({
  value,
  onValueChange,
  onSlidingComplete,
  minimumValue = 0,
  maximumValue = 1,
  step = 0.01,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  formatValue,
  showValue,
  style,
  ...props
}: {
  value: number;
  onValueChange: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  formatValue?: (value: number) => string;
  showValue?: boolean;
  style?: any;
  [key: string]: any;
}) {
  const { theme } = useAlarmStore();
  const screenReader = useScreenReader();
  const [trackWidth, setTrackWidth] = useState(0);
  const trackWidthRef = useRef(0);
  const propsRef = useRef({
    value,
    onValueChange,
    onSlidingComplete,
    minimumValue,
    maximumValue,
    step,
    disabled,
  });
  propsRef.current = {
    value,
    onValueChange,
    onSlidingComplete,
    minimumValue,
    maximumValue,
    step,
    disabled,
  };

  const safeStep = step > 0 ? step : 0.01;
  const range = Math.max(0, maximumValue - minimumValue);
  const clampedValue = Math.max(minimumValue, Math.min(maximumValue, value));
  const progress = range > 0 ? (clampedValue - minimumValue) / range : 0;

  const decimals = useMemo(() => {
    if (String(safeStep).includes('e-')) {
      return Math.min(6, Number(String(safeStep).split('e-')[1]) || 0);
    }
    const frac = String(safeStep).split('.')[1];
    return frac ? frac.length : 0;
  }, [safeStep]);

  const snapValue = useCallback(
    (raw: number) => {
      const { minimumValue: min, maximumValue: max, step: st } = propsRef.current;
      const safe = st > 0 ? st : 0.01;
      const valueRange = Math.max(0, max - min);
      const ratio = valueRange > 0 ? Math.max(0, Math.min(1, (raw - min) / valueRange)) : 0;
      const steps = Math.round(ratio * (valueRange / safe));
      const snapped = min + steps * safe;
      const bounded = Math.max(min, Math.min(max, snapped));
      return Number(bounded.toFixed(decimals));
    },
    [decimals]
  );

  const emitValue = useCallback((nextValue: number, complete = false) => {
    const {
      onValueChange: change,
      onSlidingComplete: completeCb,
      disabled: isDisabled,
    } = propsRef.current;
    if (isDisabled) return;
    change?.(nextValue);
    if (complete) completeCb?.(nextValue);
  }, []);

  const updateFromLocation = useCallback(
    (locationX: number, complete = false) => {
      const { minimumValue: min, maximumValue: max } = propsRef.current;
      const width = trackWidthRef.current || 1;
      const ratio = Math.max(0, Math.min(1, locationX / width));
      emitValue(snapValue(min + ratio * (max - min)), complete);
    },
    [emitValue, snapValue]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !propsRef.current.disabled,
        onMoveShouldSetPanResponder: () => !propsRef.current.disabled,
        onPanResponderGrant: (event) => {
          updateFromLocation(event.nativeEvent.locationX);
        },
        onPanResponderMove: (event) => {
          updateFromLocation(event.nativeEvent.locationX);
        },
        onPanResponderRelease: (event) => {
          updateFromLocation(event.nativeEvent.locationX, true);
        },
        onPanResponderTerminate: () => {
          propsRef.current.onSlidingComplete?.(propsRef.current.value);
        },
      }),
    [updateFromLocation]
  );

  const adjustByStep = useCallback(
    (direction: 'increment' | 'decrement') => {
      const current = snapValue(propsRef.current.value);
      const next = snapValue(current + (direction === 'increment' ? safeStep : -safeStep));
      emitValue(next, true);
    },
    [emitValue, safeStep, snapValue]
  );

  const displayText = formatValue
    ? formatValue(clampedValue)
    : `${Math.round(progress * 100)}%`;

  const thumbLeft = Math.max(
    0,
    Math.min(Math.max(0, trackWidth - 20), progress * trackWidth - 10)
  );
  const activeTrackWidth = Math.max(0, progress * trackWidth);

  return (
    <View style={[styles.sliderContainer, { opacity: disabled ? 0.45 : 1 }, style]} {...props}>
      <View
        onLayout={(event) => {
          const width = event.nativeEvent.layout.width;
          trackWidthRef.current = width;
          setTrackWidth(width);
        }}
        style={styles.sliderTrackWrapper}
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel || ''}
        accessibilityHint={accessibilityHint || `Adjust between ${minimumValue} and ${maximumValue}`}
        accessibilityState={{ disabled }}
        accessibilityValue={{
          min: minimumValue,
          max: maximumValue,
          now: clampedValue,
          text: displayText,
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => {
          if (disabled) return;
          if (event.nativeEvent.actionName === 'increment') adjustByStep('increment');
          if (event.nativeEvent.actionName === 'decrement') adjustByStep('decrement');
        }}
        testID={props.testID ? `${props.testID}-track` : undefined}
        {...panResponder.panHandlers}
      >
        <View
          pointerEvents="none"
          style={[
            styles.sliderTrack,
            {
              width: trackWidth || '100%',
              backgroundColor: theme.switchOff || theme.cardBorder,
            },
          ]}
        >
          <View
            style={[
              styles.sliderActiveTrack,
              { width: activeTrackWidth, backgroundColor: theme.accent },
            ]}
          />
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.sliderThumb,
            {
              left: thumbLeft,
              borderColor: theme.accent,
            },
          ]}
        />
      </View>
      {(screenReader || showValue) && (
        <Text style={[styles.sliderValue, { color: theme.textMuted }]}>{displayText}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  buttonText: {
    fontFamily: 'Ubuntu_500Medium',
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
  sliderContainer: {
    flexDirection: 'column',
    gap: 6,
  },
  sliderTrackWrapper: {
    height: 48,
    justifyContent: 'center',
  },
  sliderTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  sliderActiveTrack: {
    height: '100%',
    borderRadius: 2,
  },
  sliderThumb: {
    position: 'absolute',
    top: '50%',
    width: 20,
    height: 20,
    marginTop: -10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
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