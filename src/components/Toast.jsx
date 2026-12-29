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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
  const surfaceBg = theme?.cardElevated || theme?.card || '#151924';
  const textColor = theme?.text || '#FFFFFF';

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
            borderColor: `${color}66`,
            shadowColor: color,
            shadowOpacity: 0.28,
          },
        ]}
      >
        <View
          pointerEvents="none"
          style={[styles.topGlow, { backgroundColor: `${color}88` }]}
        />
        <View style={[styles.iconBadge, { backgroundColor: `${color}22` }]}>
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
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.5,
    borderRadius: 1,
    opacity: 0.75,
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
    borderRadius: 10,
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