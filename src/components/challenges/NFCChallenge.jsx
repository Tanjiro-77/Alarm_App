import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { audioEngine } from '../../services/audioEngine';
import { getItem, setItem } from '../../services/storage';
import { showAlert } from '../AppAlert';

let NfcManager = null;
let NfcTech = null;
try {
  const nfcModule = require('react-native-nfc-manager');
  NfcManager = nfcModule.default;
  NfcTech = nfcModule.NfcTech || null;
} catch {
  NfcManager = null;
  NfcTech = null;
}

const STORAGE_KEY = '@mornix_nfc_tags_v1';
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const extractTagId = (tag) => {
  if (!tag) return '';
  return String(tag.id || tag.serialNumber || JSON.stringify(tag));
};

export default function NFCChallenge({ onComplete, theme, onTick }) {
  const insets = useSafeAreaInsets();
  const [isSupported, setIsSupported] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedTag, setScannedTag] = useState(null);
  const [savedTags, setSavedTags] = useState([]);
  const [showTagModal, setShowTagModal] = useState(false);
  const [customTagId, setCustomTagId] = useState('');
  const [customTagLabel, setCustomTagLabel] = useState('');

  const pulseAnim = useRef(new Animated.Value(0)).current;
  const waveAnim1 = useRef(new Animated.Value(0)).current;
  const waveAnim2 = useRef(new Animated.Value(0)).current;
  const scanTimeoutRef = useRef(null);
  const completeTimerRef = useRef(null);
  const isScanningRef = useRef(false);
  const savedTagsRef = useRef([]);

  savedTagsRef.current = savedTags;
  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;

  const isDark = theme?.isDark !== false;
  const cardBg = theme?.card || (isDark ? '#141417' : '#FFFFFF');
  const bgSecondary = theme?.bgSecondary || (isDark ? '#000000' : '#F2F2F7');
  const sunkenBg = theme?.surfaceSunken || (isDark ? '#0C0C0E' : '#EAE5DC');
  const borderCol = theme?.cardBorder || (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60, 60, 67, 0.10)');
  const textCol = theme?.text || (isDark ? '#F4F4F5' : '#000000');
  const textSecondary = theme?.textSecondary || (isDark ? '#A1A1AA' : '#52525B');
  const textMuted = theme?.textMuted || '#71717A';
  const textOnAccent = theme?.textOnAccent || '#FFFFFF';
  const accent = theme?.accent || '#06B6D4';
  const accentGradEnd = theme?.accentGradEnd || accent;
  const success = theme?.success || '#10B981';
  const warning = theme?.warning || '#F59E0B';
  const danger = theme?.danger || '#EF4444';

  const stopScan = useCallback(async () => {
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = null;
    }
    isScanningRef.current = false;
    setIsScanning(false);

    if (!NfcManager) return;
    try {
      await NfcManager.cancelTechnologyRequest();
    } catch {
      // Ignore cleanup errors when no session is active
    }
  }, []);

  const checkNfcSupport = useCallback(async () => {
    if (Platform.OS === 'web' || !NfcManager) {
      setIsSupported(false);
      setIsEnabled(false);
      return;
    }

    try {
      await NfcManager.start();
      const supported = await NfcManager.isSupported();
      const enabled = supported ? await NfcManager.isEnabled() : false;
      setIsSupported(supported);
      setIsEnabled(enabled);
    } catch {
      setIsSupported(false);
      setIsEnabled(false);
    }
  }, []);

  const loadSavedTags = useCallback(async () => {
    try {
      const raw = await getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedTags(parsed);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    checkNfcSupport();
    loadSavedTags();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    const wave1Loop = Animated.loop(
      Animated.timing(waveAnim1, {
        toValue: 1,
        duration: 2100,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );
    const wave2Loop = Animated.loop(
      Animated.sequence([
        Animated.delay(950),
        Animated.timing(waveAnim2, {
          toValue: 1,
          duration: 2100,
          easing: Easing.out(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    wave1Loop.start();
    wave2Loop.start();

    return () => {
      loop.stop();
      wave1Loop.stop();
      wave2Loop.stop();
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
      stopScan();
    };
  }, [checkNfcSupport, loadSavedTags, pulseAnim, stopScan, waveAnim1, waveAnim2]);

  const persistTags = useCallback(async (nextList) => {
    setSavedTags(nextList);
    savedTagsRef.current = nextList;
    await setItem(STORAGE_KEY, JSON.stringify(nextList));
  }, []);

  const saveTag = useCallback(async (tagId, label) => {
    const trimmedId = String(tagId || '').trim();
    if (!trimmedId) return false;

    if (savedTagsRef.current.some((t) => t.tagId === trimmedId)) {
      showAlert('Already Saved', 'This NFC tag is already registered.');
      return false;
    }

    try {
      const newTag = {
        id: `${Date.now()}`,
        tagId: trimmedId,
        label: String(label || '').trim() || `NFC Tag ${savedTagsRef.current.length + 1}`,
        createdAt: Date.now(),
      };
      const updated = [newTag, ...savedTagsRef.current].slice(0, 10);
      await persistTags(updated);
      setCustomTagId('');
      setCustomTagLabel('');
      return true;
    } catch {
      showAlert('Error', 'Failed to save NFC tag.');
      return false;
    }
  }, [persistTags]);

  const handleDeleteTag = (tag) => {
    showAlert('Remove NFC Tag', `Remove "${tag.label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const updated = savedTagsRef.current.filter((t) => t.id !== tag.id);
          await persistTags(updated);
        },
      },
    ]);
  };

  const triggerComplete = useCallback(() => {
    audioEngine.triggerHaptic?.('success');
    completeTimerRef.current = setTimeout(() => {
      onComplete?.();
    }, 500);
  }, [onComplete]);

  const startScan = useCallback(async () => {
    if (!NfcManager || isScanningRef.current) return;

    onTick?.();
    isScanningRef.current = true;
    setIsScanning(true);
    setScannedTag(null);

    const handleTagDiscovered = (tag) => {
      if (!isScanningRef.current) return;

      onTick?.();
      stopScan();

      const tagId = extractTagId(tag);
      setScannedTag(tag);

      const currentSaved = savedTagsRef.current;
      const isValid = currentSaved.some((saved) => saved.tagId === tagId);

      if (isValid) {
        triggerComplete();
        return;
      }

      audioEngine.triggerHaptic?.('error');

      if (currentSaved.length === 0) {
        showAlert(
          'No NFC Tags Registered',
          'Register this tag as your wake-up tag and dismiss the alarm?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Register & Dismiss',
              onPress: async () => {
                await saveTag(tagId, 'Wake-Up Tag');
                triggerComplete();
              },
            },
          ]
        );
        return;
      }

      showAlert(
        'NFC Tag Not Recognized',
        'This tag is not registered. Please tap one of your saved tags.',
        [{ text: 'Try Again', onPress: () => startScan() }]
      );
    };

    const techs = NfcTech
      ? [
          NfcTech.Ndef,
          NfcTech.NfcA,
          NfcTech.NfcB,
          NfcTech.NfcF,
          NfcTech.NfcV,
          NfcTech.MifareClassic,
          NfcTech.MifareUltralight,
        ].filter(Boolean)
      : ['Ndef', 'NfcA', 'NfcB', 'NfcF', 'NfcV', 'MifareClassic', 'MifareUltralight'];

    scanTimeoutRef.current = setTimeout(() => {
      stopScan();
    }, 30000);

    try {
      await NfcManager.requestTechnology(techs);
      if (!isScanningRef.current) {
        await stopScan();
        return;
      }
      const tag = await NfcManager.getTag();
      if (!tag) {
        throw new Error('No NFC tag detected');
      }
      handleTagDiscovered(tag);
    } catch {
      // Only alert if the user did not manually cancel or time out
      const wasActive = isScanningRef.current;
      await stopScan();
      if (wasActive) {
        showAlert('Scan Failed', 'Could not read an NFC tag. Make sure NFC is enabled and try again.');
      }
    }
  }, [onTick, saveTag, stopScan, triggerComplete]);

  const handleSaveCustomTag = async () => {
    const saved = await saveTag(customTagId, customTagLabel);
    if (saved) {
      audioEngine.triggerHaptic?.('success');
    }
  };

  const scannedTagId = scannedTag ? extractTagId(scannedTag) : '';
  const isScannedValid = Boolean(
    scannedTagId && savedTags.some((t) => t.tagId === scannedTagId)
  );

  if (!isSupported) {
    return (
      <View style={styles.container}>
        <View style={[styles.unsupportedCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <LinearGradient
            colors={[accent, accentGradEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topRail}
          />
          <View style={styles.unsupportedBody}>
            <View style={styles.eyebrowGroup}>
              <View style={[styles.ledDot, { backgroundColor: warning }]} />
              <Text style={[styles.eyebrowText, { color: textMuted }]}>
                PROXIMITY · UNAVAILABLE
              </Text>
            </View>

            <View style={[styles.iconWrapper, { backgroundColor: sunkenBg, borderColor: borderCol }]}>
              <Ionicons name="radio" size={30} color={accent} />
            </View>

            <Text style={[styles.unsupportedTitle, { color: textCol }]}>
              NFC Not Available
            </Text>
            <Text style={[styles.unsupportedText, { color: textSecondary }]}>
              {Platform.OS === 'web'
                ? 'NFC scanning runs on a physical device with NFC hardware.'
                : 'This device does not support NFC or NFC hardware is unavailable.'}
            </Text>

            {Platform.OS === 'web' ? (
              <Pressable
                onPress={() => {
                  onTick?.();
                  setScannedTag({ id: 'TEST_TAG_123' });
                  triggerComplete();
                }}
                style={({ pressed }) => [
                  styles.retryBtnWrap,
                  { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
                ]}
              >
                <LinearGradient
                  colors={[accent, accentGradEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.retryBtnGrad}
                >
                  <Text style={[styles.retryBtnText, { color: textOnAccent }]}>
                    SIMULATE TAG TAP
                  </Text>
                </LinearGradient>
              </Pressable>
            ) : (
              <Pressable
                onPress={checkNfcSupport}
                style={({ pressed }) => [
                  styles.retryBtnWrap,
                  { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
                ]}
              >
                <LinearGradient
                  colors={[accent, accentGradEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.retryBtnGrad}
                >
                  <Text style={[styles.retryBtnText, { color: textOnAccent }]}>
                    CHECK AGAIN
                  </Text>
                </LinearGradient>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    );
  }

  const ledColor = isScannedValid
    ? success
    : isScanning
    ? accent
    : isEnabled
    ? success
    : warning;
  const statusLabel = isScannedValid
    ? 'MATCHED'
    : isScanning
    ? 'SCANNING'
    : isEnabled
    ? 'READY'
    : 'NFC OFF';

  return (
    <View style={styles.container}>
      {/* Main Proximity Console */}
      <View style={[styles.consoleCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <LinearGradient
          colors={isScannedValid ? [success, success] : [accent, accentGradEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topRail}
        />

        {/* Console Header Strip */}
        <View style={[styles.topBar, { borderBottomColor: borderCol }]}>
          <View style={styles.eyebrowGroup}>
            <Ionicons name="radio" size={13} color={textMuted} />
            <Text style={[styles.eyebrowText, { color: textMuted }]}>
              PROXIMITY · NFC READER
            </Text>
          </View>

          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: `${ledColor}18`,
                borderColor: `${ledColor}55`,
              },
            ]}
          >
            <View style={[styles.statusDot, { backgroundColor: ledColor }]} />
            <Text style={[styles.statusPillText, { color: ledColor }]}>
              {statusLabel}
            </Text>
          </View>
        </View>

        {/* Concentric Geometric NFC Pulse Stage */}
        <View style={styles.nfcZone}>
          <View style={styles.radarStage}>
            {/* Static calibrated outer hairline ring */}
            <View style={[styles.outerStaticRing, { borderColor: borderCol }]}>
              <View style={[styles.cardinalTickN, { backgroundColor: textMuted }]} />
              <View style={[styles.cardinalTickS, { backgroundColor: textMuted }]} />
              <View style={[styles.cardinalTickW, { backgroundColor: textMuted }]} />
              <View style={[styles.cardinalTickE, { backgroundColor: textMuted }]} />
            </View>

            {/* Static mid hairline ring */}
            <View style={[styles.midStaticRing, { borderColor: borderCol }]} />

            {/* Crisp expanding geometric pulse hairlines */}
            <Animated.View
              style={[
                styles.radarWave,
                {
                  borderColor: isScannedValid ? success : accent,
                  opacity: waveAnim1.interpolate({
                    inputRange: [0, 1],
                    outputRange: [isScanning ? 0.72 : 0.32, 0],
                  }),
                  transform: [
                    {
                      scale: waveAnim1.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.58, 1.38],
                      }),
                    },
                  ],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.radarWave,
                {
                  borderColor: isScannedValid ? success : accentGradEnd,
                  opacity: waveAnim2.interpolate({
                    inputRange: [0, 1],
                    outputRange: [isScanning ? 0.6 : 0.24, 0],
                  }),
                  transform: [
                    {
                      scale: waveAnim2.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.58, 1.38],
                      }),
                    },
                  ],
                },
              ]}
            />

            {/* Reader Center Puck */}
            <Animated.View
              style={[
                styles.nfcRing,
                {
                  borderColor: isScannedValid ? success : isScanning ? accent : borderCol,
                  backgroundColor: sunkenBg,
                  transform: [
                    {
                      scale: pulseAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, isScanning ? 1.04 : 1.015],
                      }),
                    },
                  ],
                },
              ]}
            >
              {isScanning || isScannedValid ? (
                <LinearGradient
                  colors={isScannedValid ? [success, success] : [accent, accentGradEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.nfcIcon}
                >
                  <Ionicons
                    name={isScannedValid ? 'checkmark' : 'radio'}
                    size={36}
                    color={textOnAccent}
                  />
                </LinearGradient>
              ) : (
                <View style={[styles.nfcIconIdle, { backgroundColor: cardBg, borderColor: borderCol }]}>
                  <Ionicons name="radio-outline" size={34} color={accent} />
                </View>
              )}
            </Animated.View>
          </View>

          <Text style={[styles.nfcTitle, { color: textCol }]}>
            {isScannedValid ? 'Tag Matched!' : isScanning ? 'Hold Near NFC Tag...' : 'Tap NFC Tag'}
          </Text>
          <Text style={[styles.nfcSub, { color: textSecondary }]}>
            {isScanning
              ? 'Touch the top back of your phone to your registered tag'
              : 'Place your tag in the bathroom, kitchen, or by your desk'}
          </Text>

          {scannedTag && (
            <View
              style={[
                styles.resultBadge,
                {
                  backgroundColor: sunkenBg,
                  borderColor: isScannedValid ? success : danger,
                },
              ]}
            >
              <Ionicons
                name={isScannedValid ? 'checkmark-circle' : 'close-circle'}
                size={16}
                color={isScannedValid ? success : danger}
              />
              <Text style={[styles.resultText, { color: textCol }]}>
                {isScannedValid ? 'Valid Tag · Dismissing...' : 'Unknown Tag'}
              </Text>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={[styles.actions, { borderTopColor: borderCol }]}>
          <Pressable
            onPress={isScanning ? stopScan : startScan}
            disabled={!isEnabled}
            style={({ pressed }) => [
              styles.mainActionWrap,
              {
                opacity: !isEnabled ? 0.42 : pressed ? 0.9 : 1,
                transform: [{ scale: pressed && isEnabled ? 0.97 : 1 }],
              },
            ]}
          >
            <LinearGradient
              colors={isScanning ? [danger, danger] : [accent, accentGradEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.mainActionBtn}
            >
              <Ionicons
                name={isScanning ? 'close' : 'radio'}
                size={18}
                color={textOnAccent}
              />
              <Text style={[styles.mainActionText, { color: textOnAccent }]}>
                {isScanning ? 'CANCEL SCAN' : 'START SCAN'}
              </Text>
            </LinearGradient>
          </Pressable>

          {!isEnabled && (
            <Text style={[styles.nfcDisabled, { color: textMuted }]}>
              Enable NFC in system settings to scan tags
            </Text>
          )}

          <Pressable
            onPress={() => setShowTagModal(true)}
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                backgroundColor: sunkenBg,
                borderColor: borderCol,
                opacity: pressed ? 0.78 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            <Ionicons name="list-outline" size={17} color={accent} />
            <Text style={[styles.secondaryBtnText, { color: textCol }]}>
              {savedTags.length > 0 ? `Manage Tags (${savedTags.length})` : 'Register NFC Tag'}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Tag Management Modal */}
      <Modal
        visible={showTagModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowTagModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowTagModal(false)}>
            <Pressable
              onPress={() => {}}
              style={[
                styles.modalSheet,
                { backgroundColor: bgSecondary, borderColor: borderCol },
              ]}
            >
              <LinearGradient
                colors={[accent, accentGradEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.topRail}
              />
              <View style={[styles.dragHandle, { backgroundColor: borderCol }]} />

              <View style={[styles.modalHeader, { borderBottomColor: borderCol }]}>
                <View>
                  <Text style={[styles.modalEyebrow, { color: accent }]}>CONFIGURATION</Text>
                  <Text style={[styles.modalTitle, { color: textCol }]}>NFC Tag Manager</Text>
                </View>
                <Pressable
                  onPress={() => setShowTagModal(false)}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    { backgroundColor: sunkenBg, borderColor: borderCol, opacity: pressed ? 0.6 : 1 },
                  ]}
                >
                  <Ionicons name="close" size={18} color={textSecondary} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={[styles.modalScroll, { paddingBottom: sheetBottomPad }]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Quick-save newly detected tag */}
                {scannedTag && !isScannedValid && (
                  <View
                    style={[
                      styles.detectedPanel,
                      { backgroundColor: sunkenBg, borderColor: `${success}55` },
                    ]}
                  >
                    <Text style={[styles.sectionLabel, { color: success }]}>
                      NEW TAG DETECTED
                    </Text>
                    <Text style={[styles.detectedId, { color: textCol }]}>
                      ID: {scannedTagId}
                    </Text>
                    <Pressable
                      onPress={() => saveTag(scannedTagId, `Tag ${savedTags.length + 1}`)}
                      style={({ pressed }) => [
                        styles.saveTagBtn,
                        { backgroundColor: success, opacity: pressed ? 0.88 : 1 },
                      ]}
                    >
                      <Text style={[styles.saveTagBtnText, { color: '#FFFFFF' }]}>
                        SAVE DETECTED TAG
                      </Text>
                    </Pressable>
                  </View>
                )}

                {/* Manual Entry */}
                <View style={styles.modalSection}>
                  <Text style={[styles.sectionLabel, { color: textMuted }]}>
                    ADD TAG MANUALLY
                  </Text>
                  <TextInput
                    value={customTagLabel}
                    onChangeText={setCustomTagLabel}
                    placeholder="Tag name (e.g. Bathroom Mirror)"
                    placeholderTextColor={textMuted}
                    style={[
                      styles.tagInput,
                      {
                        backgroundColor: sunkenBg,
                        color: textCol,
                        borderColor: borderCol,
                      },
                    ]}
                  />
                  <TextInput
                    value={customTagId}
                    onChangeText={setCustomTagId}
                    placeholder="Tag ID / Serial Number"
                    placeholderTextColor={textMuted}
                    returnKeyType="done"
                    onSubmitEditing={handleSaveCustomTag}
                    style={[
                      styles.tagInput,
                      {
                        backgroundColor: sunkenBg,
                        color: textCol,
                        borderColor: borderCol,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={handleSaveCustomTag}
                    disabled={!customTagId.trim()}
                    style={({ pressed }) => [
                      styles.saveTagBtn,
                      {
                        backgroundColor: accent,
                        opacity: !customTagId.trim() ? 0.42 : pressed ? 0.88 : 1,
                        transform: [{ scale: pressed && customTagId.trim() ? 0.98 : 1 }],
                      },
                    ]}
                  >
                    <Text style={[styles.saveTagBtnText, { color: textOnAccent }]}>
                      SAVE TAG
                    </Text>
                  </Pressable>
                </View>

                {/* Saved Tags */}
                {savedTags.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.sectionLabel, { color: textMuted }]}>
                      REGISTERED ({savedTags.length})
                    </Text>
                    <View
                      style={[
                        styles.savedListCard,
                        { backgroundColor: cardBg, borderColor: borderCol },
                      ]}
                    >
                      {savedTags.map((tag, idx) => (
                        <View
                          key={tag.id}
                          style={[
                            styles.savedTagRow,
                            idx < savedTags.length - 1 && {
                              borderBottomWidth: 1,
                              borderBottomColor: borderCol,
                            },
                          ]}
                        >
                          <View style={styles.savedTagInfo}>
                            <Text style={[styles.savedTagLabel, { color: textCol }]}>
                              {tag.label}
                            </Text>
                            <Text style={[styles.savedTagId, { color: textMuted }]}>
                              {tag.tagId}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => handleDeleteTag(tag)}
                            hitSlop={8}
                            style={({ pressed }) => [
                              styles.deleteIconBtn,
                              { opacity: pressed ? 0.45 : 0.8 },
                            ]}
                          >
                            <Ionicons name="trash-outline" size={17} color={danger} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Instructions */}
                <View style={styles.modalSection}>
                  <Text style={[styles.sectionLabel, { color: textMuted }]}>
                    {savedTags.length > 0 ? 'HOW TO USE' : 'HOW TO USE'}
                  </Text>
                  <View
                    style={[
                      styles.instructionsCard,
                      { backgroundColor: sunkenBg, borderColor: borderCol },
                    ]}
                  >
                    <Text style={[styles.modalText, { color: textSecondary }]}>
                      1. Enable NFC in your phone settings.
                    </Text>
                    <Text style={[styles.modalText, { color: textSecondary }]}>
                      2. Tap "Start Scan" and hold a blank NFC sticker or card to your phone.
                    </Text>
                    <Text style={[styles.modalText, { color: textSecondary }]}>
                      3. Stick the tag where you start your morning (mirror, coffee maker, door).
                    </Text>
                    <Text style={[styles.modalText, { color: textSecondary }]}>
                      4. When your alarm rings, tap that tag to dismiss.
                    </Text>
                  </View>
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
  },
  topRail: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  consoleCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  eyebrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ledDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  eyebrowText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  statusPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
  },
  unsupportedCard: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  unsupportedBody: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  unsupportedTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  unsupportedText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtnWrap: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    marginTop: 6,
  },
  retryBtnGrad: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 1.0,
  },
  nfcZone: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 22,
    gap: 8,
  },
  radarStage: {
    width: 208,
    height: 208,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  outerStaticRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardinalTickN: {
    position: 'absolute',
    top: -1,
    left: '50%',
    width: 1.5,
    height: 8,
    marginLeft: -0.75,
  },
  cardinalTickS: {
    position: 'absolute',
    bottom: -1,
    left: '50%',
    width: 1.5,
    height: 8,
    marginLeft: -0.75,
  },
  cardinalTickW: {
    position: 'absolute',
    left: -1,
    top: '50%',
    width: 8,
    height: 1.5,
    marginTop: -0.75,
  },
  cardinalTickE: {
    position: 'absolute',
    right: -1,
    top: '50%',
    width: 8,
    height: 1.5,
    marginTop: -0.75,
  },
  midStaticRing: {
    position: 'absolute',
    width: 158,
    height: 158,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  radarWave: {
    position: 'absolute',
    width: 146,
    height: 146,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  nfcRing: {
    width: 118,
    height: 118,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nfcIcon: {
    width: 88,
    height: 88,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nfcIconIdle: {
    width: 88,
    height: 88,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nfcTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 21,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  nfcSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  resultText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
  },
  actions: {
    padding: 14,
    gap: 10,
    borderTopWidth: 1,
  },
  mainActionWrap: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  mainActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
  },
  mainActionText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    letterSpacing: 1.0,
  },
  nfcDisabled: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    textAlign: 'center',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryBtnText: {
    flex: 1,
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    letterSpacing: -0.2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    maxHeight: '85%',
    overflow: 'hidden',
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  modalEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.5,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 20,
  },
  modalSection: {
    gap: 10,
  },
  detectedPanel: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 10,
  },
  detectedId: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  instructionsCard: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 6,
  },
  modalText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 19,
  },
  tagInput: {
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  saveTagBtn: {
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 2,
  },
  saveTagBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 1.0,
  },
  savedListCard: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
  },
  savedTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 10,
  },
  savedTagInfo: {
    flex: 1,
  },
  savedTagLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  savedTagId: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  deleteIconBtn: {
    padding: 6,
  },
});
