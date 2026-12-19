import { useState, useEffect, useCallback } from 'react';
import { AccessibilityInfo, Platform, ScaledSize } from 'react-native';

// Screen reader status
export function useScreenReader(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setEnabled);
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setEnabled);
    return () => subscription?.remove?.();
  }, []);

  return enabled;
}

// Reduce motion preference
export function useReduceMotion(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setEnabled);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setEnabled);
    return () => subscription?.remove?.();
  }, []);

  return enabled;
}

// High contrast preference (iOS)
export function useHighContrast(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') {
      // Use the correct API for high contrast
      (AccessibilityInfo as any).isHighContrastEnabled?.().then(setEnabled);
      const subscription = (AccessibilityInfo as any).addEventListener?.('highContrastChanged', setEnabled);
      return () => subscription?.remove?.();
    }
  }, []);

  return enabled;
}

// Bold text preference (iOS)
export function useBoldText(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.isBoldTextEnabled().then(setEnabled);
      const subscription = AccessibilityInfo.addEventListener('boldTextChanged', setEnabled);
      return () => subscription?.remove?.();
    }
  }, []);

  return enabled;
}

// Dynamic Type / font scale
export function useFontScale(): number {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    // On iOS, we can get the preferred content size category
    // On Android, we approximate from font scale
    const updateScale = async () => {
      if (Platform.OS === 'ios') {
        // iOS returns values like 'UICTContentSizeCategoryL', 'UICTContentSizeCategoryXL', etc.
        // We'll use a simpler approach: listen to font scale changes
      }
      // For now, use a reasonable default
      setScale(1);
    };
    updateScale();
  }, []);

  return scale;
}

/**
 * Announce message to screen reader
 */
export function announceForAccessibility(message: string): void {
  AccessibilityInfo.announceForAccessibility(message);
}

/**
 * Set accessibility focus to a component
 */
export function setAccessibilityFocus(reactTag: number): void {
  AccessibilityInfo.setAccessibilityFocus(reactTag);
}

/**
 * Hook for managing accessibility announcements
 */
export function useAnnouncer() {
  const screenReader = useScreenReader();

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (screenReader) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [screenReader]);

  return { announce, screenReader };
}

/**
 * Accessibility props generator for common components
 */
export function getAccessibilityProps(config: {
  label?: string;
  hint?: string;
  role?: 'button' | 'link' | 'header' | 'switch' | 'slider' | 'tab' | 'text' | 'image' | 'adjustable';
  state?: {
    disabled?: boolean;
    selected?: boolean;
    checked?: boolean | 'mixed';
    busy?: boolean;
    expanded?: boolean;
  };
  liveRegion?: 'none' | 'polite' | 'assertive';
  value?: {
    min?: number;
    max?: number;
    now?: number;
    text?: string;
  };
  actionNames?: string[];
  onAction?: (action: string) => void;
}) {
  const {
    label,
    hint,
    role = 'button',
    state = {},
    liveRegion = 'none',
    value,
    actionNames,
    onAction,
  } = config;

  const props: Record<string, any> = {
    accessible: true,
    accessibilityRole: role,
    accessibilityLiveRegion: liveRegion,
  };

  if (label) props.accessibilityLabel = label;
  if (hint) props.accessibilityHint = hint;

  // State
  if (state.disabled !== undefined) props.accessibilityState = { ...props.accessibilityState, disabled: state.disabled };
  if (state.selected !== undefined) props.accessibilityState = { ...props.accessibilityState, selected: state.selected };
  if (state.checked !== undefined) props.accessibilityState = { ...props.accessibilityState, checked: state.checked };
  if (state.busy !== undefined) props.accessibilityState = { ...props.accessibilityState, busy: state.busy };
  if (state.expanded !== undefined) props.accessibilityState = { ...props.accessibilityState, expanded: state.expanded };

  // Value (for sliders, progress bars)
  if (value) props.accessibilityValue = value;

  // Actions (for custom actions rotor)
  if (actionNames && actionNames.length > 0) {
    props.accessibilityActions = actionNames.map((name) => ({ name, label: name }));
    props.onAccessibilityAction = ({ nativeEvent }: { nativeEvent: { actionName: string } }) => {
      onAction?.(nativeEvent.actionName);
    };
  }

  return props;
}

/**
 * Common accessibility configurations
 */
export const A11Y_CONFIGS = {
  // Buttons
  button: (label: string, hint?: string, disabled?: boolean) => getAccessibilityProps({
    label,
    hint,
    role: 'button',
    state: { disabled },
  }),

  // Toggle switches
  switch: (label: string, checked: boolean, disabled?: boolean) => getAccessibilityProps({
    label,
    role: 'switch',
    state: { checked, disabled },
  }),

  // Sliders (volume, brightness)
  slider: (label: string, value: number, min = 0, max = 1, disabled?: boolean) => getAccessibilityProps({
    label,
    role: 'adjustable',
    state: { disabled },
    value: { min, max, now: value },
    actionNames: ['increment', 'decrement'],
    onAction: (action) => {
      // Handled by component
    },
  }),

  // Headers
  header: (label: string, level = 1) => getAccessibilityProps({
    label,
    role: 'header',
    state: {},
  }),

  // Tabs
  tab: (label: string, selected: boolean, disabled?: boolean) => getAccessibilityProps({
    label,
    role: 'tab',
    state: { selected, disabled },
  }),

  // Images
  image: (label: string) => getAccessibilityProps({
    label,
    role: 'image',
  }),

  // Live regions for announcements
  liveRegion: (message: string, priority: 'polite' | 'assertive' = 'polite') => ({
    accessibilityLiveRegion: priority,
    children: message,
  }),

  // Progress indicators
  progress: (label: string, value: number, max = 100) => getAccessibilityProps({
    label,
    role: 'adjustable',
    value: { min: 0, max, now: value },
  }),
};

/**
 * Dynamic Type support - scales font sizes based on user preference
 */
export function useDynamicType(baseSize: number, options?: {
  maxScale?: number;
  minScale?: number;
}): number {
  // On iOS, we'd use PreferredContentSizeCategory
  // On Android, we'd use getFontScale from react-native-device-info or similar
  // For now, return base size with reasonable bounds
  const fontScale = useFontScale();
  const maxScale = options?.maxScale || 1.5;
  const minScale = options?.minScale || 0.85;
  const clampedScale = Math.min(Math.max(fontScale, minScale), maxScale);
  return Math.round(baseSize * clampedScale);
}

/**
 * Touch target size checker (development only)
 */
export function checkTouchTarget(width: number, height: number, minSize = 48): boolean {
  if (__DEV__) {
    if (width < minSize || height < minSize) {
      console.warn(`Touch target too small: ${width}x${height} (min ${minSize}x${minSize})`);
      return false;
    }
  }
  return true;
}

/**
 * Contrast ratio calculator (for development testing)
 */
export function getContrastRatio(color1: string, color2: string): number {
  // Simplified - would need proper color parsing
  // Returns ratio for WCAG compliance checking
  return 4.5; // Placeholder
}

/**
 * Accessibility testing utilities (development)
 */
export function auditAccessibility(componentName: string, props: Record<string, any>): string[] {
  const issues: string[] = [];
  
  if (!props.accessible && !props.accessibilityLabel && props.onPress) {
    issues.push(`${componentName}: Interactive element missing accessibilityLabel`);
  }
  
  if (props.accessibilityRole === 'button' && !props.accessibilityLabel) {
    issues.push(`${componentName}: Button missing accessibilityLabel`);
  }
  
  if (props.accessibilityRole === 'image' && !props.accessibilityLabel) {
    issues.push(`${componentName}: Image missing accessibilityLabel`);
  }
  
  if (props.accessibilityRole === 'switch' && props.accessibilityState?.checked === undefined) {
    issues.push(`${componentName}: Switch missing checked state`);
  }
  
  return issues;
}