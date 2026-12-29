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
const NFC_ACCENT = '#06B6D4';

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
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1200,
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
        <View
          style={[
            styles.unsupportedCard,
            { backgroundColor: theme.card, borderColor: `${NFC_ACCENT}44` },
          ]}
        >
          <LinearGradient
            colors={['#06B6D4', '#3B82F6']}
            style={styles.iconWrapper}
          >
            <Ionicons name="radio" size={34} color="#FFFFFF" />
          </LinearGradient>

          <Text style={[styles.unsupportedTitle, { color: theme.text }]}>
            NFC Not Available
          </Text>
          <Text style={[styles.unsupportedText, { color: theme.textSecondary }]}>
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
                { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              <LinearGradient
                colors={['#06B6D4', '#3B82F6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.retryBtnGrad}
              >
                <Text style={styles.retryBtnText}>Simulate Tag Tap</Text>
              </LinearGradient>
            </Pressable>
          ) : (
            <Pressable
              onPress={checkNfcSupport}
              style={({ pressed }) => [
                styles.retryBtnWrap,
                { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              <LinearGradient
                colors={['#06B6D4', '#3B82F6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.retryBtnGrad}
              >
                <Text style={styles.retryBtnText}>Check Again</Text>
              </LinearGradient>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Mission Header */}
      <View style={styles.topBar}>
        <View
          style={[
            styles.missionBadge,
            { backgroundColor: `${NFC_ACCENT}24`, borderColor: `${NFC_ACCENT}55` },
          ]}
        >
          <Ionicons name="radio" size={13} color={NFC_ACCENT} />
          <Text style={[styles.missionBadgeText, { color: NFC_ACCENT }]}>
            NFC MISSION
          </Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isScanning ? NFC_ACCENT : isEnabled ? '#10B981' : '#F59E0B' },
            ]}
          />
          <Text style={[styles.statusPillText, { color: theme.textSecondary }]}>
            {isScanning ? 'Scanning' : isEnabled ? 'Ready' : 'NFC Off'}
          </Text>
        </View>
      </View>

      {/* NFC Contactless Radar Zone */}
      <View style={styles.nfcZone}>
        <View style={styles.radarStage}>
          <Animated.View
            style={[
              styles.radarWave,
              {
                borderColor: NFC_ACCENT,
                opacity: waveAnim1.interpolate({
                  inputRange: [0, 1],
                  outputRange: [isScanning ? 0.65 : 0.3, 0],
                }),
                transform: [
                  {
                    scale: waveAnim1.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.65, 1.55],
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
                borderColor: '#3B82F6',
                opacity: waveAnim2.interpolate({
                  inputRange: [0, 1],
                  outputRange: [isScanning ? 0.55 : 0.22, 0],
                }),
                transform: [
                  {
                    scale: waveAnim2.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.65, 1.55],
                    }),
                  },
                ],
              },
            ]}
          />

          <Animated.View
            style={[
              styles.nfcRing,
              {
                borderColor: isScanning ? NFC_ACCENT : `${NFC_ACCENT}55`,
                backgroundColor: isScanning ? `${NFC_ACCENT}20` : `${NFC_ACCENT}12`,
                transform: [
                  {
                    scale: pulseAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, isScanning ? 1.07 : 1.02],
                    }),
                  },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={isScanning ? ['#06B6D4', '#3B82F6'] : ['#1E293B', '#0F172A']}
              style={styles.nfcIcon}
            >
              <Ionicons
                name={isScanning ? 'radio' : 'radio-outline'}
                size={40}
                color={isScanning ? '#FFFFFF' : NFC_ACCENT}
              />
            </LinearGradient>
          </Animated.View>
        </View>

        <Text style={[styles.nfcTitle, { color: theme.text }]}>
          {isScanning ? 'Hold Near NFC Tag...' : 'Tap NFC Tag'}
        </Text>
        <Text style={[styles.nfcSub, { color: theme.textSecondary }]}>
          {isScanning
            ? 'Touch the top back of your phone to your registered tag'
            : 'Place your tag in the bathroom, kitchen, or by your desk'}
        </Text>

        {scannedTag && (
          <View
            style={[
              styles.resultBadge,
              {
                backgroundColor: theme.card,
                borderColor: isScannedValid ? theme.success : theme.danger,
              },
            ]}
          >
            <Ionicons
              name={isScannedValid ? 'checkmark-circle' : 'close-circle'}
              size={18}
              color={isScannedValid ? theme.success : theme.danger}
            />
            <Text style={[styles.resultText, { color: theme.text }]}>
              {isScannedValid ? 'Valid Tag · Dismissing...' : 'Unknown Tag'}
            </Text>
          </View>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable
          onPress={isScanning ? stopScan : startScan}
          disabled={!isEnabled}
          style={({ pressed }) => [
            styles.mainActionWrap,
            {
              opacity: !isEnabled ? 0.42 : pressed ? 0.86 : 1,
              transform: [{ scale: pressed && isEnabled ? 0.97 : 1 }],
            },
          ]}
        >
          <LinearGradient
            colors={isScanning ? ['#EF4444', '#F43F5E'] : ['#06B6D4', '#3B82F6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.mainActionBtn}
          >
            <Ionicons name={isScanning ? 'close' : 'radio'} size={19} color="#FFFFFF" />
            <Text style={styles.mainActionText}>
              {isScanning ? 'Cancel Scan' : 'Start Scan'}
            </Text>
          </LinearGradient>
        </Pressable>

        {!isEnabled && (
          <Text style={[styles.nfcDisabled, { color: theme.textMuted }]}>
            Enable NFC in system settings to scan tags
          </Text>
        )}

        <Pressable
          onPress={() => setShowTagModal(true)}
          style={({ pressed }) => [
            styles.secondaryBtn,
            {
              backgroundColor: theme.card,
              borderColor: `${NFC_ACCENT}4A`,
              opacity: pressed ? 0.78 : 1,
            },
          ]}
        >
          <Ionicons name="list-outline" size={18} color={NFC_ACCENT} />
          <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
            {savedTags.length > 0 ? `Manage Tags (${savedTags.length})` : 'Register NFC Tag'}
          </Text>
        </Pressable>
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
                { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
              ]}
            >
              <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>NFC Tag Manager</Text>
                <Pressable
                  onPress={() => setShowTagModal(false)}
                  hitSlop={10}
                  style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
                >
                  <Ionicons name="close" size={20} color={theme.textSecondary} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={[styles.modalScroll, { paddingBottom: sheetBottomPad }]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Quick-save newly detected tag */}
                {scannedTag && !isScannedValid && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.sectionLabel, { color: theme.success }]}>
                      NEW TAG DETECTED
                    </Text>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      ID: {scannedTagId}
                    </Text>
                    <Pressable
                      onPress={() => saveTag(scannedTagId, `Tag ${savedTags.length + 1}`)}
                      style={({ pressed }) => [
                        styles.saveTagBtn,
                        { backgroundColor: theme.success, opacity: pressed ? 0.85 : 1 },
                      ]}
                    >
                      <Text style={styles.saveTagBtnText}>Save Detected Tag</Text>
                    </Pressable>
                  </View>
                )}

                {/* Manual Entry */}
                <View style={styles.modalSection}>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                    ADD TAG MANUALLY
                  </Text>
                  <TextInput
                    value={customTagLabel}
                    onChangeText={setCustomTagLabel}
                    placeholder="Tag name (e.g. Bathroom Mirror)"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.tagInput,
                      {
                        backgroundColor: theme.card,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                  <TextInput
                    value={customTagId}
                    onChangeText={setCustomTagId}
                    placeholder="Tag ID / Serial Number"
                    placeholderTextColor={theme.textMuted}
                    returnKeyType="done"
                    onSubmitEditing={handleSaveCustomTag}
                    style={[
                      styles.tagInput,
                      {
                        backgroundColor: theme.card,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={handleSaveCustomTag}
                    disabled={!customTagId.trim()}
                    style={({ pressed }) => [
                      styles.saveTagBtn,
                      {
                        backgroundColor: theme.accent,
                        opacity: !customTagId.trim() ? 0.45 : pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text style={styles.saveTagBtnText}>Save Tag</Text>
                  </Pressable>
                </View>

                {/* Saved Tags */}
                {savedTags.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                      REGISTERED ({savedTags.length})
                    </Text>
                    <View
                      style={[
                        styles.savedListCard,
                        { backgroundColor: theme.card, borderColor: theme.cardBorder },
                      ]}
                    >
                      {savedTags.map((tag, idx) => (
                        <View
                          key={tag.id}
                          style={[
                            styles.savedTagRow,
                            idx < savedTags.length - 1 && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: theme.cardBorder,
                            },
                          ]}
                        >
                          <View style={styles.savedTagInfo}>
                            <Text style={[styles.savedTagLabel, { color: theme.text }]}>
                              {tag.label}
                            </Text>
                            <Text style={[styles.savedTagId, { color: theme.textMuted }]}>
                              {tag.tagId}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => handleDeleteTag(tag)}
                            hitSlop={8}
                            style={({ pressed }) => [
                              styles.deleteIconBtn,
                              { opacity: pressed ? 0.45 : 0.75 },
                            ]}
                          >
                            <Ionicons name="trash-outline" size={17} color={theme.danger} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Instructions */}
                <View style={styles.modalSection}>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>HOW TO USE</Text>
                  <View style={{ gap: 4 }}>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      1. Enable NFC in your phone settings.
                    </Text>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      2. Tap "Start Scan" and hold a blank NFC sticker or card to your phone.
                    </Text>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      3. Stick the tag where you start your morning (mirror, coffee maker, door).
                    </Text>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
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
    paddingHorizontal: 4,
    justifyContent: 'center',
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  missionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  missionBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
  },
  unsupportedCard: {
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    gap: 12,
  },
  iconWrapper: {
    width: 70,
    height: 70,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  unsupportedTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    textAlign: 'center',
  },
  unsupportedText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtnWrap: {
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 6,
  },
  retryBtnGrad: {
    paddingHorizontal: 26,
    paddingVertical: 13,
  },
  retryBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14,
    color: '#FFFFFF',
  },
  nfcZone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  radarStage: {
    width: 196,
    height: 196,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  radarWave: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 2,
  },
  nfcRing: {
    width: 142,
    height: 142,
    borderRadius: 71,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nfcIcon: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nfcTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    textAlign: 'center',
  },
  nfcSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 20,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  resultText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
  actions: {
    gap: 10,
    paddingBottom: 6,
  },
  mainActionWrap: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  mainActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 54,
  },
  mainActionText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  nfcDisabled: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    textAlign: 'center',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    maxHeight: '85%',
    paddingTop: 12,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
    opacity: 0.55,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  modalScroll: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 20,
  },
  modalSection: {
    gap: 10,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    opacity: 0.75,
  },
  modalText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
  tagInput: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  saveTagBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 2,
  },
  saveTagBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  savedListCard: {
    borderRadius: 14,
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