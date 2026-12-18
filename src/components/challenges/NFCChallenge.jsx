import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, Alert, Platform, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { audioEngine } from '../../services/audioEngine';

let NfcManager = null;
try {
  NfcManager = require('react-native-nfc-manager').default;
} catch {
  NfcManager = null;
}

export default function NFCChallenge({ 
  onComplete, 
  theme,
  onTick 
}) {
  const [isSupported, setIsSupported] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedTag, setScannedTag] = useState(null);
  const [savedTags, setSavedTags] = useState([]);
  const [showTagModal, setShowTagModal] = useState(false);
  const [customTagId, setCustomTagId] = useState('');
  const [pulseAnim] = useState(new Animated.Value(0));
  const scanTimeoutRef = useRef(null);

  useEffect(() => {
    checkNfcSupport();
    loadSavedTags();
    
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1200,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ])
    ).start();
    
    return () => {
      pulseAnim.stopAnimation();
      stopScan();
    };
  }, []);

  const checkNfcSupport = async () => {
    if (Platform.OS === 'web') {
      setIsSupported(false);
      return;
    }
    
    if (!NfcManager) {
      setIsSupported(false);
      return;
    }
    
    try {
      await NfcManager.start();
      const supported = await NfcManager.isSupported();
      const enabled = await NfcManager.isEnabled();
      setIsSupported(supported);
      setIsEnabled(enabled);
    } catch (e) {
      console.warn('NFC not available:', e);
      setIsSupported(false);
    }
  };

  const loadSavedTags = async () => {
    try {
      const storage = require('../../services/storage').getItem;
      const raw = await storage('@bydrop_nfc_tags_v1');
      if (raw) {
        setSavedTags(JSON.parse(raw));
      }
    } catch {
      // Ignore
    }
  };

  const saveTag = async (tagId, label) => {
    try {
      const storage = require('../../services/storage');
      const newTag = { id: Date.now().toString(), tagId, label, createdAt: Date.now() };
      const updated = [newTag, ...savedTags].slice(0, 10);
      setSavedTags(updated);
      await storage.setItem('@bydrop_nfc_tags_v1', JSON.stringify(updated));
      setShowTagModal(false);
      setCustomTagId('');
      Alert.alert('NFC Tag Saved', `"${label}" will be required to dismiss alarms.`);
    } catch (e) {
      Alert.alert('Error', 'Failed to save NFC tag');
    }
  };

  const startScan = useCallback(async () => {
    if (!NfcManager || isScanning) return;
    
    onTick?.();
    setIsScanning(true);
    setScannedTag(null);
    
    try {
      await NfcManager.setEventListener('onTagDiscovered', handleTagDiscovered);
      await NfcManager.requestTechnology(['NfcA', 'NfcB', 'NfcF', 'NfcV', 'MifareClassic', 'MifareUltralight']);
      
      // Auto-stop after 30 seconds
      scanTimeoutRef.current = setTimeout(() => {
        stopScan();
      }, 30000);
    } catch (e) {
      console.warn('NFC scan failed:', e);
      setIsScanning(false);
      Alert.alert('Scan Failed', 'Could not start NFC scan. Make sure NFC is enabled.');
    }
  }, [isScanning]);

  const stopScan = useCallback(async () => {
    if (!NfcManager) return;
    
    clearTimeout(scanTimeoutRef.current);
    
    try {
      await NfcManager.setEventListener('onTagDiscovered', null);
      await NfcManager.cancelTechnologyRequest();
    } catch (e) {
      console.warn('NFC stop failed:', e);
    }
    
    setIsScanning(false);
  }, []);

  const handleTagDiscovered = (tag) => {
    if (!isScanning) return;
    
    onTick?.();
    stopScan();
    
    const tagId = tag.id || tag.serialNumber || JSON.stringify(tag);
    setScannedTag(tag);
    
    // Verify against saved tags
    const isValid = savedTags.some((saved) => saved.tagId === tagId);
    
    if (isValid) {
      audioEngine.triggerHaptic('success');
      setTimeout(() => onComplete?.(), 500);
    } else {
      audioEngine.triggerHaptic('error');
      Alert.alert(
        'NFC Tag Not Recognized',
        'This NFC tag is not registered for any alarm. Please tap the correct tag.',
        [{ text: 'Try Again', onPress: () => startScan() }]
      );
    }
  };

  const handleSaveCustomTag = () => {
    if (!customTagId.trim()) return;
    const label = `NFC Tag ${savedTags.length + 1}`;
    saveTag(customTagId.trim(), label);
  };

  if (!isSupported) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={styles.unsupportedCard}>
          <Animated.View
            style={[
              styles.iconWrapper,
              { backgroundColor: theme.cardElevated },
              { transform: [{ scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] },
            ]}
          >
            <Ionicons name="radio-outline" size={48} color={theme.textMuted} />
          </Animated.View>
          <Text style={[styles.unsupportedTitle, { color: theme.text }]}>NFC Not Available</Text>
          <Text style={[styles.unsupportedText, { color: theme.textSecondary }]}>
            {Platform.OS === 'web' 
              ? 'NFC scanning is not supported on web. Use a physical device.'
              : 'This device does not support NFC or it is disabled.'}
          </Text>
          {Platform.OS !== 'web' && (
            <Pressable
              onPress={checkNfcSupport}
              style={[styles.retryBtn, { backgroundColor: theme.accent }]}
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
            { borderColor: isScanning ? theme.accent : theme.cardBorder },
            { transform: [{ scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) }] },
          ]}
        >
          <View style={styles.nfcCenter}>
            <Animated.View
              style={[
                styles.nfcIcon,
                { backgroundColor: isScanning ? theme.accentSoft : theme.cardElevated },
                { transform: [{ scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] },
              ]}
            >
              <Ionicons 
                name={isScanning ? 'radio' : 'radio-outline'} 
                size={40} 
                color={isScanning ? theme.accent : theme.textSecondary} 
              />
            </Animated.View>
            
            <Text style={[
              styles.nfcTitle, 
              { color: theme.text },
              { fontWeight: isScanning ? '600' : '400' },
            ]}>
              {isScanning ? 'Scanning...' : 'Tap NFC Tag'}
            </Text>
            
            <Text style={[styles.nfcSub, { color: theme.textSecondary }]}>
              {isScanning 
                ? 'Hold tag near top of phone'
                : 'Place tag on nightstand, coffee maker, or bathroom mirror'}
            </Text>
            
            {scannedTag && (
              <View style={styles.resultBadge}>
                <Ionicons 
                  name={savedTags.some(t => t.tagId === (scannedTag.id || scannedTag.serialNumber)) ? 'checkmark-circle' : 'close-circle'} 
                  size={20} 
                  color={savedTags.some(t => t.tagId === (scannedTag.id || scannedTag.serialNumber)) ? theme.success : theme.danger} 
                />
                <Text style={[styles.resultText, { color: theme.text }]}>
                  {savedTags.some(t => t.tagId === (scannedTag.id || scannedTag.serialNumber)) ? 'Valid Tag - Dismissing...' : 'Unknown Tag'}
                </Text>
              </View>
            )}
          </View>
        </Animated.View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable
          onPress={isScanning ? stopScan : startScan}
          disabled={!isEnabled && Platform.OS !== 'web'}
          style={[
            styles.mainActionBtn,
            { 
              backgroundColor: isScanning ? theme.danger : theme.accent,
              opacity: !isEnabled && Platform.OS !== 'web' ? 0.5 : 1,
            },
          ]}
        >
          <Ionicons name={isScanning ? 'close' : 'radio'} size={20} color="#FFFFFF" />
          <Text style={styles.mainActionText}>
            {isScanning ? 'Cancel Scan' : 'Start Scan'}
          </Text>
        </Pressable>

        {!isEnabled && Platform.OS !== 'web' && (
          <Text style={[styles.nfcDisabled, { color: theme.textMuted }]}>
            Enable NFC in system settings to scan tags
          </Text>
        )}

        <Pressable
          onPress={() => setShowTagModal(true)}
          style={[
            styles.secondaryBtn,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Ionicons name="list-outline" size={18} color={theme.secondary} />
          <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
            Manage Tags ({savedTags.length})
          </Text>
        </Pressable>

        {Platform.OS === 'web' && (
          <Pressable
            onPress={() => {
              onTick?.();
              const testTag = { id: 'TEST_TAG_123', serialNumber: 'TEST_TAG_123' };
              setScannedTag(testTag);
              setTimeout(() => onComplete?.(), 500);
            }}
            style={[
              styles.secondaryBtn,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <Ionicons name="flask-outline" size={18} color={theme.accent} />
            <Text style={[styles.secondaryBtnText, { color: theme.text }]}>Simulate Tag (Test)</Text>
          </Pressable>
        )}
      </View>

      {/* Tag Management Modal */}
      <Modal visible={showTagModal} animationType="slide" transparent onRequestClose={() => setShowTagModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowTagModal(false)}>
          <Pressable onPress={() => {}} style={[
            styles.modalSheet,
            { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
          ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>NFC Tag Manager</Text>
              <Pressable onPress={() => setShowTagModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </Pressable>
            </View>

            {/* Register Current Tag */}
            {scannedTag && !savedTags.some(t => t.tagId === (scannedTag.id || scannedTag.serialNumber)) && (
              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: theme.success }]}>New Tag Detected</Text>
                <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                  ID: {scannedTag.id || scannedTag.serialNumber}
                </Text>
                <Pressable
                  onPress={() => {
                    const tagId = scannedTag.id || scannedTag.serialNumber;
                    const label = `Tag ${savedTags.length + 1}`;
                    saveTag(tagId, label);
                  }}
                  style={[styles.saveTagBtn, { backgroundColor: theme.success }]}
                >
                  <Text style={styles.saveTagBtnText}>Save This Tag</Text>
                </Pressable>
              </View>
            )}

            {/* Manual Entry */}
            <View style={styles.modalSection}>
              <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>Manual Entry</Text>
              <TextInput
                value={customTagId}
                onChangeText={setCustomTagId}
                placeholder="Enter tag ID manually..."
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.tagInput,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
              <Pressable
                onPress={handleSaveCustomTag}
                disabled={!customTagId.trim()}
                style={[
                  styles.saveTagBtn,
                  { backgroundColor: customTagId.trim() ? theme.accent : theme.cardElevated },
                ]}
              >
                <Text style={styles.saveTagBtnText}>Save Tag</Text>
              </Pressable>
            </View>

            {/* Saved Tags */}
            {savedTags.length > 0 && (
              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>Saved Tags</Text>
                {savedTags.map((tag) => (
                  <View key={tag.id} style={styles.savedTagRow}>
                    <View style={styles.savedTagInfo}>
                      <Text style={[styles.savedTagLabel, { color: theme.text }]}>{tag.label}</Text>
                      <Text style={[styles.savedTagId, { color: theme.textMuted }]}>{tag.tagId}</Text>
                    </View>
                    <Pressable
                      onPress={() => setCustomTagId(tag.tagId)}
                      style={styles.copyBtn}
                    >
                      <Ionicons name="copy-outline" size={18} color={theme.textSecondary} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {/* Instructions */}
            <View style={styles.modalSection}>
              <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>How to Use</Text>
              <View style={styles.instructionList}>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  1. Enable NFC in your phone settings
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  2. Get blank NFC tags (stickers, cards, keyfobs)
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  3. Tap "Start Scan" then touch tag to back of phone to register
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  4. Stick tags where you wake up (mirror, coffee maker, door)
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  5. When alarm rings, tap phone to tag to dismiss
                </Text>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

// Need to import TextInput
import { TextInput } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  unsupportedCard: {
    backgroundColor: '#151924',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 16,
  },
  iconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unsupportedTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
    textAlign: 'center',
  },
  unsupportedText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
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
    marginBottom: 24,
  },
  nfcRing: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nfcCenter: {
    alignItems: 'center',
    gap: 12,
  },
  nfcIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  nfcTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    textAlign: 'center',
  },
  nfcSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  resultText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  actions: {
    gap: 12,
    paddingHorizontal: 20,
  },
  mainActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
  },
  mainActionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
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
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    padding: 20,
    paddingBottom: 34,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  modalSection: {
    marginBottom: 24,
    gap: 12,
  },
  modalSectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  modalText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  tagInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  saveTagBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveTagBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  savedTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginBottom: 8,
  },
  savedTagInfo: { flex: 1 },
  savedTagLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  savedTagId: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  copyBtn: {
    padding: 8,
  },
  instructionList: {
    gap: 8,
  },
  instructionItem: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
});