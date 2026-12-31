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
import { isLightSurface, withAlpha } from './LiquidGlass';
import { shareWakeStreak } from '../services/reviewAndShare';
import { useTranslation } from '../hooks/useTranslation';

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DIAL_TICKS = Array.from({ length: 19 }, (_, i) => i);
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

function buildMilestoneBadges(bestStreak, total) {
  return [
    { id: 'init', label: 'FIRST WAKE', code: '01', icon: 'sunny-outline', unlocked: total >= 1 },
    { id: 'd3', label: '3D IGNITION', code: '03', icon: 'flash-outline', unlocked: bestStreak >= 3 },
    { id: 'd7', label: '7D STREAK', code: '07', icon: 'flame-outline', unlocked: bestStreak >= 7 },
    { id: 'd30', label: '30D IRON', code: '30', icon: 'shield-checkmark-outline', unlocked: bestStreak >= 30 },
  ];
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
  const bg = theme.bg || (isDark ? '#000000' : '#F2F2F7');
  const card = theme.card || (isDark ? '#1C1C1E' : '#FFFFFF');
  const cardElevated = theme.cardElevated || card;
  const surfaceSunken = theme.surfaceSunken || bg;
  const cardBorder =
    theme.cardBorder || (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60, 60, 67, 0.10)');
  const primaryText = theme.text || (isDark ? '#FAFAF9' : '#000000');
  const secondaryText = theme.textSecondary || (isDark ? '#B4B4BF' : '#4A4A55');
  const mutedText = theme.textMuted || (isDark ? '#72727F' : '#7A7A86');
  const accent = theme.accent || (isDark ? '#0A84FF' : '#007AFF');
  const secondary = theme.secondary || accent;
  const accentEnd = theme.accentGradEnd || secondary || accent;
  const success = theme.success || '#30D158';
  const subtleLine = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(60, 60, 67, 0.08)';
  const tickColor = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(60, 60, 67, 0.16)';

  const safeStreak = Math.max(0, Math.round(Number(streak) || 0));
  const safeBestStreak = Math.max(safeStreak, Math.round(Number(bestStreak) || 0));
  const safeOnTimeRate = Math.max(0, Math.min(100, Math.round(Number(onTimeRate) || 0)));
  const safeTotal = Math.max(0, Math.round(Number(total) || 0));

  const signalPrimary = safeStreak > 0 ? secondary : accent;
  const signalEnd = safeStreak > 0 ? accent : accentEnd;
  const signalInk = isLightSurface(signalPrimary) ? '#000000' : '#FFFFFF';
  const successInk = isLightSurface(success) ? '#0B1812' : '#FFFFFF';
  const cardWidth = Math.min(Math.max(280, windowWidth - 36), 356);

  const weekPills = useMemo(
    () => buildSevenDayPills(dailyData, safeStreak),
    [dailyData, safeStreak]
  );

  const badges = useMemo(
    () => buildMilestoneBadges(safeBestStreak, safeTotal),
    [safeBestStreak, safeTotal]
  );

  const momentumTag = getMomentumTag(safeStreak, safeOnTimeRate);
  const serialCode = `MX-${String(safeTotal).padStart(3, '0')}`;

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

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor: isDark
              ? 'rgba(4,4,6,0.90)'
              : 'rgba(20,18,16,0.58)',
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close share card"
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={[styles.sheetColumn, { width: cardWidth }]}>
            {/* Modal Header Bar */}
            <View style={styles.topRow}>
              <View style={styles.topTitleGroup}>
                <View style={styles.eyebrowInline}>
                  <View style={[styles.ledDot, { backgroundColor: signalPrimary }]} />
                  <Text style={[styles.headerEyebrow, { color: '#FFFFFF', opacity: 0.72 }]}>
                    COLLECTIBLE · {serialCode}
                  </Text>
                </View>
                <Text style={[styles.modalTitle, { color: '#FFFFFF' }]}>
                  {t('streakModal.title', 'Wake Streak')}
                </Text>
              </View>

              <Pressable
                onPress={handleClose}
                accessibilityRole="button"
                accessibilityLabel="Close share card"
                style={({ pressed }) => [
                  styles.closeIconKey,
                  {
                    backgroundColor: cardElevated,
                    borderColor: cardBorder,
                    opacity: pressed ? 0.78 : 1,
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                  },
                ]}
              >
                <Ionicons name="close" size={18} color={primaryText} />
              </Pressable>
            </View>

            {/* Capturable Precision Matte Collectible Share Card */}
            <View
              ref={cardRef}
              collapsable={false}
              style={[
                styles.cardShell,
                {
                  backgroundColor: card,
                  borderColor: withAlpha(signalPrimary, isDark ? 0.42 : 0.34),
                },
              ]}
            >
              {/* Signature Top Accent Strip */}
              <LinearGradient
                pointerEvents="none"
                colors={[signalPrimary, signalEnd]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.topAccentRail}
              />

              {/* Subtle Inner Machined Hairline Frame */}
              <View
                pointerEvents="none"
                style={[styles.innerFrame, { borderColor: subtleLine }]}
              />

              {/* Machined Corner Calibration Ticks */}
              <View
                pointerEvents="none"
                style={[styles.cornerTick, styles.tickTR, { backgroundColor: tickColor }]}
              />
              <View
                pointerEvents="none"
                style={[styles.cornerTick, styles.tickBL, { backgroundColor: tickColor }]}
              />

              <View style={styles.cardBody}>
                {/* Serial / Momentum Header Row */}
                <View style={styles.cardMetaRow}>
                  <View
                    style={[
                      styles.momentumTag,
                      {
                        backgroundColor: withAlpha(signalPrimary, isDark ? 0.14 : 0.11),
                        borderColor: withAlpha(signalPrimary, 0.42),
                      },
                    ]}
                  >
                    <View
                      style={[styles.tagLed, { backgroundColor: signalPrimary }]}
                    />
                    <Text style={[styles.momentumText, { color: signalPrimary }]}>
                      {momentumTag}
                    </Text>
                  </View>

                  <Text style={[styles.serialText, { color: mutedText }]}>
                    UNIT · {serialCode}
                  </Text>
                </View>

                {/* Dial Calibration Tick Ruler */}
                <View style={styles.rulerRow}>
                  {DIAL_TICKS.map((tick) => {
                    const isMajor = tick % 6 === 0;
                    const isMid = tick % 3 === 0;
                    return (
                      <View
                        key={tick}
                        style={[
                          styles.rulerTick,
                          {
                            height: isMajor ? 8 : isMid ? 5 : 3,
                            backgroundColor: isMajor ? signalPrimary : tickColor,
                          },
                        ]}
                      />
                    );
                  })}
                </View>

                {/* Hero Streak Display */}
                <View style={styles.heroBlock}>
                  <View
                    style={[
                      styles.emblemBox,
                      {
                        backgroundColor: surfaceSunken,
                        borderColor: withAlpha(signalPrimary, 0.45),
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={[signalPrimary, signalEnd]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.emblemInner}
                    >
                      <Ionicons
                        name={safeStreak > 0 ? 'flame' : 'sunny'}
                        size={26}
                        color={signalInk}
                      />
                    </LinearGradient>
                  </View>

                  {safeStreak > 0 ? (
                    <View style={styles.heroTextCol}>
                      <Text style={[styles.streakNumber, { color: primaryText }]}>
                        {safeStreak}
                      </Text>
                      <Text style={[styles.streakTitle, { color: signalPrimary }]}>
                        {t('streakModal.dayStreak', 'Day Streak').toUpperCase()}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.heroTextCol}>
                      <Text style={[styles.progressTitle, { color: primaryText }]}>
                        {t('streakModal.morningProgress', 'Morning Progress').toUpperCase()}
                      </Text>
                      <Text style={[styles.progressSub, { color: secondaryText }]}>
                        Every early wake builds momentum
                      </Text>
                    </View>
                  )}
                </View>

                {safeStreak > 0 && (
                  <Text style={[styles.heroCaption, { color: secondaryText }]}>
                    Waking up on time, day after day
                  </Text>
                )}

                {/* 7-Day Precision Indicator Matrix */}
                <View
                  style={[
                    styles.weekStrip,
                    {
                      backgroundColor: surfaceSunken,
                      borderColor: cardBorder,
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
                            styles.daySquare,
                            isLit
                              ? {
                                  borderColor: withAlpha(signalPrimary, 0.72),
                                }
                              : isSnoozed
                                ? {
                                    backgroundColor: withAlpha(accent, isDark ? 0.16 : 0.12),
                                    borderColor: withAlpha(accent, 0.45),
                                  }
                                : {
                                    backgroundColor: card,
                                    borderColor: subtleLine,
                                  },
                          ]}
                        >
                          {isLit ? (
                            <>
                              <LinearGradient
                                colors={[signalPrimary, signalEnd]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={StyleSheet.absoluteFill}
                              />
                              <Ionicons name="flame" size={13} color={signalInk} />
                            </>
                          ) : isSnoozed ? (
                            <View style={[styles.dayDot, { backgroundColor: accent }]} />
                          ) : (
                            <View style={[styles.dayDot, { backgroundColor: tickColor }]} />
                          )}
                        </View>
                        <Text
                          style={[
                            styles.dayLabel,
                            {
                              color: isLit
                                ? signalPrimary
                                : day.isToday
                                  ? primaryText
                                  : mutedText,
                            },
                          ]}
                        >
                          {day.label}
                        </Text>
                        <View
                          style={[
                            styles.todayPip,
                            {
                              backgroundColor: day.isToday ? signalPrimary : 'transparent',
                            },
                          ]}
                        />
                      </View>
                    );
                  })}
                </View>

                {/* Hairline-Divided 3-Column Metric Console */}
                <View
                  style={[
                    styles.metricsRack,
                    {
                      backgroundColor: surfaceSunken,
                      borderColor: cardBorder,
                    },
                  ]}
                >
                  <View style={styles.metricCell}>
                    <Text style={[styles.metricValue, { color: primaryText }]}>
                      {safeOnTimeRate}%
                    </Text>
                    <Text style={[styles.metricLabel, { color: mutedText }]}>
                      {t('streakModal.onTime', 'On Time').toUpperCase()}
                    </Text>
                  </View>

                  <View style={[styles.metricDivider, { backgroundColor: subtleLine }]} />

                  <View style={styles.metricCell}>
                    <Text style={[styles.metricValue, { color: primaryText }]}>
                      {safeBestStreak}d
                    </Text>
                    <Text style={[styles.metricLabel, { color: mutedText }]}>
                      {t('streakModal.best', 'Best').toUpperCase()}
                    </Text>
                  </View>

                  <View style={[styles.metricDivider, { backgroundColor: subtleLine }]} />

                  <View style={styles.metricCell}>
                    <Text style={[styles.metricValue, { color: primaryText }]}>
                      {safeTotal}
                    </Text>
                    <Text style={[styles.metricLabel, { color: mutedText }]}>
                      {t('streakModal.logged', 'Logged').toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Milestone Badge Grid */}
                <View style={styles.badgeSection}>
                  <View style={styles.badgeSectionHeader}>
                    <Text style={[styles.badgeSectionLabel, { color: mutedText }]}>
                      MILESTONES
                    </Text>
                    <Text style={[styles.badgeSectionCount, { color: signalPrimary }]}>
                      {badges.filter((b) => b.unlocked).length}/{badges.length}
                    </Text>
                  </View>
                  <View style={styles.badgeGrid}>
                    {badges.map((badge) => (
                      <View
                        key={badge.id}
                        style={[
                          styles.badgeTile,
                          {
                            backgroundColor: badge.unlocked
                              ? withAlpha(signalPrimary, isDark ? 0.13 : 0.09)
                              : surfaceSunken,
                            borderColor: badge.unlocked
                              ? withAlpha(signalPrimary, 0.45)
                              : subtleLine,
                          },
                        ]}
                      >
                        <View style={styles.badgeTileTop}>
                          <View style={styles.badgeIconGroup}>
                            <Ionicons
                              name={badge.icon}
                              size={13}
                              color={badge.unlocked ? signalPrimary : mutedText}
                            />
                            <Text
                              style={[
                                styles.badgeNum,
                                { color: badge.unlocked ? signalPrimary : mutedText },
                              ]}
                            >
                              {badge.code}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.badgeLed,
                              {
                                backgroundColor: badge.unlocked ? signalPrimary : tickColor,
                              },
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.badgeCode,
                            { color: badge.unlocked ? primaryText : mutedText },
                          ]}
                          numberOfLines={1}
                        >
                          {badge.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Mornix Precision Footer Strip */}
                <View style={[styles.footerStrip, { borderTopColor: subtleLine }]}>
                  <View style={styles.brandLockup}>
                    <View style={[styles.crestWrap, { borderColor: cardBorder }]}>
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
            </View>

            {/* Tactile Hardware Key Deck */}
            <View style={styles.actionsWrap}>
              {/* Primary WhatsApp Share Hardware Key */}
              <Pressable
                onPress={handleShareWhatsApp}
                disabled={Boolean(busyAction)}
                accessibilityRole="button"
                accessibilityLabel="Share streak to WhatsApp"
                style={({ pressed }) => [
                  styles.whatsappBtn,
                  {
                    borderColor: withAlpha(success, 0.55),
                    opacity: busyAction && busyAction !== 'whatsapp' ? 0.6 : pressed ? 0.88 : 1,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                  },
                ]}
              >
                <LinearGradient
                  colors={[success, withAlpha(success, 0.82)]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
                {busyAction === 'whatsapp' ? (
                  <ActivityIndicator size="small" color={successInk} />
                ) : (
                  <Ionicons name="logo-whatsapp" size={18} color={successInk} />
                )}
                <Text style={[styles.whatsappBtnText, { color: successInk }]}>
                  {t('streakModal.shareWhatsApp', 'Share on WhatsApp').toUpperCase()}
                </Text>
              </Pressable>

              {/* Secondary Split Hardware Keys: SHARE + CLOSE */}
              <View style={styles.secondaryKeyRow}>
                <Pressable
                  onPress={handleShareAnywhere}
                  disabled={Boolean(busyAction)}
                  accessibilityRole="button"
                  accessibilityLabel="Share streak anywhere"
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    styles.shareFlex,
                    {
                      backgroundColor: cardElevated,
                      borderColor: cardBorder,
                      opacity: busyAction && busyAction !== 'anywhere' ? 0.6 : pressed ? 0.82 : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  {busyAction === 'anywhere' ? (
                    <ActivityIndicator size="small" color={primaryText} />
                  ) : (
                    <Ionicons name="share-outline" size={16} color={primaryText} />
                  )}
                  <Text style={[styles.secondaryBtnText, { color: primaryText }]} numberOfLines={1}>
                    {t('streakModal.shareAnywhere', 'Share Anywhere').toUpperCase()}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleClose}
                  disabled={Boolean(busyAction)}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.close', 'Close')}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    styles.closeFlex,
                    {
                      backgroundColor: surfaceSunken,
                      borderColor: cardBorder,
                      opacity: busyAction ? 0.55 : pressed ? 0.8 : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <Text style={[styles.secondaryBtnText, { color: secondaryText }]}>
                    {t('common.close', 'Close').toUpperCase()}
                  </Text>
                </Pressable>
              </View>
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
    paddingVertical: 22,
    paddingHorizontal: 16,
  },
  sheetColumn: {
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  topTitleGroup: {
    gap: 2,
  },
  eyebrowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ledDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  headerEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.5,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    letterSpacing: -0.6,
  },
  closeIconKey: {
    width: 36,
    height: 36,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardShell: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  topAccentRail: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  innerFrame: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cornerTick: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickTR: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickBL: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  cardBody: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    gap: 13,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  momentumTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tagLed: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  momentumText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  serialText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  rulerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    height: 9,
  },
  rulerTick: {
    width: 1,
  },
  heroBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 2,
  },
  emblemBox: {
    width: 64,
    height: 64,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemInner: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextCol: {
    flex: 1,
    gap: 1,
  },
  streakNumber: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 58,
    lineHeight: 60,
    letterSpacing: -3,
    fontVariant: ['tabular-nums'],
  },
  streakTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    letterSpacing: 2,
    marginTop: 1,
  },
  progressTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  progressSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  heroCaption: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: -4,
  },
  weekStrip: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dayColumn: {
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  daySquare: {
    width: 30,
    height: 30,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dayDot: {
    width: 6,
    height: 6,
    borderRadius: 2,
  },
  dayLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.4,
  },
  todayPip: {
    width: 10,
    height: 2,
    borderRadius: 1,
    marginTop: -2,
  },
  metricsRack: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 11,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 19,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 1,
  },
  metricDivider: {
    width: 1,
    height: 28,
  },
  badgeSection: {
    gap: 7,
  },
  badgeSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgeSectionLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.4,
  },
  badgeSectionCount: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1,
    fontVariant: ['tabular-nums'],
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  badgeTile: {
    width: '48.5%',
    flexGrow: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  badgeTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgeIconGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badgeNum: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  badgeLed: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  badgeCode: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
  },
  footerStrip: {
    borderTopWidth: 1,
    paddingTop: 10,
    alignItems: 'center',
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  crestWrap: {
    width: 20,
    height: 20,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  crestImg: {
    width: '100%',
    height: '100%',
  },
  footerText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
    letterSpacing: 0.3,
  },
  actionsWrap: {
    gap: 8,
  },
  whatsappBtn: {
    height: 48,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    overflow: 'hidden',
    position: 'relative',
  },
  whatsappBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    letterSpacing: 1.1,
  },
  secondaryKeyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    height: 44,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 10,
  },
  shareFlex: {
    flex: 1.75,
  },
  closeFlex: {
    flex: 1,
  },
  secondaryBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 1,
  },
});
