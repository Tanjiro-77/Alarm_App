import { useState, useEffect, useMemo } from 'react';
import { Dimensions, ScaledSize, Platform } from 'react-native';

// Breakpoints (in dp)
export const BREAKPOINTS = {
  smallPhone: 0,
  phone: 380,
  largePhone: 600,
  tablet: 840,
  desktop: 1200,
};

export type BreakpointKey = keyof typeof BREAKPOINTS;
export type Breakpoint = 'phone' | 'largePhone' | 'tablet' | 'desktop';

/**
 * Clamp helper
 */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Hook to get current breakpoint based on window width
 */
export function useBreakpoint(): Breakpoint {
  const [breakpoint, setBreakpoint] = useState<Breakpoint>('phone');

  useEffect(() => {
    const updateBreakpoint = (dim: { window?: ScaledSize; width?: number; height?: number }) => {
      const width = dim?.window?.width ?? dim?.width ?? 0;
      let newBreakpoint: Breakpoint = 'phone';

      if (width >= BREAKPOINTS.desktop) {
        newBreakpoint = 'desktop';
      } else if (width >= BREAKPOINTS.tablet) {
        newBreakpoint = 'tablet';
      } else if (width >= BREAKPOINTS.largePhone) {
        newBreakpoint = 'largePhone';
      }

      setBreakpoint(newBreakpoint);
    };

    const initialWindow = Dimensions.get('window');
    if (initialWindow) {
      updateBreakpoint(initialWindow);
    }

    const subscription = Dimensions.addEventListener('change', updateBreakpoint);
    return () => subscription?.remove?.();
  }, []);

  return breakpoint;
}

/**
 * Hook to get window dimensions
 */
export function useWindowDimensions() {
  const initialDimensions = Dimensions.get('window') ?? { width: 390, height: 844, scale: 1, fontScale: 1 };
  const [dimensions, setDimensions] = useState<ScaledSize>(initialDimensions);

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', (dim: { window?: ScaledSize }) => {
      if (dim?.window) {
        setDimensions(dim.window);
      }
    });
    return () => subscription?.remove?.();
  }, []);

  return dimensions;
}

/**
 * Hook to detect small phones (< 385dp wide or < 700dp tall, e.g., iPhone SE, budget Androids)
 */
export function useIsSmallPhone(): boolean {
  const { width, height } = useWindowDimensions();
  if (!width || !height) return false;
  return width < 385 || height < 700;
}

/**
 * Hook to get orientation
 */
export function useOrientation(): 'portrait' | 'landscape' {
  const { width, height } = useWindowDimensions();
  return width > height ? 'landscape' : 'portrait';
}

/**
 * Hook to check if device is tablet
 */
export function useIsTablet(): boolean {
  const breakpoint = useBreakpoint();
  return breakpoint === 'tablet' || breakpoint === 'desktop';
}

/**
 * Hook to check if device is large phone
 */
export function useIsLargePhone(): boolean {
  const breakpoint = useBreakpoint();
  return breakpoint === 'largePhone';
}

/**
 * Hook to check if in landscape
 */
export function useIsLandscape(): boolean {
  return useOrientation() === 'landscape';
}

/**
 * Responsive value hook - returns different values based on breakpoint
 */
export function useResponsiveValue<T>(values: {
  phone?: T;
  largePhone?: T;
  tablet?: T;
  desktop?: T;
  default?: T;
}): T {
  const breakpoint = useBreakpoint();

  if (values[breakpoint] !== undefined) return values[breakpoint];
  if (breakpoint === 'desktop' && values.tablet !== undefined) return values.tablet;
  if (breakpoint === 'tablet' && values.largePhone !== undefined) return values.largePhone;
  if (breakpoint === 'largePhone' && values.phone !== undefined) return values.phone;
  if (values.default !== undefined) return values.default;
  if (values.phone !== undefined) return values.phone;
  if (values.largePhone !== undefined) return values.largePhone;
  if (values.tablet !== undefined) return values.tablet;
  if (values.desktop !== undefined) return values.desktop;

  throw new Error('No responsive value provided');
}

/**
 * Responsive spacing hook
 */
export function useResponsiveSpacing() {
  const breakpoint = useBreakpoint();
  const isSmall = useIsSmallPhone();

  if (isSmall && breakpoint === 'phone') {
    return { xs: 3, sm: 6, md: 10, lg: 12, xl: 18, xxl: 24, xxxl: 36 };
  }

  const spacing = {
    phone: { xs: 4, sm: 8, md: 12, lg: 16, xl: 22, xxl: 28, xxxl: 42 },
    largePhone: { xs: 4, sm: 10, md: 14, lg: 20, xl: 26, xxl: 34, xxxl: 48 },
    tablet: { xs: 6, sm: 12, md: 18, lg: 24, xl: 32, xxl: 40, xxxl: 56 },
    desktop: { xs: 8, sm: 16, md: 24, lg: 32, xl: 40, xxl: 48, xxxl: 64 },
  };

  return spacing[breakpoint];
}

/**
 * Responsive font size hook
 */
export function useResponsiveFontSize() {
  const breakpoint = useBreakpoint();
  const isSmall = useIsSmallPhone();

  if (isSmall && breakpoint === 'phone') {
    return { xs: 9.5, sm: 11, md: 12.5, lg: 14.5, xl: 16, xxl: 20, xxxl: 24, display: 30 };
  }

  const fontSizes = {
    phone: { xs: 10, sm: 12, md: 13.5, lg: 15.5, xl: 17.5, xxl: 21, xxxl: 26, display: 34 },
    largePhone: { xs: 11, sm: 13, md: 15, lg: 17, xl: 20, xxl: 24, xxxl: 30, display: 40 },
    tablet: { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, xxl: 26, xxxl: 32, display: 48 },
    desktop: { xs: 13, sm: 15, md: 17, lg: 20, xl: 24, xxl: 28, xxxl: 36, display: 56 },
  };

  return fontSizes[breakpoint];
}

/**
 * Unified compact UI sizing tokens so small phones (320-385dp wide / <700dp tall)
 * feel crisp, balanced, and properly proportioned instead of oversized.
 */
export function useCompactMetrics() {
  const { width, height } = useWindowDimensions();
  const w = width || 390;
  const h = height || 844;

  return useMemo(() => {
    const isSmall = w < 385 || h < 700;
    const isTiny = w < 350 || h < 640;
    const isTablet = w >= BREAKPOINTS.tablet;
    const widthScale = clamp(w / 390, 0.80, 1.08);
    const heightScale = clamp(h / 812, 0.78, 1.06);
    const scaleFactor = Math.min(widthScale, heightScale);

    const s = (val: number) => Math.round(val * widthScale);
    const fs = (val: number) => Math.round(val * clamp(widthScale, 0.84, 1.05) * 10) / 10;

    return {
      width: w,
      height: h,
      isSmall,
      isTiny,
      isTablet,
      scaleFactor,
      s,
      fs,
      // Layout spacing
      pad: isTiny ? 11 : isSmall ? 13 : isTablet ? 24 : 16,
      gap: isTiny ? 9 : isSmall ? 11 : 14,
      cardPad: isTiny ? 12 : isSmall ? 13 : 16,
      cardRadius: isTiny ? 16 : isSmall ? 18 : 20,
      // Header & typography
      pageTitle: isTiny ? 22 : isSmall ? 24 : isTablet ? 30 : 27,
      sectionTitle: isTiny ? 10 : isSmall ? 10 : 10.5,
      heroClock: isTiny ? 40 : isSmall ? 46 : isTablet ? 60 : 52,
      heroClockLine: isTiny ? 44 : isSmall ? 50 : isTablet ? 66 : 58,
      heroPeriod: isTiny ? 13 : isSmall ? 14 : 16,
      alarmTime: isTiny ? 30 : isSmall ? 34 : 39,
      alarmPeriod: isTiny ? 11.5 : isSmall ? 12 : 13.5,
      // Rings & dials (never eat the entire viewport on small phones)
      ringSize: isTiny ? 180 : isSmall ? 196 : isTablet ? 244 : 226,
      ringStroke: isSmall ? 7.5 : 8.5,
      ringDigits: isTiny ? 32 : isSmall ? 36 : 42,
      dialSize: isTiny ? 168 : isSmall ? 184 : isTablet ? 224 : 206,
      stopwatchDigits: isTiny ? 32 : isSmall ? 36 : 42,
      // Controls & chrome
      iconBtn: isTiny ? 32 : isSmall ? 34 : 36,
      dockHeight: isSmall ? 54 : 58,
      dockHorizontal: isTiny ? 8 : isSmall ? 10 : 14,
      dockRadius: isSmall ? 20 : 22,
      fabSize: isTiny ? 48 : isSmall ? 50 : 54,
      fabRadius: isSmall ? 16 : 18,
      wheelItemHeight: isTiny ? 40 : isSmall ? 44 : 48,
      wheelWidth: isTiny ? 72 : isSmall ? 80 : 88,
      wheelPeriodWidth: isTiny ? 56 : isSmall ? 62 : 68,
      wheelFontSize: isTiny ? 28 : isSmall ? 32 : 36,
      // Ringing & challenges
      ringingClock: isTiny ? 52 : isSmall ? 60 : 72,
      ringingCompactClock: isTiny ? 34 : isSmall ? 38 : 44,
      keypadHeight: isTiny ? 44 : isSmall ? 48 : 54,
      // Score / big stats
      scoreSize: isTiny ? 34 : isSmall ? 38 : 44,
      statValue: isTiny ? 20 : isSmall ? 22 : 25,
      weatherTemp: isTiny ? 32 : isSmall ? 36 : 42,
      posterHeight: isTiny ? 290 : isSmall ? 326 : 386,
      nightstandClock: isTiny ? 56 : isSmall ? 64 : 80,
    };
  }, [w, h]);
}

/**
 * Responsive layout helpers
 */
export function useResponsiveLayout() {
  const breakpoint = useBreakpoint();
  const orientation = useOrientation();
  const isTablet = useIsTablet();
  const isLandscape = useIsLandscape();
  const isSmallPhone = useIsSmallPhone();

  return {
    breakpoint,
    orientation,
    isTablet,
    isLandscape,
    isSmallPhone,
    isPhone: !isTablet,
    columns: {
      phone: 1,
      largePhone: orientation === 'landscape' ? 2 : 1,
      tablet: orientation === 'landscape' ? 3 : 2,
      desktop: orientation === 'landscape' ? 4 : 3,
    }[breakpoint],
    useSidebar: isTablet && !isLandscape,
    useSplitView: isTablet && isLandscape,
    maxContentWidth: {
      phone: '100%',
      largePhone: '100%',
      tablet: 720,
      desktop: 960,
    }[breakpoint],
    contentPadding: isSmallPhone && breakpoint === 'phone'
      ? 12
      : {
          phone: 16,
          largePhone: 20,
          tablet: 24,
          desktop: 32,
        }[breakpoint],
  };
}

/**
 * Platform-specific utilities
 */
export const isIOS = Platform.OS === 'ios';
export const isAndroid = Platform.OS === 'android';
export const isWeb = Platform.OS === 'web';
export const isNative = !isWeb;

/**
 * Get responsive style object (use inside component with useResponsiveStyle hook instead)
 */
export function getResponsiveStyle<T extends Record<string, any>>(
  baseStyle: T,
  responsiveOverrides: Partial<Record<Breakpoint, Partial<T>>>,
  breakpoint: Breakpoint
): T {
  const overrides = responsiveOverrides[breakpoint] || {};
  return { ...baseStyle, ...overrides };
}

/**
 * Hook for responsive styles
 */
export function useResponsiveStyle<T extends Record<string, any>>(
  baseStyle: T,
  responsiveOverrides: Partial<Record<Breakpoint, Partial<T>>>
): T {
  const breakpoint = useBreakpoint();
  const overrides = responsiveOverrides[breakpoint] || {};
  return { ...baseStyle, ...overrides };
}
