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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { showToast } from '../components/Toast';
import { CHALLENGE_TYPES } from '../constants/challenges';
import { ALARM_SOUNDS, SLEEP_SOUNDS } from '../constants/sounds';
import { THEME_LIST } from '../constants/themes';
import { LiquidBackdrop, LiquidGlass } from '../components/LiquidGlass';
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
  { key: 'all', label: `All (${MISSION_COUNT})`, icon: 'apps-outline' },
  { key: 'mental', label: 'Mental', icon: 'bulb-outline' },
  { key: 'physical', label: 'Physical', icon: 'walk-outline' },
  { key: 'camera', label: 'Camera', icon: 'scan-outline' },
  { key: 'safeguards', label: 'Anti-Cheat', icon: 'shield-checkmark-outline' },
];

const SAFEGUARDS = [
  {
    id: 'combo',
    title: 'Combo Mission Chaining',
    desc: 'Stack multiple missions back-to-back so a single easy task never lets you slip back to sleep.',
    icon: 'layers-outline',
    tone: 'accentEnd',
  },
  {
    id: 'wakeup_check',
    title: 'Wake-Up Check',
    desc: 'Checks back in minutes after dismissal to confirm you stayed awake instead of crashing again.',
    icon: 'checkmark-done-circle-outline',
    tone: 'success',
  },
  {
    id: 'power_up',
    title: 'Sound Power-Up',
    desc: 'Boosts alarm volume to max after a countdown so deep sleepers never sleep straight through a ring.',
    icon: 'volume-high-outline',
    tone: 'warning',
  },
  {
    id: 'anti_cheat',
    title: 'Anti-Cheat Lock',
    desc: 'Guards active ringing missions against quick exits or accidental bypasses while half-asleep.',
    icon: 'lock-closed-outline',
    tone: 'danger',
  },
  {
    id: 'emergency',
    title: '3s Emergency Stop',
    desc: 'Deliberate press-and-hold 3-second safety override whenever you genuinely need instant silence.',
    icon: 'hand-left-outline',
    tone: 'info',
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
    index: '01',
    title: 'Zero Subscription Trap',
    desc: 'Every mission, sound, and theme is yours from day one — no surprise renewals.',
    icon: 'sparkles-outline',
    tone: 'accent',
  },
  {
    index: '02',
    title: 'Zero Shady Wake-Up Ads',
    desc: 'Never get ambushed by loud full-screen video ads when you just opened your eyes.',
    icon: 'ban-outline',
    tone: 'success',
  },
  {
    index: '03',
    title: 'Native Alarm Engine',
    desc: 'Exact-alarm scheduling, wake locks, full-screen intent, and boot restore.',
    icon: 'alarm-outline',
    tone: 'secondary',
  },
  {
    index: '04',
    title: 'Complete Privacy',
    desc: 'No accounts, no ad SDKs, no trackers. Alarms and stats stay on your device.',
    icon: 'shield-checkmark-outline',
    tone: 'info',
  },
];

const ECOSYSTEM = [
  {
    id: 'weather',
    index: '01',
    title: 'Live Weather & AQI',
    desc: 'Keyless Open-Meteo local forecasts and air quality — zero API keys or tracking.',
    icon: 'partly-sunny-outline',
    tone: 'warning',
    badge: 'KEYLESS',
    wide: true,
  },
  {
    id: 'focus',
    index: '02',
    title: 'Pomodoro Studio',
    desc: 'Clean distraction-free focus timers for deep study and work.',
    icon: 'timer-outline',
    tone: 'accent',
    badge: 'FOCUS',
  },
  {
    id: 'sleep',
    index: '03',
    title: 'Sleep & 90m Cycle Arc',
    desc: `${SLEEP_SOUND_COUNT} offline ambient tracks paired with 90-minute cycle planning.`,
    icon: 'moon-outline',
    tone: 'accentEnd',
    badge: `${SLEEP_SOUND_COUNT} TRACKS`,
  },
  {
    id: 'nightstand',
    index: '04',
    title: 'OLED Nightstand',
    desc: 'Calm low-glare bedside clock engineered for dark rooms.',
    icon: 'bed-outline',
    tone: 'success',
    badge: 'LOW GLARE',
  },
  {
    id: 'analytics',
    index: '05',
    title: 'Analytics & Streaks',
    desc: 'Local wake-up score, morning streaks, and consistency history.',
    icon: 'stats-chart-outline',
    tone: 'danger',
    badge: 'ON-DEVICE',
  },
  {
    id: 'library',
    index: '06',
    title: `${ALARM_SOUND_COUNT} Tones · ${THEME_COUNT} Instrument Themes`,
    desc: 'Bundled alarm library including gentle chimes, sirens & silent vibration, plus custom audio import.',
    icon: 'musical-notes-outline',
    tone: 'info',
    badge: 'CUSTOMIZE',
    wide: true,
  },
];

const RELEASE_TIMELINE = [
  {
    version: `v${APP_VERSION}`,
    tag: 'CURRENT',
    title: 'Apple iOS 26 Liquid Glass',
    latest: true,
    notes: [
      `Complete Liquid Glass redesign across all ${THEME_COUNT} themes, including frosted Daylight Glass.`,
      'Floating mercury-droplet capsule tab bar, ambient aurora depth, and smooth spring sheet animations.',
      'Lightweight GPU-friendly visual stack tuned for smooth 60fps performance on mid-range devices.',
    ],
  },
  {
    version: 'v1.0.1',
    tag: 'SAFEGUARDS',
    title: 'Wake Safeguards & Hardware Proof',
    latest: false,
    notes: [
      'Added Combo Mission chaining, Wake-Up Check follow-ups, and Sound Power-Up escalation.',
      'Anti-Cheat guard and deliberate 3-second Emergency Stop override for urgent mornings.',
      `Full ${MISSION_COUNT}-mission suite spanning mental, motion, camera, and physical NFC tag scans.`,
    ],
  },
  {
    version: 'v1.0.0',
    tag: 'FOUNDATION',
    title: 'Offline-First Smart Alarm Engine',
    latest: false,
    notes: [
      'Native exact-alarm scheduling with wake locks, full-screen intent, and boot restore.',
      `Bundled ${ALARM_SOUND_COUNT} alarm tones, ${SLEEP_SOUND_COUNT} ambient sleep tracks, Pomodoro Studio, and keyless Open-Meteo weather.`,
      'Zero ads, zero subscriptions, and local JSON data export/import inside the device sandbox.',
    ],
  },
];

const FAQ_ITEMS = [
  {
    id: 'free',
    code: 'Q1',
    question: 'Is Mornix really free with zero ads?',
    answer: `Yes. Every single wake mission (${MISSION_COUNT} total), all ${ALARM_SOUND_COUNT} alarm tones, ${SLEEP_SOUND_COUNT} sleep tracks, and all ${THEME_COUNT} themes are included without subscriptions, paywalls, or wake-up video ads.`,
  },
  {
    id: 'offline',
    code: 'Q2',
    question: 'Do alarms work offline and after a phone restart?',
    answer: 'Yes. Mornix runs offline-first using native exact-alarm scheduling, wake locks, and boot restore. Keep notification and exact-alarm permissions enabled and disable aggressive OEM battery killers for best reliability.',
  },
  {
    id: 'privacy',
    code: 'Q3',
    question: 'Does Mornix record audio or track my location?',
    answer: 'Never. RECORD_AUDIO is explicitly blocked in Android manifests. Optional GPS location is requested only if you enable live Open-Meteo weather, and you can skip GPS and search any city manually.',
  },
  {
    id: 'backup',
    code: 'Q4',
    question: 'How do I back up, restore, or reset my alarms?',
    answer: 'Open Settings to export a full JSON backup anytime, import an existing backup onto your device, or wipe all local data cleanly. Uninstalling Mornix also removes everything stored in the app sandbox.',
  },
  {
    id: 'emergency',
    code: 'Q5',
    question: 'What if I urgently need to silence a mission?',
    answer: 'Every ringing mission includes a deliberate press-and-hold 3-second Emergency Stop override so you can stay safe in genuine emergencies without accidentally dismissing while half-asleep.',
  },
];

const HAPTIC_PADS = [
  { key: 'light', label: 'Light', icon: 'radio-button-on-outline', tone: 'info' },
  { key: 'medium', label: 'Tap', icon: 'finger-print-outline', tone: 'accentEnd' },
  { key: 'heavy', label: 'Punch', icon: 'flash-outline', tone: 'accent' },
  { key: 'success', label: 'Win', icon: 'checkmark-circle-outline', tone: 'success' },
  { key: 'warning', label: 'Alert', icon: 'warning-outline', tone: 'warning' },
];

const TECH_STACK = [
  {
    id: 'rn',
    name: 'React Native 0.88',
    role: 'Fabric Native UI',
    note: 'Smooth native views and hardware-accelerated gestures tuned for mid-range phones.',
    icon: 'logo-react',
    tone: 'info',
  },
  {
    id: 'expo',
    name: 'Expo SDK 58',
    role: 'Android Runtime',
    note: 'Direct native bridges for exact alarms, camera, haptics, sensors, and NFC.',
    icon: 'layers-outline',
    tone: 'accentEnd',
  },
  {
    id: 'router',
    name: 'Expo Router',
    role: 'File-Based Routes',
    note: 'Clean typed navigation with lazy tab screens for fast cold starts.',
    icon: 'git-branch-outline',
    tone: 'accent',
  },
  {
    id: 'audio',
    name: 'Expo Audio',
    role: `${ALARM_SOUND_COUNT} Alarm · ${SLEEP_SOUND_COUNT} Sleep`,
    note: 'Offline sound engine with smooth volume ramp-up and custom ringtone import.',
    icon: 'musical-notes-outline',
    tone: 'success',
  },
  {
    id: 'weather',
    name: 'Open-Meteo',
    role: 'Keyless Weather',
    note: 'Privacy-friendly weather and AQI fetched without storing your location.',
    icon: 'cloud-outline',
    tone: 'warning',
  },
  {
    id: 'nfc',
    name: 'NFC & Camera',
    role: 'Hardware Proof',
    note: 'Real-world QR, barcode, photo, and NFC tag scanning for physical wake-ups.',
    icon: 'scan-outline',
    tone: 'danger',
  },
];

const FEEDBACK_CATS = [
  { key: 'Bug Report', label: 'Bug', icon: 'bug-outline', tone: 'danger' },
  { key: 'UI / UX Polish', label: 'UI', icon: 'sparkles-outline', tone: 'accentEnd' },
  { key: 'Feature Idea', label: 'Idea', icon: 'bulb-outline', tone: 'warning' },
  { key: 'Performance', label: 'Speed', icon: 'speedometer-outline', tone: 'success' },
];

function resolveTone(tone, palette) {
  return palette[tone] || palette.accent;
}

function alphaColor(hexOrRgba, alpha) {
  if (typeof hexOrRgba !== 'string') return `rgba(255,255,255,${alpha})`;
  const trimmed = hexOrRgba.trim();
  if (trimmed.startsWith('#')) {
    const raw = trimmed.slice(1);
    const full =
      raw.length === 3
        ? `${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`
        : raw.slice(0, 6);
    if (full.length === 6) {
      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return `rgba(${r},${g},${b},${alpha})`;
      }
    }
  }
  return hexOrRgba;
}

/**
 * Lightweight matte hardware chassis panel with crisp hairline borders,
 * optional top accent gradient strip, and optional left signal rail.
 */
function InstrumentPanel({
  children,
  theme,
  borderColor,
  topStripColors,
  radius = 26,
  style,
  contentStyle,
}) {
  const accent = Array.isArray(topStripColors) && topStripColors[0] ? topStripColors[0] : undefined;
  return (
    <LiquidGlass
      tint={theme.card}
      intensity="regular"
      radius={radius}
      accentColor={accent}
      borderColor={borderColor || theme.cardBorder}
      style={[styles.panelOuter, style]}
      contentStyle={contentStyle}
    >
      {children}
    </LiquidGlass>
  );
}

/**
 * Editorial section header with LED dot, tabular index number,
 * uppercase eyebrow, extending hairline divider, and optional right badge.
 */
function SectionIndex({ index, label, meta, metaColor, theme }) {
  return (
    <View style={styles.sectionHead}>
      <View style={styles.sectionHeadLeft}>
        <View style={[styles.sectionLed, { backgroundColor: metaColor || theme.accent }]} />
        <Text style={[styles.sectionNum, { color: theme.accent }]}>{index}</Text>
        <Text style={[styles.sectionDotSep, { color: theme.textMuted }]}>·</Text>
        <Text
          style={[styles.sectionEyebrow, { color: theme.textMuted }]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
      <View style={[styles.sectionRule, { backgroundColor: theme.cardBorder }]} />
      {meta ? (
        <View
          style={[
            styles.sectionMetaChip,
            {
              backgroundColor: alphaColor(metaColor || theme.accent, theme.isDark ? 0.14 : 0.09),
              borderColor: alphaColor(metaColor || theme.accent, theme.isDark ? 0.34 : 0.24),
            },
          ]}
        >
          <Text style={[styles.sectionMetaText, { color: metaColor || theme.accent }]}>
            {meta}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export default function AboutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, haptic, settings } = useAlarmStore();
  const { t } = useTranslation();

  const isLight = typeof theme.isDark === 'boolean' ? !theme.isDark : false;
  const accent = theme.accent || '#0A84FF';
  const accentEnd = theme.accentGradEnd || theme.secondary || '#64D2FF';
  const secondary = theme.secondary || '#FF9F0A';
  const info = theme.info || '#64D2FF';
  const success = theme.success || '#30D158';
  const warning = theme.warning || '#F5B041';
  const danger = theme.danger || '#FF453A';
  const textOnAccent = theme.textOnAccent || '#FFFFFF';
  const sunken = theme.surfaceSunken || theme.bgSecondary || theme.cardElevated;
  const headerBg = theme.bgSecondary || theme.card;
  const hairline = theme.cardBorder;

  const palette = useMemo(
    () => ({ accent, accentEnd, secondary, info, success, warning, danger }),
    [accent, accentEnd, secondary, info, success, warning, danger]
  );

  const [missionTab, setMissionTab] = useState('all');
  const [activeMissionId, setActiveMissionId] = useState(MISSIONS[0].id);
  const [activeTechId, setActiveTechId] = useState(TECH_STACK[0].id);
  const [expandedFaqId, setExpandedFaqId] = useState(FAQ_ITEMS[0].id);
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
  const modalScale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    Animated.timing(heroEnter, {
      toValue: 1,
      duration: 420,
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
      modalScale.setValue(0.94);
      Animated.spring(modalScale, {
        toValue: 1,
        tension: 96,
        friction: 12,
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
    () => TECH_STACK.find((item) => item.id === activeTechId) || TECH_STACK[0],
    [activeTechId]
  );
  const activeTechColor = resolveTone(activeTech.tone, palette);

  const headerLineOpacity = scrollY.interpolate({
    inputRange: [0, 48],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const crestRingScale = crestPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });

  const crestRingOpacity = crestPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [isLight ? 0.28 : 0.36, isLight ? 0.56 : 0.72],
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
    const targetY = Math.max(0, feedbackYRef.current - 20);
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
      missionAnim.setValue(0.45);
      Animated.timing(missionAnim, {
        toValue: 1,
        duration: 200,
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
      missionAnim.setValue(0.5);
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
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    },
    [activeTechId, haptic, techAnim]
  );

  const handleToggleFaq = useCallback(
    (id) => {
      haptic('light');
      setExpandedFaqId((prev) => (prev === id ? null : id));
    },
    [haptic]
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
      { key: 'zeroAds', value: t('about.zeroAds'), sub: 'ZERO POP-UPS', icon: 'shield-checkmark-outline', color: success },
      { key: 'offlineFirst', value: t('about.offlineFirst'), sub: '100% LOCAL', icon: 'cloud-offline-outline', color: accent },
      { key: 'freeForever', value: t('about.freeForever'), sub: 'NO PAYWALL', icon: 'infinite-outline', color: secondary },
    ],
    [accent, secondary, success, t]
  );

  const telemetryItems = useMemo(
    () => [
      { label: 'VERSION', value: `v${APP_VERSION}` },
      { label: 'BUILD', value: `#${BUILD_NUM}` },
      { label: 'LICENSE', value: 'FREE · 0 ADS' },
      { label: 'PLATFORM', value: Platform.OS.toUpperCase() },
    ],
    []
  );

  const navRows = useMemo(
    () => [
      {
        key: 'privacy',
        title: t('about.privacyTitle'),
        sub: 'On-device storage & permissions',
        meta: 'LEGAL',
        icon: 'shield-checkmark-outline',
        color: success,
        trailing: 'chevron-forward',
        accessibilityLabel: t('about.privacyTitle'),
        onPress: () => {
          haptic('light');
          router.push('/privacy-policy');
        },
      },
      {
        key: 'terms',
        title: t('about.termsTitle'),
        sub: 'License, reliability & fair usage',
        meta: 'LEGAL',
        icon: 'document-text-outline',
        color: secondary,
        trailing: 'chevron-forward',
        accessibilityLabel: t('about.termsTitle'),
        onPress: () => {
          haptic('light');
          router.push('/terms-of-service');
        },
      },
      {
        key: 'website',
        title: t('about.website'),
        sub: 'mornix-swart.vercel.app',
        meta: 'WEB',
        icon: 'globe-outline',
        color: accent,
        trailing: 'open-outline',
        accessibilityLabel: t('about.website'),
        onPress: () => {
          haptic('light');
          openUrl(WEBSITE_URL);
        },
      },
      {
        key: 'email',
        title: 'Email Support',
        sub: SUPPORT_EMAIL,
        meta: 'DIRECT',
        icon: 'mail-outline',
        color: info,
        trailing: 'arrow-up-outline',
        diag: true,
        accessibilityLabel: 'Email',
        onPress: handleEmailSupport,
      },
      {
        key: 'share',
        title: t('about.shareApp'),
        sub: 'Recommend Mornix to a friend',
        meta: 'SHARE',
        icon: 'share-social-outline',
        color: accentEnd,
        trailing: 'chevron-forward',
        accessibilityLabel: t('about.shareApp'),
        onPress: handleShare,
      },
      {
        key: 'feedback',
        title: 'Rate & Send Feedback',
        sub: 'Report bugs or request features',
        meta: 'INPUT',
        icon: 'chatbox-ellipses-outline',
        color: warning,
        trailing: 'arrow-up-outline',
        accessibilityLabel: t('about.feedbackTitle'),
        onPress: handleJumpFeedback,
      },
    ],
    [
      accent,
      accentEnd,
      handleEmailSupport,
      handleJumpFeedback,
      handleShare,
      haptic,
      info,
      openUrl,
      router,
      secondary,
      success,
      t,
      warning,
    ]
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} />
      {/* ── Crisp Sticky Liquid Glass Header ── */}
      <View
        style={[
          styles.stickyHeader,
          {
            backgroundColor: headerBg,
            paddingTop: 8,
            borderBottomColor: hairline,
          },
        ]}
      >
        <View style={styles.headerRow}>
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
              styles.headerSquareKey,
              {
                backgroundColor: theme.card,
                borderColor: hairline,
                opacity: pressed ? 0.72 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}
          >
            <Ionicons name="chevron-back" size={19} color={theme.text} />
          </Pressable>

          <View style={styles.headerCenter}>
            <View style={styles.headerEyebrowRow}>
              <View style={[styles.headerLed, { backgroundColor: accent }]} />
              <Text style={[styles.headerEyebrow, { color: accent }]}>
                DOSSIER · v{APP_VERSION}
              </Text>
            </View>
            <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
              {t('about.header')}
            </Text>
          </View>

          <Pressable
            onPress={handleShare}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('about.shareApp')}
            style={({ pressed }) => [
              styles.headerSquareKey,
              {
                backgroundColor: theme.card,
                borderColor: hairline,
                opacity: pressed ? 0.72 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}
          >
            <Ionicons name="share-outline" size={18} color={accent} />
          </Pressable>
        </View>

        <Animated.View
          pointerEvents="none"
          style={[styles.headerAccentLine, { opacity: headerLineOpacity }]}
        >
          <LinearGradient
            colors={[accent, accentEnd, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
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
              paddingTop: 14,
              paddingBottom: Math.max(insets.bottom, 20) + 40,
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
          {/* ── 00. Architectural Brand Hero Specification Card ── */}
          <Animated.View
            style={{
              opacity: heroEnter,
              transform: [
                {
                  translateY: heroEnter.interpolate({
                    inputRange: [0, 1],
                    outputRange: [12, 0],
                  }),
                },
              ],
            }}
          >
            <InstrumentPanel
              theme={theme}
              topStripColors={[accent, accentEnd]}
              radius={28}
              contentStyle={styles.heroCard}
            >
              {/* Top classification bar */}
              <View style={[styles.heroMetaBar, { borderBottomColor: hairline }]}>
                <View style={styles.heroMetaLeft}>
                  <Text style={[styles.heroDocCode, { color: theme.textMuted }]}>
                    SPEC // MRX-001
                  </Text>
                </View>
                <View
                  style={[
                    styles.heroStatusBadge,
                    {
                      backgroundColor: alphaColor(success, isLight ? 0.1 : 0.15),
                      borderColor: alphaColor(success, isLight ? 0.28 : 0.36),
                    },
                  ]}
                >
                  <View style={[styles.statusLed, { backgroundColor: success }]} />
                  <Text style={[styles.heroStatusText, { color: success }]}>
                    OFFLINE-FIRST
                  </Text>
                </View>
              </View>

              {/* Emblem + Monumental Wordmark */}
              <View style={styles.heroBody}>
                <View style={styles.heroBrandRow}>
                  <View style={styles.crestStage}>
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.crestPulseFrame,
                        {
                          borderColor: accent,
                          opacity: crestRingOpacity,
                          transform: [{ scale: crestRingScale }],
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.crestFrame,
                        {
                          backgroundColor: sunken,
                          borderColor: hairline,
                        },
                      ]}
                    >
                      <Image source={APP_ICON} style={styles.crestIcon} resizeMode="cover" />
                    </View>
                  </View>

                  <View style={styles.heroWordmarkCol}>
                    <Text style={[styles.heroEyebrow, { color: accent }]}>
                      — PRECISION ALARM INSTRUMENT
                    </Text>
                    <Text style={[styles.heroWordmark, { color: theme.text }]}>
                      MORNIX
                    </Text>
                    <Text style={[styles.heroTagline, { color: theme.textSecondary }]}>
                      {t('about.tagline')}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.heroDesc, { color: theme.textSecondary }]}>
                  An offline-first smart alarm crafted for deep sleepers, calm mornings, and total privacy on your device.
                </Text>

                {/* Calibration Telemetry Pill Strip */}
                <View
                  style={[
                    styles.telemetryStrip,
                    {
                      backgroundColor: sunken,
                      borderColor: hairline,
                    },
                  ]}
                >
                  {telemetryItems.map((item, idx) => (
                    <View
                      key={item.label}
                      style={[
                        styles.telemetryCell,
                        idx > 0 && {
                          borderLeftWidth: 1,
                          borderLeftColor: hairline,
                        },
                      ]}
                    >
                      <Text style={[styles.telemetryLabel, { color: theme.textMuted }]}>
                        {item.label}
                      </Text>
                      <Text
                        style={[styles.telemetryValue, { color: theme.text }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {item.value}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Tactile Hardware Key Row */}
                <View style={styles.quickActionRow}>
                  <Pressable
                    onPress={() => {
                      haptic('light');
                      openUrl(WEBSITE_URL);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t('about.website')}
                    style={({ pressed }) => [
                      styles.quickPrimaryKey,
                      {
                        opacity: pressed ? 0.86 : 1,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={[accent, accentEnd]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.quickPrimaryFill}
                    >
                      <Ionicons name="globe-outline" size={14} color={textOnAccent} />
                      <Text
                        style={[styles.quickPrimaryText, { color: textOnAccent }]}
                        numberOfLines={1}
                      >
                        {t('about.website')}
                      </Text>
                    </LinearGradient>
                  </Pressable>

                  <Pressable
                    onPress={handleEmailSupport}
                    accessibilityRole="button"
                    accessibilityLabel={t('about.copyEmail')}
                    style={({ pressed }) => [
                      styles.quickMatteKey,
                      {
                        backgroundColor: sunken,
                        borderColor: hairline,
                        opacity: pressed ? 0.72 : 1,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <Ionicons name="mail-outline" size={14} color={theme.text} />
                    <Text style={[styles.quickMatteText, { color: theme.text }]} numberOfLines={1}>
                      Email
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleShare}
                    accessibilityRole="button"
                    accessibilityLabel={t('about.shareApp')}
                    style={({ pressed }) => [
                      styles.quickMatteKey,
                      {
                        backgroundColor: sunken,
                        borderColor: hairline,
                        opacity: pressed ? 0.72 : 1,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <Ionicons name="share-social-outline" size={14} color={theme.text} />
                    <Text style={[styles.quickMatteText, { color: theme.text }]} numberOfLines={1}>
                      {t('about.shareApp')}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleJumpFeedback}
                    accessibilityRole="button"
                    accessibilityLabel={t('about.feedbackTitle')}
                    style={({ pressed }) => [
                      styles.quickIconKey,
                      {
                        backgroundColor: alphaColor(secondary, isLight ? 0.12 : 0.14),
                        borderColor: alphaColor(secondary, isLight ? 0.34 : 0.4),
                        opacity: pressed ? 0.74 : 1,
                        transform: [{ scale: pressed ? 0.94 : 1 }],
                      },
                    ]}
                  >
                    <Ionicons name="chatbubble-ellipses-outline" size={15} color={secondary} />
                  </Pressable>
                </View>
              </View>
            </InstrumentPanel>
          </Animated.View>

          {/* ── Hairline-Divided 3-Column Pledge Strip ── */}
          <InstrumentPanel theme={theme} radius={24} contentStyle={styles.pledgeRack}>
            {pledgeItems.map((item, idx) => (
              <View
                key={item.key}
                style={[
                  styles.pledgeCell,
                  idx > 0 && { borderLeftWidth: 1, borderLeftColor: hairline },
                ]}
              >
                <View
                  style={[
                    styles.pledgeIconBox,
                    {
                      backgroundColor: alphaColor(item.color, isLight ? 0.12 : 0.16),
                      borderColor: alphaColor(item.color, isLight ? 0.28 : 0.38),
                    },
                  ]}
                >
                  <Ionicons name={item.icon} size={14} color={item.color} />
                </View>
                <Text
                  style={[styles.pledgeValue, { color: theme.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {item.value}
                </Text>
                <Text style={[styles.pledgeSub, { color: theme.textMuted }]}>
                  {item.sub}
                </Text>
              </View>
            ))}
          </InstrumentPanel>

          {/* ── 01. Why Mornix Beats Ad-Heavy Alarms ── */}
          <SectionIndex
            index="01"
            label={t('about.whyMornix').toUpperCase()}
            meta="NO COMPROMISES"
            metaColor={success}
            theme={theme}
          />

          <InstrumentPanel theme={theme} radius={26} contentStyle={styles.panelPad}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Built to wake you up — not monetize your grogginess
            </Text>

            {/* Hairline comparison ledger */}
            <View
              style={[
                styles.compareTable,
                { backgroundColor: sunken, borderColor: hairline },
              ]}
            >
              <View style={[styles.compareHeaderRow, { borderBottomColor: hairline }]}>
                <Text style={[styles.compareColLabel, styles.compareFlexLabel, { color: theme.textMuted }]}>
                  FEATURE
                </Text>
                <View
                  style={[
                    styles.compareMornixHead,
                    {
                      backgroundColor: alphaColor(accent, isLight ? 0.1 : 0.16),
                      borderColor: alphaColor(accent, isLight ? 0.3 : 0.4),
                    },
                  ]}
                >
                  <Text style={[styles.compareMornixHeadText, { color: accent }]}>
                    MORNIX
                  </Text>
                </View>
                <Text style={[styles.compareOtherHead, { color: theme.textMuted }]}>
                  OTHERS
                </Text>
              </View>

              {COMPARISON_ROWS.map((row, idx) => (
                <View
                  key={row.label}
                  style={[
                    styles.compareRow,
                    idx < COMPARISON_ROWS.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: hairline,
                    },
                  ]}
                >
                  <Text
                    style={[styles.compareFeature, styles.compareFlexLabel, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {row.label}
                  </Text>
                  <View
                    style={[
                      styles.compareMornixCell,
                      { backgroundColor: alphaColor(success, isLight ? 0.09 : 0.12) },
                    ]}
                  >
                    <Ionicons name="checkmark-sharp" size={12} color={success} />
                    <Text
                      style={[styles.compareMornixVal, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {row.mornix}
                    </Text>
                  </View>
                  <View style={styles.compareOtherCell}>
                    <Ionicons name="close-sharp" size={12} color={danger} />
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

            {/* Hairline-divided 2x2 Feature Highlights Grid */}
            <View style={[styles.whyGridFrame, { borderColor: hairline }]}>
              {WHY_HIGHLIGHTS.map((item, idx) => {
                const toneColor = resolveTone(item.tone, palette);
                const isRightCol = idx % 2 === 1;
                const isBottomRow = idx >= 2;
                return (
                  <View
                    key={item.title}
                    style={[
                      styles.whyCell,
                      isRightCol && { borderLeftWidth: 1, borderLeftColor: hairline },
                      isBottomRow && { borderTopWidth: 1, borderTopColor: hairline },
                    ]}
                  >
                    <View style={styles.whyCellTop}>
                      <View
                        style={[
                          styles.whyIconBox,
                          {
                            backgroundColor: alphaColor(toneColor, isLight ? 0.12 : 0.16),
                            borderColor: alphaColor(toneColor, isLight ? 0.28 : 0.36),
                          },
                        ]}
                      >
                        <Ionicons name={item.icon} size={14} color={toneColor} />
                      </View>
                      <Text style={[styles.whyIndex, { color: theme.textMuted }]}>
                        {item.index}
                      </Text>
                    </View>
                    <Text style={[styles.whyTitle, { color: theme.text }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.whyDesc, { color: theme.textSecondary }]}>
                      {item.desc}
                    </Text>
                  </View>
                );
              })}
            </View>
          </InstrumentPanel>

          {/* ── 02. Wake-Up Missions Catalog ── */}
          <SectionIndex
            index="02"
            label={t('about.missionsTitle').toUpperCase()}
            meta={`${MISSION_COUNT} MISSIONS`}
            metaColor={accent}
            theme={theme}
          />

          <InstrumentPanel theme={theme} radius={26} contentStyle={styles.panelPad}>
            {/* Recessed filter selector channel */}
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
                      styles.missionTabKey,
                      {
                        backgroundColor: selected ? accent : sunken,
                        borderColor: selected ? accent : hairline,
                        opacity: pressed ? 0.78 : 1,
                        transform: [{ scale: pressed ? 0.96 : 1 }],
                      },
                    ]}
                  >
                    <Ionicons
                      name={tab.icon}
                      size={12}
                      color={selected ? textOnAccent : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.missionTabText,
                        { color: selected ? textOnAccent : theme.textSecondary },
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
                          styles.missionKey,
                          {
                            backgroundColor: active
                              ? alphaColor(m.color, isLight ? 0.12 : 0.18)
                              : sunken,
                            borderColor: active ? m.color : hairline,
                            opacity: pressed ? 0.8 : 1,
                            transform: [{ scale: pressed ? 0.96 : 1 }],
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.missionKeyIcon,
                            { backgroundColor: alphaColor(m.color, active ? 0.24 : 0.14) },
                          ]}
                        >
                          <Ionicons name={m.icon} size={13} color={m.color} />
                        </View>
                        <Text
                          style={[
                            styles.missionKeyLabel,
                            { color: active ? theme.text : theme.textSecondary },
                          ]}
                        >
                          {t(`missions.${m.id}`, m.short)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Active Mission Spotlight with left LED rail */}
                <View
                  style={[
                    styles.missionSpotlight,
                    {
                      backgroundColor: sunken,
                      borderColor: alphaColor(activeMission.color, isLight ? 0.34 : 0.42),
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.spotlightRail,
                      { backgroundColor: activeMission.color },
                    ]}
                  />
                  <View
                    style={[
                      styles.spotlightBadgeIcon,
                      {
                        backgroundColor: alphaColor(activeMission.color, isLight ? 0.14 : 0.2),
                        borderColor: alphaColor(activeMission.color, 0.42),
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
                          {
                            backgroundColor: alphaColor(activeMission.color, isLight ? 0.12 : 0.18),
                            borderColor: alphaColor(activeMission.color, 0.38),
                          },
                        ]}
                      >
                        <Text style={[styles.spotlightTierText, { color: activeMission.color }]}>
                          {activeMission.tiers.toUpperCase()}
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
              <Animated.View style={{ opacity: missionAnim }}>
                <View style={[styles.safeguardListFrame, { borderColor: hairline }]}>
                  {SAFEGUARDS.map((item, idx) => {
                    const toneColor = resolveTone(item.tone, palette);
                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.safeguardRow,
                          idx > 0 && { borderTopWidth: 1, borderTopColor: hairline },
                        ]}
                      >
                        <View
                          style={[
                            styles.safeguardIcon,
                            {
                              backgroundColor: alphaColor(toneColor, isLight ? 0.12 : 0.16),
                              borderColor: alphaColor(toneColor, 0.38),
                            },
                          ]}
                        >
                          <Ionicons name={item.icon} size={15} color={toneColor} />
                        </View>
                        <View style={styles.flex}>
                          <Text style={[styles.safeguardTitle, { color: theme.text }]}>
                            {item.title}
                          </Text>
                          <Text style={[styles.safeguardDesc, { color: theme.textSecondary }]}>
                            {item.desc}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </Animated.View>
            )}

            {missionTab !== 'safeguards' && (
              <View style={[styles.safeguardStrip, { borderTopColor: hairline }]}>
                <Text style={[styles.safeguardStripLabel, { color: theme.textMuted }]}>
                  BUILT-IN WAKE SAFEGUARDS
                </Text>
                <View style={styles.safeguardChipWrap}>
                  {SAFEGUARDS.map((s) => {
                    const toneColor = resolveTone(s.tone, palette);
                    return (
                      <Pressable
                        key={s.id}
                        onPress={() => handleSelectMissionTab('safeguards')}
                        accessibilityRole="button"
                        accessibilityLabel={`Explore ${s.title}`}
                        style={({ pressed }) => [
                          styles.safeguardMiniChip,
                          {
                            backgroundColor: sunken,
                            borderColor: alphaColor(toneColor, isLight ? 0.28 : 0.36),
                            opacity: pressed ? 0.72 : 1,
                          },
                        ]}
                      >
                        <Ionicons name={s.icon} size={11} color={toneColor} />
                        <Text style={[styles.safeguardMiniText, { color: theme.text }]}>
                          {s.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </InstrumentPanel>

          {/* ── 03. Smart Morning Ecosystem ── */}
          <SectionIndex
            index="03"
            label={t('about.ecosystemTitle').toUpperCase()}
            meta="ALL-IN-ONE"
            metaColor={secondary}
            theme={theme}
          />

          <View style={styles.ecoGrid}>
            {ECOSYSTEM.map((item) => {
              const toneColor = resolveTone(item.tone, palette);
              return (
                <InstrumentPanel
                  key={item.id}
                  theme={theme}
                  radius={24}
                  topStripColors={[toneColor, alphaColor(toneColor, 0.28)]}
                  style={item.wide ? styles.ecoCardWide : styles.ecoCardHalf}
                  contentStyle={styles.ecoCardInner}
                >
                  <View style={styles.ecoTopRow}>
                    <View style={styles.ecoLeftMeta}>
                      <View
                        style={[
                          styles.ecoIcon,
                          {
                            backgroundColor: alphaColor(toneColor, isLight ? 0.12 : 0.16),
                            borderColor: alphaColor(toneColor, 0.34),
                          },
                        ]}
                      >
                        <Ionicons name={item.icon} size={15} color={toneColor} />
                      </View>
                      <Text style={[styles.ecoIndex, { color: theme.textMuted }]}>
                        {item.index}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.ecoBadge,
                        {
                          backgroundColor: sunken,
                          borderColor: alphaColor(toneColor, 0.34),
                        },
                      ]}
                    >
                      <Text style={[styles.ecoBadgeText, { color: toneColor }]}>
                        {item.badge}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.ecoTitle, { color: theme.text }]}>{item.title}</Text>
                  <Text style={[styles.ecoDesc, { color: theme.textSecondary }]}>{item.desc}</Text>
                </InstrumentPanel>
              );
            })}
          </View>

          {/* ── 04. What's New — Release Timeline ── */}
          <SectionIndex
            index="04"
            label="WHAT'S NEW"
            meta={`v${APP_VERSION}`}
            metaColor={accent}
            theme={theme}
          />

          <InstrumentPanel theme={theme} radius={26} contentStyle={styles.timelineWrap}>
            {RELEASE_TIMELINE.map((rel, idx) => {
              const isLastRel = idx === RELEASE_TIMELINE.length - 1;
              return (
                <View key={rel.version} style={styles.timelineRow}>
                  {/* Left vertical rail + accent node */}
                  <View style={styles.timelineRailCol}>
                    <View
                      style={[
                        styles.timelineDot,
                        rel.latest
                          ? { backgroundColor: accent, borderColor: accent }
                          : { backgroundColor: theme.card, borderColor: theme.textMuted },
                      ]}
                    />
                    {!isLastRel && (
                      <View
                        style={[styles.timelineLine, { backgroundColor: hairline }]}
                      />
                    )}
                  </View>

                  <View
                    style={[
                      styles.timelineBody,
                      !isLastRel && {
                        paddingBottom: 18,
                        marginBottom: 4,
                        borderBottomWidth: 1,
                        borderBottomColor: hairline,
                      },
                    ]}
                  >
                    <View style={styles.timelineHeaderRow}>
                      <View
                        style={[
                          styles.versionTag,
                          {
                            backgroundColor: rel.latest
                              ? alphaColor(accent, isLight ? 0.12 : 0.18)
                              : sunken,
                            borderColor: rel.latest ? accent : hairline,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.versionTagText,
                            { color: rel.latest ? accent : theme.text },
                          ]}
                        >
                          {rel.version}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.releaseBadgeText,
                          { color: rel.latest ? accent : theme.textMuted },
                        ]}
                      >
                        {rel.tag}
                      </Text>
                    </View>
                    <Text style={[styles.timelineTitle, { color: theme.text }]}>
                      {rel.title}
                    </Text>
                    <View style={styles.timelineNotes}>
                      {rel.notes.map((note) => (
                        <View key={note} style={styles.timelineNoteRow}>
                          <View
                            style={[
                              styles.squareBullet,
                              { backgroundColor: rel.latest ? accent : theme.textMuted },
                            ]}
                          />
                          <Text
                            style={[styles.timelineNoteText, { color: theme.textSecondary }]}
                          >
                            {note}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              );
            })}
          </InstrumentPanel>

          {/* ── 05. FAQ Accordion ── */}
          <SectionIndex
            index="05"
            label="FREQUENTLY ASKED"
            meta={`${FAQ_ITEMS.length} ITEMS`}
            metaColor={info}
            theme={theme}
          />

          <InstrumentPanel theme={theme} radius={26} contentStyle={styles.faqRack}>
            {FAQ_ITEMS.map((item, idx) => {
              const expanded = expandedFaqId === item.id;
              return (
                <View
                  key={item.id}
                  style={idx > 0 && { borderTopWidth: 1, borderTopColor: hairline }}
                >
                  <Pressable
                    onPress={() => handleToggleFaq(item.id)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    accessibilityLabel={item.question}
                    style={({ pressed }) => [
                      styles.faqHeader,
                      {
                        backgroundColor: expanded
                          ? alphaColor(accent, isLight ? 0.045 : 0.06)
                          : 'transparent',
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.faqCode,
                        { color: expanded ? accent : theme.textMuted },
                      ]}
                    >
                      {item.code}
                    </Text>
                    <Text style={[styles.faqQuestion, { color: theme.text }]}>
                      {item.question}
                    </Text>
                    <View
                      style={[
                        styles.faqSquareToggle,
                        {
                          backgroundColor: expanded ? accent : sunken,
                          borderColor: expanded ? accent : hairline,
                        },
                      ]}
                    >
                      <Ionicons
                        name={expanded ? 'remove' : 'add'}
                        size={15}
                        color={expanded ? textOnAccent : theme.text}
                      />
                    </View>
                  </Pressable>
                  {expanded && (
                    <View
                      style={[
                        styles.faqAnswerWrap,
                        {
                          backgroundColor: sunken,
                          borderTopWidth: 1,
                          borderTopColor: hairline,
                        },
                      ]}
                    >
                      <Text style={[styles.faqAnswerText, { color: theme.textSecondary }]}>
                        {item.answer}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </InstrumentPanel>

          {/* ── 06. Creator & Philosophy Card ── */}
          <SectionIndex
            index="06"
            label={t('about.creatorTitle').toUpperCase()}
            meta={lastHaptic ? `HAPTIC: ${lastHaptic.label.toUpperCase()}` : 'DOSSIER'}
            metaColor={secondary}
            theme={theme}
          />

          <InstrumentPanel theme={theme} radius={26} contentStyle={styles.panelPad}>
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
                    borderColor: accent,
                    backgroundColor: sunken,
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                  },
                ]}
              >
                <Image source={DEV_PHOTO} style={styles.avatarImg} resizeMode="cover" />
              </Pressable>

              <View style={styles.flex}>
                <Text style={[styles.creatorRoleText, { color: accent }]}>
                  INDEPENDENT DEVELOPER
                </Text>
                <Text style={[styles.creatorName, { color: theme.text }]}>
                  Arnav Khari
                </Text>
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
                  styles.expandSquareKey,
                  { backgroundColor: sunken, borderColor: hairline },
                ]}
              >
                <Ionicons name="expand-outline" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View
              style={[
                styles.quoteBlock,
                { backgroundColor: sunken, borderLeftColor: accent, borderColor: hairline },
              ]}
            >
              <Text style={[styles.philosophyText, { color: theme.textSecondary }]}>
                Mornix was built with care around one simple belief: your alarm clock should feel calm, fast, and fiercely reliable — never cluttered with ads, trackers, or subscriptions. Every transition, sound, and mission exists to help you start your day clearly.
              </Text>
            </View>

            <View style={[styles.hapticWrap, { borderTopColor: hairline }]}>
              <Text style={[styles.hapticStripTitle, { color: theme.textMuted }]}>
                NATIVE HAPTICS TEST BENCH
              </Text>
              <View style={styles.hapticRow}>
                {HAPTIC_PADS.map((pad) => {
                  const padColor = resolveTone(pad.tone, palette);
                  const isLast = lastHaptic?.key === pad.key;
                  return (
                    <Pressable
                      key={pad.key}
                      onPress={() => handleHapticPad(pad)}
                      accessibilityRole="button"
                      accessibilityLabel={`Test ${pad.label} haptic`}
                      style={({ pressed }) => [
                        styles.hapticKey,
                        {
                          backgroundColor: pressed || isLast
                            ? alphaColor(padColor, isLight ? 0.14 : 0.2)
                            : sunken,
                          borderColor: pressed || isLast ? padColor : hairline,
                          transform: [{ scale: pressed ? 0.94 : 1 }],
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.hapticLed,
                          { backgroundColor: isLast ? padColor : hairline },
                        ]}
                      />
                      <Ionicons name={pad.icon} size={14} color={padColor} />
                      <Text style={[styles.hapticLabel, { color: theme.text }]}>
                        {pad.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </InstrumentPanel>

          {/* ── 07. Direct Feedback Studio ── */}
          <View
            onLayout={(e) => {
              feedbackYRef.current = e.nativeEvent.layout.y;
            }}
          >
            <SectionIndex
              index="07"
              label={t('about.feedbackTitle').toUpperCase()}
              meta="DIRECT EMAIL"
              metaColor={success}
              theme={theme}
            />
            <View style={styles.sectionSpacer} />
            <InstrumentPanel
              theme={theme}
              topStripColors={[accent, accentEnd]}
              borderColor={alphaColor(accent, isLight ? 0.3 : 0.38)}
              radius={26}
              contentStyle={styles.feedbackInner}
            >
              <Text style={[styles.feedbackHeading, { color: theme.text }]}>
                Have an idea or spotted a bug?
              </Text>
              <Text style={[styles.feedbackSub, { color: theme.textSecondary }]}>
                Routes directly to {SUPPORT_EMAIL}
              </Text>

              <View style={styles.feedbackCats}>
                {FEEDBACK_CATS.map((c) => {
                  const catColor = resolveTone(c.tone, palette);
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
                        styles.catKey,
                        {
                          backgroundColor: active
                            ? alphaColor(catColor, isLight ? 0.14 : 0.2)
                            : sunken,
                          borderColor: active ? catColor : hairline,
                          opacity: pressed ? 0.78 : 1,
                        },
                      ]}
                    >
                      <Ionicons
                        name={c.icon}
                        size={12}
                        color={active ? catColor : theme.textMuted}
                      />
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
                    backgroundColor: sunken,
                    borderColor: inputFocused ? accent : hairline,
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
                      <Text style={[styles.feedbackClear, { color: accent }]}>
                        {t('setAlarm.clear')}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>

              <Pressable
                onPress={handleSendFeedback}
                accessibilityRole="button"
                accessibilityLabel={`Send ${feedbackCat}`}
                style={({ pressed }) => [
                  styles.sendKey,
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
                  <Ionicons name="send" size={14} color={textOnAccent} />
                  <Text style={[styles.sendText, { color: textOnAccent }]}>
                    {t('about.feedbackTitle')}
                  </Text>
                </LinearGradient>
              </Pressable>
            </InstrumentPanel>
          </View>

          {/* ── 08. Privacy & Tech Stack ── */}
          <SectionIndex
            index="08"
            label="PRIVACY & TECH STACK"
            meta={activeTech.role.toUpperCase()}
            metaColor={activeTechColor}
            theme={theme}
          />

          <InstrumentPanel theme={theme} radius={26} contentStyle={styles.panelPad}>
            <View style={styles.techGrid}>
              {TECH_STACK.map((tech) => {
                const techColor = resolveTone(tech.tone, palette);
                const active = tech.id === activeTechId;
                return (
                  <Pressable
                    key={tech.id}
                    onPress={() => handleSelectTech(tech.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.techChip,
                      {
                        backgroundColor: active
                          ? alphaColor(techColor, isLight ? 0.12 : 0.18)
                          : sunken,
                        borderColor: active ? techColor : hairline,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name={tech.icon}
                      size={13}
                      color={active ? techColor : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.techName,
                        { color: active ? theme.text : theme.textSecondary },
                      ]}
                    >
                      {tech.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Animated.View
              style={[
                styles.techFooter,
                { borderTopColor: hairline, opacity: techAnim },
              ]}
            >
              <View style={[styles.techLed, { backgroundColor: activeTechColor }]} />
              <Text style={[styles.techFooterNote, { color: theme.textSecondary }]}>
                <Text style={[styles.techFooterBold, { color: activeTechColor }]}>
                  {activeTech.name}:{' '}
                </Text>
                {activeTech.note}
              </Text>
            </Animated.View>
          </InstrumentPanel>

          {/* ── 09. Legal, Links & Support Navigation Rack ── */}
          <SectionIndex
            index="09"
            label="LINKS & LEGAL"
            meta={`${navRows.length} ROUTES`}
            metaColor={theme.textMuted}
            theme={theme}
          />

          <InstrumentPanel theme={theme} radius={26} contentStyle={styles.navRack}>
            {navRows.map((row, idx) => (
              <Pressable
                key={row.key}
                onPress={row.onPress}
                accessibilityRole="button"
                accessibilityLabel={row.accessibilityLabel}
                style={({ pressed }) => [
                  styles.navRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: hairline },
                  pressed && { backgroundColor: sunken },
                ]}
              >
                <View
                  style={[
                    styles.navIconBox,
                    {
                      backgroundColor: alphaColor(row.color, isLight ? 0.12 : 0.16),
                      borderColor: alphaColor(row.color, 0.34),
                    },
                  ]}
                >
                  <Ionicons name={row.icon} size={16} color={row.color} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.navRowTitle, { color: theme.text }]} numberOfLines={1}>
                    {row.title}
                  </Text>
                  <Text style={[styles.navRowSub, { color: theme.textMuted }]} numberOfLines={1}>
                    {row.sub}
                  </Text>
                </View>
                <View style={styles.navRowRight}>
                  <Text style={[styles.navRowMeta, { color: theme.textMuted }]}>
                    {row.meta}
                  </Text>
                  <Ionicons
                    name={row.trailing}
                    size={15}
                    color={theme.textMuted}
                    style={row.diag ? styles.diagArrow : undefined}
                  />
                </View>
              </Pressable>
            ))}
          </InstrumentPanel>

          {/* ── 10. Signature Colophon Footer ── */}
          <Pressable
            onPress={handleSignatureTap}
            accessibilityRole="button"
            accessibilityLabel="Mornix signature"
            style={[styles.signature, { borderTopColor: hairline }]}
          >
            <Text style={[styles.sigEyebrow, { color: theme.textMuted }]}>
              — END OF SPECIFICATION —
            </Text>
            <Image
              source={APP_ICON}
              style={[styles.sigLogo, { borderColor: hairline }]}
              resizeMode="cover"
            />
            <Text style={[styles.sigTitle, { color: theme.text }]}>
              MORNIX v{APP_VERSION} · BUILD {BUILD_NUM}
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
                borderColor: alphaColor(accent, 0.55),
                transform: [{ scale: modalScale }],
              },
            ]}
          >
            <Pressable style={styles.flex} onPress={(e) => e.stopPropagation()}>
              <Image source={DEV_PHOTO} style={styles.lightboxImg} resizeMode="cover" />
              <LinearGradient
                colors={['transparent', 'rgba(8,8,10,0.78)', 'rgba(8,8,10,0.97)']}
                locations={[0.28, 0.64, 1]}
                style={styles.lightboxScrim}
              >
                <View
                  style={[
                    styles.lightboxBadge,
                    { borderColor: alphaColor(secondary, 0.55) },
                  ]}
                >
                  <Text style={[styles.lightboxBadgeText, { color: secondary }]}>
                    CREATOR & DEVELOPER
                  </Text>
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
                      <Ionicons name="mail-outline" size={14} color={textOnAccent} />
                      <Text style={[styles.lightboxBtnText, { color: textOnAccent }]}>
                        Email
                      </Text>
                    </LinearGradient>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setPhotoOpen(false);
                      handleShare();
                    }}
                    style={({ pressed }) => [
                      styles.lightboxBtnMatte,
                      { opacity: pressed ? 0.72 : 1 },
                    ]}
                  >
                    <Ionicons name="share-outline" size={14} color="#FFFFFF" />
                    <Text style={styles.lightboxBtnMatteText}>{t('about.shareApp')}</Text>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },

  // Matte hardware panel primitive
  panelOuter: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  panelTopStrip: {
    height: 2.5,
    width: '100%',
  },
  panelLeftRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  panelPad: {
    padding: 16,
    gap: 13,
  },

  // Sticky Editorial Header
  stickyHeader: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerSquareKey: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  headerEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headerLed: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  headerEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.5,
  },
  headerTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.5,
  },
  headerAccentLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
    height: 1.5,
  },

  scrollContent: {
    paddingHorizontal: 16,
    gap: 14,
  },
  sectionSpacer: {
    height: 14,
  },

  // Section Index Headers
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    marginBottom: -4,
  },
  sectionHeadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  sectionLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sectionNum: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },
  sectionDotSep: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
  },
  sectionEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  sectionRule: {
    flex: 1,
    height: 1,
    minWidth: 12,
  },
  sectionMetaChip: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionMetaText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },

  // 00. Brand Hero Card
  heroCard: {
    paddingBottom: 16,
  },
  heroMetaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  heroMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroDocCode: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.4,
    fontVariant: ['tabular-nums'],
  },
  heroStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  heroStatusText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.9,
  },
  heroBody: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 14,
  },
  heroBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  crestStage: {
    width: 78,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestPulseFrame: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  crestFrame: {
    width: 68,
    height: 68,
    borderRadius: 24,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestIcon: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
  },
  heroWordmarkCol: {
    flex: 1,
    gap: 2,
  },
  heroEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.4,
  },
  heroWordmark: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 34,
    lineHeight: 36,
    letterSpacing: -1.4,
  },
  heroTagline: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
  heroDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 19.5,
  },
  telemetryStrip: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  telemetryCell: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  telemetryLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.9,
  },
  telemetryValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickPrimaryKey: {
    flex: 1.2,
    borderRadius: 18,
    overflow: 'hidden',
  },
  quickPrimaryFill: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  quickPrimaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.2,
  },
  quickMatteKey: {
    flex: 1,
    height: 40,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  quickMatteText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  quickIconKey: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Pledge Matrix
  pledgeRack: {
    flexDirection: 'row',
  },
  pledgeCell: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 5,
  },
  pledgeIconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pledgeValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.8,
    letterSpacing: -0.3,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  pledgeSub: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.7,
    textAlign: 'center',
  },

  cardTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    letterSpacing: -0.35,
    lineHeight: 22,
  },

  // 01. Comparison Table & Hairline Grid
  compareTable: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  compareHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  compareFlexLabel: { flex: 1.35 },
  compareColLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 1,
  },
  compareMornixHead: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginRight: 6,
  },
  compareMornixHeadText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.9,
  },
  compareOtherHead: {
    flex: 0.9,
    textAlign: 'center',
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.9,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  compareFeature: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    paddingRight: 6,
  },
  compareMornixCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 6,
  },
  compareMornixVal: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.6,
  },
  compareOtherCell: {
    flex: 0.9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  compareOtherVal: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.4,
  },

  whyGridFrame: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  whyCell: {
    width: '50%',
    padding: 12,
    gap: 5,
  },
  whyCellTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  whyIconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whyIndex: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },
  whyTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.6,
    lineHeight: 16.5,
  },
  whyDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.3,
    lineHeight: 16,
  },

  // 02. Wake-Up Missions
  missionTabsRow: { gap: 7, paddingRight: 4 },
  missionTabKey: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  missionTabText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.8,
    letterSpacing: 0.3,
  },
  missionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  missionKey: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7.5,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  missionKeyIcon: {
    width: 22,
    height: 22,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missionKeyLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
  },
  missionSpotlight: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 13,
    paddingLeft: 16,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  spotlightRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  spotlightBadgeIcon: {
    width: 36,
    height: 36,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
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
  spotlightName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.8,
  },
  spotlightTierChip: {
    paddingHorizontal: 6.5,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  spotlightTierText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.8,
    letterSpacing: 0.6,
  },
  spotlightDetail: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.2,
    lineHeight: 17.8,
  },

  safeguardListFrame: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  safeguardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
  },
  safeguardIcon: {
    width: 32,
    height: 32,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeguardTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.8,
  },
  safeguardDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.4,
    lineHeight: 16.2,
    marginTop: 1,
  },
  safeguardStrip: {
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  safeguardStripLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 1.2,
  },
  safeguardChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  safeguardMiniChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8.5,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  safeguardMiniText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.6,
  },

  // 03. Ecosystem Grid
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
  ecoLeftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  ecoIcon: {
    width: 30,
    height: 30,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ecoIndex: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  ecoBadge: {
    paddingHorizontal: 6.5,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ecoBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.8,
  },
  ecoTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.8,
    letterSpacing: -0.2,
  },
  ecoDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.8,
    lineHeight: 16.8,
  },

  // 04. What's New Release Timeline
  timelineWrap: {
    padding: 16,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineRailCol: {
    width: 12,
    alignItems: 'center',
    paddingTop: 5,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  timelineLine: {
    flex: 1,
    width: 1,
    marginTop: 5,
    marginBottom: 2,
  },
  timelineBody: {
    flex: 1,
    gap: 6,
  },
  timelineHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  versionTag: {
    paddingHorizontal: 7.5,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  versionTagText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  releaseBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 1.3,
  },
  timelineTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
    letterSpacing: -0.25,
  },
  timelineNotes: {
    gap: 5,
    marginTop: 1,
  },
  timelineNoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  squareBullet: {
    width: 4.5,
    height: 4.5,
    borderRadius: 1,
    marginTop: 7,
    flexShrink: 0,
  },
  timelineNoteText: {
    flex: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.2,
    lineHeight: 18,
  },

  // 05. FAQ Accordion
  faqRack: {
    padding: 0,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  faqCode: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
    width: 22,
  },
  faqQuestion: {
    flex: 1,
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.2,
    lineHeight: 18,
    letterSpacing: -0.15,
  },
  faqSquareToggle: {
    width: 26,
    height: 26,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faqAnswerWrap: {
    paddingLeft: 47,
    paddingRight: 16,
    paddingVertical: 12,
  },
  faqAnswerText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    lineHeight: 19,
  },

  // 06. Creator & Philosophy
  creatorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarFrame: {
    width: 62,
    height: 62,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  creatorRoleText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  creatorName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    letterSpacing: -0.5,
  },
  creatorSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.8,
    marginTop: 1,
  },
  expandSquareKey: {
    width: 34,
    height: 34,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteBlock: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 3,
  },
  philosophyText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.6,
    lineHeight: 19,
  },
  hapticWrap: {
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  hapticStripTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 1.2,
  },
  hapticRow: {
    flexDirection: 'row',
    gap: 7,
  },
  hapticKey: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    position: 'relative',
  },
  hapticLed: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  hapticLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.8,
  },

  // 07. Feedback Studio
  feedbackInner: {
    padding: 16,
    gap: 11,
  },
  feedbackHeading: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 17,
    letterSpacing: -0.35,
  },
  feedbackSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: -6,
  },
  feedbackCats: {
    flexDirection: 'row',
    gap: 7,
  },
  catKey: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  catLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.8,
  },
  feedbackInputWrap: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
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
  feedbackCount: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  feedbackClear: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
  },
  sendKey: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  sendFill: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  sendText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },

  // 08. Tech Stack
  techGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  techChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5.5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  techName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.4,
  },
  techFooter: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingTop: 11,
    borderTopWidth: 1,
  },
  techLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
    flexShrink: 0,
  },
  techFooterBold: { fontFamily: 'Ubuntu_700Bold' },
  techFooterNote: {
    flex: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    lineHeight: 17.5,
  },

  // 09. Legal & Links Navigation Rack
  navRack: {
    padding: 0,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  navIconBox: {
    width: 34,
    height: 34,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRowTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.4,
    letterSpacing: -0.15,
  },
  navRowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 1,
  },
  navRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navRowMeta: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.8,
    letterSpacing: 0.9,
  },
  diagArrow: {
    transform: [{ rotate: '45deg' }],
  },

  // 10. Signature Colophon Footer
  signature: {
    alignItems: 'center',
    paddingTop: 18,
    paddingBottom: 6,
    marginTop: 6,
    borderTopWidth: 1,
    gap: 5,
  },
  sigEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.6,
    marginBottom: 4,
  },
  sigLogo: {
    width: 36,
    height: 36,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 2,
  },
  sigTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  sigSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.2,
    textAlign: 'center',
  },

  // Portrait Lightbox Modal
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,8,10,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  lightboxCard: {
    width: '100%',
    maxWidth: 360,
    height: 480,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: '#000000',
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
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 14,
    backgroundColor: 'rgba(8,8,10,0.86)',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 7,
  },
  lightboxBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 1.3,
  },
  lightboxName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 25,
    color: '#FFFFFF',
    letterSpacing: -0.6,
  },
  lightboxRole: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
    marginBottom: 14,
  },
  lightboxActions: { flexDirection: 'row', gap: 8 },
  lightboxBtnPrimary: { flex: 1, borderRadius: 14, overflow: 'hidden' },
  lightboxBtnFill: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  lightboxBtnMatte: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.24)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  lightboxBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
  lightboxBtnMatteText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  lightboxClose: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: 'rgba(8,8,10,0.72)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
