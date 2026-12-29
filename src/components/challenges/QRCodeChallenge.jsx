import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { CameraView, useCameraPermissions } from 'expo-camera';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { audioEngine } from '../../services/audioEngine';
import { getItem, setItem } from '../../services/storage';
import { showAlert } from '../AppAlert';

const STORAGE_KEY = '@mornix_qr_codes_v1';
const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const QR_ACCENT = '#10B981';
const SCAN_SIZE = 212;

export default function QRCodeChallenge({ onComplete, theme, onTick }) {
  const insets = useSafeAreaInsets();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [torchOn, setTorchOn] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [customQrData, setCustomQrData] = useState('');
  const [customQrLabel, setCustomQrLabel] = useState('');
  const [savedQrCodes, setSavedQrCodes] = useState([]);

  const scanAnim = useRef(new Animated.Value(0)).current;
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
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, [loadSavedQrCodes, requestPermission, scanAnim]);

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

  const scanLineY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, SCAN_SIZE - 12],
  });

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <View
          style={[
            styles.permissionCard,
            { backgroundColor: theme.card, borderColor: `${QR_ACCENT}44` },
          ]}
        >
          <LinearGradient
            colors={['#10B981', '#06B6D4']}
            style={styles.iconBadge}
          >
            <Ionicons name="camera" size={28} color="#FFFFFF" />
          </LinearGradient>
          <Text style={[styles.permissionTitle, { color: theme.text }]}>
            Camera Permission Needed
          </Text>
          <Text style={[styles.permissionText, { color: theme.textSecondary }]}>
            Allow camera access to scan your wake-up QR code and dismiss alarms.
          </Text>
          <Pressable
            onPress={requestPermission}
            style={({ pressed }) => [
              styles.permissionBtnWrap,
              { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
          >
            <LinearGradient
              colors={['#10B981', '#06B6D4']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.permissionBtnGrad}
            >
              <Text style={styles.permissionBtnText}>Grant Camera Access</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    );
  }

  if (hasPermission === null) {
    return (
      <View style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={QR_ACCENT} />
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
            { backgroundColor: `${QR_ACCENT}24`, borderColor: `${QR_ACCENT}55` },
          ]}
        >
          <Ionicons name="qr-code" size={13} color={QR_ACCENT} />
          <Text style={[styles.missionBadgeText, { color: QR_ACCENT }]}>
            QR MISSION
          </Text>
        </View>
        <View style={[styles.countPill, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.countPillText, { color: savedQrCodes.length > 0 ? QR_ACCENT : theme.textMuted }]}>
            {savedQrCodes.length > 0 ? `${savedQrCodes.length} saved` : 'Tap below to register'}
          </Text>
        </View>
      </View>

      {/* Scanner View */}
      <View style={[styles.scannerContainer, { borderColor: `${QR_ACCENT}4A` }]}>
        {Platform.OS !== 'web' ? (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torchOn}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            />

            <Pressable
              onPress={() => {
                onTick?.();
                setTorchOn((v) => !v);
              }}
              accessibilityRole="button"
              accessibilityLabel={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
              style={({ pressed }) => [
                styles.torchBtn,
                {
                  backgroundColor: torchOn ? QR_ACCENT : 'rgba(9,11,16,0.68)',
                  borderColor: torchOn ? '#FFFFFF' : 'rgba(255,255,255,0.22)',
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Ionicons name={torchOn ? 'flashlight' : 'flashlight-outline'} size={18} color="#FFFFFF" />
            </Pressable>

            <View pointerEvents="none" style={styles.scannerOverlay}>
              <View style={[styles.scanFrame, { borderColor: `${QR_ACCENT}44` }]}>
                <View style={[styles.corner, styles.cornerTL, { borderColor: QR_ACCENT }]} />
                <View style={[styles.corner, styles.cornerTR, { borderColor: QR_ACCENT }]} />
                <View style={[styles.corner, styles.cornerBL, { borderColor: QR_ACCENT }]} />
                <View style={[styles.corner, styles.cornerBR, { borderColor: QR_ACCENT }]} />
                <Animated.View
                  style={[
                    styles.laserLine,
                    {
                      backgroundColor: QR_ACCENT,
                      shadowColor: QR_ACCENT,
                      transform: [{ translateY: scanLineY }],
                    },
                  ]}
                />
              </View>
              <View style={styles.hintPill}>
                <Text style={styles.scanHint}>Align QR code inside frame</Text>
              </View>
            </View>
          </>
        ) : (
          <View
            style={[
              styles.webScannerPlaceholder,
              { backgroundColor: theme.card },
            ]}
          >
            <View style={[styles.webIconWrap, { backgroundColor: `${QR_ACCENT}20`, borderColor: `${QR_ACCENT}48` }]}>
              <Ionicons name="qr-code" size={44} color={QR_ACCENT} />
            </View>
            <Text style={[styles.webScannerText, { color: theme.textSecondary }]}>
              QR scanner runs on a physical device
            </Text>
            <Pressable
              onPress={() => {
                onTick?.();
                setScanned(true);
                setScannedData('MORNIX_ALARM_TEST_123');
                triggerComplete();
              }}
              style={({ pressed }) => [
                styles.webTestBtnWrap,
                { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              <LinearGradient
                colors={['#10B981', '#06B6D4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.webTestBtnGrad}
              >
                <Text style={styles.webTestBtnText}>Simulate Scan</Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}

        {/* Scanned Result Banner */}
        {scanned && scannedData && (
          <View
            style={[
              styles.resultBanner,
              { borderColor: isMatch ? QR_ACCENT : theme.danger },
            ]}
          >
            <Ionicons
              name={isMatch ? 'checkmark-circle' : 'close-circle'}
              size={22}
              color={isMatch ? QR_ACCENT : theme.danger}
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
            borderColor: `${QR_ACCENT}4A`,
            opacity: pressed ? 0.78 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
      >
        <Ionicons name="qr-code-outline" size={18} color={QR_ACCENT} />
        <Text style={[styles.actionBtnText, { color: theme.text }]}>
          {savedQrCodes.length > 0
            ? `Manage QR Codes (${savedQrCodes.length})`
            : 'Register Wake-Up QR Code'}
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
                  <View style={{ gap: 4 }}>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      1. Generate or enter a unique code above and save it.
                    </Text>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      2. Print the QR code and place it where you start your morning (bathroom mirror, coffee maker, desk).
                    </Text>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      3. When your alarm rings, scan that QR code to dismiss.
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
    gap: 12,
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
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  countPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
  },
  permissionCard: {
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    gap: 12,
  },
  iconBadge: {
    width: 62,
    height: 62,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  permissionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 19,
    textAlign: 'center',
  },
  permissionText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  permissionBtnWrap: {
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 6,
  },
  permissionBtnGrad: {
    paddingHorizontal: 26,
    paddingVertical: 13,
  },
  permissionBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14,
    color: '#FFFFFF',
  },
  scannerContainer: {
    flex: 1,
    minHeight: 280,
    borderRadius: 24,
    borderWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000000',
  },
  torchBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 5,
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webScannerPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  webIconWrap: {
    width: 84,
    height: 84,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webScannerText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
  },
  webTestBtnWrap: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  webTestBtnGrad: {
    paddingHorizontal: 26,
    paddingVertical: 12,
  },
  webTestBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14,
    color: '#FFFFFF',
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  scanFrame: {
    width: SCAN_SIZE,
    height: SCAN_SIZE,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 18,
    position: 'relative',
    backgroundColor: 'rgba(0,0,0,0.14)',
    overflow: 'hidden',
  },
  laserLine: {
    position: 'absolute',
    left: 8,
    right: 8,
    height: 3,
    borderRadius: 1.5,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
  },
  cornerTL: {
    top: -1,
    left: -1,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 16,
  },
  cornerTR: {
    top: -1,
    right: -1,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 16,
  },
  cornerBL: {
    bottom: -1,
    left: -1,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 16,
  },
  cornerBR: {
    bottom: -1,
    right: -1,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 16,
  },
  hintPill: {
    backgroundColor: 'rgba(9,11,16,0.68)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  scanHint: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#FFFFFF',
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