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
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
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
  bg: '#000000',
  bgSecondary: '#0C0C0E',
  card: '#1C1C1E',
  cardElevated: '#2C2C2E',
  cardBorder: 'rgba(255,255,255,0.14)',
  surfaceSunken: 'rgba(118,118,128,0.22)',
  text: '#FFFFFF',
  textSecondary: 'rgba(235,235,245,0.82)',
  textMuted: 'rgba(235,235,245,0.56)',
  textOnAccent: '#FFFFFF',
  accent: '#0A84FF',
  accentGradEnd: '#64D2FF',
  secondary: '#FF9F0A',
  success: '#30D158',
  warning: '#FF9F0A',
  danger: '#FF453A',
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
    // ignore haptic failures
  }
}

function resolveVisuals(entry, theme, isLight) {
  const title = String(entry.title || '').toLowerCase();
  const message = String(entry.message || '').toLowerCase();
  const combined = `${title} ${message}`;
  const hasDestructive = entry.buttons.some((b) => b?.style === 'destructive');

  let tone = entry.tone || null;
  if (!tone) {
    if (
      hasDestructive ||
      /\b(delete|remove|reset|clear|fail|failed|error|cannot|large|denied|invalid|unable)\b/.test(combined)
    ) {
      tone = 'danger';
    } else if (/\b(complete|success|armed|saved|exported|restored|found|ready)\b/.test(combined)) {
      tone = 'success';
    } else if (/\b(permission|already|warning|need|disabled|unavailable|required|mismatch)\b/.test(combined)) {
      tone = 'warning';
    } else {
      tone = 'accent';
    }
  }

  if (tone === 'danger') {
    const color = theme.danger || '#FF453A';
    return {
      color,
      haloBg: withAlpha(color, isLight ? 0.12 : 0.20),
      borderTint: withAlpha(color, isLight ? 0.28 : 0.36),
      badgeBg: withAlpha(color, isLight ? 0.10 : 0.18),
      tag: hasDestructive ? 'Confirm Action' : 'Attention',
      icon: entry.icon || (hasDestructive ? 'trash' : 'warning'),
      textOnFill: '#FFFFFF',
    };
  }
  if (tone === 'success') {
    const color = theme.success || '#30D158';
    return {
      color,
      haloBg: withAlpha(color, isLight ? 0.12 : 0.20),
      borderTint: withAlpha(color, isLight ? 0.28 : 0.36),
      badgeBg: withAlpha(color, isLight ? 0.10 : 0.18),
      tag: 'Success',
      icon: entry.icon || 'checkmark',
      textOnFill: '#FFFFFF',
    };
  }
  if (tone === 'warning') {
    const color = theme.warning || theme.secondary || '#FF9F0A';
    return {
      color,
      haloBg: withAlpha(color, isLight ? 0.12 : 0.20),
      borderTint: withAlpha(color, isLight ? 0.28 : 0.36),
      badgeBg: withAlpha(color, isLight ? 0.12 : 0.18),
      tag: 'Heads Up',
      icon: entry.icon || 'warning',
      textOnFill: '#FFFFFF',
    };
  }

  const accent = theme.accent || '#0A84FF';
  return {
    color: accent,
    haloBg: withAlpha(accent, isLight ? 0.12 : 0.20),
    borderTint: withAlpha(accent, isLight ? 0.26 : 0.34),
    badgeBg: withAlpha(accent, isLight ? 0.10 : 0.18),
    tag: 'Mornix',
    icon: entry.icon || 'information',
    textOnFill: theme.textOnAccent || '#FFFFFF',
  };
}

function flushQueue() {
  if (isAlertVisible || alertQueue.length === 0 || !globalAlertHost) return;
  isAlertVisible = true;
  const next = alertQueue.shift();
  globalAlertHost.present(next);
}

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

/**
 * Authentic Apple iOS 26 Liquid Glass Medallion Alert Modal
 * (modeled directly on powergrid_line_record's GridAlert).
 */
export function AlertContainer({ theme }) {
  const t = { ...DEFAULT_THEME, ...(theme || {}) };
  const [current, setCurrent] = useState(null);

  const backdropOp = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.88)).current;
  const cardY = useRef(new Animated.Value(12)).current;
  const closingRef = useRef(false);

  const animateIn = useCallback(() => {
    closingRef.current = false;
    backdropOp.setValue(0);
    cardScale.setValue(0.88);
    cardY.setValue(12);

    Animated.parallel([
      Animated.timing(backdropOp, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        tension: 95,
        friction: 8,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(cardY, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [backdropOp, cardScale, cardY]);

  const dismiss = useCallback(
    (onAfter) => {
      if (closingRef.current) return;
      closingRef.current = true;
      triggerHaptic('light');

      Animated.parallel([
        Animated.timing(backdropOp, {
          toValue: 0,
          duration: 140,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cardScale, {
          toValue: 0.92,
          duration: 130,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cardY, {
          toValue: 8,
          duration: 130,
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
    [backdropOp, cardScale, cardY]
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

  const isLight = typeof t.isDark === 'boolean' ? !t.isDark : isLightSurface(t.card);
  const visuals = resolveVisuals(current, t, isLight);
  const buttons = current.buttons;
  const isRowLayout = buttons.length === 2;
  const isMenuLayout = buttons.length > 3;

  const orderedButtons =
    isRowLayout && buttons[1]?.style === 'cancel' && buttons[0]?.style !== 'cancel'
      ? [buttons[1], buttons[0]]
      : buttons;

  const cardBg = isLight
    ? 'rgba(255, 255, 255, 0.92)'
    : 'rgba(28, 28, 30, 0.92)';
  const cancelBg = isLight ? 'rgba(118,118,128,0.12)' : 'rgba(118,118,128,0.26)';
  const cancelBorder = isLight ? 'rgba(60,60,67,0.12)' : 'rgba(255,255,255,0.14)';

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
        <TouchableOpacity
          key={`${idx}-${label}`}
          activeOpacity={0.78}
          onPress={() => dismiss(() => btn?.onPress?.())}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={[
            styles.btnBase,
            { backgroundColor: cancelBg, borderColor: cancelBorder, borderWidth: 1 },
            isRowLayout && styles.btnFlex,
            isMenuLayout && { marginTop: 6 },
          ]}
        >
          <Text style={[styles.btnLabelMedium, { color: t.text }]} numberOfLines={1}>
            {label}
          </Text>
        </TouchableOpacity>
      );
    }

    if (isMenuLayout) {
      const optColor = isDestructive ? t.danger || '#FF453A' : visuals.color;
      return (
        <TouchableOpacity
          key={`${idx}-${label}`}
          activeOpacity={0.8}
          onPress={() => dismiss(() => btn?.onPress?.())}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={[
            styles.btnBase,
            {
              backgroundColor: withAlpha(optColor, isLight ? 0.10 : 0.16),
              borderColor: withAlpha(optColor, isLight ? 0.24 : 0.34),
              borderWidth: 1,
            },
          ]}
        >
          <Text style={[styles.btnLabelMedium, { color: isDestructive ? optColor : t.text }]} numberOfLines={1}>
            {label}
          </Text>
        </TouchableOpacity>
      );
    }

    const bg = isDestructive ? t.danger || '#FF453A' : visuals.color;
    const fg = isDestructive ? '#FFFFFF' : visuals.textOnFill;
    return (
      <TouchableOpacity
        key={`${idx}-${label}`}
        activeOpacity={0.84}
        onPress={() => dismiss(() => btn?.onPress?.())}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.btnBase,
          styles.btnPrimary,
          { backgroundColor: bg, shadowColor: bg },
          isRowLayout && styles.btnFlex,
        ]}
      >
        <Text style={[styles.btnLabelBold, { color: fg }]} numberOfLines={1}>
          {label}
        </Text>
      </TouchableOpacity>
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
      <Animated.View
        style={[
          styles.backdrop,
          {
            backgroundColor: isLight ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.58)',
            opacity: backdropOp,
          },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={handleBackdropPress} />

        <Animated.View
          accessibilityRole="alert"
          style={[
            styles.card,
            {
              backgroundColor: Platform.OS === 'ios' ? 'transparent' : cardBg,
              borderColor: visuals.borderTint,
              borderTopColor: isLight ? '#FFFFFF' : 'rgba(255,255,255,0.34)',
              opacity: backdropOp,
              transform: [{ scale: cardScale }, { translateY: cardY }],
            },
          ]}
        >
          {Platform.OS === 'ios' && (
            <BlurView
              tint={isLight ? 'systemMaterialLight' : 'systemMaterialDark'}
              intensity={72}
              style={StyleSheet.absoluteFill}
            />
          )}
          {Platform.OS === 'ios' && (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: cardBg }]}
            />
          )}

          {/* Subtle top accent lip */}
          <View style={[styles.topStrip, { backgroundColor: visuals.color }]} />

          {/* App Logo Medallion + Corner Tone Badge */}
          <View style={styles.medallionWrap}>
            <View
              style={[
                styles.medallionHalo,
                {
                  backgroundColor: visuals.haloBg,
                  borderColor: visuals.borderTint,
                },
              ]}
            >
              <View style={[styles.medallionCore, { borderColor: visuals.borderTint }]}>
                <Image source={APP_ICON} style={styles.medallionLogo} resizeMode="cover" />
              </View>
              <View
                style={[
                  styles.cornerBadge,
                  {
                    backgroundColor: visuals.color,
                    borderColor: isLight ? '#FFFFFF' : '#1C1C1E',
                  },
                ]}
              >
                <Ionicons name={visuals.icon} size={11} color="#FFFFFF" />
              </View>
            </View>
          </View>

          <View style={[styles.tagPill, { backgroundColor: visuals.badgeBg }]}>
            <Text style={[styles.tagText, { color: visuals.color }]}>
              {visuals.tag}
            </Text>
          </View>

          {!!current.title && (
            <Text style={[styles.title, { color: t.text }]}>{current.title}</Text>
          )}

          {!!current.message && (
            <ScrollView
              style={styles.messageScroll}
              contentContainerStyle={{ paddingHorizontal: 4 }}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <Text style={[styles.message, { color: t.textSecondary }]}>
                {current.message}
              </Text>
            </ScrollView>
          )}

          {isMenuLayout ? (
            <ScrollView
              style={styles.actionsScroll}
              contentContainerStyle={styles.actionsStack}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {orderedButtons.map(renderButton)}
            </ScrollView>
          ) : (
            <View
              style={[
                styles.actionsWrap,
                isRowLayout ? styles.actionsRow : styles.actionsStack,
              ]}
            >
              {orderedButtons.map(renderButton)}
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  card: {
    width: '100%',
    maxWidth: 344,
    maxHeight: '86%',
    borderRadius: 30,
    borderCurve: Platform.OS === 'ios' ? 'continuous' : undefined,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.30,
    shadowRadius: 30,
    elevation: 22,
  },
  topStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3.5,
  },
  medallionWrap: {
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallionHalo: {
    width: 74,
    height: 74,
    borderRadius: 24,
    borderCurve: Platform.OS === 'ios' ? 'continuous' : undefined,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallionCore: {
    width: 56,
    height: 56,
    borderRadius: 17,
    borderCurve: Platform.OS === 'ios' ? 'continuous' : undefined,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  medallionLogo: {
    width: '100%',
    height: '100%',
  },
  cornerBadge: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  tagText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 19,
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  messageScroll: {
    maxHeight: 190,
    width: '100%',
  },
  message: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  actionsWrap: {
    width: '100%',
    marginTop: 20,
    gap: 10,
  },
  actionsScroll: {
    width: '100%',
    maxHeight: 280,
    marginTop: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionsStack: {
    flexDirection: 'column',
    gap: 10,
  },
  btnFlex: {
    flex: 1,
  },
  btnBase: {
    height: 48,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  btnPrimary: {
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
  btnLabelMedium: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
  },
  btnLabelBold: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
  },
});
