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

const TICK_POSITIONS = [0, 0.25, 0.5, 0.75, 1];
const THUMB_WIDTH = 14;

/**
 * Accessible Button Component — tactile hardware key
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
  const onAccent = theme.textOnAccent || '#FFFFFF';

  const baseStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    borderRadius: size === 'sm' ? 8 : size === 'lg' ? 12 : 10,
    paddingVertical: size === 'sm' ? 8 : size === 'lg' ? 14 : 11,
    paddingHorizontal: size === 'sm' ? 14 : size === 'lg' ? 22 : 18,
    ...(fullWidth && { width: '100%' as const }),
  };

  const variantStyles = {
    primary: { backgroundColor: theme.accent },
    secondary: {
      backgroundColor: theme.surfaceSunken || theme.card,
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    ghost: { backgroundColor: 'transparent' },
    danger: { backgroundColor: theme.danger },
  };

  const textStyles = {
    primary: { color: onAccent },
    secondary: { color: theme.text },
    ghost: { color: theme.accent },
    danger: { color: '#FFFFFF' },
  };

  const textSize = size === 'sm' ? 12 : size === 'lg' ? 14 : 13;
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
        pressed && !isDisabled && { opacity: 0.84, transform: [{ scale: 0.97 }] },
      ]}
      hitSlop={12}
      {...a11yProps}
      {...props}
    >
      {loading ? (
        <>
          <AccessibleActivityIndicator
            size="small"
            color={
              variant === 'primary'
                ? onAccent
                : variant === 'danger'
                ? '#FFFFFF'
                : theme.accent
            }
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
 * Accessible Card Component — matte hardware panel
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
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    elevated: {
      backgroundColor: theme.cardElevated || theme.card,
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
    outlined: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: theme.cardBorder,
    },
  };

  const paddingStyles = {
    sm: 12,
    md: 16,
    lg: 20,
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
      style={({ pressed }) => [
        ...cardBase,
        pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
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
 * Accessible Switch Component — rectangular-pill rocker toggle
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
      duration: 150,
      useNativeDriver: true,
    }).start();
  }, [value, thumbAnim]);

  const translateX = thumbAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 22],
  });

  const a11yProps = A11Y_CONFIGS.switch(accessibilityLabel || '', value, disabled);
  const thumbBg = value ? theme.textOnAccent || '#FFFFFF' : theme.isDark === false ? '#FFFFFF' : theme.textSecondary;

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
          borderColor: value ? theme.accent : theme.cardBorder,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
      hitSlop={12}
      {...a11yProps}
      {...props}
    >
      <Animated.View
        style={[
          styles.switchThumb,
          {
            backgroundColor: thumbBg,
            transform: [{ translateX }],
          },
        ]}
      />
    </Pressable>
  );
}

/**
 * Accessible Slider Component — precision flat rail with rectangular-pill thumb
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
    Math.min(Math.max(0, trackWidth - THUMB_WIDTH), progress * trackWidth - THUMB_WIDTH / 2)
  );
  const activeTrackWidth = Math.max(0, progress * trackWidth);
  const isLight = theme.isDark === false;
  const railBg = theme.switchOff || theme.surfaceSunken || theme.cardBorder;
  const thumbBg = isLight ? '#FFFFFF' : theme.text || '#FAFAF9';
  const tickColor = isLight ? 'rgba(60, 60, 67, 0.16)' : 'rgba(255,255,255,0.14)';

  return (
    <View style={[styles.sliderContainer, { opacity: disabled ? 0.45 : 1 }, style]} {...props}>
      <View style={styles.sliderRow}>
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
          {/* Precision calibration ticks */}
          <View pointerEvents="none" style={styles.tickRow}>
            {TICK_POSITIONS.map((pos) => (
              <View
                key={pos}
                style={[
                  styles.tickMark,
                  {
                    backgroundColor: tickColor,
                    height: pos === 0 || pos === 0.5 || pos === 1 ? 12 : 8,
                  },
                ]}
              />
            ))}
          </View>

          {/* Flat recessed hardware rail */}
          <View
            pointerEvents="none"
            style={[
              styles.sliderTrack,
              {
                width: trackWidth || '100%',
                backgroundColor: railBg,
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

          {/* Precision rectangular-pill thumb with center grip notch */}
          <View
            pointerEvents="none"
            style={[
              styles.sliderThumb,
              {
                left: thumbLeft,
                backgroundColor: thumbBg,
                borderColor: theme.accent,
              },
            ]}
          >
            <View style={[styles.thumbGrip, { backgroundColor: theme.accent }]} />
          </View>
        </View>

        {(screenReader || showValue) && (
          <View
            style={[
              styles.valueBadge,
              {
                backgroundColor: theme.surfaceSunken || theme.card,
                borderColor: theme.cardBorder,
              },
            ]}
          >
            <Text style={[styles.sliderValue, { color: theme.accent }]}>{displayText}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  buttonText: {
    fontFamily: 'Ubuntu_700Bold',
    letterSpacing: 0.45,
  },
  card: {
    borderRadius: 24,
  },
  switchTrack: {
    width: 48,
    height: 26,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  switchThumb: {
    width: 18,
    height: 18,
    borderRadius: 14,
  },
  activityIndicator: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderContainer: {
    flexDirection: 'column',
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sliderTrackWrapper: {
    flex: 1,
    height: 48,
    justifyContent: 'center',
    position: 'relative',
  },
  tickRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tickMark: {
    width: 1,
  },
  sliderTrack: {
    height: 6,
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
    width: THUMB_WIDTH,
    height: 24,
    marginTop: -12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbGrip: {
    width: 2,
    height: 10,
    borderRadius: 1,
  },
  valueBadge: {
    minWidth: 52,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
});
