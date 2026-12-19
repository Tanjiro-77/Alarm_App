import { useState, useEffect } from 'react';
import { Dimensions, ScaledSize, Platform } from 'react-native';

// Breakpoints (in dp)
export const BREAKPOINTS = {
  phone: 0,
  largePhone: 600,
  tablet: 840,
  desktop: 1200,
};

export type BreakpointKey = keyof typeof BREAKPOINTS;
export type Breakpoint = 'phone' | 'largePhone' | 'tablet' | 'desktop';

/**
 * Hook to get current breakpoint based on window width
 */
export function useBreakpoint(): Breakpoint {
  const [breakpoint, setBreakpoint] = useState<Breakpoint>('phone');

  useEffect(() => {
    const updateBreakpoint = (dim: { window?: ScaledSize; width?: number; height?: number }) => {
      // Handle different event formats from Dimensions.addEventListener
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

    // Initial - handle case where Dimensions.get('window') returns undefined
    const initialWindow = Dimensions.get('window');
    if (initialWindow) {
      updateBreakpoint(initialWindow);
    }

    // Subscribe to changes - the event is the full dimensions object
    const subscription = Dimensions.addEventListener('change', updateBreakpoint);
    return () => subscription?.remove?.();
  }, []);

  return breakpoint;
}

/**
 * Hook to get window dimensions
 */
export function useWindowDimensions() {
  const initialDimensions = Dimensions.get('window') ?? { width: 0, height: 0, scale: 1, fontScale: 1 };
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
  
  // Return most specific match, falling back to smaller breakpoints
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
  
  const spacing = {
    phone: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 },
    largePhone: { xs: 4, sm: 10, md: 14, lg: 20, xl: 28, xxl: 36, xxxl: 52 },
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
  
  const fontSizes = {
    phone: { xs: 10, sm: 12, md: 14, lg: 16, xl: 18, xxl: 22, xxxl: 28, display: 36 },
    largePhone: { xs: 11, sm: 13, md: 15, lg: 17, xl: 20, xxl: 24, xxxl: 30, display: 40 },
    tablet: { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, xxl: 26, xxxl: 32, display: 48 },
    desktop: { xs: 13, sm: 15, md: 17, lg: 20, xl: 24, xxl: 28, xxxl: 36, display: 56 },
  };
  
  return fontSizes[breakpoint];
}

/**
 * Responsive layout helpers
 */
export function useResponsiveLayout() {
  const breakpoint = useBreakpoint();
  const orientation = useOrientation();
  const isTablet = useIsTablet();
  const isLandscape = useIsLandscape();
  
  return {
    breakpoint,
    orientation,
    isTablet,
    isLandscape,
    isPhone: !isTablet,
    // Column counts for grids
    columns: {
      phone: 1,
      largePhone: orientation === 'landscape' ? 2 : 1,
      tablet: orientation === 'landscape' ? 3 : 2,
      desktop: orientation === 'landscape' ? 4 : 3,
    }[breakpoint],
    // Whether to use sidebar layout
    useSidebar: isTablet && !isLandscape,
    // Whether to use split view
    useSplitView: isTablet && isLandscape,
    // Max content width
    maxContentWidth: {
      phone: '100%',
      largePhone: '100%',
      tablet: 720,
      desktop: 960,
    }[breakpoint],
    // Padding
    contentPadding: {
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