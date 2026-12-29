import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { showToast } from '../components/Toast';
import { CHALLENGE_TYPES } from '../constants/challenges';
import { ALARM_SOUNDS, SLEEP_SOUNDS } from '../constants/sounds';
import { THEME_LIST } from '../constants/themes';
import { useTranslation } from '../hooks/useTranslation';

const APP_VERSION = Constants.expoConfig?.version || '1.0.2';
const BUILD_NUM = String(Constants.expoConfig?.android?.versionCode || 2);
const SUPPORT_EMAIL = 'arnavkhari.77@gmail.com';
const WEBSITE_URL = 'https://mornix-swart.vercel.app/';
const APP_ICON = require('../../assets/icon.png');
const DEV_PHOTO = require('../../assets/developer-photo.jpg');
const MAX_FEEDBACK_LEN = 400;

const ALARM_SOUND_COUNT = ALARM_SOUNDS.length;
const SLEEP_SOUND_COUNT = SLEEP_SOUNDS.length;
const THEME_COUNT = THEME_LIST.length;

const MISSION_META = {
  math: {
    category: 'mental',
    short: 'Math',
    tag: 'Mental',
    tiers: 'Easy · Med · Hard',
    detail: 'Solve quick arithmetic problems before your alarm silences — forces your brain out of groggy autopilot.',
  },
  memory: {
    category: 'mental',
    short: 'Memory',
    tag: 'Mental',
    tiers: '4–8 Color Tiles',
    detail: 'Watch a growing color sequence and tap it back in order to prove genuine morning focus.',
  },
  typing: {
    category: 'mental',
    short: 'Typing',
    tag: 'Mental',
    tiers: 'Easy · Med · Hard',
    detail: 'Type an intentional morning phrase accurately with zero shortcuts to kick-start alertness.',
  },
  shake: {
    category: 'physical',
    short: 'Shake',
    tag: 'Physical',
    tiers: 'Light · Med · Intense',
    detail: 'Uses your phone motion sensor so you have to physically shake awake for the target duration.',
  },
  steps: {
    category: 'physical',
    short: 'Walk Steps',
    tag: 'Physical',
    tiers: '15 · 30 · 50 Steps',
    detail: 'Tracks real movement out of bed so you cannot turn off the alarm while lying under the covers.',
  },
  photo: {
    category: 'camera',
    short: 'Photo Spot',
    tag: 'Camera',
    tiers: 'Real-World Proof',
    detail: 'Snap a live photo of your sink, desk, or window to prove you actually stood up.',
  },
  qr_code: {
    category: 'camera',
    short: 'QR Code',
    tag: 'Camera',
    tiers: 'Scan Target',
    detail: 'Print a QR code and place it across the room or bathroom — walk over and scan to dismiss.',
  },
  barcode: {
    category: 'camera',
    short: 'Barcode',
    tag: 'Camera',
    tiers: 'Product Scan',
    detail: 'Scan your toothpaste, coffee tin, or shampoo barcode to lock in an automatic morning habit.',
  },
  nfc: {
    category: 'physical',
    short: 'NFC Tag',
    tag: 'Hardware',
    tiers: 'Physical Tap',
    detail: 'Tap a real NFC tag taped by your mirror or kettle for instant, zero-excuse wake verification.',
  },
};

const MISSIONS = CHALLENGE_TYPES.filter((c) => c.id !== 'none' && MISSION_META[c.id]).map((c) => ({
  id: c.id,
  name: c.name,
  short: MISSION_META[c.id].short,
  icon: c.icon.replace('-outline', ''),
  color: c.color,
  category: MISSION_META[c.id].category,
  tag: MISSION_META[c.id].tag,
  tiers: MISSION_META[c.id].tiers,
  detail: MISSION_META[c.id].detail,
}));

const MISSION_COUNT = MISSIONS.length;

const MISSION_TABS = [
  { key: 'all', label: `All (${MISSION_COUNT})`, icon: 'apps' },
  { key: 'mental', label: 'Mental', icon: 'bulb' },
  { key: 'physical', label: 'Physical', icon: 'walk' },
  { key: 'camera', label: 'Camera', icon: 'scan' },
  { key: 'safeguards', label: 'Anti-Cheat', icon: 'shield-checkmark' },
];

const SAFEGUARDS = [
  {
    id: 'combo',
    title: 'Combo Mission Chaining',
    desc: 'Stack multiple missions back-to-back so a single easy task never lets you slip back to sleep.',
    icon: 'layers',
    color: '#8B7EF8',
  },
  {
    id: 'wakeup_check',
    title: 'Wake-Up Check',
    desc: 'Checks back in minutes after dismissal to confirm you stayed awake instead of crashing again.',
    icon: 'checkmark-done-circle',
    color: '#4CC39B',
  },
  {
    id: 'power_up',
    title: 'Sound Power-Up',
    desc: 'Boosts alarm volume to max after a countdown so deep sleepers never sleep straight through a ring.',
    icon: 'volume-high',
    color: '#F59E0B',
  },
  {
    id: 'anti_cheat',
    title: 'Anti-Cheat Lock',
    desc: 'Guards active ringing missions against quick exits or accidental bypasses while half-asleep.',
    icon: 'lock-closed',
    color: '#F43F5E',
  },
  {
    id: 'emergency',
    title: '3s Emergency Stop',
    desc: 'Deliberate press-and-hold 3-second safety override whenever you genuinely need instant silence.',
    icon: 'hand-left',
    color: '#38BDF8',
  },
];

const COMPARISON_ROWS = [
  { label: 'Wake-Up Ads', mornix: '0 Ads', other: 'Pop-ups' },
  { label: 'Subscriptions', mornix: 'None', other: 'Paywalled' },
  { label: 'Offline Reliability', mornix: '100% Local', other: 'Cloud Tied' },
  { label: `${MISSION_COUNT} Wake Missions`, mornix: 'All Free', other: 'Locked' },
  { label: 'Alarm Scheduling', mornix: 'Native OS', other: 'Delayed' },
  { label: '3s Emergency Stop', mornix: 'Included', other: 'Missing' },
];

const WHY_HIGHLIGHTS = [
  {
    title: 'Zero Subscription Trap',
    desc: 'Every mission, sound, and theme is yours from day one — no surprise renewals.',
    icon: 'sparkles',
    color: '#6394FF',
  },
  {
    title: 'Zero Shady Wake-Up Ads',
    desc: 'Never get ambushed by loud full-screen video ads when you just opened your eyes.',
    icon: 'ban',
    color: '#4CC39B',
  },
  {
    title: 'Native Alarm Engine',
    desc: 'Exact-alarm scheduling, wake locks, full-screen intent, and boot restore.',
    icon: 'alarm',
    color: '#F0B262',
  },
  {
    title: 'Complete Privacy',
    desc: 'No accounts, no ad SDKs, no trackers. Alarms and stats stay on your device.',
    icon: 'shield-checkmark',
    color: '#9A82FF',
  },
];

const ECOSYSTEM = [
  {
    id: 'weather',
    title: 'Live Weather & AQI',
    desc: 'Keyless Open-Meteo local forecasts and air quality — zero API keys or tracking.',
    icon: 'partly-sunny',
    color: '#F59E0B',
    badge: 'KEYLESS',
    wide: true,
  },
  {
    id: 'focus',
    title: 'Pomodoro Studio',
    desc: 'Clean distraction-free focus timers for deep study and work.',
    icon: 'timer',
    color: '#6394FF',
    badge: 'FOCUS',
  },
  {
    id: 'sleep',
    title: 'Sleep & 90m Cycle Arc',
    desc: `${SLEEP_SOUND_COUNT} offline ambient tracks paired with 90-minute cycle planning.`,
    icon: 'moon',
    color: '#9A82FF',
    badge: `${SLEEP_SOUND_COUNT} TRACKS`,
  },
  {
    id: 'nightstand',
    title: 'OLED Nightstand',
    desc: 'Calm low-glare bedside clock engineered for dark rooms.',
    icon: 'bed',
    color: '#4CC39B',
    badge: 'LOW GLARE',
  },
  {
    id: 'analytics',
    title: 'Analytics & Streaks',
    desc: 'Local wake-up score, morning streaks, and consistency history.',
    icon: 'stats-chart',
    color: '#EC4899',
    badge: 'ON-DEVICE',
  },
  {
    id: 'library',
    title: `${ALARM_SOUND_COUNT} Tones · ${THEME_COUNT} Glass Themes`,
    desc: 'Bundled alarm library including gentle chimes, sirens & silent vibration, plus custom audio import.',
    icon: 'musical-notes',
    color: '#38BDF8',
    badge: 'CUSTOMIZE',
    wide: true,
  },
];

const HAPTIC_PADS = [
  { key: 'light', label: 'Light', icon: 'radio-button-on', color: '#60A5FA', level: 1 },
  { key: 'medium', label: 'Tap', icon: 'finger-print', color: '#9A82FF', level: 2 },
  { key: 'heavy', label: 'Punch', icon: 'flash', color: '#6394FF', level: 3 },
  { key: 'success', label: 'Win', icon: 'checkmark-circle', color: '#4CC39B', level: 2 },
  { key: 'warning', label: 'Alert', icon: 'warning', color: '#F0B262', level: 3 },
];

const TECH_STACK = [
  {
    id: 'rn',
    name: 'React Native 0.88',
    role: 'Fabric Native UI',
    note: 'Smooth native views and hardware-accelerated gestures tuned for mid-range phones.',
    icon: 'logo-react',
    color: '#38BDF8',
  },
  {
    id: 'expo',
    name: 'Expo SDK 58',
    role: 'Android Runtime',
    note: 'Direct native bridges for exact alarms, camera, haptics, sensors, and NFC.',
    icon: 'layers',
    color: '#A78BFA',
  },
  {
    id: 'router',
    name: 'Expo Router',
    role: 'File-Based Routes',
    note: 'Clean typed navigation with lazy tab screens for fast cold starts.',
    icon: 'git-branch',
    color: '#6394FF',
  },
  {
    id: 'audio',
    name: 'Expo Audio',
    role: `${ALARM_SOUND_COUNT} Alarm · ${SLEEP_SOUND_COUNT} Sleep`,
    note: 'Offline sound engine with smooth volume ramp-up and custom ringtone import.',
    icon: 'musical-notes',
    color: '#4CC39B',
  },
  {
    id: 'weather',
    name: 'Open-Meteo',
    role: 'Keyless Weather',
    note: 'Privacy-friendly weather and AQI fetched without storing your location.',
    icon: 'cloud',
    color: '#F59E0B',
  },
  {
    id: 'nfc',
    name: 'NFC & Camera',
    role: 'Hardware Proof',
    note: 'Real-world QR, barcode, photo, and NFC tag scanning for physical wake-ups.',
    icon: 'scan',
    color: '#EC4899',
  },
];

const FEEDBACK_CATS = [
  { key: 'Bug Report', label: 'Bug', icon: 'bug', color: '#F06A7E' },
  { key: 'UI / UX Polish', label: 'UI', icon: 'sparkles', color: '#9A82FF' },
  { key: 'Feature Idea', label: 'Idea', icon: 'bulb', color: '#F0B262' },
  { key: 'Performance', label: 'Speed', icon: 'speedometer', color: '#4CC39B' },
];

/**
 * Lightweight Apple Liquid Glass surface:
 * Translucent fill + diagonal caustic sheen + specular top rim + optional soft aura.
 * Zero nested BlurViews so mid-range Android devices stay silky smooth.
 */
function LiquidSurface({
  children,
  isLight,
  accent,
  tint,
  radius = 24,
  borderColor,
  style,
  contentStyle,
  showAura = false,
}) {
  const baseFill = isLight ? 'rgba(255, 255, 255, 0.78)' : 'rgba(17, 24, 42, 0.68)';
  const stroke =
    borderColor || (isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(196, 218, 255, 0.16)');
  const rim = isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(232, 242, 255, 0.34)';
  const sheen = isLight
    ? ['rgba(255,255,255,0.88)', 'rgba(255,255,255,0.36)', `${tint || accent}08`]
    : ['rgba(220,234,255,0.12)', 'rgba(160,188,240,0.03)', 'rgba(8,12,24,0.02)'];

  return (
    <View
      style={[
        styles.glassOuter,
        {
          borderRadius: radius,
          backgroundColor: baseFill,
          borderColor: stroke,
          shadowColor: isLight ? '#334155' : '#000000',
          shadowOpacity: isLight ? 0.08 : 0.3,
        },
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={sheen}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', rim, 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.glassTopRim}
      />
      {showAura && (
        <View
          pointerEvents="none"
          style={[
            styles.glassAura,
            {
              backgroundColor: tint || accent,
              opacity: isLight ? 0.08 : 0.15,
            },
          ]}
        />
      )}
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

export default function AboutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, haptic, settings } = useAlarmStore();
  const { t } = useTranslation();

  const isLight = typeof theme.isDark === 'boolean' ? !theme.isDark : false;
  const accent = theme.accent || '#6394FF';
  const accentEnd = theme.accentGradEnd || theme.secondary || '#9A82FF';
  const secondary = theme.secondary || '#F0B262';
  const success = theme.success || '#4CC39B';

  const pillSurface = isLight ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.07)';
  const subtleBorder = isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(196, 218, 255, 0.14)';
  const dividerColor = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(196, 218, 255, 0.12)';
  const headerGlassFill = isLight ? 'rgba(255, 255, 255, 0.86)' : 'rgba(14, 20, 36, 0.82)';

  const [missionTab, setMissionTab] = useState('all');
  const [activeMissionId, setActiveMissionId] = useState(MISSIONS[0].id);
  const [activeTechId, setActiveTechId] = useState(TECH_STACK[0].id);
  const [lastHaptic, setLastHaptic] = useState(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [feedbackCat, setFeedbackCat] = useState('Feature Idea');
  const [feedbackNote, setFeedbackNote] = useState('');
  const [inputFocused, setInputFocused] = useState(false);

  const scrollRef = useRef(null);
  const feedbackYRef = useRef(0);
  const easterEggCount = useRef(0);

  // Native-driver animations only
  const scrollY = useRef(new Animated.Value(0)).current;
  const heroEnter = useRef(new Animated.Value(0)).current;
  const crestPulse = useRef(new Animated.Value(0)).current;
  const missionAnim = useRef(new Animated.Value(1)).current;
  const techAnim = useRef(new Animated.Value(1)).current;
  const modalScale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.timing(heroEnter, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(crestPulse, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(crestPulse, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [crestPulse, heroEnter]);

  useEffect(() => {
    if (photoOpen) {
      modalScale.setValue(0.92);
      Animated.spring(modalScale, {
        toValue: 1,
        tension: 92,
        friction: 11,
        useNativeDriver: true,
      }).start();
    }
  }, [modalScale, photoOpen]);

  const filteredMissions = useMemo(() => {
    if (missionTab === 'all') return MISSIONS;
    if (missionTab === 'safeguards') return [];
    return MISSIONS.filter((m) => m.category === missionTab);
  }, [missionTab]);

  const activeMission = useMemo(
    () => MISSIONS.find((m) => m.id === activeMissionId) || MISSIONS[0],
    [activeMissionId]
  );

  const activeTech = useMemo(
    () => TECH_STACK.find((t) => t.id === activeTechId) || TECH_STACK[0],
    [activeTechId]
  );

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 56],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const crestGlowScale = crestPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });

  const crestGlowOpacity = crestPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [isLight ? 0.24 : 0.42, isLight ? 0.4 : 0.72],
  });

  const openUrl = useCallback(async (url) => {
    try {
      await Linking.openURL(url);
    } catch {
      showToast('Could not open link', 'error', 2000);
    }
  }, []);

  const handleShare = useCallback(async () => {
    haptic('medium');
    try {
      await Share.share({
        message: `Mornix v${APP_VERSION} — Wake Up Smarter. Zero Ads. Forever. Offline-first smart alarm with ${MISSION_COUNT} wake-up missions, ${ALARM_SOUND_COUNT} alarm tones, ${SLEEP_SOUND_COUNT} sleep sounds, Pomodoro focus & keyless weather. ${WEBSITE_URL}`,
      });
    } catch {
      // user cancelled share sheet
    }
  }, [haptic]);

  const handleEmailSupport = useCallback(() => {
    haptic('light');
    const subject = encodeURIComponent(`Mornix v${APP_VERSION} — Hello`);
    openUrl(`mailto:${SUPPORT_EMAIL}?subject=${subject}`);
  }, [haptic, openUrl]);

  const handleJumpFeedback = useCallback(() => {
    haptic('light');
    const targetY = Math.max(0, feedbackYRef.current - 96);
    scrollRef.current?.scrollTo({ y: targetY, animated: true });
  }, [haptic]);

  const handleSelectMissionTab = useCallback(
    (tabKey) => {
      haptic('light');
      setMissionTab(tabKey);
      if (tabKey !== 'all' && tabKey !== 'safeguards') {
        const firstInTab = MISSIONS.find((m) => m.category === tabKey);
        if (firstInTab) {
          setActiveMissionId(firstInTab.id);
        }
      }
      missionAnim.setValue(0.4);
      Animated.timing(missionAnim, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    },
    [haptic, missionAnim]
  );

  const handleSelectMission = useCallback(
    (id) => {
      haptic('light');
      setActiveMissionId(id);
      missionAnim.setValue(0.45);
      Animated.spring(missionAnim, {
        toValue: 1,
        tension: 120,
        friction: 14,
        useNativeDriver: true,
      }).start();
    },
    [haptic, missionAnim]
  );

  const handleSelectTech = useCallback(
    (id) => {
      if (id === activeTechId) {
        haptic('light');
        return;
      }
      haptic('light');
      setActiveTechId(id);
      techAnim.setValue(0.45);
      Animated.timing(techAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    },
    [activeTechId, haptic, techAnim]
  );

  const handleHapticPad = useCallback(
    (pad) => {
      haptic(pad.key);
      setLastHaptic(pad);
    },
    [haptic]
  );

  const handleSendFeedback = useCallback(() => {
    haptic('success');
    const trimmed = feedbackNote.trim();
    const subject = encodeURIComponent(`Mornix v${APP_VERSION}: [${feedbackCat}]`);
    const body = encodeURIComponent(
      `Hi Arnav,\n\nCategory: ${feedbackCat}\nApp: Mornix v${APP_VERSION} (Build ${BUILD_NUM})\nPlatform: ${Platform.OS.toUpperCase()} ${Platform.Version}\nTheme: ${settings?.themeId || 'obsidian'}\n\nDetails:\n${trimmed || '[Write your message here]'}\n`
    );
    openUrl(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`);
    showToast('Opening email app…', 'success', 2000);
  }, [feedbackCat, feedbackNote, haptic, openUrl, settings?.themeId]);

  const handleSignatureTap = useCallback(() => {
    easterEggCount.current += 1;
    if (easterEggCount.current >= 5) {
      easterEggCount.current = 0;
      haptic('success');
      showToast('Zero Ads. Zero Trackers. Built with care.', 'success', 2500);
    } else {
      haptic('light');
    }
  }, [haptic]);

  const pledgeItems = useMemo(
    () => [
      { key: 'zeroAds', value: t('about.zeroAds'), sub: 'Zero pop-ups', icon: 'shield-checkmark', color: success },
      { key: 'offlineFirst', value: t('about.offlineFirst'), sub: '100% local', icon: 'cloud-offline', color: accent },
      { key: 'freeForever', value: t('about.freeForever'), sub: 'No paywall', icon: 'infinite', color: secondary },
    ],
    [accent, secondary, success, t]
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Lightweight ambient caustic light wash */}
      <LinearGradient
        pointerEvents="none"
        colors={[`${accent}${isLight ? '1C' : '30'}`, `${accentEnd}${isLight ? '12' : '1E'}`, 'transparent']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 0.85 }}
        style={styles.topCaustic}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orbLeft,
          { backgroundColor: accent, opacity: isLight ? 0.08 : 0.14 },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orbRight,
          { backgroundColor: accentEnd, opacity: isLight ? 0.07 : 0.13 },
        ]}
      />

      {/* Floating Liquid Glass Header Bar */}
      <View
        style={[
          styles.floatingHeaderOuter,
          { paddingTop: Math.max(insets.top, 10) + 6 },
        ]}
      >
        <View
          style={[
            styles.floatingHeaderPill,
            {
              backgroundColor: headerGlassFill,
              borderColor: isLight ? 'rgba(15,23,42,0.09)' : 'rgba(220,234,255,0.2)',
              shadowColor: isLight ? '#1E293B' : '#000000',
              shadowOpacity: isLight ? 0.09 : 0.36,
            },
          ]}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: 999,
                opacity: headerOpacity,
                backgroundColor: isLight ? 'rgba(255,255,255,0.4)' : `${accent}12`,
              },
            ]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[
              'transparent',
              isLight ? 'rgba(255,255,255,0.95)' : 'rgba(232,242,255,0.4)',
              'transparent',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.headerTopRim}
          />

          <Pressable
            onPress={() => {
              haptic('light');
              if (router.canGoBack()) router.back();
              else router.replace('/settings');
            }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            style={({ pressed }) => [
              styles.headerCircleBtn,
              {
                backgroundColor: pillSurface,
                borderColor: subtleBorder,
                opacity: pressed ? 0.65 : 1,
                transform: [{ scale: pressed ? 0.92 : 1 }],
              },
            ]}
          >
            <Ionicons name="chevron-back" size={19} color={theme.text} />
          </Pressable>

          <View style={styles.headerCenter}>
            <View style={styles.headerTitleRow}>
              <Text style={[styles.headerTitle, { color: theme.text }]}>{t('about.header')}</Text>
              <View
                style={[
                  styles.headerVerChip,
                  { backgroundColor: `${accent}20`, borderColor: `${accent}44` },
                ]}
              >
                <Text style={[styles.headerVerText, { color: accent }]}>v{APP_VERSION}</Text>
              </View>
            </View>
          </View>

          <Pressable
            onPress={handleShare}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('about.shareApp')}
            style={({ pressed }) => [
              styles.headerCircleBtn,
              {
                backgroundColor: pillSurface,
                borderColor: subtleBorder,
                opacity: pressed ? 0.65 : 1,
                transform: [{ scale: pressed ? 0.92 : 1 }],
              },
            ]}
          >
            <Ionicons name="share-outline" size={18} color={accent} />
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top, 10) + 74,
              paddingBottom: Math.max(insets.bottom, 20) + 38,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
        >
          {/* ── 1. Flagship Hero Crest Card ── */}
          <Animated.View
            style={{
              opacity: heroEnter,
              transform: [
                {
                  translateY: heroEnter.interpolate({
                    inputRange: [0, 1],
                    outputRange: [16, 0],
                  }),
                },
              ],
            }}
          >
            <LiquidSurface
              isLight={isLight}
              accent={accent}
              tint={accentEnd}
              radius={32}
              borderColor={isLight ? `${accent}2C` : 'rgba(210, 228, 255, 0.24)'}
              contentStyle={styles.heroInner}
              showAura
            >
              <LinearGradient
                pointerEvents="none"
                colors={[`${accent}${isLight ? '12' : '22'}`, 'transparent', `${secondary}${isLight ? '0C' : '16'}`]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Glowing concentric glass icon crest */}
              <View style={styles.crestStage}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.crestGlowRing,
                    {
                      borderColor: accent,
                      backgroundColor: `${accent}26`,
                      opacity: crestGlowOpacity,
                      transform: [{ scale: crestGlowScale }],
                    },
                  ]}
                />
                <View
                  style={[
                    styles.crestGlassFrame,
                    {
                      borderColor: isLight ? 'rgba(255,255,255,0.95)' : 'rgba(232,242,255,0.34)',
                      backgroundColor: isLight ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.08)',
                    },
                  ]}
                >
                  <Image source={APP_ICON} style={styles.crestIcon} resizeMode="cover" />
                </View>
              </View>

              {/* Version & Build Badge */}
              <View style={styles.heroBadgeRow}>
                <View
                  style={[
                    styles.heroVersionPill,
                    {
                      backgroundColor: isLight ? 'rgba(79,115,223,0.1)' : 'rgba(255,255,255,0.09)',
                      borderColor: isLight ? `${accent}36` : 'rgba(220,234,255,0.22)',
                    },
                  ]}
                >
                  <View style={[styles.liveDot, { backgroundColor: success }]} />
                  <Text style={[styles.heroVersionText, { color: theme.text }]}>
                    v{APP_VERSION} · Build {BUILD_NUM}
                  </Text>
                </View>
              </View>

              <Text style={[styles.heroTitle, { color: theme.text }]}>Mornix</Text>
              <Text style={[styles.heroTagline, { color: accent }]}>
                {t('about.tagline')}
              </Text>
              <Text style={[styles.heroDesc, { color: theme.textSecondary }]}>
                An offline-first smart alarm crafted for deep sleepers, calm mornings, and total privacy on your device.
              </Text>

              {/* Quick-Action Liquid Glass Pill Row */}
              <View style={styles.quickActionRow}>
                <Pressable
                  onPress={() => {
                    haptic('light');
                    openUrl(WEBSITE_URL);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('about.website')}
                  style={({ pressed }) => [
                    styles.quickPrimaryPill,
                    {
                      opacity: pressed ? 0.86 : 1,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                >
                  <LinearGradient
                    colors={[accent, accentEnd]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.quickPrimaryFill}
                  >
                    <Ionicons name="globe-outline" size={14} color="#FFFFFF" />
                    <Text style={styles.quickPrimaryText} numberOfLines={1}>{t('about.website')}</Text>
                  </LinearGradient>
                </Pressable>

                <Pressable
                  onPress={handleEmailSupport}
                  accessibilityRole="button"
                  accessibilityLabel={t('about.copyEmail')}
                  style={({ pressed }) => [
                    styles.quickGlassPill,
                    {
                      backgroundColor: pillSurface,
                      borderColor: subtleBorder,
                      opacity: pressed ? 0.72 : 1,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                >
                  <Ionicons name="mail-outline" size={14} color={theme.text} />
                  <Text style={[styles.quickGlassText, { color: theme.text }]} numberOfLines={1}>Email</Text>
                </Pressable>

                <Pressable
                  onPress={handleShare}
                  accessibilityRole="button"
                  accessibilityLabel={t('about.shareApp')}
                  style={({ pressed }) => [
                    styles.quickGlassPill,
                    {
                      backgroundColor: pillSurface,
                      borderColor: subtleBorder,
                      opacity: pressed ? 0.72 : 1,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                >
                  <Ionicons name="share-social-outline" size={14} color={theme.text} />
                  <Text style={[styles.quickGlassText, { color: theme.text }]} numberOfLines={1}>{t('about.shareApp')}</Text>
                </Pressable>

                <Pressable
                  onPress={handleJumpFeedback}
                  accessibilityRole="button"
                  accessibilityLabel={t('about.feedbackTitle')}
                  style={({ pressed }) => [
                    styles.quickIconPill,
                    {
                      backgroundColor: `${secondary}18`,
                      borderColor: `${secondary}44`,
                      opacity: pressed ? 0.72 : 1,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={15} color={secondary} />
                </Pressable>
              </View>
            </LiquidSurface>
          </Animated.View>

          {/* ── 2. 3-Column Pledge Strip ── */}
          <View style={styles.pledgeRow}>
            {pledgeItems.map((item) => (
              <LiquidSurface
                key={item.key}
                isLight={isLight}
                accent={item.color}
                tint={item.color}
                radius={22}
                borderColor={`${item.color}${isLight ? '32' : '42'}`}
                style={styles.flex}
                contentStyle={styles.pledgeInner}
                showAura
              >
                <View
                  style={[
                    styles.pledgeIconWrap,
                    {
                      backgroundColor: `${item.color}${isLight ? '18' : '22'}`,
                      borderColor: `${item.color}44`,
                    },
                  ]}
                >
                  <Ionicons name={item.icon} size={14} color={item.color} />
                </View>
                <Text
                  style={[styles.pledgeValue, { color: theme.text, fontSize: 13.5, textAlign: 'center' }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {item.value}
                </Text>
                <Text style={[styles.pledgeSub, { color: theme.textMuted }]}>{item.sub}</Text>
              </LiquidSurface>
            ))}
          </View>

          {/* ── 3. Why Mornix Beats Ad-Heavy Alarms ── */}
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
              {t('about.whyMornix').toUpperCase()}
            </Text>
            <Text style={[styles.sectionMeta, { color: success }]}>NO COMPROMISES</Text>
          </View>

          <LiquidSurface
            isLight={isLight}
            accent={accent}
            tint={success}
            radius={26}
            contentStyle={styles.compareCardInner}
            showAura
          >
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Built to wake you up — not monetize your grogginess
            </Text>

            {/* Side-by-side glass table */}
            <View
              style={[
                styles.compareTable,
                {
                  backgroundColor: isLight ? 'rgba(15,23,42,0.03)' : 'rgba(6,10,22,0.44)',
                  borderColor: subtleBorder,
                },
              ]}
            >
              {/* Column header */}
              <View style={[styles.compareHeaderRow, { borderBottomColor: dividerColor }]}>
                <Text style={[styles.compareColLabel, styles.compareFlexLabel, { color: theme.textMuted }]}>
                  FEATURE
                </Text>
                <View
                  style={[
                    styles.compareMornixHead,
                    { backgroundColor: `${accent}20`, borderColor: `${accent}44` },
                  ]}
                >
                  <Text style={[styles.compareMornixHeadText, { color: accent }]}>MORNIX</Text>
                </View>
                <Text style={[styles.compareOtherHead, { color: theme.textMuted }]}>OTHERS</Text>
              </View>

              {COMPARISON_ROWS.map((row, idx) => (
                <View
                  key={row.label}
                  style={[
                    styles.compareRow,
                    idx < COMPARISON_ROWS.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: dividerColor,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.compareFeature,
                      styles.compareFlexLabel,
                      { color: theme.text },
                    ]}
                    numberOfLines={1}
                  >
                    {row.label}
                  </Text>
                  <View
                    style={[
                      styles.compareMornixCell,
                      { backgroundColor: `${success}${isLight ? '12' : '16'}` },
                    ]}
                  >
                    <Ionicons name="checkmark-circle" size={13} color={success} />
                    <Text
                      style={[styles.compareMornixVal, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {row.mornix}
                    </Text>
                  </View>
                  <View style={styles.compareOtherCell}>
                    <Ionicons name="close-circle-outline" size={13} color={theme.danger || '#F06A7E'} />
                    <Text
                      style={[styles.compareOtherVal, { color: theme.textMuted }]}
                      numberOfLines={1}
                    >
                      {row.other}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* 4 Key Glass Highlights */}
            <View style={styles.whyGrid}>
              {WHY_HIGHLIGHTS.map((item) => (
                <View
                  key={item.title}
                  style={[
                    styles.whyTile,
                    {
                      backgroundColor: pillSurface,
                      borderColor: `${item.color}${isLight ? '28' : '32'}`,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.whyIconBox,
                      { backgroundColor: `${item.color}20`, borderColor: `${item.color}42` },
                    ]}
                  >
                    <Ionicons name={item.icon} size={15} color={item.color} />
                  </View>
                  <Text style={[styles.whyTitle, { color: theme.text }]}>{item.title}</Text>
                  <Text style={[styles.whyDesc, { color: theme.textSecondary }]}>{item.desc}</Text>
                </View>
              ))}
            </View>
          </LiquidSurface>

          {/* ── 4. 9 Wake-Up Missions Showcase ── */}
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
              {t('about.missionsTitle').toUpperCase()}
            </Text>
            <Text style={[styles.sectionMeta, { color: accent }]}>TAP TO EXPLORE</Text>
          </View>

          <LiquidSurface
            isLight={isLight}
            accent={activeMission.color}
            tint={accentEnd}
            radius={26}
            contentStyle={styles.missionsCardInner}
            showAura
          >
            {/* Filter Category Capsule Tabs */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.missionTabsRow}
            >
              {MISSION_TABS.map((tab) => {
                const selected = missionTab === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => handleSelectMissionTab(tab.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.missionTabPill,
                      {
                        backgroundColor: selected
                          ? isLight
                            ? accent
                            : `${accent}2C`
                          : pillSurface,
                        borderColor: selected ? accent : subtleBorder,
                        opacity: pressed ? 0.76 : 1,
                        transform: [{ scale: pressed ? 0.96 : 1 }],
                      },
                    ]}
                  >
                    <Ionicons
                      name={tab.icon}
                      size={12}
                      color={selected ? (isLight ? '#FFFFFF' : accent) : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.missionTabText,
                        { color: selected ? (isLight ? '#FFFFFF' : theme.text) : theme.textSecondary },
                      ]}
                    >
                      {tab.key === 'all' ? `${t('common.all')} (${MISSION_COUNT})` : tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {missionTab !== 'safeguards' ? (
              <Animated.View style={{ opacity: missionAnim, gap: 12 }}>
                {/* Mission Glass Pill Grid */}
                <View style={styles.missionGrid}>
                  {filteredMissions.map((m) => {
                    const active = m.id === activeMission.id;
                    return (
                      <Pressable
                        key={m.id}
                        onPress={() => handleSelectMission(m.id)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={({ pressed }) => [
                          styles.missionPill,
                          {
                            backgroundColor: active ? `${m.color}${isLight ? '1A' : '26'}` : pillSurface,
                            borderColor: active ? m.color : subtleBorder,
                            opacity: pressed ? 0.78 : 1,
                            transform: [{ scale: pressed ? 0.95 : 1 }],
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.missionPillIcon,
                            { backgroundColor: `${m.color}${active ? '2E' : '1C'}` },
                          ]}
                        >
                          <Ionicons name={m.icon} size={14} color={m.color} />
                        </View>
                        <Text
                          style={[
                            styles.missionPillLabel,
                            { color: active ? theme.text : theme.textSecondary },
                          ]}
                        >
                          {t(`missions.${m.id}`, m.short)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Active Mission Spotlight */}
                <View
                  style={[
                    styles.missionSpotlight,
                    {
                      backgroundColor: isLight ? `${activeMission.color}10` : `${activeMission.color}14`,
                      borderColor: `${activeMission.color}${isLight ? '38' : '4A'}`,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.spotlightBadgeIcon,
                      {
                        backgroundColor: `${activeMission.color}24`,
                        borderColor: `${activeMission.color}50`,
                      },
                    ]}
                  >
                    <Ionicons name={activeMission.icon} size={18} color={activeMission.color} />
                  </View>
                  <View style={styles.flex}>
                    <View style={styles.spotlightTitleRow}>
                      <Text style={[styles.spotlightName, { color: theme.text }]}>
                        {t(`missions.${activeMission.id}`, activeMission.name)}
                      </Text>
                      <View
                        style={[
                          styles.spotlightTierChip,
                          { backgroundColor: `${activeMission.color}20`, borderColor: `${activeMission.color}42` },
                        ]}
                      >
                        <Text style={[styles.spotlightTierText, { color: activeMission.color }]}>
                          {activeMission.tiers}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.spotlightDetail, { color: theme.textSecondary }]}>
                      {activeMission.detail}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            ) : (
              <Animated.View style={{ opacity: missionAnim, gap: 8 }}>
                {SAFEGUARDS.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.safeguardRow,
                      {
                        backgroundColor: pillSurface,
                        borderColor: `${item.color}${isLight ? '2E' : '38'}`,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.safeguardIcon,
                        { backgroundColor: `${item.color}20`, borderColor: `${item.color}44` },
                      ]}
                    >
                      <Ionicons name={item.icon} size={15} color={item.color} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={[styles.safeguardTitle, { color: theme.text }]}>{item.title}</Text>
                      <Text style={[styles.safeguardDesc, { color: theme.textSecondary }]}>
                        {item.desc}
                      </Text>
                    </View>
                  </View>
                ))}
              </Animated.View>
            )}

            {/* Compact Safeguard Strip always visible below grid */}
            {missionTab !== 'safeguards' && (
              <View style={[styles.safeguardStrip, { borderTopColor: dividerColor }]}>
                <Text style={[styles.safeguardStripLabel, { color: theme.textMuted }]}>
                  PLUS BUILT-IN WAKE SAFEGUARDS
                </Text>
                <View style={styles.safeguardChipWrap}>
                  {SAFEGUARDS.map((s) => (
                    <Pressable
                      key={s.id}
                      onPress={() => handleSelectMissionTab('safeguards')}
                      accessibilityRole="button"
                      accessibilityLabel={`Explore ${s.title}`}
                      style={({ pressed }) => [
                        styles.safeguardMiniChip,
                        {
                          backgroundColor: `${s.color}${isLight ? '12' : '18'}`,
                          borderColor: `${s.color}${isLight ? '32' : '3E'}`,
                          opacity: pressed ? 0.72 : 1,
                        },
                      ]}
                    >
                      <Ionicons name={s.icon} size={11} color={s.color} />
                      <Text style={[styles.safeguardMiniText, { color: theme.text }]}>
                        {s.title}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </LiquidSurface>

          {/* ── 5. Smart Morning Ecosystem ── */}
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
              {t('about.ecosystemTitle').toUpperCase()}
            </Text>
            <Text style={[styles.sectionMeta, { color: secondary }]}>ALL-IN-ONE</Text>
          </View>

          <View style={styles.ecoGrid}>
            {ECOSYSTEM.map((item) => (
              <LiquidSurface
                key={item.id}
                isLight={isLight}
                accent={item.color}
                tint={item.color}
                radius={22}
                borderColor={`${item.color}${isLight ? '28' : '34'}`}
                style={item.wide ? styles.ecoCardWide : styles.ecoCardHalf}
                contentStyle={styles.ecoCardInner}
                showAura
              >
                <View style={styles.ecoTopRow}>
                  <View
                    style={[
                      styles.ecoIcon,
                      { backgroundColor: `${item.color}20`, borderColor: `${item.color}42` },
                    ]}
                  >
                    <Ionicons name={item.icon} size={16} color={item.color} />
                  </View>
                  <View
                    style={[
                      styles.ecoBadge,
                      { backgroundColor: `${item.color}18`, borderColor: `${item.color}38` },
                    ]}
                  >
                    <Text style={[styles.ecoBadgeText, { color: item.color }]}>{item.badge}</Text>
                  </View>
                </View>
                <Text style={[styles.ecoTitle, { color: theme.text }]}>{item.title}</Text>
                <Text style={[styles.ecoDesc, { color: theme.textSecondary }]}>{item.desc}</Text>
              </LiquidSurface>
            ))}
          </View>

          {/* ── 6. Creator & Philosophy Card ── */}
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
              {t('about.creatorTitle').toUpperCase()}
            </Text>
            <Text style={[styles.sectionMeta, { color: theme.textMuted }]}>
              {lastHaptic ? `Haptic: ${lastHaptic.label}` : 'Tap portrait'}
            </Text>
          </View>

          <LiquidSurface
            isLight={isLight}
            accent={accent}
            tint={secondary}
            radius={28}
            contentStyle={styles.creatorInner}
            showAura
          >
            <View style={styles.creatorHeaderRow}>
              <Pressable
                onPress={() => {
                  haptic('medium');
                  setPhotoOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="View Arnav Khari portrait"
                style={({ pressed }) => [
                  styles.avatarFrame,
                  {
                    borderColor: `${accent}66`,
                    transform: [{ scale: pressed ? 0.94 : 1 }],
                  },
                ]}
              >
                <Image source={DEV_PHOTO} style={styles.avatarImg} resizeMode="cover" />
              </Pressable>

              <View style={styles.flex}>
                <View style={styles.creatorRolePill}>
                  <Text style={[styles.creatorRoleText, { color: accent }]}>
                    INDEPENDENT DEVELOPER
                  </Text>
                </View>
                <Text style={[styles.creatorName, { color: theme.text }]}>Arnav Khari</Text>
                <Text style={[styles.creatorSub, { color: theme.textMuted }]}>
                  Designer & builder of Mornix
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  haptic('medium');
                  setPhotoOpen(true);
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Expand creator photo"
                style={[
                  styles.expandBtn,
                  { backgroundColor: pillSurface, borderColor: subtleBorder },
                ]}
              >
                <Ionicons name="expand-outline" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>

            <Text style={[styles.philosophyText, { color: theme.textSecondary }]}>
              Mornix was built with care around one simple belief: your alarm clock should feel calm, fast, and fiercely reliable — never cluttered with ads, trackers, or subscriptions. Every transition, sound, and mission exists to help you start your day clearly.
            </Text>

            {/* Compact Tactile Haptics Strip */}
            <View style={[styles.hapticWrap, { borderTopColor: dividerColor }]}>
              <Text style={[styles.hapticStripTitle, { color: theme.textMuted }]}>
                TRY THE NATIVE HAPTICS
              </Text>
              <View style={styles.hapticRow}>
                {HAPTIC_PADS.map((pad) => {
                  const isLast = lastHaptic?.key === pad.key;
                  return (
                    <Pressable
                      key={pad.key}
                      onPress={() => handleHapticPad(pad)}
                      accessibilityRole="button"
                      accessibilityLabel={`Test ${pad.label} haptic`}
                      style={({ pressed }) => [
                        styles.hapticPad,
                        {
                          backgroundColor: pressed || isLast ? `${pad.color}24` : pillSurface,
                          borderColor: pressed || isLast ? pad.color : subtleBorder,
                          transform: [{ scale: pressed ? 0.92 : 1 }],
                        },
                      ]}
                    >
                      <Ionicons name={pad.icon} size={14} color={pad.color} />
                      <Text style={[styles.hapticLabel, { color: theme.text }]}>{pad.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </LiquidSurface>

          {/* ── 7. Direct Feedback Studio ── */}
          <View
            onLayout={(e) => {
              feedbackYRef.current = e.nativeEvent.layout.y;
            }}
          >
            <LiquidSurface
              isLight={isLight}
              accent={accent}
              tint={accentEnd}
              radius={26}
              borderColor={`${accent}${isLight ? '30' : '44'}`}
              contentStyle={styles.feedbackInner}
              showAura
            >
              <View style={styles.feedbackHeadRow}>
                <Text style={[styles.sectionEyebrow, { color: accent }]}>{t('about.feedbackTitle').toUpperCase()}</Text>
                <View
                  style={[
                    styles.directChip,
                    { backgroundColor: `${success}1C`, borderColor: `${success}40` },
                  ]}
                >
                  <Text style={[styles.directChipText, { color: success }]}>DIRECT EMAIL</Text>
                </View>
              </View>
              <Text style={[styles.feedbackHeading, { color: theme.text }]}>
                Have an idea or spotted a bug?
              </Text>
              <Text style={[styles.feedbackSub, { color: theme.textSecondary }]}>
                Sends directly to {SUPPORT_EMAIL}
              </Text>

              <View style={styles.feedbackCats}>
                {FEEDBACK_CATS.map((c) => {
                  const active = feedbackCat === c.key;
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => {
                        haptic('light');
                        setFeedbackCat(c.key);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [
                        styles.catChip,
                        {
                          backgroundColor: active ? `${c.color}24` : pillSurface,
                          borderColor: active ? c.color : subtleBorder,
                          opacity: pressed ? 0.76 : 1,
                        },
                      ]}
                    >
                      <Ionicons name={c.icon} size={12} color={active ? c.color : theme.textMuted} />
                      <Text
                        style={[
                          styles.catLabel,
                          { color: active ? theme.text : theme.textSecondary },
                        ]}
                      >
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View
                style={[
                  styles.feedbackInputWrap,
                  {
                    backgroundColor: isLight ? 'rgba(15,23,42,0.035)' : 'rgba(6,10,22,0.52)',
                    borderColor: inputFocused ? accent : subtleBorder,
                  },
                ]}
              >
                <TextInput
                  value={feedbackNote}
                  onChangeText={setFeedbackNote}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  placeholder="Share a feature idea, polish suggestion, or bug report..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  maxLength={MAX_FEEDBACK_LEN}
                  numberOfLines={3}
                  style={[styles.feedbackInput, { color: theme.text }]}
                />
                <View style={styles.feedbackMetaRow}>
                  <Text style={[styles.feedbackCount, { color: theme.textMuted }]}>
                    {feedbackNote.length}/{MAX_FEEDBACK_LEN}
                  </Text>
                  {feedbackNote.length > 0 && (
                    <Pressable
                      onPress={() => {
                        haptic('light');
                        setFeedbackNote('');
                      }}
                      hitSlop={8}
                    >
                      <Text style={[styles.feedbackClear, { color: accent }]}>{t('setAlarm.clear')}</Text>
                    </Pressable>
                  )}
                </View>
              </View>

              <Pressable
                onPress={handleSendFeedback}
                accessibilityRole="button"
                accessibilityLabel={`Send ${feedbackCat}`}
                style={({ pressed }) => [
                  styles.sendBtn,
                  {
                    opacity: pressed ? 0.88 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                <LinearGradient
                  colors={[accent, accentEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.sendFill}
                >
                  <Ionicons name="send" size={14} color="#FFFFFF" />
                  <Text style={styles.sendText}>{t('about.feedbackTitle')}</Text>
                </LinearGradient>
              </Pressable>
            </LiquidSurface>
          </View>

          {/* ── 8. Tech Stack Pills ── */}
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
              PRIVACY & TECH STACK
            </Text>
            <Text style={[styles.sectionMeta, { color: activeTech.color }]}>
              {activeTech.role}
            </Text>
          </View>

          <LiquidSurface
            isLight={isLight}
            accent={activeTech.color}
            tint={accent}
            radius={24}
            contentStyle={styles.techInner}
          >
            <View style={styles.techGrid}>
              {TECH_STACK.map((t) => {
                const active = t.id === activeTechId;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => handleSelectTech(t.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.techChip,
                      {
                        backgroundColor: active ? `${t.color}22` : pillSurface,
                        borderColor: active ? t.color : subtleBorder,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name={t.icon}
                      size={13}
                      color={active ? t.color : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.techName,
                        { color: active ? theme.text : theme.textSecondary },
                      ]}
                    >
                      {t.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Animated.View
              style={[
                styles.techFooter,
                { borderTopColor: dividerColor, opacity: techAnim },
              ]}
            >
              <Text style={[styles.techFooterNote, { color: theme.textSecondary }]}>
                <Text style={[styles.techFooterBold, { color: activeTech.color }]}>
                  {activeTech.name}:{' '}
                </Text>
                {activeTech.note}
              </Text>
            </Animated.View>
          </LiquidSurface>

          {/* ── 9. Legal & Links Glass Pills ── */}
          <View style={styles.linksGrid}>
            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/privacy-policy');
              }}
              accessibilityRole="button"
              accessibilityLabel={t('about.privacyTitle')}
              style={({ pressed }) => [
                styles.linkPillCard,
                {
                  backgroundColor: isLight ? 'rgba(255,255,255,0.82)' : 'rgba(17,24,42,0.7)',
                  borderColor: `${success}${isLight ? '32' : '40'}`,
                  opacity: pressed ? 0.78 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <View style={[styles.linkPillIcon, { backgroundColor: `${success}20` }]}>
                <Ionicons name="shield-checkmark" size={16} color={success} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.linkPillTitle, { color: theme.text }]} numberOfLines={1}>{t('about.privacyTitle')}</Text>
                <Text style={[styles.linkPillSub, { color: theme.textMuted }]}>On-device data</Text>
              </View>
              <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
            </Pressable>

            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/terms-of-service');
              }}
              accessibilityRole="button"
              accessibilityLabel={t('about.termsTitle')}
              style={({ pressed }) => [
                styles.linkPillCard,
                {
                  backgroundColor: isLight ? 'rgba(255,255,255,0.82)' : 'rgba(17,24,42,0.7)',
                  borderColor: `${secondary}${isLight ? '32' : '40'}`,
                  opacity: pressed ? 0.78 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <View style={[styles.linkPillIcon, { backgroundColor: `${secondary}20` }]}>
                <Ionicons name="document-text" size={16} color={secondary} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.linkPillTitle, { color: theme.text }]} numberOfLines={1}>{t('about.termsTitle')}</Text>
                <Text style={[styles.linkPillSub, { color: theme.textMuted }]}>Usage terms</Text>
              </View>
              <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
            </Pressable>

            <Pressable
              onPress={() => {
                haptic('light');
                openUrl(WEBSITE_URL);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('about.website')}
              style={({ pressed }) => [
                styles.linkPillCard,
                {
                  backgroundColor: isLight ? 'rgba(255,255,255,0.82)' : 'rgba(17,24,42,0.7)',
                  borderColor: `${accent}${isLight ? '32' : '40'}`,
                  opacity: pressed ? 0.78 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <View style={[styles.linkPillIcon, { backgroundColor: `${accent}20` }]}>
                <Ionicons name="globe" size={16} color={accent} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.linkPillTitle, { color: theme.text }]} numberOfLines={1}>{t('about.website')}</Text>
                <Text style={[styles.linkPillSub, { color: theme.textMuted }]}>mornix-swart</Text>
              </View>
              <Ionicons name="open-outline" size={13} color={theme.textMuted} />
            </Pressable>

            <Pressable
              onPress={handleEmailSupport}
              accessibilityRole="button"
              accessibilityLabel="Email"
              style={({ pressed }) => [
                styles.linkPillCard,
                {
                  backgroundColor: isLight ? 'rgba(255,255,255,0.82)' : 'rgba(17,24,42,0.7)',
                  borderColor: `${accentEnd}${isLight ? '32' : '40'}`,
                  opacity: pressed ? 0.78 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <View style={[styles.linkPillIcon, { backgroundColor: `${accentEnd}20` }]}>
                <Ionicons name="mail" size={16} color={accentEnd} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.linkPillTitle, { color: theme.text }]}>Email</Text>
                <Text style={[styles.linkPillSub, { color: theme.textMuted }]}>Direct support</Text>
              </View>
              <Ionicons name="arrow-up-outline" size={13} color={theme.textMuted} style={styles.diagArrow} />
            </Pressable>
          </View>

          {/* ── 10. Signature Footer ── */}
          <Pressable
            onPress={handleSignatureTap}
            accessibilityRole="button"
            accessibilityLabel="Mornix signature"
            style={styles.signature}
          >
            <Image source={APP_ICON} style={styles.sigLogo} resizeMode="cover" />
            <Text style={[styles.sigTitle, { color: theme.text }]}>
              Mornix v{APP_VERSION} · Build {BUILD_NUM}
            </Text>
            <Text style={[styles.sigSub, { color: theme.textMuted }]}>
              Wake Up Smarter. Zero Ads. Forever.
            </Text>
          </Pressable>
        </Animated.ScrollView>
      </KeyboardAvoidingView>

      {/* Full Creator Portrait Lightbox */}
      <Modal
        visible={photoOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPhotoOpen(false)}
      >
        <Pressable style={styles.lightboxBackdrop} onPress={() => setPhotoOpen(false)}>
          <Animated.View
            style={[
              styles.lightboxCard,
              {
                borderColor: `${accent}66`,
                shadowColor: accent,
                transform: [{ scale: modalScale }],
              },
            ]}
          >
            <Pressable style={styles.flex} onPress={(e) => e.stopPropagation()}>
              <Image source={DEV_PHOTO} style={styles.lightboxImg} resizeMode="cover" />
              <LinearGradient
                colors={['transparent', 'rgba(4,7,19,0.78)', 'rgba(4,7,19,0.97)']}
                locations={[0.25, 0.62, 1]}
                style={styles.lightboxScrim}
              >
                <View style={styles.lightboxBadge}>
                  <Text style={styles.lightboxBadgeText}>CREATOR & DEVELOPER</Text>
                </View>
                <Text style={styles.lightboxName}>Arnav Khari</Text>
                <Text style={styles.lightboxRole}>Mornix Smart Alarm</Text>

                <View style={styles.lightboxActions}>
                  <Pressable
                    onPress={() => {
                      setPhotoOpen(false);
                      handleEmailSupport();
                    }}
                    style={({ pressed }) => [
                      styles.lightboxBtnPrimary,
                      { opacity: pressed ? 0.86 : 1 },
                    ]}
                  >
                    <LinearGradient
                      colors={[accent, accentEnd]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.lightboxBtnFill}
                    >
                      <Ionicons name="mail" size={14} color="#FFFFFF" />
                      <Text style={styles.lightboxBtnText}>Email</Text>
                    </LinearGradient>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setPhotoOpen(false);
                      handleShare();
                    }}
                    style={({ pressed }) => [
                      styles.lightboxBtnGlass,
                      { opacity: pressed ? 0.72 : 1 },
                    ]}
                  >
                    <Ionicons name="share-outline" size={14} color="#FFFFFF" />
                    <Text style={styles.lightboxBtnText}>{t('about.shareApp')}</Text>
                  </Pressable>
                </View>
              </LinearGradient>

              <Pressable
                onPress={() => {
                  haptic('light');
                  setPhotoOpen(false);
                }}
                style={({ pressed }) => [
                  styles.lightboxClose,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </Pressable>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },

  // Ambient caustic background
  topCaustic: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 360,
  },
  orbLeft: {
    position: 'absolute',
    top: 110,
    left: -90,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  orbRight: {
    position: 'absolute',
    top: 290,
    right: -100,
    width: 260,
    height: 260,
    borderRadius: 130,
  },

  // Liquid Glass primitive
  glassOuter: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  glassTopRim: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1.25,
    zIndex: 2,
  },
  glassAura: {
    position: 'absolute',
    top: -68,
    right: -54,
    width: 170,
    height: 170,
    borderRadius: 85,
  },

  // Floating Liquid Glass Header
  floatingHeaderOuter: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    zIndex: 30,
  },
  floatingHeaderPill: {
    height: 54,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  headerTopRim: {
    position: 'absolute',
    top: 0,
    left: 26,
    right: 26,
    height: 1.2,
  },
  headerCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { alignItems: 'center' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  headerTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 15.5, letterSpacing: -0.2 },
  headerVerChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  headerVerText: { fontFamily: 'Ubuntu_700Bold', fontSize: 9.5, letterSpacing: 0.3 },

  scrollContent: { paddingHorizontal: 16, gap: 14 },

  // Hero Crest Card
  heroInner: {
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 20,
    alignItems: 'center',
  },
  crestStage: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  crestGlowRing: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 36,
    borderWidth: 1.5,
  },
  crestGlassFrame: {
    width: 90,
    height: 90,
    borderRadius: 27,
    padding: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  crestIcon: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  heroBadgeRow: { marginBottom: 8 },
  heroVersionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 4.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  liveDot: { width: 6.5, height: 6.5, borderRadius: 3.5 },
  heroVersionText: { fontFamily: 'Ubuntu_700Bold', fontSize: 10.5, letterSpacing: 0.4 },
  heroTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 34,
    letterSpacing: -1,
    lineHeight: 38,
  },
  heroTagline: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    letterSpacing: -0.1,
    marginTop: 4,
    textAlign: 'center',
  },
  heroDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.8,
    lineHeight: 18.5,
    textAlign: 'center',
    marginTop: 7,
    maxWidth: 300,
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
    width: '100%',
  },
  quickPrimaryPill: {
    flex: 1.25,
    borderRadius: 999,
    overflow: 'hidden',
  },
  quickPrimaryFill: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  quickPrimaryText: { fontFamily: 'Ubuntu_700Bold', fontSize: 12.5, color: '#FFFFFF' },
  quickGlassPill: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  quickGlassText: { fontFamily: 'Ubuntu_500Medium', fontSize: 12.2 },
  quickIconPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // 3-Column Pledge Strip
  pledgeRow: { flexDirection: 'row', gap: 9 },
  pledgeInner: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 4,
  },
  pledgeIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  pledgeValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 17,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  pledgeSub: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
    letterSpacing: 0.1,
    textAlign: 'center',
  },

  // Section Headers
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginTop: 4,
    marginBottom: -4,
  },
  sectionEyebrow: { fontFamily: 'Ubuntu_700Bold', fontSize: 10.5, letterSpacing: 1.2 },
  sectionMeta: { fontFamily: 'Ubuntu_700Bold', fontSize: 10, letterSpacing: 0.5 },
  cardTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16.5,
    letterSpacing: -0.3,
    lineHeight: 22,
  },

  // Comparison Card
  compareCardInner: { padding: 16, gap: 14 },
  compareTable: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  compareHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  compareFlexLabel: { flex: 1.35 },
  compareColLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 9.5, letterSpacing: 0.8 },
  compareMornixHead: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 6,
  },
  compareMornixHeadText: { fontFamily: 'Ubuntu_700Bold', fontSize: 9.2, letterSpacing: 0.7 },
  compareOtherHead: {
    flex: 0.9,
    textAlign: 'center',
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 0.7,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  compareFeature: { fontFamily: 'Ubuntu_500Medium', fontSize: 12, paddingRight: 6 },
  compareMornixCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    borderRadius: 999,
    marginRight: 6,
  },
  compareMornixVal: { fontFamily: 'Ubuntu_700Bold', fontSize: 10.6 },
  compareOtherCell: {
    flex: 0.9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  compareOtherVal: { fontFamily: 'Ubuntu_400Regular', fontSize: 10.4 },

  whyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  whyTile: {
    width: '46%',
    flexGrow: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 5,
  },
  whyIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whyTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 12.6, lineHeight: 16.5 },
  whyDesc: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.2, lineHeight: 15.8 },

  // Wake-Up Missions Showcase
  missionsCardInner: { padding: 16, gap: 13 },
  missionTabsRow: { gap: 7, paddingRight: 6 },
  missionTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  missionTabText: { fontFamily: 'Ubuntu_700Bold', fontSize: 11.2 },
  missionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  missionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  missionPillIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missionPillLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 11.8 },
  missionSpotlight: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
  },
  spotlightBadgeIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  spotlightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  spotlightName: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.5 },
  spotlightTierChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  spotlightTierText: { fontFamily: 'Ubuntu_700Bold', fontSize: 9.2, letterSpacing: 0.3 },
  spotlightDetail: { fontFamily: 'Ubuntu_400Regular', fontSize: 12, lineHeight: 17.2 },

  safeguardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
  },
  safeguardIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeguardTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 12.6 },
  safeguardDesc: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.3, lineHeight: 15.8, marginTop: 1 },
  safeguardStrip: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  safeguardStripLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 9.3, letterSpacing: 0.9 },
  safeguardChipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  safeguardMiniChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 9,
    paddingVertical: 5.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  safeguardMiniText: { fontFamily: 'Ubuntu_500Medium', fontSize: 10.6 },

  // Smart Morning Ecosystem Bento
  ecoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  ecoCardWide: { width: '100%' },
  ecoCardHalf: { width: '46%', flexGrow: 1 },
  ecoCardInner: { padding: 14, gap: 6 },
  ecoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  ecoIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ecoBadge: {
    paddingHorizontal: 7.5,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  ecoBadgeText: { fontFamily: 'Ubuntu_700Bold', fontSize: 8.6, letterSpacing: 0.7 },
  ecoTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.8, letterSpacing: -0.15 },
  ecoDesc: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.7, lineHeight: 16.5 },

  // Creator & Philosophy Card
  creatorInner: { padding: 16, gap: 13 },
  creatorHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarFrame: {
    width: 64,
    height: 64,
    borderRadius: 21,
    borderWidth: 1.5,
    overflow: 'hidden',
    backgroundColor: '#0B1020',
  },
  avatarImg: { width: '100%', height: '100%' },
  creatorRolePill: { alignSelf: 'flex-start', marginBottom: 2 },
  creatorRoleText: { fontFamily: 'Ubuntu_700Bold', fontSize: 9.2, letterSpacing: 1 },
  creatorName: { fontFamily: 'Ubuntu_700Bold', fontSize: 20, letterSpacing: -0.4 },
  creatorSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.8, marginTop: 1 },
  expandBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  philosophyText: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.6, lineHeight: 18.8 },
  hapticWrap: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  hapticStripTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 9.2, letterSpacing: 0.9 },
  hapticRow: { flexDirection: 'row', gap: 7 },
  hapticPad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  hapticLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 10 },

  // Feedback Studio
  feedbackInner: { padding: 16, gap: 10 },
  feedbackHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  directChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  directChipText: { fontFamily: 'Ubuntu_700Bold', fontSize: 8.5, letterSpacing: 0.8 },
  feedbackHeading: { fontFamily: 'Ubuntu_700Bold', fontSize: 18, letterSpacing: -0.35 },
  feedbackSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 12, marginTop: -5 },
  feedbackCats: { flexDirection: 'row', gap: 7, marginTop: 2 },
  catChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  catLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 11 },
  feedbackInputWrap: {
    borderRadius: 16,
    borderWidth: 1.2,
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 8,
  },
  feedbackInput: {
    minHeight: 68,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlignVertical: 'top',
    padding: 0,
  },
  feedbackMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  feedbackCount: { fontFamily: 'Ubuntu_400Regular', fontSize: 10.5, fontVariant: ['tabular-nums'] },
  feedbackClear: { fontFamily: 'Ubuntu_700Bold', fontSize: 11 },
  sendBtn: { borderRadius: 999, overflow: 'hidden' },
  sendFill: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  sendText: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.5, color: '#FFFFFF' },

  // Tech Stack Pills
  techInner: { padding: 14, gap: 11 },
  techGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  techChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5.5,
    paddingHorizontal: 11,
    paddingVertical: 7.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  techName: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.6 },
  techFooter: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  techFooterBold: { fontFamily: 'Ubuntu_700Bold' },
  techFooterNote: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.8, lineHeight: 16.8 },

  // Legal & Links Pills Grid
  linksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  linkPillCard: {
    width: '46%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  linkPillIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkPillTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 12.6 },
  linkPillSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 10.5, marginTop: 1 },
  diagArrow: { transform: [{ rotate: '45deg' }] },

  // Signature Footer
  signature: { alignItems: 'center', paddingTop: 10, paddingBottom: 4, gap: 4 },
  sigLogo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    marginBottom: 2,
  },
  sigTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.5 },
  sigSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.2, textAlign: 'center' },

  // Lightbox Modal
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,7,19,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  lightboxCard: {
    width: '100%',
    maxWidth: 360,
    height: 480,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 1.25,
    backgroundColor: '#040713',
    shadowOpacity: 0.36,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 14,
  },
  lightboxImg: { width: '100%', height: '100%' },
  lightboxScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 72,
  },
  lightboxBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    backgroundColor: 'rgba(4,7,19,0.84)',
    borderWidth: 1,
    borderColor: 'rgba(253,224,71,0.5)',
    marginBottom: 6,
  },
  lightboxBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 1.2,
    color: '#FDE047',
  },
  lightboxName: { fontFamily: 'Ubuntu_700Bold', fontSize: 25, color: '#FFFFFF' },
  lightboxRole: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
    marginBottom: 14,
  },
  lightboxActions: { flexDirection: 'row', gap: 8 },
  lightboxBtnPrimary: { flex: 1, borderRadius: 999, overflow: 'hidden' },
  lightboxBtnFill: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  lightboxBtnGlass: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  lightboxBtnText: { fontFamily: 'Ubuntu_700Bold', fontSize: 13, color: '#FFFFFF' },
  lightboxClose: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(4,7,19,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
