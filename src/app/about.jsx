import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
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

const APP_VERSION = Constants.expoConfig?.version || '1.0.0';
const BUILD_NUM = String(Constants.expoConfig?.android?.versionCode || 1);
const SUPPORT_EMAIL = 'arnavkhari.77@gmail.com';
const APP_ICON = require('../../assets/icon.png');
const DEV_PHOTO = require('../../assets/developer-photo.jpg');

const JOURNEY = [
  {
    num: '01',
    tag: 'FOUNDATION',
    title: 'Exact Alarm Engine',
    desc: 'Built on Android exact alarms, wake lock, full-screen intent, and boot restore so Mornix rings even when closed or locked.',
    icon: 'alarm',
    color: '#FF3B5C',
  },
  {
    num: '02',
    tag: 'MISSIONS',
    title: '6 Anti-Snooze Challenges',
    desc: 'Math, Memory sequences, Phone Shake, QR scan, NFC tag tap, and Barcode verification — built to actually wake your brain up.',
    icon: 'flash',
    color: '#F59E0B',
  },
  {
    num: '03',
    tag: 'DAILY SUITE',
    title: 'Sleep, Focus & Weather',
    desc: '90-minute sleep cycles, 10 offline ambient sounds, Pomodoro focus timers, Wake-Up Score, and free keyless Open-Meteo weather.',
    icon: 'moon',
    color: '#10B981',
  },
  {
    num: '04',
    tag: 'V1.0.0 LAUNCH',
    title: '60fps OLED & Indus',
    desc: 'MinuteClockContext (60× fewer renders), lazy frozen tabs, floating glass dock, custom medallion alerts, and PhonePe Indus APK.',
    icon: 'rocket',
    color: '#38BDF8',
  },
];

const PILLARS = [
  {
    key: 'engine',
    icon: 'shield-checkmark',
    title: 'Exact Engine',
    subtitle: 'OS Triggers',
    color: '#FF3B5C',
    detail: 'Exact-alarm scheduling with wake lock, priority notification channels, and boot restore so you never miss a morning.',
  },
  {
    key: 'challenges',
    icon: 'calculator',
    title: '6 Missions',
    subtitle: 'Wake Proof',
    color: '#F59E0B',
    detail: 'Configurable difficulty levels across Math, Memory, Shake, QR Code, NFC Tag, and Barcode dismissal missions.',
  },
  {
    key: 'privacy',
    icon: 'lock-closed',
    title: 'Offline-First',
    subtitle: 'Zero Tracking',
    color: '#10B981',
    detail: 'Zero ads, zero forced accounts, zero cloud trackers. Your alarms, routines, and wake history live strictly on your device.',
  },
  {
    key: 'speed',
    icon: 'speedometer',
    title: '60fps OLED',
    subtitle: 'Minute Clock',
    color: '#38BDF8',
    detail: 'Isolated 1-second tickers, lazy frozen tabs, and GPU-accelerated animations keep every scroll and transition instant.',
  },
];

const HAPTIC_PADS = [
  { key: 'light', label: 'Light', icon: 'radio-button-on', color: '#38BDF8' },
  { key: 'medium', label: 'Tap', icon: 'finger-print', color: '#A78BFA' },
  { key: 'heavy', label: 'Punch', icon: 'flash', color: '#FF3B5C' },
  { key: 'success', label: 'Win', icon: 'checkmark-circle', color: '#10B981' },
  { key: 'warning', label: 'Alert', icon: 'warning', color: '#F59E0B' },
];

const TECH_STACK = [
  { id: 'rn', name: 'React Native', role: '0.88 Native UI', icon: 'logo-react', color: '#38BDF8' },
  { id: 'expo', name: 'Expo SDK 58', role: 'Android Runtime', icon: 'layers', color: '#A78BFA' },
  { id: 'router', name: 'Expo Router', role: 'Typed Routes', icon: 'git-branch', color: '#FF3B5C' },
  { id: 'audio', name: 'Expo Audio', role: '16 Alarm + 10 Sleep', icon: 'musical-notes', color: '#10B981' },
  { id: 'weather', name: 'Open-Meteo', role: 'Keyless Weather', icon: 'partly-sunny', color: '#F59E0B' },
  { id: 'nfc', name: 'NFC & Camera', role: 'QR / Tag / Barcode', icon: 'scan', color: '#EC4899' },
];

const FEEDBACK_CATS = [
  { key: 'Bug Report', label: 'Bug', icon: 'bug', color: '#EF4444' },
  { key: 'UI / UX Polish', label: 'UI', icon: 'sparkles', color: '#A78BFA' },
  { key: 'Feature Idea', label: 'Idea', icon: 'bulb', color: '#F59E0B' },
  { key: 'Performance', label: 'Speed', icon: 'speedometer', color: '#10B981' },
];

export default function AboutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, haptic, alarms, settings } = useAlarmStore();

  const [activePillarKey, setActivePillarKey] = useState(PILLARS[0].key);
  const [activeTechId, setActiveTechId] = useState(TECH_STACK[0].id);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [feedbackCat, setFeedbackCat] = useState('Feature Idea');
  const [feedbackNote, setFeedbackNote] = useState('');

  // Breathing live dev status dot (native driver)
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.35, duration: 950, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 950, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const activePillar = PILLARS.find((p) => p.key === activePillarKey) || PILLARS[0];
  const activeTech = TECH_STACK.find((t) => t.id === activeTechId) || TECH_STACK[0];

  const openUrl = async (url) => {
    try {
      const ok = await Linking.canOpenURL(url);
      if (ok) await Linking.openURL(url);
    } catch {
      showToast('Could not open link', 'error', 2000);
    }
  };

  const handleShare = async () => {
    haptic('medium');
    try {
      await Share.share({
        message: `Check out Mornix v${APP_VERSION} — fast, offline-first smart alarm clock for Android with 6 wake-up challenges, Pomodoro focus timer, 90-min sleep cycles & zero ads.`,
      });
    } catch {
      // cancelled
    }
  };

  const handleSendFeedback = () => {
    haptic('success');
    const subject = encodeURIComponent(`Mornix v${APP_VERSION}: [${feedbackCat}]`);
    const body = encodeURIComponent(
      `Hi Arnav,\n\nCategory: ${feedbackCat}\nPlatform: ${Platform.OS.toUpperCase()}\nTheme: ${settings.themeId}\n\nDetails:\n${feedbackNote || '[Write your message here]'}\n`
    );
    openUrl(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`);
    showToast('Opening email app…', 'success', 2000);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.accent}28`, `${theme.secondary}12`, 'transparent']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={styles.topAura}
      />

      {/* Floating Glass Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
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
            { backgroundColor: theme.card, borderColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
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
            { backgroundColor: theme.card, borderColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Ionicons name="share-social" size={17} color={theme.accent} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 38 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Full-Bleed Editorial Creator Poster Hero ── */}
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
              borderColor: `${theme.accent}52`,
              shadowColor: theme.accent,
              transform: [{ scale: pressed ? 0.988 : 1 }],
            },
          ]}
        >
          <Image source={DEV_PHOTO} style={styles.posterImg} resizeMode="cover" />

          {/* Glowing Sunrise Top Strip */}
          <LinearGradient
            colors={[theme.accent, theme.secondary || '#F59E0B']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.posterTopStrip}
          />

          {/* Top Floating Glass Strip */}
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
            colors={['transparent', 'rgba(4,7,19,0.72)', 'rgba(4,7,19,0.98)']}
            locations={[0.22, 0.56, 1]}
            style={styles.posterScrim}
          >
            <View style={styles.posterCopyTop}>
              <View style={styles.posterEyebrowPill}>
                <Text style={styles.posterEyebrow}>CREATOR & ARCHITECT</Text>
              </View>
              <View style={styles.expandChip}>
                <Ionicons name="expand" size={11} color="#FFFFFF" />
                <Text style={styles.expandChipText}>Photo</Text>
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
                style={({ pressed }) => [
                  styles.posterPrimaryBtn,
                  { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
                ]}
              >
                <LinearGradient
                  colors={[theme.accent, theme.secondary || '#F59E0B']}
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
                style={({ pressed }) => [styles.posterGlassBtn, { opacity: pressed ? 0.7 : 1 }]}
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
                style={({ pressed }) => [styles.posterSquareBtn, { opacity: pressed ? 0.7 : 1 }]}
                accessibilityLabel="Show build info"
              >
                <Ionicons name="code-slash" size={16} color="#FFFFFF" />
              </Pressable>
            </View>
          </LinearGradient>
        </Pressable>

        {/* ── Monumental KPI Strip ── */}
        <View
          style={[
            styles.kpiStrip,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}18`, 'transparent', `${theme.secondary}12`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.kpiItem}>
            <Text style={[styles.kpiVal, { color: theme.accent }]}>6</Text>
            <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>MISSIONS</Text>
          </View>
          <View style={[styles.kpiDiv, { backgroundColor: theme.cardBorder }]} />
          <View style={styles.kpiItem}>
            <Text style={[styles.kpiVal, { color: theme.secondary }]}>26</Text>
            <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>SOUNDS</Text>
          </View>
          <View style={[styles.kpiDiv, { backgroundColor: theme.cardBorder }]} />
          <View style={styles.kpiItem}>
            <Text style={[styles.kpiVal, { color: theme.success }]}>0</Text>
            <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>ADS</Text>
          </View>
          <View style={[styles.kpiDiv, { backgroundColor: theme.cardBorder }]} />
          <View style={styles.kpiItem}>
            <Text style={[styles.kpiVal, { color: theme.text }]}>{alarms.length}</Text>
            <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>ALARMS</Text>
          </View>
        </View>

        {/* ── Swipeable Journey Chapter Carousel ── */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>THE MORNIX JOURNEY</Text>
          <Text style={[styles.sectionHint, { color: theme.accent }]}>Swipe →</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carouselContent}
          snapToInterval={262}
          decelerationRate="fast"
        >
          {JOURNEY.map((ch) => (
            <View
              key={ch.num}
              style={[
                styles.chapterCard,
                { backgroundColor: theme.card, borderColor: `${ch.color}42` },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[`${ch.color}24`, 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                colors={[ch.color, `${ch.color}22`]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.chapterTopBar}
              />
              <Text style={[styles.chapterWatermark, { color: ch.color }]}>{ch.num}</Text>

              <View style={styles.chapterHeadRow}>
                <View
                  style={[
                    styles.chapterIcon,
                    { backgroundColor: `${ch.color}26`, borderColor: `${ch.color}55` },
                  ]}
                >
                  <Ionicons name={ch.icon} size={18} color={ch.color} />
                </View>
                <View
                  style={[
                    styles.chapterTag,
                    { backgroundColor: `${ch.color}20`, borderColor: `${ch.color}44` },
                  ]}
                >
                  <Text style={[styles.chapterTagText, { color: ch.color }]}>{ch.tag}</Text>
                </View>
              </View>

              <Text style={[styles.chapterTitle, { color: theme.text }]}>{ch.title}</Text>
              <Text style={[styles.chapterDesc, { color: theme.textSecondary }]}>{ch.desc}</Text>
            </View>
          ))}
        </ScrollView>

        {/* ── Interactive Architecture Bento ── */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>HOW IT&apos;S BUILT</Text>
          <Text style={[styles.sectionHint, { color: theme.textMuted }]}>Tap to inspect</Text>
        </View>
        <View style={styles.pillarsGrid}>
          {PILLARS.map((p) => {
            const active = p.key === activePillarKey;
            return (
              <Pressable
                key={p.key}
                onPress={() => {
                  haptic('light');
                  setActivePillarKey(p.key);
                }}
                style={({ pressed }) => [
                  styles.pillarCard,
                  {
                    backgroundColor: active ? `${p.color}1E` : theme.card,
                    borderColor: active ? p.color : theme.cardBorder,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                  },
                ]}
              >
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
                <Text style={[styles.pillarTitle, { color: theme.text }]}>{p.title}</Text>
                <Text style={[styles.pillarSub, { color: active ? p.color : theme.textMuted }]}>
                  {p.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[
            styles.spotlight,
            { backgroundColor: theme.card, borderColor: `${activePillar.color}48` },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${activePillar.color}22`, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <Ionicons name="sparkles" size={16} color={activePillar.color} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.spotlightTitle, { color: activePillar.color }]}>
              {activePillar.title} · {activePillar.subtitle}
            </Text>
            <Text style={[styles.spotlightBody, { color: theme.textSecondary }]}>
              {activePillar.detail}
            </Text>
          </View>
        </View>

        {/* ── Tactile Haptics Soundboard ── */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>HAPTIC SOUNDBOARD</Text>
          <Text style={[styles.sectionHint, { color: theme.accent }]}>Tap to feel</Text>
        </View>
        <View style={styles.hapticRow}>
          {HAPTIC_PADS.map((pad) => (
            <Pressable
              key={pad.key}
              onPress={() => haptic(pad.key)}
              style={({ pressed }) => [
                styles.hapticPad,
                {
                  backgroundColor: pressed ? `${pad.color}30` : theme.card,
                  borderColor: pressed ? pad.color : `${pad.color}40`,
                  transform: [{ scale: pressed ? 0.92 : 1 }],
                },
              ]}
            >
              <View style={[styles.hapticDot, { backgroundColor: `${pad.color}22` }]}>
                <Ionicons name={pad.icon} size={17} color={pad.color} />
              </View>
              <Text style={[styles.hapticLabel, { color: theme.text }]}>{pad.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* ── Feedback Studio Card ── */}
        <View
          style={[
            styles.feedbackCard,
            { backgroundColor: theme.card, borderColor: `${theme.accent}42` },
          ]}
        >
          <LinearGradient
            colors={[theme.accent, theme.secondary || '#F59E0B']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.feedbackTopStrip}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}1A`, 'transparent']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.7 }}
            style={StyleSheet.absoluteFill}
          />

          <Text style={[styles.feedbackEyebrow, { color: theme.accent }]}>FEEDBACK STUDIO</Text>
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
                  style={({ pressed }) => [
                    styles.catChip,
                    {
                      backgroundColor: active ? `${c.color}26` : `${theme.text}08`,
                      borderColor: active ? c.color : theme.cardBorder,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Ionicons name={c.icon} size={13} color={active ? c.color : theme.textMuted} />
                  <Text style={[styles.catLabel, { color: active ? theme.text : theme.textSecondary }]}>
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            value={feedbackNote}
            onChangeText={setFeedbackNote}
            placeholder="Describe a bug, UI polish idea, or feature request..."
            placeholderTextColor={theme.textMuted}
            multiline
            numberOfLines={3}
            style={[
              styles.feedbackInput,
              {
                backgroundColor: theme.bg,
                borderColor: theme.cardBorder,
                color: theme.text,
              },
            ]}
          />

          <Pressable
            onPress={handleSendFeedback}
            style={({ pressed }) => [
              styles.feedbackSendBtn,
              {
                shadowColor: theme.accent,
                opacity: pressed ? 0.88 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            <LinearGradient
              colors={[theme.accent, theme.secondary || '#F59E0B']}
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
        <Text style={[styles.sectionLabel, { color: theme.textMuted, marginLeft: 4 }]}>
          TECH STACK
        </Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder, padding: 14 }]}>
          <View style={styles.techGrid}>
            {TECH_STACK.map((t) => {
              const active = t.id === activeTechId;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    haptic('light');
                    setActiveTechId(t.id);
                  }}
                  style={({ pressed }) => [
                    styles.techChip,
                    {
                      backgroundColor: active ? `${t.color}24` : `${theme.text}08`,
                      borderColor: active ? t.color : theme.cardBorder,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Ionicons name={t.icon} size={14} color={active ? t.color : theme.textSecondary} />
                  <Text style={[styles.techName, { color: active ? theme.text : theme.textSecondary }]}>
                    {t.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={[styles.techFooter, { borderTopColor: theme.cardBorder }]}>
            <Text style={[styles.techFooterText, { color: theme.textSecondary }]}>
              <Text style={{ color: activeTech.color, fontFamily: 'Ubuntu_700Bold' }}>
                {activeTech.name}
              </Text>
              {'  ·  '}
              {activeTech.role}
            </Text>
          </View>
        </View>

        {/* ── Legal Links ── */}
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable
            onPress={() => {
              haptic('light');
              router.push('/privacy-policy');
            }}
            style={({ pressed }) => [styles.linkRow, { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={[styles.linkIcon, { backgroundColor: `${theme.success}22`, borderColor: `${theme.success}48` }]}>
              <Ionicons name="shield-checkmark" size={16} color={theme.success} />
            </View>
            <Text style={[styles.linkTitle, { color: theme.text, flex: 1 }]}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => {
              haptic('light');
              router.push('/terms-of-service');
            }}
            style={({ pressed }) => [styles.linkRow, { borderBottomWidth: 0, opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={[styles.linkIcon, { backgroundColor: `${theme.secondary}22`, borderColor: `${theme.secondary}48` }]}>
              <Ionicons name="document-text" size={16} color={theme.secondary} />
            </View>
            <Text style={[styles.linkTitle, { color: theme.text, flex: 1 }]}>Terms of Service</Text>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
          </Pressable>
        </View>

        {/* ── Signature Footer ── */}
        <View style={styles.signature}>
          <Image source={APP_ICON} style={styles.sigLogo} resizeMode="cover" />
          <Text style={[styles.sigTitle, { color: theme.text }]}>Mornix v{APP_VERSION}</Text>
          <Text style={[styles.sigSub, { color: theme.textMuted }]}>
            Wake up sharp. Zero excuses. · PhonePe Indus Appstore
          </Text>
        </View>
      </ScrollView>

      {/* Full Portrait Lightbox */}
      <Modal
        visible={photoOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPhotoOpen(false)}
      >
        <Pressable style={styles.lightboxBackdrop} onPress={() => setPhotoOpen(false)}>
          <View style={styles.lightboxCard}>
            <Image source={DEV_PHOTO} style={styles.lightboxImg} resizeMode="cover" />
            <LinearGradient
              colors={['transparent', 'rgba(4,7,19,0.92)']}
              style={styles.lightboxScrim}
            >
              <Text style={styles.lightboxName}>Arnav Khari</Text>
              <Text style={styles.lightboxRole}>Creator & Developer · Mornix</Text>
            </LinearGradient>
            <Pressable
              onPress={() => setPhotoOpen(false)}
              style={styles.lightboxClose}
              accessibilityRole="button"
              accessibilityLabel="Close portrait"
            >
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topAura: { position: 'absolute', top: 0, left: 0, right: 0, height: 280 },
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
  headerLogo: { width: 19, height: 19, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  headerTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 16.5 },
  headerSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 11, marginTop: 1 },
  content: { paddingHorizontal: 18, gap: 16 },

  // Editorial Poster Hero
  posterCard: {
    height: 410,
    borderRadius: 30,
    borderWidth: 1.25,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#040713',
    shadowOpacity: 0.28,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  posterImg: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  posterTopStrip: { position: 'absolute', top: 0, left: 0, right: 0, height: 3.5, zIndex: 3 },
  posterTopBar: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  posterBrandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(4,7,19,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  posterBrandIcon: { width: 18, height: 18, borderRadius: 5 },
  posterBrandText: { fontFamily: 'Ubuntu_700Bold', fontSize: 10.5, letterSpacing: 1.3, color: '#FFFFFF' },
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
  activeDevText: { fontFamily: 'Ubuntu_700Bold', fontSize: 9.5, letterSpacing: 0.9, color: '#A7F3D0' },
  posterScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 90,
    paddingHorizontal: 18,
    paddingBottom: 18,
  },
  posterCopyTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  posterEyebrowPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(4,7,19,0.84)',
    borderWidth: 1,
    borderColor: 'rgba(253,224,71,0.55)',
  },
  posterEyebrow: { fontFamily: 'Ubuntu_700Bold', fontSize: 10, letterSpacing: 1.3, color: '#FDE047' },
  expandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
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
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  posterGlassText: { fontFamily: 'Ubuntu_500Medium', fontSize: 13, color: '#FFFFFF' },
  posterSquareBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // KPI Strip
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    paddingVertical: 15,
    overflow: 'hidden',
    position: 'relative',
  },
  kpiItem: { flex: 1, alignItems: 'center', gap: 2 },
  kpiVal: { fontFamily: 'Ubuntu_700Bold', fontSize: 26, fontVariant: ['tabular-nums'], letterSpacing: -0.8 },
  kpiLbl: { fontFamily: 'Ubuntu_700Bold', fontSize: 9, letterSpacing: 0.9 },
  kpiDiv: { width: StyleSheet.hairlineWidth, height: 32 },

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
    width: 250,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
    gap: 8,
  },
  chapterTopBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  chapterWatermark: {
    position: 'absolute',
    right: 12,
    bottom: -10,
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 72,
    opacity: 0.08,
    letterSpacing: -3,
  },
  chapterHeadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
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

  // Architecture Bento
  pillarsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pillarCard: {
    width: '48.3%',
    borderRadius: 22,
    borderWidth: 1.25,
    padding: 15,
    gap: 4,
  },
  pillarIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  pillarTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 15 },
  pillarSub: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.5 },
  spotlight: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    overflow: 'hidden',
    position: 'relative',
    marginTop: -4,
  },
  spotlightTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 12.5, marginBottom: 3 },
  spotlightBody: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.8, lineHeight: 18.5 },

  // Haptics Soundboard
  hapticRow: { flexDirection: 'row', gap: 8 },
  hapticPad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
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
  feedbackEyebrow: { fontFamily: 'Ubuntu_700Bold', fontSize: 10, letterSpacing: 1.3, marginTop: 2 },
  feedbackHeading: { fontFamily: 'Ubuntu_700Bold', fontSize: 20, letterSpacing: -0.4, marginTop: -4 },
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
  feedbackInput: {
    minHeight: 82,
    borderRadius: 16,
    borderWidth: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  feedbackSendBtn: {
    borderRadius: 999,
    overflow: 'hidden',
    shadowOpacity: 0.4,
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
  techFooter: { marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  techFooterText: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.5 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  linkIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkTitle: { fontFamily: 'Ubuntu_500Medium', fontSize: 14.5 },

  // Signature Footer
  signature: { alignItems: 'center', paddingTop: 8, gap: 4 },
  sigLogo: { width: 38, height: 38, borderRadius: 11, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', marginBottom: 2 },
  sigTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 14 },
  sigSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.5, textAlign: 'center' },

  // Lightbox
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,7,19,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  lightboxCard: {
    width: '100%',
    maxWidth: 350,
    height: 460,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    position: 'relative',
  },
  lightboxImg: { width: '100%', height: '100%' },
  lightboxScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 22,
    paddingBottom: 22,
    paddingTop: 56,
  },
  lightboxName: { fontFamily: 'Ubuntu_700Bold', fontSize: 24, color: '#FFFFFF' },
  lightboxRole: { fontFamily: 'Ubuntu_400Regular', fontSize: 13.5, color: 'rgba(255,255,255,0.82)', marginTop: 2 },
  lightboxClose: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(4,7,19,0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
