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

const TOAST_ICON = {
  success: 'checkmark-circle',
  error: 'close-circle',
  warning: 'alert-circle',
  info: 'information-circle',
};

function resolveToastColor(type, theme) {
  if (type === 'success') return theme?.success || '#82B3A8';
  if (type === 'error') return theme?.danger || '#D4848B';
  if (type === 'warning') return theme?.warning || theme?.secondary || '#D9B28A';
  return theme?.accent || '#7DA4E8';
}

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

  const translateY = useRef(new Animated.Value(-30)).current;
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
        toValue: -30,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 160,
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
      translateY.setValue(-30);
      opacity.setValue(0);

      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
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

  const icon = TOAST_ICON[currentToast.type] || TOAST_ICON.info;
  const color = resolveToastColor(currentToast.type, theme);
  const surfaceBg = theme?.cardElevated || theme?.card || '#252C3B';
  const textColor = theme?.text || '#E4E8F0';

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          top: Math.max(insets.top, 10) + 6,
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
            borderColor: `${color}45`,
          },
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: `${color}1C` }]}>
          <Ionicons name={icon} size={16} color={color} />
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
    left: 14,
    right: 14,
    alignItems: 'center',
    zIndex: 9999,
  },
  toast: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#05070D',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  toastMessage: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    lineHeight: 17,
    flex: 1,
  },
});
