import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isLightSurface, withAlpha } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

let toastIdCounter = 0;
let isShowing = false;
let globalToastContainer = null;
const toastQueue = [];

const DEFAULT_SIGNAL_COLORS = {
  success: '#30D158',
  error: '#FF453A',
  warning: '#FF9F0A',
  info: '#0A84FF',
};

const TOAST_ICONS = {
  success: 'checkmark',
  error: 'close',
  warning: 'warning',
  info: 'information',
};

function resolveSignalColor(type, theme) {
  if (type === 'success') return theme?.success || DEFAULT_SIGNAL_COLORS.success;
  if (type === 'error') return theme?.danger || DEFAULT_SIGNAL_COLORS.error;
  if (type === 'warning') return theme?.warning || theme?.secondary || DEFAULT_SIGNAL_COLORS.warning;
  return theme?.info || theme?.accent || DEFAULT_SIGNAL_COLORS.info;
}

function processQueue() {
  if (isShowing || toastQueue.length === 0 || !globalToastContainer) return;
  isShowing = true;
  const nextToast = toastQueue.shift();
  globalToastContainer.showToast(nextToast);
}

export function showToast(message, type = 'info', duration = 3000, action = null) {
  if (!message) return null;
  const id = ++toastIdCounter;
  toastQueue.push({
    id,
    message: String(message),
    type,
    duration,
    actionLabel: action?.label ? String(action.label) : null,
    onAction: typeof action?.onPress === 'function' ? action.onPress : null,
  });
  processQueue();
  return id;
}

/**
 * Authentic Apple iOS 26 Floating Liquid Glass Pill Toast
 * (modeled directly on powergrid_line_record's GridToast).
 */
export function ToastContainer({ theme }) {
  const insets = useSafeAreaInsets();
  const [currentToast, setCurrentToast] = useState(null);

  const translateY = useRef(new Animated.Value(-28)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.88)).current;
  const hideTimerRef = useRef(null);
  const dismissingRef = useRef(false);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const animateOut = useCallback(() => {
    if (dismissingRef.current) return;
    dismissingRef.current = true;
    clearHideTimer();

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -22,
        duration: 170,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(scale, {
        toValue: 0.92,
        duration: 160,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(() => {
      dismissingRef.current = false;
      setCurrentToast(null);
      isShowing = false;
      processQueue();
    });
  }, [clearHideTimer, opacity, scale, translateY]);

  const animateIn = useCallback(
    (toast) => {
      clearHideTimer();
      dismissingRef.current = false;
      translateY.setValue(-28);
      scale.setValue(0.86);
      opacity.setValue(0);

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 96,
          friction: 7.5,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(scale, {
          toValue: 1,
          tension: 105,
          friction: 7.5,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start(() => {
        const ms = Math.max(800, Number(toast.duration) || 3000);
        hideTimerRef.current = setTimeout(animateOut, ms);
      });
    },
    [animateOut, clearHideTimer, opacity, scale, translateY]
  );

  useEffect(() => {
    globalToastContainer = {
      showToast: (toast) => {
        setCurrentToast(toast);
        animateIn(toast);
      },
    };
    processQueue();

    return () => {
      clearHideTimer();
      globalToastContainer = null;
      isShowing = false;
    };
  }, [animateIn, clearHideTimer]);

  if (!currentToast) return null;

  const icon = TOAST_ICONS[currentToast.type] || TOAST_ICONS.info;
  const color = resolveSignalColor(currentToast.type, theme);
  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.cardElevated || theme?.card || '#1C1C1E');

  const pillBg = isLight
    ? 'rgba(255, 255, 255, 0.88)'
    : 'rgba(28, 28, 30, 0.86)';
  const solidBg = isLight
    ? 'rgba(255, 255, 255, 0.96)'
    : 'rgba(28, 28, 30, 0.94)';
  const borderCol = withAlpha(color, isLight ? 0.30 : 0.42);
  const textColor = theme?.text || (isLight ? '#000000' : '#FFFFFF');
  const closeBg = isLight ? 'rgba(15,23,42,0.07)' : 'rgba(255,255,255,0.12)';
  const closeColor = isLight ? '#63636A' : 'rgba(235,235,245,0.72)';

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: Math.max(insets.top, 10) + 10 }]}
    >
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.animatedWrap,
          {
            opacity,
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        <Pressable
          onPress={animateOut}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={({ pressed }) => [
            styles.pill,
            {
              backgroundColor: Platform.OS === 'ios' ? 'transparent' : solidBg,
              borderColor: borderCol,
              borderTopColor: isLight ? '#FFFFFF' : 'rgba(255,255,255,0.34)',
              shadowColor: isLight ? color : '#000000',
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          {Platform.OS === 'ios' && (
            <BlurView
              tint={isLight ? 'systemMaterialLight' : 'systemMaterialDark'}
              intensity={64}
              style={StyleSheet.absoluteFill}
            />
          )}
          {Platform.OS === 'ios' && (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: pillBg }]}
            />
          )}

          {/* Icon Halo + Core Badge */}
          <View
            style={[
              styles.iconHalo,
              { backgroundColor: withAlpha(color, isLight ? 0.14 : 0.22) },
            ]}
          >
            <View style={[styles.iconCore, { backgroundColor: color }]}>
              <Ionicons name={icon} size={13} color="#FFFFFF" />
            </View>
          </View>

          <Text style={[styles.message, { color: textColor }]} numberOfLines={3}>
            {currentToast.message}
          </Text>

          {currentToast.actionLabel && currentToast.onAction ? (
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                const fn = currentToast.onAction;
                animateOut();
                fn();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={currentToast.actionLabel}
              style={({ pressed }) => [
                styles.actionPill,
                {
                  backgroundColor: withAlpha(color, isLight ? 0.14 : 0.24),
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <Text style={[styles.actionText, { color }]}>
                {currentToast.actionLabel}
              </Text>
            </Pressable>
          ) : (
            <View style={[styles.closeCircle, { backgroundColor: closeBg }]}>
              <Ionicons name="close" size={12} color={closeColor} />
            </View>
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function useToast() {
  const showSuccess = useCallback(
    (message, duration) => showToast(message, 'success', duration),
    []
  );
  const showError = useCallback(
    (message, duration) => showToast(message, 'error', duration),
    []
  );
  const showWarning = useCallback(
    (message, duration) => showToast(message, 'warning', duration),
    []
  );
  const showInfo = useCallback(
    (message, duration) => showToast(message, 'info', duration),
    []
  );

  return { showSuccess, showError, showWarning, showInfo };
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 9999,
    alignItems: 'center',
  },
  animatedWrap: {
    maxWidth: 400,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 9,
    paddingRight: 11,
    paddingVertical: 9,
    borderRadius: 999,
    borderCurve: Platform.OS === 'ios' ? 'continuous' : undefined,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.26,
    shadowRadius: 18,
    elevation: 12,
  },
  iconHalo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconCore: {
    width: 21,
    height: 21,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flexShrink: 1,
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    lineHeight: 17,
  },
  actionPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    flexShrink: 0,
  },
  actionText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
  },
  closeCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
