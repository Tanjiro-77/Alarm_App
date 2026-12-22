import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { CameraView, useCameraPermissions } from 'expo-camera';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { audioEngine } from '../../services/audioEngine';
import { getItem, setItem } from '../../services/storage';
import { showAlert } from '../AppAlert';

const STORAGE_KEY = '@mornix_qr_codes_v1';

export default function QRCodeChallenge({ onComplete, theme, onTick }) {
  const insets = useSafeAreaInsets();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [customQrData, setCustomQrData] = useState('');
  const [customQrLabel, setCustomQrLabel] = useState('');
  const [savedQrCodes, setSavedQrCodes] = useState([]);

  const completeTimerRef = useRef(null);

  const hasPermission =
    Platform.OS === 'web' ? true : cameraPermission ? cameraPermission.granted : null;
  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;

  const requestPermission = useCallback(async () => {
    if (Platform.OS === 'web') return;
    try {
      await requestCameraPermission();
    } catch {
      // Permission state is reflected by the hook
    }
  }, [requestCameraPermission]);

  const loadSavedQrCodes = useCallback(async () => {
    try {
      const raw = await getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedQrCodes(parsed);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    requestPermission();
    loadSavedQrCodes();
    return () => {
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, [loadSavedQrCodes, requestPermission]);

  const persistQrCodes = async (nextList) => {
    setSavedQrCodes(nextList);
    await setItem(STORAGE_KEY, JSON.stringify(nextList));
  };

  const saveQrCode = async (data, label) => {
    const trimmedData = String(data || '').trim();
    if (!trimmedData) return false;

    if (savedQrCodes.some((c) => c.data === trimmedData)) {
      showAlert('Already Saved', 'This QR code is already registered.');
      return false;
    }

    try {
      const newCode = {
        id: `${Date.now()}`,
        data: trimmedData,
        label: String(label || '').trim() || `Custom QR ${savedQrCodes.length + 1}`,
        createdAt: Date.now(),
      };
      const updated = [newCode, ...savedQrCodes].slice(0, 10);
      await persistQrCodes(updated);
      setCustomQrData('');
      setCustomQrLabel('');
      return true;
    } catch {
      showAlert('Error', 'Failed to save QR code.');
      return false;
    }
  };

  const handleDeleteQrCode = (code) => {
    showAlert('Remove QR Code', `Remove "${code.label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const updated = savedQrCodes.filter((c) => c.id !== code.id);
          await persistQrCodes(updated);
        },
      },
    ]);
  };

  const triggerComplete = () => {
    audioEngine.triggerHaptic?.('success');
    completeTimerRef.current = setTimeout(() => {
      onComplete?.();
    }, 500);
  };

  const handleBarCodeScanned = ({ data }) => {
    if (scanned || !data) return;
    onTick?.();
    setScanned(true);
    setScannedData(data);

    const isValid = savedQrCodes.some((code) => code.data === data);

    if (isValid) {
      triggerComplete();
      return;
    }

    audioEngine.triggerHaptic?.('error');

    if (savedQrCodes.length === 0) {
      showAlert(
        'No QR Codes Registered',
        'Register this QR code as your wake-up code and dismiss this alarm?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => {
              setScanned(false);
              setScannedData(null);
            },
          },
          {
            text: 'Register & Dismiss',
            onPress: async () => {
              await saveQrCode(data, 'Wake-Up QR');
              triggerComplete();
            },
          },
        ]
      );
      return;
    }

    showAlert(
      'QR Code Not Recognized',
      'This QR code is not registered. Please scan one of your saved codes.',
      [
        {
          text: 'Try Again',
          onPress: () => {
            setScanned(false);
            setScannedData(null);
          },
        },
      ]
    );
  };

  const generateQrCode = () => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `MORNIX_ALARM_${timestamp}_${random}`;
  };

  const handleSaveCustomQr = async () => {
    const saved = await saveQrCode(customQrData, customQrLabel);
    if (saved) {
      audioEngine.triggerHaptic?.('success');
    }
  };

  const isMatch = Boolean(scannedData && savedQrCodes.some((c) => c.data === scannedData));

  if (hasPermission === false) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View
          style={[
            styles.permissionCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={[styles.iconBadge, { backgroundColor: `${theme.accent}1A` }]}>
            <Ionicons name="camera-outline" size={30} color={theme.accent} />
          </View>
          <Text style={[styles.permissionTitle, { color: theme.text }]}>
            Camera Permission Required
          </Text>
          <Text style={[styles.permissionText, { color: theme.textSecondary }]}>
            Enable camera access to scan your wake-up QR code and dismiss alarms.
          </Text>
          <Pressable
            onPress={requestPermission}
            style={({ pressed }) => [
              styles.permissionBtn,
              { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={styles.permissionBtnText}>Grant Camera Access</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (hasPermission === null) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg, alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Scanner View */}
      <View style={[styles.scannerContainer, { borderColor: theme.cardBorder }]}>
        {Platform.OS !== 'web' ? (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            />

            <View pointerEvents="none" style={styles.scannerOverlay}>
              <View style={[styles.scanFrame, { borderColor: `${theme.accent}44` }]}>
                <View style={[styles.corner, styles.cornerTL, { borderColor: theme.accent }]} />
                <View style={[styles.corner, styles.cornerTR, { borderColor: theme.accent }]} />
                <View style={[styles.corner, styles.cornerBL, { borderColor: theme.accent }]} />
                <View style={[styles.corner, styles.cornerBR, { borderColor: theme.accent }]} />
              </View>
              <Text style={styles.scanHint}>Align QR code within frame</Text>
            </View>
          </>
        ) : (
          <View
            style={[
              styles.webScannerPlaceholder,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <Ionicons name="qr-code-outline" size={48} color={theme.textMuted} />
            <Text style={[styles.webScannerText, { color: theme.textSecondary }]}>
              QR scanner is not available on web
            </Text>
            <Pressable
              onPress={() => {
                onTick?.();
                setScanned(true);
                setScannedData('MORNIX_ALARM_TEST_123');
                triggerComplete();
              }}
              style={({ pressed }) => [
                styles.webTestBtn,
                { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={styles.webTestBtnText}>Simulate Scan</Text>
            </Pressable>
          </View>
        )}

        {/* Scanned Result Banner */}
        {scanned && scannedData && (
          <View style={[styles.resultBanner, { borderColor: theme.cardBorder }]}>
            <Ionicons
              name={isMatch ? 'checkmark-circle' : 'close-circle'}
              size={22}
              color={isMatch ? theme.success : theme.danger}
            />
            <Text style={styles.resultText} numberOfLines={1}>
              {isMatch ? 'Valid QR Code · Dismissing...' : 'Unknown QR Code'}
            </Text>
          </View>
        )}
      </View>

      {/* Bottom Action */}
      <Pressable
        onPress={() => setShowQrModal(true)}
        style={({ pressed }) => [
          styles.actionBtn,
          {
            backgroundColor: theme.card,
            borderColor: theme.cardBorder,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <Ionicons name="qr-code-outline" size={18} color={theme.accent} />
        <Text style={[styles.actionBtnText, { color: theme.text }]}>
          {savedQrCodes.length > 0
            ? `Manage QR Codes (${savedQrCodes.length})`
            : 'Register QR Code'}
        </Text>
      </Pressable>

      {/* QR Code Management Modal */}
      <Modal
        visible={showQrModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowQrModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowQrModal(false)}>
            <Pressable
              onPress={() => {}}
              style={[
                styles.modalSheet,
                { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
              ]}
            >
              <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>QR Code Manager</Text>
                <Pressable
                  onPress={() => setShowQrModal(false)}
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
                {/* Create New QR Code */}
                <View style={styles.modalSection}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                      ADD QR CODE
                    </Text>
                    <Pressable
                      onPress={() => setCustomQrData(generateQrCode())}
                      hitSlop={8}
                      style={({ pressed }) => [
                        styles.generateBtn,
                        {
                          backgroundColor: `${theme.accent}1A`,
                          borderColor: `${theme.accent}44`,
                          opacity: pressed ? 0.65 : 1,
                        },
                      ]}
                    >
                      <Ionicons name="sparkles" size={13} color={theme.accent} />
                      <Text style={[styles.generateBtnText, { color: theme.accent }]}>
                        Auto-Generate
                      </Text>
                    </Pressable>
                  </View>

                  <TextInput
                    value={customQrLabel}
                    onChangeText={setCustomQrLabel}
                    placeholder="Location name (e.g. Bathroom Mirror)"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.qrInput,
                      {
                        backgroundColor: theme.card,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                  <TextInput
                    value={customQrData}
                    onChangeText={setCustomQrData}
                    placeholder="QR code text or URL..."
                    placeholderTextColor={theme.textMuted}
                    returnKeyType="done"
                    onSubmitEditing={handleSaveCustomQr}
                    style={[
                      styles.qrInput,
                      {
                        backgroundColor: theme.card,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                  {customQrData.trim() ? (
                    <View style={styles.qrPreviewWrap}>
                      <QRCode
                        value={customQrData.trim()}
                        size={150}
                        backgroundColor="#FFFFFF"
                        color="#000000"
                      />
                      <Text style={[styles.qrPreviewHint, { color: theme.textMuted }]}>
                        This is a real, scannable QR code for the text above. Display it on
                        another screen to scan it, or save it as your wake-up code.
                      </Text>
                    </View>
                  ) : null}
                  <Pressable
                    onPress={handleSaveCustomQr}
                    disabled={!customQrData.trim()}
                    style={({ pressed }) => [
                      styles.saveQrBtn,
                      {
                        backgroundColor: theme.accent,
                        opacity: !customQrData.trim() ? 0.45 : pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text style={styles.saveQrBtnText}>Save QR Code</Text>
                  </Pressable>
                </View>

                {/* Saved QR Codes */}
                {savedQrCodes.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                      REGISTERED ({savedQrCodes.length})
                    </Text>
                    <View
                      style={[
                        styles.savedListCard,
                        { backgroundColor: theme.card, borderColor: theme.cardBorder },
                      ]}
                    >
                      {savedQrCodes.map((code, idx) => (
                        <View
                          key={code.id}
                          style={[
                            styles.savedQrRow,
                            idx < savedQrCodes.length - 1 && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: theme.cardBorder,
                            },
                          ]}
                        >
                          <View style={styles.savedQrInfo}>
                            <Text style={[styles.savedQrLabel, { color: theme.text }]}>
                              {code.label}
                            </Text>
                            <Text
                              style={[styles.savedQrData, { color: theme.textMuted }]}
                              numberOfLines={1}
                            >
                              {code.data}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => handleDeleteQrCode(code)}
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
                    1. Generate or enter a unique code above and save it.{'\n'}
                    2. Print the QR code and place it where you start your morning (bathroom mirror,
                    coffee maker, desk).{'\n'}
                    3. When your alarm rings, scan that QR code to dismiss.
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
    gap: 12,
  },
  permissionCard: {
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  iconBadge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  permissionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    textAlign: 'center',
  },
  permissionText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  permissionBtn: {
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 6,
  },
  permissionBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  scannerContainer: {
    flex: 1,
    minHeight: 260,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000000',
  },
  webScannerPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  webScannerText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
  },
  webTestBtn: {
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 11,
  },
  webTestBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  scanFrame: {
    width: 204,
    height: 204,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    position: 'relative',
    backgroundColor: 'rgba(0,0,0,0.16)',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
  },
  cornerTL: {
    top: -2,
    left: -2,
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
    borderTopLeftRadius: 14,
  },
  cornerTR: {
    top: -2,
    right: -2,
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
    borderTopRightRadius: 14,
  },
  cornerBL: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
    borderBottomLeftRadius: 14,
  },
  cornerBR: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
    borderBottomRightRadius: 14,
  },
  scanHint: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  resultBanner: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(9, 11, 16, 0.92)',
    borderWidth: StyleSheet.hairlineWidth,
  },
  resultText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
    color: '#FFFFFF',
    flex: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionBtnText: {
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
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    opacity: 0.75,
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  generateBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  qrInput: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  saveQrBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 2,
  },
  saveQrBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  qrPreviewWrap: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    marginVertical: 4,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  qrPreviewHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    textAlign: 'center',
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  savedListCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
  },
  savedQrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 10,
  },
  savedQrInfo: {
    flex: 1,
  },
  savedQrLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  savedQrData: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  deleteIconBtn: {
    padding: 6,
  },
  modalText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
});