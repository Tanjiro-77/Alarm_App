import { useState, useEffect, useCallback, useMemo } from 'react';
import { AccessibilityInfo, Platform, PixelRatio, useWindowDimensions } from 'react-native';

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
  const { fontScale } = useWindowDimensions();
  const [scale, setScale] = useState(() => {
    try {
      return Math.max(0.85, Math.min(2, PixelRatio.getFontScale() || 1));
    } catch {
      return 1;
    }
  });

  useEffect(() => {
    const next = fontScale || (typeof PixelRatio.getFontScale === 'function' ? PixelRatio.getFontScale() : 1);
    setScale(Math.max(0.85, Math.min(2, next || 1)));
  }, [fontScale]);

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

export type RGB = { r: number; g: number; b: number; a: number };

const NAMED_COLORS: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  transparent: '#00000000',
};

/**
 * Parse a CSS colour string (#rgb, #rgba, #rrggbb, #rrggbbaa, rgb(), rgba())
 * into 0-255 RGB channels. Returns null for unsupported values.
 */
export function parseColor(color: string): RGB | null {
  if (typeof color !== 'string') return null;
  const input = color.trim().toLowerCase();
  if (!input) return null;
  const normalized = NAMED_COLORS[input] || input;

  if (normalized.startsWith('#')) {
    const hex = normalized.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      if ([r, g, b].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if ([r, g, b].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }
    return null;
  }

  const rgbMatch = normalized.match(
    /^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/
  );
  if (rgbMatch) {
    const r = Math.max(0, Math.min(255, Number(rgbMatch[1])));
    const g = Math.max(0, Math.min(255, Number(rgbMatch[2])));
    const b = Math.max(0, Math.min(255, Number(rgbMatch[3])));
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%')
        ? Math.max(0, Math.min(1, parseFloat(rgbMatch[4]) / 100))
        : Math.max(0, Math.min(1, parseFloat(rgbMatch[4])));
    }
    if ([r, g, b, a].some(Number.isNaN)) return null;
    return { r, g, b, a };
  }

  return null;
}

function compositeOver(fg: RGB, bg: RGB): RGB {
  if (fg.a >= 1) return fg;
  return {
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  };
}

export function relativeLuminance(color: RGB): number {
  const toLinear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(color.r);
  const g = toLinear(color.g);
  const b = toLinear(color.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * WCAG 2.1 contrast ratio between two colours (1 to 21).
 * Semi-transparent foreground colours are composited over the background.
 * Returns 0 when either colour cannot be parsed.
 */
export function getContrastRatio(color1: string, color2: string): number {
  const c1 = parseColor(color1);
  const c2 = parseColor(color2);
  if (!c1 || !c2) return 0;

  // Composite translucent colours over an opaque base so e.g. rgba text works.
  const background = c2.a >= 1 ? c2 : compositeOver(c2, { r: 0, g: 0, b: 0, a: 1 });
  const foreground = compositeOver(c1, background);

  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  const ratio = (lighter + 0.05) / (darker + 0.05);
  return Math.round(ratio * 100) / 100;
}

/** WCAG 2.1 AA check: 4.5:1 for normal text, 3:1 for large text / UI. */
export function meetsContrastAA(color1: string, color2: string, isLargeText = false): boolean {
  return getContrastRatio(color1, color2) >= (isLargeText ? 3 : 4.5);
}

/** WCAG 2.1 AAA check: 7:1 for normal text, 4.5:1 for large text. */
export function meetsContrastAAA(color1: string, color2: string, isLargeText = false): boolean {
  return getContrastRatio(color1, color2) >= (isLargeText ? 4.5 : 7);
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