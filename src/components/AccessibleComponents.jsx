import React from 'react';
import { View, Text, Pressable, Switch, Slider, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAlarmStore } from '../context/AlarmContext';
import { getAccessibilityProps, A11Y_CONFIGS, useScreenReader } from '../hooks/useAccessibility';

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
}) {
  const { theme, haptic } = useAlarmStore();
  const screenReader = useScreenReader();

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
    primary: { backgroundColor: theme.accent },
    secondary: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.cardBorder },
    ghost: { backgroundColor: 'transparent' },
    danger: { backgroundColor: theme.danger },
  };

  const textStyles = {
    primary: { color: '#FFFFFF' },
    secondary: { color: theme.text },
    ghost: { color: theme.accent },
    danger: { color: '#FFFFFF' },
  };

  const a11yProps = A11Y_CONFIGS.button(accessibilityLabel || (typeof children === 'string' ? children : ''), accessibilityHint, disabled);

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
        pressed && !disabled && !loading && { opacity: 0.85 },
      ]}
      hitSlop={12}
      {...a11yProps}
      {...props}
    >
      {loading ? (
        <>
          <AccessibleActivityIndicator size="small" color={variant === 'primary' || variant === 'danger' ? '#FFFFFF' : theme.accent} />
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
    </Pressable>
  );
}

/**
 * Accessible Activity Indicator
 */
function AccessibleActivityIndicator({ size, color }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants">
      <View
        style={{
          width: size === 'small' ? 16 : 20,
          height: size === 'small' ? 16 : 20,
        }}
      />
    </View>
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
        { backgroundColor: value ? theme.accent : theme.switchOff },
        style,
      ]}
      hitSlop={12}
      {...a11yProps}
      {...props}
    >
      <View
        style={[
          styles.switchThumb,
          { transform: [{ translateX: value ? 22 : 0 }] },
        ]}
      />
    </Pressable>
  );
}

/**
 * Accessible Slider Component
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
}) {
  const { theme } = useAlarmStore();
  const screenReader = useScreenReader();

  const a11yProps = A11Y_CONFIGS.slider(accessibilityLabel || '', value, minimumValue, maximumValue, disabled);

  const handleChange = (newValue: number) => {
    if (!disabled) onValueChange(newValue);
  };

  return (
    <View style={styles.sliderContainer}>
      <Slider
        value={value}
        onValueChange={handleChange}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        step={step}
        disabled={disabled}
        minimumTrackTintColor={theme.accent}
        maximumTrackTintColor={theme.cardBorder}
        thumbTintColor={theme.accent}
        style={style}
        {...a11yProps}
        {...props}
      />
      {screenReader && (
        <View style={styles.sliderValue}>
          <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
            {Math.round(value * 100)}%
          </Text>
        </View>
      )}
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
  style,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  ...props
}) {
  const a11yProps = getAccessibilityProps({
    label: accessibilityLabel,
    hint: accessibilityHint,
    role: accessibilityRole,
    state: {},
  });

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.card,
        style,
        pressed && { opacity: 0.9 },
      ]}
      hitSlop={12}
      {...a11yProps}
      {...props}
    >
      {children}
    </Pressable>
  );
}

/**
 * Accessible Header Component
 */
export function AccessibleHeader({
  children,
  level = 1,
  style,
  accessibilityLabel,
  ...props
}) {
  const a11yProps = A11Y_CONFIGS.header(accessibilityLabel || (typeof children === 'string' ? children : ''), level);

  return (
    <Text
      style={[
        styles.header,
        { fontSize: level === 1 ? 28 : level === 2 ? 22 : 18, fontWeight: '600' },
        style,
      ]}
      {...a11yProps}
      {...props}
    >
      {children}
    </Text>
  );
}

/**
 * Accessible Text Component
 */
export function AccessibleText({
  children,
  style,
  accessibilityLabel,
  numberOfLines,
  ...props
}) {
  return (
    <Text
      style={style}
      numberOfLines={numberOfLines}
      accessibilityLabel={accessibilityLabel}
      {...props}
    >
      {children}
    </Text>
  );
}

/**
 * Accessible Image Component
 */
export function AccessibleImage({
  source,
  style,
  accessibilityLabel,
  resizeMode,
  ...props
}) {
  const a11yProps = A11Y_CONFIGS.image(accessibilityLabel || '');

  return (
    <View {...a11yProps} style={style} {...props}>
      <View
        style={{
          ...style,
          backgroundColor: '#1E2434',
        }}
      />
    </View>
  );
}

/**
 * Accessible Tab Button
 */
export function AccessibleTab({
  children,
  selected = false,
  onPress,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  ...props
}) {
  const { theme } = useAlarmStore();

  const a11yProps = A11Y_CONFIGS.tab(accessibilityLabel || (typeof children === 'string' ? children : ''), selected, disabled);

  return (
    <Pressable
      onPress={() => {
        if (!disabled) onPress?.();
      }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.tab,
        { backgroundColor: selected ? theme.accentSoft : 'transparent' },
        style,
        pressed && !disabled && { opacity: 0.8 },
      ]}
      hitSlop={10}
      {...a11yProps}
      {...props}
    >
      <Text style={[
        styles.tabText,
        { color: selected ? theme.accent : theme.textSecondary },
      ]}>
        {children}
      </Text>
    </Pressable>
  );
}

/**
 * Accessible Progress Indicator
 */
export function AccessibleProgress({
  value,
  max = 100,
  accessibilityLabel,
  style,
  ...props
}) {
  const { theme } = useAlarmStore();

  const a11yProps = A11Y_CONFIGS.progress(accessibilityLabel || '', value, max);

  return (
    <View style={styles.progressContainer}>
      <View style={[
        styles.progressTrack,
        { backgroundColor: theme.cardBorder },
      ]}>
        <View
          style={[
            styles.progressFill,
            { backgroundColor: theme.accent, width: `${(value / max) * 100}%` },
          ]}
        />
      </View>
      <Text style={styles.progressLabel}>{accessibilityLabel}: {value}/{max}</Text>
    </View>
  );
}

/**
 * Accessible Modal
 */
export function AccessibleModal({
  visible,
  onClose,
  children,
  title,
  style,
  ...props
}) {
  const { theme } = useAlarmStore();
  const screenReader = useScreenReader();

  if (!visible) return null;

  return (
    <View
      style={styles.modalOverlay}
      accessibilityViewIsModal={true}
      importantForAccessibility={screenReader ? 'yes' : 'no-hide-descendants'}
    >
      <View
        style={[
          styles.modalContent,
          { backgroundColor: theme.bgSecondary },
          style,
        ]}
        {...props}
      >
        {title && (
          <View style={styles.modalHeader}>
            <AccessibleHeader>{title}</AccessibleHeader>
            <AccessibleButton
              variant="ghost"
              size="sm"
              onPress={onClose}
              accessibilityLabel="Close modal"
              accessibilityHint="Dismiss this modal"
            >
              <Ionicons name="close" size={22} color={theme.text} />
            </AccessibleButton>
          </View>
        )}
        {children}
      </View>
    </View>
  );
}

/**
 * Accessible Toast (uses Toast component internally)
 */
export function AccessibleToast({
  message,
  type = 'info',
  onClose,
  style,
}) {
  // This would integrate with the Toast component
  // For now, return null as placeholder
  return null;
}

/**
 * Live Region for announcements
 */
export function LiveRegion({
  message,
  priority = 'polite',
  style,
}) {
  if (!message) return null;

  return (
    <View
      style={[{ position: 'absolute', left: -10000, width: 1, height: 1 }, style]}
      accessibilityLiveRegion={priority}
      accessible={true}
    >
      {message}
    </View>
  );
}

/**
 * Skip Link for keyboard navigation
 */
export function SkipLink({ targetId, children = 'Skip to main content' }) {
  return (
    <Pressable
      onPress={() => {
        // Focus management would go here
      }}
      style={styles.skipLink}
      accessibilityLabel={children}
    >
      <Text style={styles.skipLinkText}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  switchTrack: {
    width: 52,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  sliderContainer: { gap: 8 },
  sliderValue: { alignSelf: 'flex-end' },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: '#151924',
    padding: 16,
  },
  header: {
    fontFamily: 'Ubuntu_500Medium',
    color: '#F8FAFC',
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  progressContainer: { gap: 8 },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: '#94A3B8',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  skipLink: {
    position: 'absolute',
    top: -100,
    left: 20,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#FF3B5C',
    zIndex: 9999,
  },
  skipLinkText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
});