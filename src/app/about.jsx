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
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { useCompactMetrics } from '../hooks/useResponsive';
import { showToast } from '../components/Toast';

const APP_VERSION = Constants.expoConfig?.version || '1.0.0';
const BUILD_NUM = String(Constants.expoConfig?.android?.versionCode || 1);
const SUPPORT_EMAIL = 'arnavkhari.77@gmail.com';
const APP_ICON = require('../../assets/icon.png');
const DEV_PHOTO = require('../../assets/developer-photo.jpg');
const MAX_FEEDBACK_LEN = 400;

const JOURNEY = [
  {
    num: '01',
    tag: 'FOUNDATION',
    title: 'Exact Alarm Engine',
    desc: 'Built on Android exact alarms, wake lock, full-screen intent, and boot restore so Mornix rings even when closed or locked.',
    icon: 'alarm',
    color: '#7DA4E8',
    metric: 'OS-Level Reliability',
  },
  {
    num: '02',
    tag: 'MISSIONS',
    title: '6 Anti-Snooze Challenges',
    desc: 'Math, Memory sequences, Phone Shake, QR scan, NFC tag tap, and Barcode verification — built to actually wake your brain up.',
    icon: 'flash',
    color: '#D9B28A',
    metric: '6 Wake Modes',
  },
  {
    num: '03',
    tag: 'DAILY SUITE',
    title: 'Sleep, Focus & Weather',
    desc: '90-minute sleep cycles, 10 offline ambient sounds, Pomodoro focus timers, Wake-Up Score, and free keyless Open-Meteo weather.',
    icon: 'moon',
    color: '#A6A0DE',
    metric: 'All-in-One Suite',
  },
  {
    num: '04',
    tag: 'V1.0.0 LAUNCH',
    title: '60fps Smooth & Private',
    desc: 'MinuteClockContext (60× fewer renders), lazy frozen tabs, floating glass dock, custom medallion alerts, and PhonePe Indus APK.',
    icon: 'rocket',
    color: '#86B4DC',
    metric: '60× Fewer Renders',
  },
];

const PILLARS = [
  {
    key: 'engine',
    icon: 'shield-checkmark',
    title: 'Exact Engine',
    subtitle: 'OS Triggers',
    badge: 'BOOT SAFE',
    color: '#7DA4E8',
    detail:
      'Exact-alarm scheduling with wake lock, priority notification channels, and boot restore so you never miss a morning.',
  },
  {
    key: 'challenges',
    icon: 'calculator',
    title: '6 Missions',
    subtitle: 'Wake Proof',
    badge: 'ADAPTIVE',
    color: '#D9B28A',
    detail:
      'Configurable difficulty levels across Math, Memory, Shake, QR Code, NFC Tag, and Barcode dismissal missions.',
  },
  {
    key: 'privacy',
    icon: 'lock-closed',
    title: 'Offline-First',
    subtitle: 'Zero Tracking',
    badge: 'ON-DEVICE',
    color: '#82B3A8',
    detail:
      'Zero ads, zero forced accounts, zero cloud trackers. Your alarms, routines, and wake history live strictly on your device.',
  },
  {
    key: 'speed',
    icon: 'speedometer',
    title: '60fps Smooth',
    subtitle: 'Minute Clock',
    badge: 'GPU NATIVE',
    color: '#A6A0DE',
    detail:
      'Isolated 1-second tickers, lazy frozen tabs, and GPU-accelerated animations keep every scroll and transition instant.',
  },
];

const HAPTIC_PADS = [
  { key: 'light', label: 'Light', icon: 'radio-button-on', color: '#86B4DC', level: 1 },
  { key: 'medium', label: 'Tap', icon: 'finger-print', color: '#A6A0DE', level: 2 },
  { key: 'heavy', label: 'Punch', icon: 'flash', color: '#7DA4E8', level: 3 },
  { key: 'success', label: 'Win', icon: 'checkmark-circle', color: '#82B3A8', level: 2 },
  { key: 'warning', label: 'Alert', icon: 'warning', color: '#D9B28A', level: 3 },
];

const TECH_STACK = [
  {
    id: 'rn',
    name: 'React Native',
    role: '0.88 Native UI',
    note: 'Fabric native rendering with smooth 60fps gestures.',
    icon: 'logo-react',
    color: '#86B4DC',
  },
  {
    id: 'expo',
    name: 'Expo SDK 58',
    role: 'Android Runtime',
    note: 'Native Android alarm & system hardware bridges.',
    icon: 'layers',
    color: '#A6A0DE',
  },
  {
    id: 'router',
    name: 'Expo Router',
    role: 'Typed Routes',
    note: 'Instant file-based navigation with lazy screens.',
    icon: 'git-branch',
    color: '#7DA4E8',
  },
  {
    id: 'audio',
    name: 'Expo Audio',
    role: '16 Alarm + 10 Sleep',
    note: 'Offline sound engine with smooth fade-in support.',
    icon: 'musical-notes',
    color: '#82B3A8',
  },
  {
    id: 'weather',
    name: 'Open-Meteo',
    role: 'Keyless Weather',
    note: 'Privacy-friendly local weather with zero API keys.',
    icon: 'partly-sunny',
    color: '#D9B28A',
  },
  {
    id: 'nfc',
    name: 'NFC & Camera',
    role: 'QR / Tag / Barcode',
    note: 'Physical wake verification using real-world tags.',
    icon: 'scan',
    color: '#C89AB0',
  },
];

const FEEDBACK_CATS = [
  { key: 'Bug Report', label: 'Bug', icon: 'bug', color: '#D4848B' },
  { key: 'UI / UX Polish', label: 'UI', icon: 'sparkles', color: '#A6A0DE' },
  { key: 'Feature Idea', label: 'Idea', icon: 'bulb', color: '#D9B28A' },
  { key: 'Performance', label: 'Speed', icon: 'speedometer', color: '#82B3A8' },
];

export default function AboutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const { width: screenWidth } = useWindowDimensions();
  const { theme, haptic, alarms, settings } = useAlarmStore();

  const accent = theme.accent || '#7DA4E8';
  const secondary = theme.secondary || '#D9B28A';
  const success = theme.success || '#82B3A8';
  const totalAlarms = Array.isArray(alarms) ? alarms.length : 0;

  const [activePillarKey, setActivePillarKey] = useState(PILLARS[0].key);
  const [activeTechId, setActiveTechId] = useState(TECH_STACK[0].id);
  const [activeChapter, setActiveChapter] = useState(0);
  const [lastHaptic, setLastHaptic] = useState(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [feedbackCat, setFeedbackCat] = useState('Feature Idea');
  const [feedbackNote, setFeedbackNote] = useState('');
  const [inputFocused, setInputFocused] = useState(false);

  const journeyRef = useRef(null);
  const easterEggCount = useRef(0);

  // Native-driver animations
  const scrollY = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const heroEnter = useRef(new Animated.Value(0)).current;
  const spotlightAnim = useRef(new Animated.Value(1)).current;
  const techAnim = useRef(new Animated.Value(1)).current;
  const modalScale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.timing(heroEnter, {
      toValue: 1,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.28,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [heroEnter, pulse]);

  useEffect(() => {
    if (photoOpen) {
      modalScale.setValue(0.92);
      Animated.spring(modalScale, {
        toValue: 1,
        tension: 90,
        friction: 11,
        useNativeDriver: true,
      }).start();
    }
  }, [photoOpen, modalScale]);

  const activePillar = useMemo(
    () => PILLARS.find((p) => p.key === activePillarKey) || PILLARS[0],
    [activePillarKey]
  );

  const activeTech = useMemo(
    () => TECH_STACK.find((t) => t.id === activeTechId) || TECH_STACK[0],
    [activeTechId]
  );

  const pillarRows = useMemo(() => [PILLARS.slice(0, 2), PILLARS.slice(2, 4)], []);

  const chapterWidth = Math.min(286, Math.max(244, Math.round(screenWidth * 0.72)));
  const chapterSnap = chapterWidth + 12;

  const headerBackdropOpacity = scrollY.interpolate({
    inputRange: [16, 84],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const posterImageTranslateY = scrollY.interpolate({
    inputRange: [-120, 0, 420],
    outputRange: [-22, 0, 48],
    extrapolate: 'clamp',
  });

  const posterImageScale = scrollY.interpolate({
    inputRange: [-120, 0],
    outputRange: [1.1, 1],
    extrapolateRight: 'clamp',
  });

  const heroOpacity = heroEnter;
  const heroTranslateY = heroEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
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
        message: `Check out Mornix v${APP_VERSION} — fast, offline-first smart alarm clock for Android with 6 wake-up challenges, Pomodoro focus timer, 90-min sleep cycles & zero ads.`,
      });
    } catch {
      // cancelled
    }
  }, [haptic]);

  const handleSelectPillar = useCallback(
    (key) => {
      if (key === activePillarKey) {
        haptic('light');
        return;
      }
      haptic('light');
      setActivePillarKey(key);
      spotlightAnim.setValue(0.35);
      Animated.spring(spotlightAnim, {
        toValue: 1,
        tension: 120,
        friction: 14,
        useNativeDriver: true,
      }).start();
    },
    [activePillarKey, haptic, spotlightAnim]
  );

  const handleSelectTech = useCallback(
    (id) => {
      if (id === activeTechId) {
        haptic('light');
        return;
      }
      haptic('light');
      setActiveTechId(id);
      techAnim.setValue(0.4);
      Animated.timing(techAnim, {
        toValue: 1,
        duration: 210,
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
      `Hi Arnav,\n\nCategory: ${feedbackCat}\nApp: Mornix v${APP_VERSION} (Build ${BUILD_NUM})\nPlatform: ${Platform.OS.toUpperCase()} ${Platform.Version}\nTheme: ${settings?.themeId || 'default'}\n\nDetails:\n${trimmed || '[Write your message here]'}\n`
    );
    openUrl(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`);
    showToast('Opening email app…', 'success', 2000);
  }, [feedbackCat, feedbackNote, haptic, openUrl, settings?.themeId]);

  const handleChapterScroll = useCallback(
    (e) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const idx = Math.max(0, Math.min(JOURNEY.length - 1, Math.round(offsetX / chapterSnap)));
      if (idx !== activeChapter) setActiveChapter(idx);
    },
    [activeChapter, chapterSnap]
  );

  const jumpToChapter = useCallback(
    (idx) => {
      haptic('light');
      setActiveChapter(idx);
      journeyRef.current?.scrollTo({ x: idx * chapterSnap, animated: true });
    },
    [chapterSnap, haptic]
  );

  const handleSignatureTap = useCallback(() => {
    easterEggCount.current += 1;
    if (easterEggCount.current >= 5) {
      easterEggCount.current = 0;
      haptic('success');
      showToast('60fps OLED Certified · Built with obsession', 'success', 2600);
    } else {
      haptic('light');
    }
  }, [haptic]);

  const kpiItems = useMemo(
    () => [
      { value: '6', label: 'MISSIONS', color: accent, icon: 'flash' },
      { value: '26', label: 'SOUNDS', color: secondary, icon: 'musical-notes' },
      { value: '0', label: 'ADS', color: success, icon: 'shield-checkmark' },
      { value: String(totalAlarms), label: 'ALARMS', color: theme.text, icon: 'alarm' },
    ],
    [accent, secondary, success, theme.text, totalAlarms]
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[`${accent}2A`, `${secondary}14`, 'transparent']}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={styles.topAura}
      />

      {/* Sticky Glass Header */}
      <View style={[styles.headerWrap, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.headerBackdrop,
            {
              backgroundColor: theme.bg,
              borderBottomColor: theme.cardBorder,
              opacity: headerBackdropOpacity,
            },
          ]}
        />

        <View style={styles.header}>
          <Pressable
            onPress={() => {
              haptic('light');
              if (router.canGoBack()) router.back();
              else router.replace('/settings');
            }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [
              styles.headerBtn,
              {
                backgroundColor: theme.card,
                borderColor: theme.cardBorder,
                opacity: pressed ? 0.65 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}
          >
            <Ionicons name="chevron-back" size={20} color={theme.text} />
          </Pressable>

          <View style={styles.headerCenter}>
            <View style={styles.headerTitleRow}>
              <Image source={APP_ICON} style={styles.headerLogo} resizeMode="cover" />
              <Text style={[styles.headerTitle, { color: theme.text }]}>About Mornix</Text>
            </View>
            <Text style={[styles.headerSub, { color: theme.textMuted }]}>
              v{APP_VERSION} · Build {BUILD_NUM}
            </Text>
          </View>

          <Pressable
            onPress={handleShare}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Share Mornix"
            style={({ pressed }) => [
              styles.headerBtn,
              {
                backgroundColor: theme.card,
                borderColor: theme.cardBorder,
                opacity: pressed ? 0.65 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}
          >
            <Ionicons name="share-social" size={17} color={accent} />
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 20) + 42 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
        >
          {/* ── Full-Bleed Editorial Creator Poster Hero ── */}
          <Animated.View
            style={{
              opacity: heroOpacity,
              transform: [{ translateY: heroTranslateY }],
            }}
          >
            <Pressable
              onPress={() => {
                haptic('medium');
                setPhotoOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="View Arnav Khari full portrait"
              style={({ pressed }) => [
                styles.posterCard,
                {
                  height: ui.posterHeight,
                  borderColor: `${accent}48`,
                  shadowColor: '#05070D',
                  transform: [{ scale: pressed ? 0.988 : 1 }],
                },
              ]}
            >
              <Animated.Image
                source={DEV_PHOTO}
                style={[
                  styles.posterImg,
                  {
                    transform: [
                      { translateY: posterImageTranslateY },
                      { scale: posterImageScale },
                    ],
                  },
                ]}
                resizeMode="cover"
              />

              {/* Subtle Top Vignette for Badge Contrast */}
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(4,7,19,0.58)', 'transparent']}
                style={styles.posterTopVignette}
              />

              {/* Glowing Sunrise Top Strip */}
              <LinearGradient
                colors={[accent, secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.posterTopStrip}
              />

              {/* Top Floating Glass Bar */}
              <View style={styles.posterTopBar}>
                <View style={styles.posterBrandPill}>
                  <Image source={APP_ICON} style={styles.posterBrandIcon} resizeMode="cover" />
                  <Text style={styles.posterBrandText}>MORNIX</Text>
                </View>

                <View style={styles.activeDevPill}>
                  <Animated.View style={[styles.activeDevDot, { opacity: pulse }]} />
                  <Text style={styles.activeDevText}>ACTIVE DEV</Text>
                </View>
              </View>

              {/* Bottom Cinematic Scrim & Poster Copy */}
              <LinearGradient
                colors={['transparent', 'rgba(4,7,19,0.74)', 'rgba(4,7,19,0.98)']}
                locations={[0.16, 0.54, 1]}
                style={styles.posterScrim}
              >
                <View style={styles.posterCopyTop}>
                  <View style={styles.posterEyebrowPill}>
                    <Text style={styles.posterEyebrow}>CREATOR & ARCHITECT</Text>
                  </View>
                  <View style={styles.expandChip}>
                    <Ionicons name="expand" size={11} color="#FFFFFF" />
                    <Text style={styles.expandChipText}>Portrait</Text>
                  </View>
                </View>

                <Text style={styles.posterName}>Arnav Khari</Text>
                <Text style={styles.posterBio}>
                  Built Mornix from scratch so waking up feels razor-fast, pure OLED, and 100% ad-free.
                </Text>

                <View style={styles.posterActions}>
                  <Pressable
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      haptic('light');
                      openUrl(`mailto:${SUPPORT_EMAIL}?subject=Mornix%20v${APP_VERSION}%20Feedback`);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Email Arnav"
                    style={({ pressed }) => [
                      styles.posterPrimaryBtn,
                      { opacity: pressed ? 0.86 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
                    ]}
                  >
                    <LinearGradient
                      colors={[accent, secondary]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.posterPrimaryFill}
                    >
                      <Ionicons name="mail" size={15} color="#FFFFFF" />
                      <Text style={styles.posterPrimaryText}>Email Arnav</Text>
                    </LinearGradient>
                  </Pressable>

                  <Pressable
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      handleShare();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Share app"
                    style={({ pressed }) => [
                      styles.posterGlassBtn,
                      { opacity: pressed ? 0.72 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
                    ]}
                  >
                    <Ionicons name="share-outline" size={15} color="#FFFFFF" />
                    <Text style={styles.posterGlassText}>Share</Text>
                  </Pressable>

                  <Pressable
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      haptic('success');
                      showToast(
                        `Mornix v${APP_VERSION} (Build ${BUILD_NUM}) · ${Platform.OS.toUpperCase()}`,
                        'success',
                        2400
                      );
                    }}
                    style={({ pressed }) => [
                      styles.posterSquareBtn,
                      { opacity: pressed ? 0.72 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Show build info"
                  >
                    <Ionicons name="code-slash" size={16} color="#FFFFFF" />
                  </Pressable>
                </View>
              </LinearGradient>
            </Pressable>
          </Animated.View>

          {/* ── Monumental KPI Strip ── */}
          <View
            style={[
              styles.kpiStrip,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[`${accent}18`, 'transparent', `${secondary}14`]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {kpiItems.map((item, idx) => (
              <React.Fragment key={item.label}>
                {idx > 0 && (
                  <View style={[styles.kpiDiv, { backgroundColor: theme.cardBorder }]} />
                )}
                <View style={styles.kpiItem}>
                  <Ionicons
                    name={item.icon}
                    size={12}
                    color={item.color}
                    style={styles.kpiIcon}
                  />
                  <Text style={[styles.kpiVal, { color: item.color }]}>{item.value}</Text>
                  <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>{item.label}</Text>
                </View>
              </React.Fragment>
            ))}
          </View>

          {/* ── Swipeable Journey Chapter Carousel ── */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>THE MORNIX JOURNEY</Text>
            <Text style={[styles.sectionHint, { color: accent }]}>
              {String(activeChapter + 1).padStart(2, '0')} / {String(JOURNEY.length).padStart(2, '0')}
            </Text>
          </View>

          <View>
            <ScrollView
              ref={journeyRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.carouselContent}
              snapToInterval={chapterSnap}
              snapToAlignment="start"
              decelerationRate="fast"
              scrollEventThrottle={16}
              onScroll={handleChapterScroll}
            >
              {JOURNEY.map((ch, idx) => {
                const isFocused = idx === activeChapter;
                return (
                  <View
                    key={ch.num}
                    style={[
                      styles.chapterCard,
                      {
                        width: chapterWidth,
                        backgroundColor: theme.card,
                        borderColor: isFocused ? `${ch.color}70` : `${ch.color}36`,
                      },
                    ]}
                  >
                    <LinearGradient
                      pointerEvents="none"
                      colors={[`${ch.color}${isFocused ? '2A' : '18'}`, 'transparent']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <LinearGradient
                      colors={[ch.color, `${ch.color}1A`]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.chapterTopBar}
                    />
                    <Text style={[styles.chapterWatermark, { color: ch.color }]}>{ch.num}</Text>

                    <View style={styles.chapterHeadRow}>
                      <View
                        style={[
                          styles.chapterIcon,
                          { backgroundColor: `${ch.color}24`, borderColor: `${ch.color}55` },
                        ]}
                      >
                        <Ionicons name={ch.icon} size={18} color={ch.color} />
                      </View>
                      <View
                        style={[
                          styles.chapterTag,
                          { backgroundColor: `${ch.color}1E`, borderColor: `${ch.color}48` },
                        ]}
                      >
                        <Text style={[styles.chapterTagText, { color: ch.color }]}>{ch.tag}</Text>
                      </View>
                    </View>

                    <Text style={[styles.chapterTitle, { color: theme.text }]}>{ch.title}</Text>
                    <Text style={[styles.chapterDesc, { color: theme.textSecondary }]}>
                      {ch.desc}
                    </Text>

                    <View style={[styles.chapterFooter, { borderTopColor: `${ch.color}26` }]}>
                      <View style={[styles.chapterDot, { backgroundColor: ch.color }]} />
                      <Text style={[styles.chapterMetric, { color: ch.color }]}>{ch.metric}</Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            {/* Interactive Carousel Indicators */}
            <View style={styles.carouselDots}>
              {JOURNEY.map((ch, idx) => {
                const active = idx === activeChapter;
                return (
                  <Pressable
                    key={ch.num}
                    onPress={() => jumpToChapter(idx)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Jump to chapter ${idx + 1}: ${ch.title}`}
                    style={[
                      styles.carouselDot,
                      {
                        width: active ? 22 : 7,
                        backgroundColor: active ? ch.color : `${theme.textMuted}55`,
                      },
                    ]}
                  />
                );
              })}
            </View>
          </View>

          {/* ── Interactive Architecture Bento ── */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>HOW IT&apos;S BUILT</Text>
            <Text style={[styles.sectionHint, { color: theme.textMuted }]}>Tap to inspect</Text>
          </View>

          <View style={styles.pillarsWrap}>
            {pillarRows.map((row, rIdx) => (
              <View key={rIdx} style={styles.pillarsRow}>
                {row.map((p) => {
                  const active = p.key === activePillarKey;
                  return (
                    <Pressable
                      key={p.key}
                      onPress={() => handleSelectPillar(p.key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [
                        styles.pillarCard,
                        {
                          backgroundColor: active ? `${p.color}1C` : theme.card,
                          borderColor: active ? p.color : theme.cardBorder,
                          transform: [{ scale: pressed ? 0.97 : 1 }],
                        },
                      ]}
                    >
                      {active && (
                        <LinearGradient
                          pointerEvents="none"
                          colors={[`${p.color}26`, 'transparent']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                      )}
                      <View style={styles.pillarTopRow}>
                        <View
                          style={[
                            styles.pillarIcon,
                            {
                              backgroundColor: `${p.color}24`,
                              borderColor: `${p.color}52`,
                            },
                          ]}
                        >
                          <Ionicons name={p.icon} size={18} color={p.color} />
                        </View>
                        <View
                          style={[
                            styles.pillarActiveDot,
                            {
                              backgroundColor: active ? p.color : 'transparent',
                              borderColor: active ? p.color : `${theme.textMuted}40`,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.pillarTitle, { color: theme.text }]}>{p.title}</Text>
                      <Text style={[styles.pillarSub, { color: active ? p.color : theme.textMuted }]}>
                        {p.subtitle}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <Animated.View
            style={[
              styles.spotlight,
              {
                backgroundColor: theme.card,
                borderColor: `${activePillar.color}50`,
                opacity: spotlightAnim,
                transform: [
                  {
                    translateY: spotlightAnim.interpolate({
                      inputRange: [0.35, 1],
                      outputRange: [5, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[`${activePillar.color}22`, 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                styles.spotlightIconBox,
                {
                  backgroundColor: `${activePillar.color}22`,
                  borderColor: `${activePillar.color}48`,
                },
              ]}
            >
              <Ionicons name="sparkles" size={15} color={activePillar.color} />
            </View>
            <View style={styles.flex}>
              <View style={styles.spotlightHead}>
                <Text style={[styles.spotlightTitle, { color: activePillar.color }]}>
                  {activePillar.title}
                </Text>
                <View
                  style={[
                    styles.spotlightBadge,
                    {
                      backgroundColor: `${activePillar.color}20`,
                      borderColor: `${activePillar.color}42`,
                    },
                  ]}
                >
                  <Text style={[styles.spotlightBadgeText, { color: activePillar.color }]}>
                    {activePillar.badge}
                  </Text>
                </View>
              </View>
              <Text style={[styles.spotlightBody, { color: theme.textSecondary }]}>
                {activePillar.detail}
              </Text>
            </View>
          </Animated.View>

          {/* ── Tactile Haptics Soundboard ── */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>HAPTIC SOUNDBOARD</Text>
            <Text
              style={[
                styles.sectionHint,
                { color: lastHaptic ? lastHaptic.color : accent },
              ]}
            >
              {lastHaptic ? `Felt: ${lastHaptic.label}` : 'Tap to feel'}
            </Text>
          </View>

          <View style={styles.hapticRow}>
            {HAPTIC_PADS.map((pad) => {
              const isLast = lastHaptic?.key === pad.key;
              return (
                <Pressable
                  key={pad.key}
                  onPress={() => handleHapticPad(pad)}
                  accessibilityRole="button"
                  accessibilityLabel={`Test ${pad.label} haptic feedback`}
                  style={({ pressed }) => [
                    styles.hapticPad,
                    {
                      backgroundColor: pressed
                        ? `${pad.color}32`
                        : isLast
                          ? `${pad.color}18`
                          : theme.card,
                      borderColor: pressed || isLast ? pad.color : `${pad.color}38`,
                      transform: [{ scale: pressed ? 0.92 : 1 }],
                    },
                  ]}
                >
                  <View style={[styles.hapticDot, { backgroundColor: `${pad.color}24` }]}>
                    <Ionicons name={pad.icon} size={17} color={pad.color} />
                  </View>
                  <Text style={[styles.hapticLabel, { color: theme.text }]}>{pad.label}</Text>
                  <View style={styles.hapticBars}>
                    {[1, 2, 3].map((bar) => (
                      <View
                        key={bar}
                        style={[
                          styles.hapticBar,
                          {
                            backgroundColor:
                              bar <= pad.level ? pad.color : `${theme.textMuted}35`,
                          },
                        ]}
                      />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* ── Feedback Studio Card ── */}
          <View
            style={[
              styles.feedbackCard,
              { backgroundColor: theme.card, borderColor: `${accent}44` },
            ]}
          >
            <LinearGradient
              colors={[accent, secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.feedbackTopStrip}
            />
            <LinearGradient
              pointerEvents="none"
              colors={[`${accent}18`, 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.65 }}
              style={StyleSheet.absoluteFill}
            />

            <View style={styles.feedbackTopRow}>
              <Text style={[styles.feedbackEyebrow, { color: accent }]}>FEEDBACK STUDIO</Text>
              <View
                style={[
                  styles.feedbackDirectPill,
                  { backgroundColor: `${success}1C`, borderColor: `${success}44` },
                ]}
              >
                <Text style={[styles.feedbackDirectText, { color: success }]}>DIRECT TO DEV</Text>
              </View>
            </View>

            <Text style={[styles.feedbackHeading, { color: theme.text }]}>
              Shape the next Mornix update
            </Text>
            <Text style={[styles.feedbackSub, { color: theme.textSecondary }]}>
              Goes straight to {SUPPORT_EMAIL}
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
                        backgroundColor: active ? `${c.color}26` : `${theme.text}08`,
                        borderColor: active ? c.color : theme.cardBorder,
                        opacity: pressed ? 0.75 : 1,
                        transform: [{ scale: pressed ? 0.96 : 1 }],
                      },
                    ]}
                  >
                    <Ionicons name={c.icon} size={13} color={active ? c.color : theme.textMuted} />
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
                  backgroundColor: theme.bg,
                  borderColor: inputFocused ? accent : theme.cardBorder,
                },
              ]}
            >
              <TextInput
                value={feedbackNote}
                onChangeText={setFeedbackNote}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                placeholder="Describe a bug, UI polish idea, or feature request..."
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
                    <Text style={[styles.feedbackClear, { color: accent }]}>Clear</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <Pressable
              onPress={handleSendFeedback}
              accessibilityRole="button"
              accessibilityLabel={`Send ${feedbackCat}`}
              style={({ pressed }) => [
                styles.feedbackSendBtn,
                {
                  shadowColor: accent,
                  opacity: pressed ? 0.88 : 1,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <LinearGradient
                colors={[accent, secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.feedbackSendFill}
              >
                <Ionicons name="send" size={15} color="#FFFFFF" />
                <Text style={styles.feedbackSendText}>Send {feedbackCat}</Text>
              </LinearGradient>
            </Pressable>
          </View>

          {/* ── Tech Stack ── */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>TECH STACK</Text>
            <Text style={[styles.sectionHint, { color: activeTech.color }]}>{activeTech.role}</Text>
          </View>

          <View
            style={[
              styles.groupCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder, padding: 14 },
            ]}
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
                        backgroundColor: active ? `${t.color}24` : `${theme.text}08`,
                        borderColor: active ? t.color : theme.cardBorder,
                        opacity: pressed ? 0.78 : 1,
                        transform: [{ scale: pressed ? 0.96 : 1 }],
                      },
                    ]}
                  >
                    <Ionicons
                      name={t.icon}
                      size={14}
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
                { borderTopColor: theme.cardBorder, opacity: techAnim },
              ]}
            >
              <View style={styles.techFooterHead}>
                <Ionicons name={activeTech.icon} size={14} color={activeTech.color} />
                <Text style={[styles.techFooterTitle, { color: activeTech.color }]}>
                  {activeTech.name}
                </Text>
                <Text style={[styles.techFooterRole, { color: theme.textMuted }]}>
                  · {activeTech.role}
                </Text>
              </View>
              <Text style={[styles.techFooterNote, { color: theme.textSecondary }]}>
                {activeTech.note}
              </Text>
            </Animated.View>
          </View>

          {/* ── Legal Links ── */}
          <View
            style={[
              styles.groupCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/privacy-policy');
              }}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.linkRow,
                {
                  borderBottomColor: theme.cardBorder,
                  backgroundColor: pressed ? `${theme.text}08` : 'transparent',
                },
              ]}
            >
              <View
                style={[
                  styles.linkIcon,
                  { backgroundColor: `${success}22`, borderColor: `${success}48` },
                ]}
              >
                <Ionicons name="shield-checkmark" size={16} color={success} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.linkTitle, { color: theme.text }]}>Privacy Policy</Text>
                <Text style={[styles.linkSub, { color: theme.textMuted }]}>
                  Zero tracking · 100% local storage
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
            </Pressable>

            <Pressable
              onPress={() => {
                haptic('light');
                router.push('/terms-of-service');
              }}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.linkRow,
                {
                  borderBottomWidth: 0,
                  backgroundColor: pressed ? `${theme.text}08` : 'transparent',
                },
              ]}
            >
              <View
                style={[
                  styles.linkIcon,
                  { backgroundColor: `${secondary}22`, borderColor: `${secondary}48` },
                ]}
              >
                <Ionicons name="document-text" size={16} color={secondary} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.linkTitle, { color: theme.text }]}>Terms of Service</Text>
                <Text style={[styles.linkSub, { color: theme.textMuted }]}>
                  Usage guidelines & licensing
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
            </Pressable>
          </View>

          {/* ── Signature Footer ── */}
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
              Wake up sharp. Zero excuses. · PhonePe Indus Appstore
            </Text>
          </Pressable>
        </Animated.ScrollView>
      </KeyboardAvoidingView>

      {/* Full Portrait Lightbox */}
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
                  <Text style={styles.lightboxBadgeText}>CREATOR & ARCHITECT</Text>
                </View>
                <Text style={styles.lightboxName}>Arnav Khari</Text>
                <Text style={styles.lightboxRole}>Indie Developer · Mornix Smart Alarm</Text>

                <View style={styles.lightboxActions}>
                  <Pressable
                    onPress={() => {
                      haptic('light');
                      setPhotoOpen(false);
                      openUrl(`mailto:${SUPPORT_EMAIL}?subject=Mornix%20v${APP_VERSION}%20Hello`);
                    }}
                    style={({ pressed }) => [
                      styles.lightboxBtnPrimary,
                      { opacity: pressed ? 0.85 : 1 },
                    ]}
                  >
                    <LinearGradient
                      colors={[accent, secondary]}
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
                    <Text style={styles.lightboxBtnText}>Share</Text>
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
                accessibilityLabel="Close portrait"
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
  topAura: { position: 'absolute', top: 0, left: 0, right: 0, height: 300 },

  // Header
  headerWrap: {
    zIndex: 20,
    position: 'relative',
  },
  headerBackdrop: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { alignItems: 'center' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  headerLogo: {
    width: 19,
    height: 19,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  headerTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 16.5 },
  headerSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 11, marginTop: 1 },
  content: { paddingHorizontal: 18, paddingTop: 6, gap: 16 },

  // Editorial Poster Hero
  posterCard: {
    height: 416,
    borderRadius: 30,
    borderWidth: 1.25,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#13161E',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  posterImg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '112%',
    top: '-4%',
  },
  posterTopVignette: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 92,
    zIndex: 2,
  },
  posterTopStrip: { position: 'absolute', top: 0, left: 0, right: 0, height: 3.5, zIndex: 4 },
  posterTopBar: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  posterBrandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(4,7,19,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  posterBrandIcon: { width: 18, height: 18, borderRadius: 5 },
  posterBrandText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: '#FFFFFF',
  },
  activeDevPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(16,185,129,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.52)',
  },
  activeDevDot: { width: 6.5, height: 6.5, borderRadius: 3.5, backgroundColor: '#34D399' },
  activeDevText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
    color: '#A7F3D0',
  },
  posterScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 96,
    paddingHorizontal: 18,
    paddingBottom: 18,
    zIndex: 3,
  },
  posterCopyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  posterEyebrowPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(4,7,19,0.84)',
    borderWidth: 1,
    borderColor: 'rgba(253,224,71,0.55)',
  },
  posterEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
    color: '#FDE047',
  },
  expandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  expandChipText: { fontFamily: 'Ubuntu_500Medium', fontSize: 10, color: '#FFFFFF' },
  posterName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 32,
    letterSpacing: -0.9,
    color: '#FFFFFF',
    marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  posterBio: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 18.5,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    marginBottom: 14,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  posterActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  posterPrimaryBtn: { flex: 1, borderRadius: 999, overflow: 'hidden' },
  posterPrimaryFill: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  posterPrimaryText: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.5, color: '#FFFFFF' },
  posterGlassBtn: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 15,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  posterGlassText: { fontFamily: 'Ubuntu_500Medium', fontSize: 13, color: '#FFFFFF' },
  posterSquareBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // KPI Strip
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    paddingVertical: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  kpiItem: { flex: 1, alignItems: 'center', gap: 2 },
  kpiIcon: { marginBottom: 1, opacity: 0.9 },
  kpiVal: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 24,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
  },
  kpiLbl: { fontFamily: 'Ubuntu_700Bold', fontSize: 9, letterSpacing: 0.9 },
  kpiDiv: { width: StyleSheet.hairlineWidth, height: 36 },

  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 4,
    marginBottom: -6,
  },
  sectionLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 10.5, letterSpacing: 1.2 },
  sectionHint: { fontFamily: 'Ubuntu_700Bold', fontSize: 10.5 },

  // Journey Carousel
  carouselContent: { gap: 12, paddingRight: 10 },
  chapterCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
    gap: 8,
    justifyContent: 'space-between',
  },
  chapterTopBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  chapterWatermark: {
    position: 'absolute',
    right: 12,
    bottom: -10,
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 74,
    opacity: 0.08,
    letterSpacing: -3,
  },
  chapterHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  chapterIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chapterTag: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  chapterTagText: { fontFamily: 'Ubuntu_700Bold', fontSize: 9, letterSpacing: 0.8 },
  chapterTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 17, letterSpacing: -0.3 },
  chapterDesc: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.8, lineHeight: 18.5 },
  chapterFooter: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chapterDot: { width: 6, height: 6, borderRadius: 3 },
  chapterMetric: { fontFamily: 'Ubuntu_700Bold', fontSize: 10.5, letterSpacing: 0.4 },
  carouselDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 11,
  },
  carouselDot: {
    height: 6,
    borderRadius: 999,
  },

  // Architecture Bento
  pillarsWrap: { gap: 10 },
  pillarsRow: { flexDirection: 'row', gap: 10 },
  pillarCard: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1.25,
    padding: 15,
    gap: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  pillarTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  pillarIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillarActiveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  pillarTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 15 },
  pillarSub: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.5 },
  spotlight: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    overflow: 'hidden',
    position: 'relative',
    marginTop: -4,
  },
  spotlightIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  spotlightHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  spotlightTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 13 },
  spotlightBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  spotlightBadgeText: { fontFamily: 'Ubuntu_700Bold', fontSize: 8.5, letterSpacing: 0.8 },
  spotlightBody: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.8, lineHeight: 18.5 },

  // Haptics Soundboard
  hapticRow: { flexDirection: 'row', gap: 8 },
  hapticPad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  hapticDot: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hapticLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 10.5 },
  hapticBars: { flexDirection: 'row', gap: 3, marginTop: 1 },
  hapticBar: { width: 5, height: 3, borderRadius: 2 },

  // Feedback Studio
  feedbackCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
    gap: 10,
  },
  feedbackTopStrip: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  feedbackTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  feedbackEyebrow: { fontFamily: 'Ubuntu_700Bold', fontSize: 10, letterSpacing: 1.3 },
  feedbackDirectPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  feedbackDirectText: { fontFamily: 'Ubuntu_700Bold', fontSize: 8.5, letterSpacing: 0.8 },
  feedbackHeading: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    letterSpacing: -0.4,
    marginTop: -2,
  },
  feedbackSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.5, marginTop: -6 },
  feedbackCats: { flexDirection: 'row', gap: 7, marginTop: 2 },
  catChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  catLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 11 },
  feedbackInputWrap: {
    borderRadius: 16,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 8,
  },
  feedbackInput: {
    minHeight: 74,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlignVertical: 'top',
    padding: 0,
  },
  feedbackMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  feedbackCount: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  feedbackClear: { fontFamily: 'Ubuntu_700Bold', fontSize: 11 },
  feedbackSendBtn: {
    borderRadius: 999,
    overflow: 'hidden',
    shadowOpacity: 0.38,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  feedbackSendFill: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  feedbackSendText: { fontFamily: 'Ubuntu_700Bold', fontSize: 14, color: '#FFFFFF' },

  // Tech Stack & Legal
  groupCard: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  techGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  techChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: 1,
  },
  techName: { fontFamily: 'Ubuntu_500Medium', fontSize: 12.5 },
  techFooter: {
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 3,
  },
  techFooterHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  techFooterTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 12.8 },
  techFooterRole: { fontFamily: 'Ubuntu_400Regular', fontSize: 12 },
  techFooterNote: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.2, lineHeight: 17.5 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  linkIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkTitle: { fontFamily: 'Ubuntu_500Medium', fontSize: 14.5 },
  linkSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.5, marginTop: 1 },

  // Signature Footer
  signature: { alignItems: 'center', paddingTop: 10, paddingBottom: 4, gap: 4 },
  sigLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    marginBottom: 2,
  },
  sigTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 14 },
  sigSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.5, textAlign: 'center' },

  // Lightbox
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,7,19,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  lightboxCard: {
    width: '100%',
    maxWidth: 360,
    height: 486,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 1.25,
    position: 'relative',
    backgroundColor: '#13161E',
    shadowOpacity: 0.35,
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
    borderColor: 'rgba(253,224,71,0.55)',
    marginBottom: 6,
  },
  lightboxBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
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