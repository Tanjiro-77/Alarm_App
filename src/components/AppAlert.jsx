import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const APP_ICON = require('../../assets/icon.png');

let alertIdCounter = 0;
let globalAlertHost = null;
let isAlertVisible = false;
const alertQueue = [];

const DEFAULT_THEME = {
  isDark: true,
  bg: '#13161E',
  bgSecondary: '#181C26',
  card: '#1D222E',
  cardElevated: '#252C3B',
  cardBorder: 'rgba(214,224,245,0.08)',
  text: '#E4E8F0',
  textSecondary: '#9BA5B8',
  textMuted: '#667085',
  textOnAccent: '#0F1420',
  accent: '#7DA4E8',
  secondary: '#D9B28A',
  success: '#82B3A8',
  danger: '#D4848B',
};

function triggerHaptic(kind) {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'error') {
      Haptics.notificationAsync?.(Haptics.NotificationFeedbackType.Error)?.catch?.(() => {});
    } else if (kind === 'success') {
      Haptics.notificationAsync?.(Haptics.NotificationFeedbackType.Success)?.catch?.(() => {});
    } else if (kind === 'light') {
      Haptics.impactAsync?.(Haptics.ImpactFeedbackStyle.Light)?.catch?.(() => {});
    } else {
      Haptics.impactAsync?.(Haptics.ImpactFeedbackStyle.Medium)?.catch?.(() => {});
    }
  } catch {
    // ignore haptic failures on unsupported devices
  }
}

function resolveVisuals(entry, theme) {
  const title = String(entry.title || '').toLowerCase();
  const message = String(entry.message || '').toLowerCase();
  const combined = `${title} ${message}`;
  const hasDestructive = entry.buttons.some((b) => b?.style === 'destructive');

  let tone = entry.tone || null;
  if (!tone) {
    if (
      hasDestructive ||
      /\b(delete|remove|reset|clear|fail|failed|error|cannot|large|denied|invalid|unable)\b/.test(
        combined
      )
    ) {
      tone = 'danger';
    } else if (
      /\b(complete|success|armed|saved|exported|restored|found|ready)\b/.test(combined)
    ) {
      tone = 'success';
    } else if (
      /\b(permission|already|warning|need|disabled|unavailable|required|mismatch)\b/.test(combined)
    ) {
      tone = 'warning';
    } else {
      tone = 'accent';
    }
  }

  if (tone === 'danger') {
    const color = theme.danger || '#D4848B';
    return {
      tone,
      color,
      gradient: [color, color],
      tag: hasDestructive ? 'CONFIRM ACTION' : 'ATTENTION',
      icon: entry.icon || (hasDestructive ? 'trash-outline' : 'alert-circle-outline'),
      useLogo: false,
    };
  }

  if (tone === 'success') {
    const color = theme.success || '#82B3A8';
    return {
      tone,
      color,
      gradient: [color, color],
      tag: 'ALL SET',
      icon: entry.icon || 'checkmark-circle-outline',
      useLogo: false,
    };
  }

  if (tone === 'warning') {
    const color = theme.secondary || '#D9B28A';
    return {
      tone,
      color,
      gradient: [color, color],
      tag: 'HEADS UP',
      icon: entry.icon || 'shield-outline',
      useLogo: false,
    };
  }

  const accent = theme.accent || '#7DA4E8';
  return {
    tone: 'accent',
    color: accent,
    gradient: [accent, accent],
    tag: 'MORNIX',
    icon: entry.icon || null,
    useLogo: !entry.icon,
  };
}

function flushQueue() {
  if (isAlertVisible || alertQueue.length === 0 || !globalAlertHost) return;
  isAlertVisible = true;
  const next = alertQueue.shift();
  globalAlertHost.present(next);
}

/**
 * Original Mornix modal alert system.
 * Drop-in replacement for React Native's Alert.alert(title, message, buttons, options).
 */
export function showAlert(title, message, buttons, options = {}) {
  const normalizedButtons =
    Array.isArray(buttons) && buttons.length > 0
      ? buttons
      : [{ text: 'Got it', style: 'default' }];

  const entry = {
    id: ++alertIdCounter,
    title: title != null ? String(title) : '',
    message: message != null ? String(message) : '',
    buttons: normalizedButtons,
    cancelable: options?.cancelable !== false,
    onDismiss: options?.onDismiss,
    tone: options?.tone,
    icon: options?.icon,
  };

  const hasDestructive = normalizedButtons.some((b) => b?.style === 'destructive');
  triggerHaptic(
    options?.tone === 'danger' || hasDestructive
      ? 'error'
      : options?.tone === 'success'
      ? 'success'
      : 'medium'
  );

  alertQueue.push(entry);
  flushQueue();
  return entry.id;
}

export function AlertContainer({ theme }) {
  const t = { ...DEFAULT_THEME, ...(theme || {}) };
  const [current, setCurrent] = useState(null);

  const backdropOp = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.88)).current;
  const cardY = useRef(new Animated.Value(16)).current;
  const cardOp = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  const animateIn = useCallback(() => {
    closingRef.current = false;
    backdropOp.setValue(0);
    cardScale.setValue(0.88);
    cardY.setValue(16);
    cardOp.setValue(0);

    Animated.parallel([
      Animated.timing(backdropOp, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(cardOp, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(cardY, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        friction: 8,
        tension: 105,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [backdropOp, cardOp, cardScale, cardY]);

  const dismiss = useCallback(
    (onAfter) => {
      if (closingRef.current) return;
      closingRef.current = true;
      triggerHaptic('light');

      Animated.parallel([
        Animated.timing(backdropOp, {
          toValue: 0,
          duration: 150,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cardOp, {
          toValue: 0,
          duration: 140,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cardScale, {
          toValue: 0.92,
          duration: 140,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cardY, {
          toValue: 10,
          duration: 140,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start(() => {
        closingRef.current = false;
        setCurrent(null);
        isAlertVisible = false;
        try {
          onAfter?.();
        } finally {
          flushQueue();
        }
      });
    },
    [backdropOp, cardOp, cardScale, cardY]
  );

  useEffect(() => {
    globalAlertHost = {
      present: (entry) => {
        setCurrent(entry);
        animateIn();
      },
    };
    flushQueue();

    return () => {
      globalAlertHost = null;
      isAlertVisible = false;
    };
  }, [animateIn]);

  if (!current) return null;

  const visuals = resolveVisuals(current, t);
  const buttons = current.buttons;
  const isRowLayout = buttons.length === 2;
  const isMenuLayout = buttons.length > 3;

  // Put Cancel on the left when two buttons sit side by side
  const orderedButtons =
    isRowLayout && buttons[1]?.style === 'cancel' && buttons[0]?.style !== 'cancel'
      ? [buttons[1], buttons[0]]
      : buttons;

  const surfaceBg = t.cardElevated || t.card || (t.isDark ? '#1D222E' : '#F8F6F2');
  const cancelBg = t.isDark ? 'rgba(214,224,245,0.06)' : 'rgba(34,38,48,0.05)';
  const cancelBorder = t.cardBorder;
  const rimColor = t.rim || (t.isDark ? 'rgba(220,230,250,0.09)' : 'rgba(34,38,48,0.06)');
  const onAccentText = t.textOnAccent || (t.isDark ? '#0F1420' : '#F8F6F2');

  const handleBackdropPress = () => {
    if (!current.cancelable) return;
    const cancelBtn = buttons.find((b) => b?.style === 'cancel');
    dismiss(() => {
      cancelBtn?.onPress?.();
      current.onDismiss?.();
    });
  };

  const renderButton = (btn, idx) => {
    const isCancel = btn?.style === 'cancel';
    const isDestructive = btn?.style === 'destructive';
    const label = btn?.text || (isCancel ? 'Cancel' : 'OK');

    if (isCancel) {
      return (
        <Pressable
          key={`${idx}-${label}`}
          onPress={() => dismiss(() => btn?.onPress?.())}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [
            styles.btnPill,
            isRowLayout && styles.btnFlex,
            isMenuLayout && styles.menuCancelGap,
            {
              backgroundColor: cancelBg,
              borderColor: cancelBorder,
              opacity: pressed ? 0.7 : 1,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            },
          ]}
        >
          <Text style={[styles.btnCancelText, { color: t.textSecondary }]} numberOfLines={1}>
            {label}
          </Text>
        </Pressable>
      );
    }

    if (isMenuLayout) {
      const optionColor = isDestructive ? t.danger || '#D4848B' : visuals.color;
      return (
        <Pressable
          key={`${idx}-${label}`}
          onPress={() => dismiss(() => btn?.onPress?.())}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [
            styles.btnPill,
            {
              backgroundColor: `${optionColor}1A`,
              borderColor: `${optionColor}44`,
              opacity: pressed ? 0.75 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <Text
            style={[styles.btnPrimaryText, { color: isDestructive ? optionColor : t.text }]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </Pressable>
      );
    }

    const gradColors = isDestructive ? [t.danger || '#D4848B', t.danger || '#D4848B'] : visuals.gradient;
    const shadowCol = isDestructive ? t.danger || '#D4848B' : visuals.color;

    return (
      <Pressable
        key={`${idx}-${label}`}
        onPress={() => dismiss(() => btn?.onPress?.())}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [
          styles.btnGradientOuter,
          isRowLayout && styles.btnFlex,
          {
            shadowColor: shadowCol,
            opacity: pressed ? 0.88 : 1,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          },
        ]}
      >
        <LinearGradient
          colors={gradColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.btnGradientFill}
        >
          <Text style={[styles.btnPrimaryText, { color: onAccentText }]} numberOfLines={1}>
            {label}
          </Text>
        </LinearGradient>
      </Pressable>
    );
  };

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleBackdropPress}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOp }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleBackdropPress} />
        </Animated.View>

        <Animated.View
          accessibilityRole="alert"
          style={[
            styles.card,
            {
              backgroundColor: surfaceBg,
              borderColor: `${visuals.color}42`,
              opacity: cardOp,
              transform: [{ scale: cardScale }, { translateY: cardY }],
            },
          ]}
        >
          {/* Ambient radial-like top glow */}
          <LinearGradient
            pointerEvents="none"
            colors={[`${visuals.color}24`, `${visuals.color}06`, 'transparent']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.78 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Glowing top accent bar */}
          <LinearGradient
            pointerEvents="none"
            colors={visuals.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topStrip}
          />

          {/* Dual-ring halo medallion (App logo or contextual icon) */}
          <View
            style={[
              styles.medallionHalo,
              {
                backgroundColor: `${visuals.color}1C`,
                borderColor: `${visuals.color}42`,
              },
            ]}
          >
            <View
              style={[
                styles.medallionCore,
                {
                  backgroundColor: visuals.useLogo
                    ? t.isDark
                      ? '#0C0F18'
                      : '#FFFFFF'
                    : `${visuals.color}2B`,
                  borderColor: `${visuals.color}55`,
                  shadowColor: visuals.color,
                },
              ]}
            >
              {visuals.useLogo ? (
                <Image source={APP_ICON} style={styles.medallionLogo} resizeMode="cover" />
              ) : (
                <Ionicons name={visuals.icon} size={26} color={visuals.color} />
              )}
            </View>
          </View>

          {/* Micro eyebrow tag pill */}
          <View
            style={[
              styles.tagPill,
              {
                backgroundColor: `${visuals.color}1C`,
                borderColor: `${visuals.color}3D`,
              },
            ]}
          >
            <Text style={[styles.tagText, { color: visuals.color }]}>{visuals.tag}</Text>
          </View>

          {/* Inner specular rim */}
          <View
            pointerEvents="none"
            style={[styles.innerRim, { backgroundColor: rimColor }]}
          />

          {/* Title */}
          {!!current.title && (
            <Text style={[styles.title, { color: t.text }]}>{current.title}</Text>
          )}

          {/* Scrollable message for long copy */}
          {!!current.message && (
            <ScrollView
              style={styles.messageScroll}
              contentContainerStyle={styles.messageContent}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <Text style={[styles.message, { color: t.textSecondary }]}>
                {current.message}
              </Text>
            </ScrollView>
          )}

          {/* Action buttons */}
          {isMenuLayout ? (
            <ScrollView
              style={styles.menuScroll}
              contentContainerStyle={styles.btnStack}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {orderedButtons.map(renderButton)}
            </ScrollView>
          ) : (
            <View style={[styles.actionsWrap, isRowLayout ? styles.btnRow : styles.btnStack]}>
              {orderedButtons.map(renderButton)}
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(4, 6, 12, 0.74)',
  },
  card: {
    width: '100%',
    maxWidth: 326,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 18,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#05070D',
    shadowOpacity: 0.35,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  topStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  innerRim: {
    position: 'absolute',
    top: 3,
    left: 34,
    right: 34,
    height: StyleSheet.hairlineWidth,
  },
  medallionHalo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  medallionCore: {
    width: 48,
    height: 48,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  medallionLogo: {
    width: '100%',
    height: '100%',
  },
  tagPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  tagText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.1,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 17,
    textAlign: 'center',
    letterSpacing: -0.2,
    marginBottom: 5,
  },
  messageScroll: {
    width: '100%',
    maxHeight: 150,
  },
  messageContent: {
    paddingHorizontal: 2,
  },
  message: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  actionsWrap: {
    width: '100%',
    marginTop: 18,
  },
  menuScroll: {
    width: '100%',
    maxHeight: 250,
    marginTop: 14,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnStack: {
    flexDirection: 'column',
    gap: 8,
  },
  btnFlex: {
    flex: 1,
  },
  menuCancelGap: {
    marginTop: 4,
  },
  btnPill: {
    height: 43,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancelText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  btnGradientOuter: {
    height: 43,
    borderRadius: 999,
    overflow: 'hidden',
  },
  btnGradientFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  btnPrimaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 0.15,
  },
});
