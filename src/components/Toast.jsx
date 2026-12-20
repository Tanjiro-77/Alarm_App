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
  success: { icon: 'checkmark-circle', color: '#10B981' },
  error: { icon: 'close-circle', color: '#EF4444' },
  warning: { icon: 'alert-circle', color: '#F59E0B' },
  info: { icon: 'information-circle', color: '#3B82F6' },
};

function processQueue() {
  if (isShowing || toastQueue.length === 0 || !globalToastContainer) return;
  isShowing = true;
  const nextToast = toastQueue.shift();
  globalToastContainer.showToast(nextToast);
}

export function showToast(message, type = 'info', duration = 3000) {
  if (!message) return null;
  const id = ++toastIdCounter;
  toastQueue.push({ id, message: String(message), type, duration });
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
        Animated.timing(translateY, {
          toValue: 0,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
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
            borderColor: `${color}55`,
          },
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: `${color}1F` }]}>
          <Ionicons name={icon} size={18} color={color} />
        </View>
        <Text style={[styles.toastMessage, { color: textColor }]} numberOfLines={3}>
          {currentToast.message}
        </Text>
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
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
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