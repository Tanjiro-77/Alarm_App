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
    loop.start();

    return () => {
      loop.stop();
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
      stopScan();
    };
  }, [checkNfcSupport, loadSavedTags, pulseAnim, stopScan]);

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
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View
          style={[
            styles.unsupportedCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Animated.View
            style={[
              styles.iconWrapper,
              {
                backgroundColor: `${theme.accent}1A`,
                transform: [
                  {
                    scale: pulseAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.06],
                    }),
                  },
                ],
              },
            ]}
          >
            <Ionicons name="radio-outline" size={34} color={theme.accent} />
          </Animated.View>

          <Text style={[styles.unsupportedTitle, { color: theme.text }]}>
            NFC Not Available
          </Text>
          <Text style={[styles.unsupportedText, { color: theme.textSecondary }]}>
            {Platform.OS === 'web'
              ? 'NFC scanning is not supported on web. Use a physical device or simulate below.'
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
                styles.retryBtn,
                { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={styles.retryBtnText}>Simulate Tag</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={checkNfcSupport}
              style={({ pressed }) => [
                styles.retryBtn,
                { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={styles.retryBtnText}>Check Again</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* NFC Zone */}
      <View style={styles.nfcZone}>
        <Animated.View
          style={[
            styles.nfcRing,
            {
              borderColor: isScanning ? theme.accent : theme.cardBorder,
              backgroundColor: isScanning ? `${theme.accent}12` : theme.card,
              transform: [
                {
                  scale: pulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, isScanning ? 1.06 : 1.02],
                  }),
                },
              ],
            },
          ]}
        >
          <View
            style={[
              styles.nfcIcon,
              {
                backgroundColor: isScanning
                  ? `${theme.accent}24`
                  : theme.cardElevated || theme.bgSecondary,
              },
            ]}
          >
            <Ionicons
              name={isScanning ? 'radio' : 'radio-outline'}
              size={38}
              color={isScanning ? theme.accent : theme.textSecondary}
            />
          </View>
        </Animated.View>

        <Text style={[styles.nfcTitle, { color: theme.text }]}>
          {isScanning ? 'Scanning for Tag...' : 'Tap NFC Tag'}
        </Text>
        <Text style={[styles.nfcSub, { color: theme.textMuted }]}>
          {isScanning
            ? 'Hold the top back of your phone near the tag'
            : 'Place your registered tag in the bathroom, kitchen, or by your desk'}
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
            styles.mainActionBtn,
            {
              backgroundColor: isScanning ? theme.danger : theme.accent,
              opacity: !isEnabled ? 0.45 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons name={isScanning ? 'close' : 'radio'} size={19} color="#FFFFFF" />
          <Text style={styles.mainActionText}>
            {isScanning ? 'Cancel Scan' : 'Start Scan'}
          </Text>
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
              borderColor: theme.cardBorder,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Ionicons name="list-outline" size={18} color={theme.accent} />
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
                  <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                    1. Enable NFC in your phone settings.{'\n'}
                    2. Tap "Start Scan" and hold a blank NFC sticker or card to your phone.{'\n'}
                    3. Stick the tag where you start your morning (mirror, coffee maker, door).
                    {'\n'}
                    4. When your alarm rings, tap that tag to dismiss.
                  </Text>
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
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  unsupportedCard: {
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  iconWrapper: {
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  unsupportedTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 19,
    textAlign: 'center',
  },
  unsupportedText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 6,
  },
  retryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  nfcZone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
  },
  nfcRing: {
    width: 156,
    height: 156,
    borderRadius: 78,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  nfcIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nfcTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 21,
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
    borderWidth: StyleSheet.hairlineWidth,
  },
  resultText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  actions: {
    gap: 10,
    paddingBottom: 8,
  },
  mainActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
  },
  mainActionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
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