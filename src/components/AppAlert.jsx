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
import { isLightSurface, withAlpha } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const APP_ICON = require('../../assets/icon.png');

let alertIdCounter = 0;
let globalAlertHost = null;
let isAlertVisible = false;
const alertQueue = [];

const DEFAULT_THEME = {
  isDark: true,
  bg: '#0B0E17',
  bgSecondary: '#101522',
  card: '#141A29',
  cardElevated: '#1B2336',
  cardBorder: 'rgba(148,174,232,0.12)',
  text: '#F1F5FC',
  textSecondary: '#9FB0CC',
  textMuted: '#64748E',
  accent: '#5B8DEF',
  accentGradEnd: '#8B7EF8',
  secondary: '#F0B262',
  success: '#4CC39B',
  danger: '#F06A7E',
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
    const color = theme.danger || '#EF4444';
    return {
      tone,
      color,
      gradient: ['#FB7185', '#DC2626'],
      tag: hasDestructive ? 'CONFIRM ACTION' : 'ATTENTION',
      icon: entry.icon || (hasDestructive ? 'trash-outline' : 'alert-circle-outline'),
      useLogo: false,
    };
  }

  if (tone === 'success') {
    const color = theme.success || '#10B981';
    return {
      tone,
      color,
      gradient: ['#34D399', '#059669'],
      tag: 'ALL SET',
      icon: entry.icon || 'checkmark-circle-outline',
      useLogo: false,
    };
  }

  if (tone === 'warning') {
    const color = theme.secondary || '#F59E0B';
    return {
      tone,
      color,
      gradient: ['#FBBF24', '#D97706'],
      tag: 'HEADS UP',
      icon: entry.icon || 'shield-outline',
      useLogo: false,
    };
  }

  const accent = theme.accent || '#5B8DEF';
  return {
    tone: 'accent',
    color: accent,
    gradient: [accent, theme.accentGradEnd || theme.secondary || accent],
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

  const isLight = typeof t.isDark === 'boolean' ? !t.isDark : isLightSurface(t.card);
  const surfaceBg = isLight ? 'rgba(255,255,255,0.92)' : 'rgba(18,24,38,0.90)';
  const cancelBg = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)';
  const cancelBorder = isLight ? 'rgba(15,23,42,0.11)' : 'rgba(255,255,255,0.15)';
  const rimColor = isLight ? 'rgba(255,255,255,0.96)' : 'rgba(232,242,255,0.46)';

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
      const optionColor = isDestructive ? t.danger || '#EF4444' : visuals.color;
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

    const gradColors = isDestructive ? ['#FB7185', '#DC2626'] : visuals.gradient;
    const shadowCol = isDestructive ? '#EF4444' : visuals.color;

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
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(255,255,255,0.48)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.btnSpecularTop}
          />
          <Text style={[styles.btnPrimaryText, { color: '#FFFFFF' }]} numberOfLines={1}>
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
              borderColor: isLight
                ? 'rgba(255,255,255,0.88)'
                : withAlpha(visuals.color, 0.34, 'rgba(182,204,255,0.24)'),
              opacity: cardOp,
              transform: [{ scale: cardScale }, { translateY: cardY }],
            },
          ]}
        >
          {/* Liquid Glass primary body sheen */}
          <LinearGradient
            pointerEvents="none"
            colors={
              isLight
                ? ['rgba(255,255,255,0.82)', 'rgba(244,248,255,0.28)', 'rgba(218,228,252,0.06)']
                : ['rgba(224,236,255,0.16)', 'rgba(156,184,240,0.04)', 'rgba(8,12,24,0.04)']
            }
            start={{ x: 0.08, y: 0 }}
            end={{ x: 0.92, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Ambient radial-like top glow */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              withAlpha(visuals.color, isLight ? 0.12 : 0.2),
              withAlpha(visuals.color, isLight ? 0.03 : 0.05),
              'transparent',
            ]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.78 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Optical inner bevel */}
          <View
            pointerEvents="none"
            style={[
              styles.innerBevel,
              {
                borderColor: isLight ? 'rgba(255,255,255,0.72)' : 'rgba(220,234,255,0.12)',
              },
            ]}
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
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', rimColor, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.innerRim}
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
    maxWidth: 348,
    borderRadius: 30,
    borderWidth: 1.25,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 16 },
    elevation: 22,
  },
  topStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3.5,
  },
  innerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 29,
    borderWidth: StyleSheet.hairlineWidth,
  },
  innerRim: {
    position: 'absolute',
    top: 3.5,
    left: 28,
    right: 28,
    height: 1.2,
  },
  medallionHalo: {
    width: 74,
    height: 74,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  medallionCore: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  medallionLogo: {
    width: '100%',
    height: '100%',
  },
  tagPill: {
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 9,
  },
  tagText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 19,
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  messageScroll: {
    width: '100%',
    maxHeight: 160,
  },
  messageContent: {
    paddingHorizontal: 4,
  },
  message: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  actionsWrap: {
    width: '100%',
    marginTop: 22,
  },
  menuScroll: {
    width: '100%',
    maxHeight: 260,
    marginTop: 18,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  btnStack: {
    flexDirection: 'column',
    gap: 10,
  },
  btnFlex: {
    flex: 1,
  },
  menuCancelGap: {
    marginTop: 4,
  },
  btnPill: {
    height: 48,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancelText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  btnGradientOuter: {
    height: 48,
    borderRadius: 999,
    overflow: 'hidden',
    shadowOpacity: 0.36,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  btnGradientFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    position: 'relative',
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1.2,
  },
  btnPrimaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14,
    letterSpacing: 0.15,
  },
});
