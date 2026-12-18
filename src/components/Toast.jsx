import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

let toastIdCounter = 0;

const TOAST_TYPES = {
  success: { icon: 'checkmark-circle', color: '#10B981', bg: '#064E3B' },
  error: { icon: 'close-circle', color: '#EF4444', bg: '#7F1D1D' },
  warning: { icon: 'alert-circle', color: '#F59E0B', bg: '#78350F' },
  info: { icon: 'information-circle', color: '#3B82F6', bg: '#1E3A5F' },
};

const toastQueue = [];
let isShowing = false;

export function showToast(message, type = 'info', duration = 3000) {
  const id = ++toastIdCounter;
  const toast = { id, message, type, duration };
  toastQueue.push(toast);
  processQueue();
  return id;
}

function processQueue() {
  if (isShowing || toastQueue.length === 0) return;
  
  isShowing = true;
  const toast = toastQueue.shift();
  
  // This will be rendered by the ToastContainer
  if (globalToastContainer) {
    globalToastContainer.showToast(toast);
  }
}

let globalToastContainer = null;

export function ToastContainer({ theme }) {
  const [currentToast, setCurrentToast] = useState(null);
  const translateY = useRef(new Animated.Value(100)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    globalToastContainer = {
      showToast: (toast) => {
        setCurrentToast(toast);
        animateIn();
      },
    };
    return () => { globalToastContainer = null; };
  }, []);

  const animateIn = () => {
    translateY.setValue(100);
    opacity.setValue(0);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (currentToast) {
        setTimeout(animateOut, currentToast.duration);
      }
    });
  };

  const animateOut = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.in(Easing.cubic),
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentToast(null);
      isShowing = false;
      processQueue();
    });
  };

  if (!currentToast) return null;

  const { icon, color, bg } = TOAST_TYPES[currentToast.type] || TOAST_TYPES.info;

  return (
    <Animated.View
      style={[
        styles.toast,
        { backgroundColor: bg },
        { transform: [{ translateY }], opacity },
      ]}
      pointerEvents="none"
    >
      <View style={styles.toastContent}>
        <Ionicons name={icon} size={20} color={color} />
        <Text style={[styles.toastMessage, { color: '#FFFFFF' }]}>{currentToast.message}</Text>
      </View>
    </Animated.View>
  );
}

// Hook for easy toast usage
export function useToast() {
  const showSuccess = useCallback((message, duration) => showToast(message, 'success', duration), []);
  const showError = useCallback((message, duration) => showToast(message, 'error', duration), []);
  const showWarning = useCallback((message, duration) => showToast(message, 'warning', duration), []);
  const showInfo = useCallback((message, duration) => showToast(message, 'info', duration), []);
  
  return { showSuccess, showError, showWarning, showInfo };
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    borderRadius: 14,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    zIndex: 9999,
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toastMessage: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    flex: 1,
  },
});