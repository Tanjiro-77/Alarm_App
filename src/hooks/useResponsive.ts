import { useState, useEffect, useMemo } from 'react';
import { Dimensions, ScaledSize, Platform } from 'react-native';

export const BREAKPOINTS = {
  phone: 0,
  largePhone: 600,
  tablet: 840,
  desktop: 1200,
};

export type BreakpointKey = keyof typeof BREAKPOINTS;
export type Breakpoint = 'phone' | 'largePhone' | 'tablet' | 'desktop';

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
    if (initialWindow) updateBreakpoint(initialWindow);

    const subscription = Dimensions.addEventListener('change', updateBreakpoint);
    return () => subscription?.remove?.();
  }, []);

  return breakpoint;
}

export function useWindowDimensions() {
  const initialDimensions = Dimensions.get('window') ?? { width: 390, height: 844, scale: 1, fontScale: 1 };
  const [dimensions, setDimensions] = useState<ScaledSize>(initialDimensions);

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', (dim: { window?: ScaledSize }) => {
      if (dim?.window) setDimensions(dim.window);
    });
    return () => subscription?.remove?.();
  }, []);

  return dimensions;
}

export function useIsSmallPhone(): boolean {
  const { width, height } = useWindowDimensions();
  if (!width || !height) return false;
  return width < 385 || height < 700;
}

export function useCompactMetrics() {
  const { width, height } = useWindowDimensions();
  const w = width || 390;
  const h = height || 844;

  return useMemo(() => {
    const isSmall = w < 385 || h < 700;
    const isTiny = w < 350 || h < 640;
    const isTablet = w >= BREAKPOINTS.tablet;

    return {
      width: w,
      height: h,
      isSmall,
      isTiny,
      isTablet,
      pad: isTiny ? 12 : isSmall ? 14 : isTablet ? 24 : 18,
      pageTitle: isTiny ? 24 : isSmall ? 26 : 30,
      heroClock: isTiny ? 44 : isSmall ? 50 : 60,
      heroClockLine: isTiny ? 48 : isSmall ? 56 : 66,
      alarmTime: isTiny ? 32 : isSmall ? 36 : 42,
      ringSize: isTiny ? 190 : isSmall ? 210 : 244,
      ringStroke: isSmall ? 8 : 9,
      ringDigits: isTiny ? 36 : isSmall ? 40 : 46,
      dialSize: isTiny ? 176 : isSmall ? 194 : 220,
      stopwatchDigits: isTiny ? 34 : isSmall ? 38 : 44,
      dockHeight: isSmall ? 58 : 62,
      fabSize: isSmall ? 52 : 58,
      keypadHeight: isTiny ? 46 : isSmall ? 50 : 56,
      scoreSize: isTiny ? 38 : isSmall ? 42 : 48,
      ringingClock: isTiny ? 56 : isSmall ? 64 : 76,
    };
  }, [w, h]);
}

export function useOrientation(): 'portrait' | 'landscape' {
  const { width, height } = useWindowDimensions();
  return width > height ? 'landscape' : 'portrait';
}

export function useIsTablet(): boolean {
  const breakpoint = useBreakpoint();
  return breakpoint === 'tablet' || breakpoint === 'desktop';
}

export function useIsLargePhone(): boolean {
  const breakpoint = useBreakpoint();
  return breakpoint === 'largePhone';
}

export function useIsLandscape(): boolean {
  return useOrientation() === 'landscape';
}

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

export function useResponsiveSpacing() {
  const breakpoint = useBreakpoint();
  const isSmall = useIsSmallPhone();
  if (isSmall && breakpoint === 'phone') {
    return { xs: 3, sm: 6, md: 10, lg: 13, xl: 18, xxl: 24, xxxl: 36 };
  }
  const spacing = {
    phone: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 },
    largePhone: { xs: 4, sm: 10, md: 14, lg: 20, xl: 28, xxl: 36, xxxl: 52 },
    tablet: { xs: 6, sm: 12, md: 18, lg: 24, xl: 32, xxl: 40, xxxl: 56 },
    desktop: { xs: 8, sm: 16, md: 24, lg: 32, xl: 40, xxl: 48, xxxl: 64 },
  };
  return spacing[breakpoint];
}

export function useResponsiveFontSize() {
  const breakpoint = useBreakpoint();
  const isSmall = useIsSmallPhone();
  if (isSmall && breakpoint === 'phone') {
    return { xs: 9.5, sm: 11, md: 13, lg: 15, xl: 16.5, xxl: 20, xxxl: 25, display: 32 };
  }
  const fontSizes = {
    phone: { xs: 10, sm: 12, md: 14, lg: 16, xl: 18, xxl: 22, xxxl: 28, display: 36 },
    largePhone: { xs: 11, sm: 13, md: 15, lg: 17, xl: 20, xxl: 24, xxxl: 30, display: 40 },
    tablet: { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, xxl: 26, xxxl: 32, display: 48 },
    desktop: { xs: 13, sm: 15, md: 17, lg: 20, xl: 24, xxl: 28, xxxl: 36, display: 56 },
  };
  return fontSizes[breakpoint];
}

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
      ? 14
      : {
          phone: 18,
          largePhone: 20,
          tablet: 24,
          desktop: 32,
        }[breakpoint],
  };
}

export const isIOS = Platform.OS === 'ios';
export const isAndroid = Platform.OS === 'android';
export const isWeb = Platform.OS === 'web';
export const isNative = !isWeb;

export function getResponsiveStyle<T extends Record<string, any>>(
  baseStyle: T,
  responsiveOverrides: Partial<Record<Breakpoint, Partial<T>>>,
  breakpoint: Breakpoint
): T {
  const overrides = responsiveOverrides[breakpoint] || {};
  return { ...baseStyle, ...overrides };
}

export function useResponsiveStyle<T extends Record<string, any>>(
  baseStyle: T,
  responsiveOverrides: Partial<Record<Breakpoint, Partial<T>>>
): T {
  const breakpoint = useBreakpoint();
  const overrides = responsiveOverrides[breakpoint] || {};
  return { ...baseStyle, ...overrides };
}
