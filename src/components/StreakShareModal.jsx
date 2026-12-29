import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { LiquidGlass, withAlpha } from './LiquidGlass';
import { shareWakeStreak } from '../services/reviewAndShare';
import { useTranslation } from '../hooks/useTranslation';

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MORNIX_ICON = require('../../assets/icon.png');

function buildShareMessage({ streak, bestStreak, onTimeRate, total }) {
  const headline =
    streak > 0
      ? `🔥 ${streak}-day on-time wake-up streak on Mornix!`
      : `⏰ Tracking my morning progress with Mornix!`;

  const details = [
    `On-time rate: ${onTimeRate}%`,
    bestStreak > 0 ? `Best streak: ${bestStreak} days` : null,
    total > 0 ? `Total mornings: ${total}` : null,
    '',
    'Zero ads. Zero subscriptions. Free forever.',
    'https://mornix-swart.vercel.app/',
  ]
    .filter(Boolean)
    .join('\n');

  return `${headline}\n${details}`;
}

function buildSevenDayPills(dailyData, streak) {
  const safeStreak = Math.max(0, Math.round(Number(streak) || 0));
  const recent = Array.isArray(dailyData) ? dailyData.slice(-7) : [];
  const hasLogs = recent.some((day) => Number(day?.total) > 0);

  if (recent.length > 0 && hasLogs) {
    const padded = [];
    if (recent.length < 7) {
      const missing = 7 - recent.length;
      const today = new Date();
      for (let i = 6; i >= recent.length; i -= 1) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        padded.push({
          key: `pad-${i}`,
          label: WEEKDAY_INITIALS[d.getDay()],
          status: i < missing && i >= 7 - safeStreak ? 'lit' : 'idle',
          isToday: false,
        });
      }
    }

    recent.forEach((day, idx) => {
      const onTime = Number(day?.onTime) || 0;
      const total = Number(day?.total) || 0;
      const short = typeof day?.shortDate === 'string' ? day.shortDate.trim() : '';
      const label = short ? short.charAt(0).toUpperCase() : WEEKDAY_INITIALS[idx % 7];
      const isLast = idx === recent.length - 1;
      padded.push({
        key: day?.dateKey || `day-${idx}`,
        label,
        status: onTime > 0 ? 'lit' : total > 0 ? 'snoozed' : 'idle',
        isToday: isLast,
      });
    });

    return padded.slice(-7);
  }

  const today = new Date();
  const litCount = Math.min(7, safeStreak);
  return Array.from({ length: 7 }, (_, idx) => {
    const daysAgo = 6 - idx;
    const d = new Date(today);
    d.setDate(today.getDate() - daysAgo);
    return {
      key: `fallback-${idx}`,
      label: WEEKDAY_INITIALS[d.getDay()],
      status: daysAgo < litCount ? 'lit' : 'idle',
      isToday: daysAgo === 0,
    };
  });
}

function getMomentumTag(streak, onTimeRate) {
  if (streak >= 30) return 'UNSTOPPABLE';
  if (streak >= 14) return 'IRON DISCIPLINE';
  if (streak >= 7) return 'ON FIRE';
  if (streak >= 3) return 'BUILDING MOMENTUM';
  if (streak > 0) return 'STREAK ACTIVE';
  if (onTimeRate >= 80) return 'STRONG START';
  return 'FRESH CHAPTER';
}

export default function StreakShareModal({
  visible,
  onClose,
  theme = {},
  streak = 0,
  bestStreak = 0,
  onTimeRate = 0,
  total = 0,
  dailyData = [],
  haptic,
}) {
  const cardRef = useRef(null);
  const { width: windowWidth } = useWindowDimensions();
  const [busyAction, setBusyAction] = useState(null);
  const { t } = useTranslation();

  const isDark = theme.isDark !== false;
  const safeStreak = Math.max(0, Math.round(Number(streak) || 0));
  const safeBestStreak = Math.max(safeStreak, Math.round(Number(bestStreak) || 0));
  const safeOnTimeRate = Math.max(0, Math.min(100, Math.round(Number(onTimeRate) || 0)));
  const safeTotal = Math.max(0, Math.round(Number(total) || 0));

  const accent = theme.accent || '#5B8DEF';
  const accentEnd = theme.accentGradEnd || '#8B7EF8';
  const warmPrimary = safeStreak > 0 ? '#FF9F1C' : accent;
  const warmSecondary = safeStreak > 0 ? '#FF5E3A' : accentEnd;
  const warmGlow = safeStreak > 0 ? '#FFB84D' : accent;
  const cardWidth = Math.min(Math.max(280, windowWidth - 40), 348);

  const weekPills = useMemo(
    () => buildSevenDayPills(dailyData, safeStreak),
    [dailyData, safeStreak]
  );

  const momentumTag = getMomentumTag(safeStreak, safeOnTimeRate);
  const sharePayload = useMemo(
    () => ({
      streak: safeStreak,
      bestStreak: safeBestStreak,
      onTimeRate: safeOnTimeRate,
      total: safeTotal,
    }),
    [safeStreak, safeBestStreak, safeOnTimeRate, safeTotal]
  );

  const handleClose = () => {
    if (busyAction) return;
    haptic?.('light');
    onClose?.();
  };

  const handleShareWhatsApp = async () => {
    if (busyAction) return;
    haptic?.('medium');
    setBusyAction('whatsapp');
    try {
      const message = buildShareMessage(sharePayload);
      if (Platform.OS !== 'web') {
        const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(message)}`;
        try {
          await Linking.openURL(whatsappUrl);
          return;
        } catch {
          // WhatsApp unavailable or blocked — fall back to native share sheet
        }
      }
      await shareWakeStreak(sharePayload);
    } finally {
      setBusyAction(null);
    }
  };

  const handleShareAnywhere = async () => {
    if (busyAction) return;
    haptic?.('medium');
    setBusyAction('anywhere');
    try {
      if (Platform.OS !== 'web' && cardRef.current) {
        let captureRef = null;
        try {
          const viewShot = require('react-native-view-shot');
          captureRef = viewShot?.captureRef || viewShot?.default?.captureRef || null;
        } catch {
          captureRef = null;
        }

        if (captureRef && Sharing?.isAvailableAsync && Sharing?.shareAsync) {
          try {
            const sharingAvailable = await Sharing.isAvailableAsync();
            if (sharingAvailable) {
              const uri = await captureRef(cardRef, {
                format: 'png',
                quality: 1,
                result: 'tmpfile',
              });
              if (uri) {
                await Sharing.shareAsync(uri, {
                  mimeType: 'image/png',
                  dialogTitle: 'Share your Mornix streak',
                });
                return;
              }
            }
          } catch {
            // Gracefully fall back to text share if capture/sharing fails
          }
        }
      }

      await shareWakeStreak(sharePayload);
    } finally {
      setBusyAction(null);
    }
  };

  const primaryText = isDark ? '#F8FAFF' : '#0F172A';
  const secondaryText = isDark ? 'rgba(220,232,255,0.78)' : 'rgba(15,23,42,0.68)';
  const mutedText = isDark ? 'rgba(190,208,242,0.62)' : 'rgba(15,23,42,0.52)';
  const rimColors = isDark
    ? ['transparent', 'rgba(255,255,255,0.44)', 'rgba(255,255,255,0.12)', 'transparent']
    : ['transparent', 'rgba(255,255,255,0.96)', 'rgba(255,255,255,0.6)', 'transparent'];

  const cardShadowStyle =
    Platform.OS === 'web'
      ? {
          boxShadow: isDark
            ? `0px 24px 48px ${withAlpha(warmPrimary, 0.24)}`
            : `0px 20px 40px rgba(15,23,42,0.14)`,
        }
      : {
          shadowColor: isDark ? warmPrimary : '#0F172A',
          shadowOpacity: isDark ? 0.34 : 0.16,
          shadowRadius: 28,
          shadowOffset: { width: 0, height: 14 },
          elevation: 12,
        };

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close share card"
        />

        {/* Soft scrim tint matching theme */}
        <LinearGradient
          pointerEvents="none"
          colors={
            isDark
              ? ['rgba(4,7,14,0.84)', 'rgba(8,12,24,0.90)', 'rgba(4,7,14,0.92)']
              : ['rgba(226,234,250,0.82)', 'rgba(241,245,255,0.88)', 'rgba(220,230,248,0.90)']
          }
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={[styles.sheetColumn, { width: cardWidth }]}>
            {/* Top header bar with clean Close pill */}
            <View style={styles.topRow}>
              <Text style={[styles.modalTitle, { color: primaryText }]}>
                {t('streakModal.title', 'Wake Streak')}
              </Text>
              <Pressable
                onPress={handleClose}
                accessibilityRole="button"
                accessibilityLabel={t('common.close', 'Close')}
                style={({ pressed }) => [
                  styles.closeBtnWrap,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <LiquidGlass
                  tint={isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.84)'}
                  intensity="pill"
                  radius={999}
                  borderColor={
                    isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.10)'
                  }
                  style={styles.closeBtnGlass}
                >
                  <Ionicons name="close" size={18} color={primaryText} />
                </LiquidGlass>
              </Pressable>
            </View>

            {/* Capturable Duolingo-style Liquid Glass Streak Card */}
            <View
              ref={cardRef}
              collapsable={false}
              style={[
                styles.cardShell,
                cardShadowStyle,
                {
                  borderColor: isDark
                    ? withAlpha(warmGlow, 0.44)
                    : withAlpha(warmPrimary, 0.30),
                  backgroundColor: isDark ? '#0B1020' : '#F4F7FF',
                },
              ]}
            >
              {/* Rich atmospheric gradient base */}
              <LinearGradient
                pointerEvents="none"
                colors={
                  isDark
                    ? safeStreak > 0
                      ? ['#1A1221', '#11162B', '#090D18']
                      : ['#121A33', '#0D1426', '#090D18']
                    : safeStreak > 0
                      ? ['#FFF4E6', '#F8F9FF', '#EEF3FF']
                      : ['#EEF3FF', '#F8FAFF', '#E9F0FF']
                }
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Diagonal liquid refraction wash */}
              <LinearGradient
                pointerEvents="none"
                colors={
                  isDark
                    ? [
                        withAlpha(warmPrimary, 0.24),
                        'rgba(255,255,255,0.03)',
                        withAlpha(accentEnd, 0.16),
                      ]
                    : [
                        withAlpha(warmPrimary, 0.16),
                        'rgba(255,255,255,0.55)',
                        withAlpha(accent, 0.12),
                      ]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Ambient glow orbs inside card (no BlurView) */}
              <View
                pointerEvents="none"
                style={[
                  styles.cardOrbTop,
                  {
                    backgroundColor: warmPrimary,
                    opacity: isDark ? 0.28 : 0.18,
                  },
                ]}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.cardOrbLeft,
                  {
                    backgroundColor: warmSecondary,
                    opacity: isDark ? 0.18 : 0.10,
                  },
                ]}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.cardOrbBottom,
                  {
                    backgroundColor: accentEnd,
                    opacity: isDark ? 0.22 : 0.14,
                  },
                ]}
              />

              {/* Optical inner bevel + specular hairline rims */}
              <View
                pointerEvents="none"
                style={[
                  styles.cardInnerBevel,
                  {
                    borderColor: isDark
                      ? 'rgba(255,255,255,0.12)'
                      : 'rgba(255,255,255,0.88)',
                  },
                ]}
              />
              <LinearGradient
                pointerEvents="none"
                colors={rimColors}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.cardTopRim}
              />

              <View style={styles.cardBody}>
                {/* Momentum Eyebrow Pill */}
                <View
                  style={[
                    styles.eyebrowPill,
                    {
                      backgroundColor: isDark
                        ? withAlpha(warmPrimary, 0.18)
                        : withAlpha(warmPrimary, 0.14),
                      borderColor: isDark
                        ? withAlpha(warmGlow, 0.42)
                        : withAlpha(warmPrimary, 0.30),
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.eyebrowDot,
                      { backgroundColor: safeStreak > 0 ? '#FFB84D' : accent },
                    ]}
                  />
                  <Text
                    style={[
                      styles.eyebrowText,
                      { color: isDark ? (safeStreak > 0 ? '#FFD080' : '#B9D0FF') : warmSecondary },
                    ]}
                  >
                    {momentumTag}
                  </Text>
                </View>

                {/* Layered Glass Flame Halo */}
                <View style={styles.flameStage}>
                  <View
                    style={[
                      styles.haloOuter,
                      {
                        backgroundColor: withAlpha(warmPrimary, isDark ? 0.13 : 0.10),
                        borderColor: withAlpha(warmGlow, isDark ? 0.26 : 0.22),
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.haloMiddle,
                      {
                        backgroundColor: withAlpha(warmSecondary, isDark ? 0.16 : 0.12),
                        borderColor: withAlpha(warmGlow, isDark ? 0.42 : 0.34),
                      },
                    ]}
                  />
                  <LinearGradient
                    colors={
                      safeStreak > 0
                        ? ['#FFD166', '#FF9F1C', '#FF5E3A']
                        : [accent, accentEnd]
                    }
                    start={{ x: 0.2, y: 0 }}
                    end={{ x: 0.8, y: 1 }}
                    style={[
                      styles.flameCore,
                      {
                        shadowColor: warmPrimary,
                        shadowOpacity: isDark ? 0.58 : 0.32,
                        shadowRadius: 20,
                        shadowOffset: { width: 0, height: 8 },
                        elevation: 8,
                      },
                    ]}
                  >
                    <LinearGradient
                      pointerEvents="none"
                      colors={['rgba(255,255,255,0.46)', 'rgba(255,255,255,0.08)', 'transparent']}
                      start={{ x: 0.15, y: 0 }}
                      end={{ x: 0.75, y: 0.75 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: 38 }]}
                    />
                    <Ionicons
                      name={safeStreak > 0 ? 'flame' : 'sunny'}
                      size={40}
                      color="#FFFFFF"
                    />
                  </LinearGradient>
                </View>

                {/* Hero Streak Headline */}
                {safeStreak > 0 ? (
                  <View style={styles.headlineWrap}>
                    <Text style={[styles.streakNumber, { color: primaryText }]}>
                      {safeStreak}
                    </Text>
                    <Text
                      style={[
                        styles.streakTitle,
                        { color: isDark ? '#FFD080' : warmSecondary },
                      ]}
                    >
                      {t('streakModal.dayStreak', 'Day Streak').toUpperCase()}
                    </Text>
                    <Text style={[styles.streakSub, { color: secondaryText }]}>
                      Waking up on time, day after day
                    </Text>
                  </View>
                ) : (
                  <View style={styles.headlineWrap}>
                    <Text style={[styles.progressTitle, { color: primaryText }]}>
                      {t('streakModal.morningProgress', 'Morning Progress').toUpperCase()}
                    </Text>
                    <Text style={[styles.streakSub, { color: secondaryText }]}>
                      Every early wake builds momentum
                    </Text>
                  </View>
                )}

                {/* Mini 7-Day Visual Pill Row */}
                <View
                  style={[
                    styles.weekStrip,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(255,255,255,0.72)',
                      borderColor: isDark
                        ? 'rgba(255,255,255,0.12)'
                        : 'rgba(15,23,42,0.07)',
                    },
                  ]}
                >
                  {weekPills.map((day) => {
                    const isLit = day.status === 'lit';
                    const isSnoozed = day.status === 'snoozed';
                    return (
                      <View key={day.key} style={styles.dayColumn}>
                        <View
                          style={[
                            styles.dayPill,
                            isLit
                              ? {
                                  borderColor: 'rgba(255,255,255,0.46)',
                                  shadowColor: '#FF9F1C',
                                  shadowOpacity: isDark ? 0.5 : 0.25,
                                  shadowRadius: 8,
                                  shadowOffset: { width: 0, height: 3 },
                                  elevation: 3,
                                }
                              : isSnoozed
                                ? {
                                    backgroundColor: withAlpha(accent, isDark ? 0.26 : 0.16),
                                    borderColor: withAlpha(accent, 0.45),
                                  }
                                : {
                                    backgroundColor: isDark
                                      ? 'rgba(255,255,255,0.06)'
                                      : 'rgba(15,23,42,0.05)',
                                    borderColor: isDark
                                      ? 'rgba(255,255,255,0.10)'
                                      : 'rgba(15,23,42,0.08)',
                                  },
                          ]}
                        >
                          {isLit ? (
                            <>
                              <LinearGradient
                                colors={['#FFD166', '#FF9F1C', '#FF5E3A']}
                                start={{ x: 0.2, y: 0 }}
                                end={{ x: 0.8, y: 1 }}
                                style={[StyleSheet.absoluteFill, { borderRadius: 12 }]}
                              />
                              <Ionicons name="flame" size={14} color="#FFFFFF" />
                            </>
                          ) : isSnoozed ? (
                            <View
                              style={[
                                styles.dayInnerDot,
                                { backgroundColor: accent },
                              ]}
                            />
                          ) : (
                            <View
                              style={[
                                styles.dayInnerDot,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(255,255,255,0.20)'
                                    : 'rgba(15,23,42,0.18)',
                                },
                              ]}
                            />
                          )}
                        </View>
                        <Text
                          style={[
                            styles.dayLabel,
                            {
                              color: isLit
                                ? isDark
                                  ? '#FFD080'
                                  : warmSecondary
                                : mutedText,
                              fontFamily: day.isToday
                                ? 'Ubuntu_700Bold'
                                : 'Ubuntu_500Medium',
                            },
                          ]}
                        >
                          {day.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {/* 3 Compact Frosted Stat Pills */}
                <View style={styles.statsRow}>
                  <View
                    style={[
                      styles.statPill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.075)'
                          : 'rgba(255,255,255,0.78)',
                        borderColor: isDark
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(255,255,255,0.94)',
                      },
                    ]}
                  >
                    <LinearGradient
                      pointerEvents="none"
                      colors={
                        isDark
                          ? ['rgba(255,255,255,0.10)', 'transparent']
                          : ['rgba(255,255,255,0.85)', 'transparent']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: 16 }]}
                    />
                    <Text style={[styles.statPillValue, { color: primaryText }]}>
                      {safeOnTimeRate}%
                    </Text>
                    <Text style={[styles.statPillLabel, { color: mutedText }]}>
                      {t('streakModal.onTime', 'On Time')}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statPill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.075)'
                          : 'rgba(255,255,255,0.78)',
                        borderColor: isDark
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(255,255,255,0.94)',
                      },
                    ]}
                  >
                    <LinearGradient
                      pointerEvents="none"
                      colors={
                        isDark
                          ? ['rgba(255,255,255,0.10)', 'transparent']
                          : ['rgba(255,255,255,0.85)', 'transparent']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: 16 }]}
                    />
                    <Text style={[styles.statPillValue, { color: primaryText }]}>
                      {safeBestStreak}d
                    </Text>
                    <Text style={[styles.statPillLabel, { color: mutedText }]}>
                      {t('streakModal.best', 'Best')}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statPill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.075)'
                          : 'rgba(255,255,255,0.78)',
                        borderColor: isDark
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(255,255,255,0.94)',
                      },
                    ]}
                  >
                    <LinearGradient
                      pointerEvents="none"
                      colors={
                        isDark
                          ? ['rgba(255,255,255,0.10)', 'transparent']
                          : ['rgba(255,255,255,0.85)', 'transparent']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={[StyleSheet.absoluteFill, { borderRadius: 16 }]}
                    />
                    <Text style={[styles.statPillValue, { color: primaryText }]}>
                      {safeTotal}
                    </Text>
                    <Text style={[styles.statPillLabel, { color: mutedText }]}>
                      {t('streakModal.logged', 'Logged')}
                    </Text>
                  </View>
                </View>

                {/* Mornix Footer Badge */}
                <View
                  style={[
                    styles.footerBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(15,23,42,0.045)',
                      borderColor: isDark
                        ? 'rgba(255,255,255,0.12)'
                        : 'rgba(15,23,42,0.07)',
                    },
                  ]}
                >
                  <View style={styles.crestWrap}>
                    <Image source={MORNIX_ICON} style={styles.crestImg} resizeMode="cover" />
                  </View>
                  <Text
                    style={[styles.footerText, { color: secondaryText }]}
                    numberOfLines={1}
                  >
                    {t('streakModal.zeroAdsFooter', 'Mornix — Zero ads. Offline-first.')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionsWrap}>
              {/* Green-Emerald Liquid Glass WhatsApp Pill Button */}
              <Pressable
                onPress={handleShareWhatsApp}
                disabled={Boolean(busyAction)}
                accessibilityRole="button"
                accessibilityLabel="Share streak to WhatsApp"
                style={({ pressed }) => [
                  styles.whatsappBtn,
                  Platform.OS === 'web'
                    ? { boxShadow: '0px 6px 18px rgba(16,185,129,0.36)' }
                    : null,
                  {
                    opacity: busyAction && busyAction !== 'whatsapp' ? 0.6 : pressed ? 0.84 : 1,
                    transform: [{ scale: pressed ? 0.985 : 1 }],
                  },
                ]}
              >
                <LinearGradient
                  colors={['#1ED760', '#10B981', '#059669']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  pointerEvents="none"
                  colors={['rgba(255,255,255,0.34)', 'rgba(255,255,255,0.05)', 'transparent']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0.7, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  pointerEvents="none"
                  colors={['transparent', 'rgba(255,255,255,0.68)', 'transparent']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.btnTopRim}
                />
                {busyAction === 'whatsapp' ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="logo-whatsapp" size={19} color="#FFFFFF" />
                )}
                <Text style={styles.whatsappBtnText}>
                  {t('streakModal.shareWhatsApp', 'Share on WhatsApp')}
                </Text>
              </Pressable>

              {/* Frosted Liquid Glass Share Anywhere Pill Button */}
              <Pressable
                onPress={handleShareAnywhere}
                disabled={Boolean(busyAction)}
                accessibilityRole="button"
                accessibilityLabel="Share streak anywhere"
                style={({ pressed }) => [
                  {
                    opacity: busyAction && busyAction !== 'anywhere' ? 0.6 : pressed ? 0.82 : 1,
                    transform: [{ scale: pressed ? 0.985 : 1 }],
                  },
                ]}
              >
                <LiquidGlass
                  tint={isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.86)'}
                  intensity="pill"
                  radius={999}
                  accentColor={accent}
                  borderColor={
                    isDark ? 'rgba(210,226,255,0.24)' : 'rgba(15,23,42,0.10)'
                  }
                  style={styles.secondaryBtn}
                >
                  {busyAction === 'anywhere' ? (
                    <ActivityIndicator size="small" color={primaryText} />
                  ) : (
                    <Ionicons name="share-outline" size={18} color={primaryText} />
                  )}
                  <Text style={[styles.secondaryBtnText, { color: primaryText }]}>
                    {t('streakModal.shareAnywhere', 'Share Anywhere')}
                  </Text>
                </LiquidGlass>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  sheetColumn: {
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 17,
    letterSpacing: -0.2,
  },
  closeBtnWrap: {
    borderRadius: 999,
  },
  closeBtnGlass: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardShell: {
    borderRadius: 30,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  cardOrbTop: {
    position: 'absolute',
    top: -70,
    alignSelf: 'center',
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  cardOrbLeft: {
    position: 'absolute',
    top: 84,
    left: -74,
    width: 170,
    height: 170,
    borderRadius: 85,
  },
  cardOrbBottom: {
    position: 'absolute',
    bottom: -86,
    right: -54,
    width: 210,
    height: 210,
    borderRadius: 105,
  },
  cardInnerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 29,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardTopRim: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1.4,
  },
  cardBody: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 20,
    alignItems: 'center',
    gap: 16,
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrowText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
  },
  flameStage: {
    width: 118,
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    marginBottom: -4,
  },
  haloOuter: {
    position: 'absolute',
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 1,
  },
  haloMiddle: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1,
  },
  flameCore: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.48)',
    overflow: 'hidden',
  },
  headlineWrap: {
    alignItems: 'center',
    gap: 2,
  },
  streakNumber: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 58,
    lineHeight: 62,
    letterSpacing: -2.4,
    fontVariant: ['tabular-nums'],
  },
  streakTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    letterSpacing: 2.2,
    marginTop: -2,
  },
  progressTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: 0.4,
    textAlign: 'center',
    marginTop: 4,
  },
  streakSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    marginTop: 4,
    textAlign: 'center',
  },
  weekStrip: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  dayColumn: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  dayPill: {
    width: 30,
    height: 30,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dayInnerDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  dayLabel: {
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  statsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
  },
  statPill: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    gap: 2,
  },
  statPillValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 17,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  statPillLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 9.5,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  footerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingLeft: 7,
    paddingRight: 13,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 2,
  },
  crestWrap: {
    width: 22,
    height: 22,
    borderRadius: 7,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  crestImg: {
    width: '100%',
    height: '100%',
  },
  footerText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.25,
  },
  actionsWrap: {
    gap: 10,
  },
  whatsappBtn: {
    height: 52,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#10B981',
    shadowOpacity: 0.36,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  btnTopRim: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.2,
  },
  whatsappBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  secondaryBtn: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  secondaryBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
    letterSpacing: 0.2,
  },
});
