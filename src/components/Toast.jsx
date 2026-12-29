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
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isLightSurface, withAlpha } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

let toastIdCounter = 0;
let isShowing = false;
let globalToastContainer = null;
const toastQueue = [];

const TOAST_TYPES = {
  success: { icon: 'checkmark-circle', color: '#4CC39B' },
  error: { icon: 'close-circle', color: '#F06A7E' },
  warning: { icon: 'alert-circle', color: '#F0B262' },
  info: { icon: 'information-circle', color: '#5B8DEF' },
};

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

export function ToastContainer({ theme }) {
  const insets = useSafeAreaInsets();
  const [currentToast, setCurrentToast] = useState(null);

  const translateY = useRef(new Animated.Value(-36)).current;
  const opacity = useRef(new Animated.Value(0)).current;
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
        toValue: -36,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(() => {
      dismissingRef.current = false;
      setCurrentToast(null);
      isShowing = false;
      processQueue();
    });
  }, [clearHideTimer, opacity, translateY]);

  const animateIn = useCallback(
    (toast) => {
      clearHideTimer();
      dismissingRef.current = false;
      translateY.setValue(-36);
      opacity.setValue(0);

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          tension: 95,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start(() => {
        const ms = Math.max(800, Number(toast.duration) || 3000);
        hideTimerRef.current = setTimeout(animateOut, ms);
      });
    },
    [animateOut, clearHideTimer, opacity, translateY]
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

  const { icon, color } = TOAST_TYPES[currentToast.type] || TOAST_TYPES.info;
  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.cardElevated || theme?.card || '#151924');
  const surfaceBg = isLight
    ? 'rgba(255,255,255,0.88)'
    : withAlpha(theme?.cardElevated || theme?.card || '#151924', 0.88, 'rgba(21,25,36,0.88)');
  const borderCol = isLight
    ? withAlpha(color, 0.34, 'rgba(255,255,255,0.88)')
    : withAlpha(color, 0.42);
  const textColor = theme?.text || (isLight ? '#0F172A' : '#FFFFFF');

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          top: Math.max(insets.top, 12) + 8,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <Pressable
        onPress={animateOut}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          {
            backgroundColor: surfaceBg,
            borderColor: borderCol,
            shadowColor: isLight ? '#0F172A' : color,
            shadowOpacity: isLight ? 0.14 : 0.32,
          },
        ]}
      >
        {/* Liquid Glass body sheen */}
        <LinearGradient
          pointerEvents="none"
          colors={
            isLight
              ? ['rgba(255,255,255,0.78)', 'rgba(244,248,255,0.22)', withAlpha(color, 0.05)]
              : ['rgba(232,242,255,0.16)', 'rgba(156,184,240,0.03)', withAlpha(color, 0.08)]
          }
          start={{ x: 0.06, y: 0 }}
          end={{ x: 0.94, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 20 }]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.innerBevel,
            { borderColor: isLight ? 'rgba(255,255,255,0.78)' : 'rgba(255,255,255,0.12)' },
          ]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[
            'transparent',
            isLight ? 'rgba(255,255,255,0.96)' : withAlpha(color, 0.72),
            'transparent',
          ]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.topGlow}
        />
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: withAlpha(color, isLight ? 0.14 : 0.2),
              borderColor: withAlpha(color, isLight ? 0.28 : 0.36),
            },
          ]}
        >
          <Ionicons name={icon} size={18} color={color} />
        </View>
        <Text style={[styles.toastMessage, { color: textColor }]} numberOfLines={3}>
          {currentToast.message}
        </Text>
        {currentToast.actionLabel && currentToast.onAction && (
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
              styles.actionBtn,
              {
                backgroundColor: `${color}26`,
                borderColor: `${color}66`,
                opacity: pressed ? 0.65 : 1,
              },
            ]}
          >
            <Text style={[styles.actionBtnText, { color }]}>
              {currentToast.actionLabel}
            </Text>
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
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
  wrapper: {
    position: 'absolute',
    left: 18,
    right: 18,
    alignItems: 'center',
    zIndex: 9999,
  },
  toast: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  innerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  actionBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 0.6,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  toastMessage: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
    lineHeight: 19,
    flex: 1,
  },
});