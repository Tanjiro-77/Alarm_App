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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { audioEngine } from '../../services/audioEngine';
import { getItem, setItem } from '../../services/storage';
import { showAlert } from '../AppAlert';

const STORAGE_KEY = '@mornix_barcodes_v1';
const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const BARCODE_ACCENT = '#EC4899';
const FRAME_HEIGHT = 152;
const LINE_HEIGHT = 3;

export default function BarcodeChallenge({ onComplete, theme, onTick }) {
  const insets = useSafeAreaInsets();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [torchOn, setTorchOn] = useState(false);
  const [savedBarcodes, setSavedBarcodes] = useState([]);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [customBarcode, setCustomBarcode] = useState('');
  const [customLabel, setCustomLabel] = useState('');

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

  const loadSavedBarcodes = useCallback(async () => {
    try {
      const raw = await getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedBarcodes(parsed);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    requestPermission();
    loadSavedBarcodes();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1400,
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
  }, [loadSavedBarcodes, requestPermission, scanAnim]);

  const persistBarcodes = async (nextList) => {
    setSavedBarcodes(nextList);
    await setItem(STORAGE_KEY, JSON.stringify(nextList));
  };

  const saveBarcode = async (data, label) => {
    const trimmedData = data.trim();
    if (!trimmedData) return false;

    if (savedBarcodes.some((c) => c.data === trimmedData)) {
      showAlert('Already Saved', 'This barcode is already registered.');
      return false;
    }

    try {
      const newCode = {
        id: `${Date.now()}`,
        data: trimmedData,
        label: label.trim() || `Product ${savedBarcodes.length + 1}`,
        createdAt: Date.now(),
      };
      const updated = [newCode, ...savedBarcodes].slice(0, 10);
      await persistBarcodes(updated);
      setCustomBarcode('');
      setCustomLabel('');
      return true;
    } catch {
      showAlert('Error', 'Failed to save barcode.');
      return false;
    }
  };

  const handleDeleteBarcode = (code) => {
    showAlert('Remove Barcode', `Remove "${code.label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const updated = savedBarcodes.filter((c) => c.id !== code.id);
          await persistBarcodes(updated);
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

    const isValid = savedBarcodes.some((code) => code.data === data);

    if (isValid) {
      triggerComplete();
      return;
    }

    audioEngine.triggerHaptic?.('error');

    if (savedBarcodes.length === 0) {
      showAlert(
        'No Barcodes Registered',
        `Register "${data}" as your wake-up product and dismiss this alarm?`,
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
              await saveBarcode(data, 'Morning Product');
              triggerComplete();
            },
          },
        ]
      );
      return;
    }

    showAlert(
      'Barcode Not Recognized',
      'This barcode is not registered. Please scan one of your saved products.',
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

  const handleSaveCustomBarcode = async () => {
    const saved = await saveBarcode(customBarcode, customLabel);
    if (saved) {
      audioEngine.triggerHaptic?.('success');
    }
  };

  const isMatch = Boolean(scannedData && savedBarcodes.some((c) => c.data === scannedData));

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <View
          style={[
            styles.permissionCard,
            { backgroundColor: theme.card, borderColor: `${BARCODE_ACCENT}44` },
          ]}
        >
          <LinearGradient colors={['#EC4899', '#F43F5E']} style={styles.iconBadge}>
            <Ionicons name="barcode" size={28} color="#FFFFFF" />
          </LinearGradient>
          <Text style={[styles.permissionTitle, { color: theme.text }]}>
            Camera Permission Needed
          </Text>
          <Text style={[styles.permissionText, { color: theme.textSecondary }]}>
            Allow camera access to scan your product barcode and dismiss alarms.
          </Text>
          <Pressable
            onPress={requestPermission}
            style={({ pressed }) => [
              styles.permissionBtnWrap,
              { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
          >
            <LinearGradient
              colors={['#EC4899', '#F43F5E']}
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
        <ActivityIndicator size="large" color={BARCODE_ACCENT} />
      </View>
    );
  }

  const scanLineY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [4, FRAME_HEIGHT - LINE_HEIGHT - 4],
  });

  return (
    <View style={styles.container}>
      {/* Top Mission Header */}
      <View style={styles.topBar}>
        <View
          style={[
            styles.missionBadge,
            { backgroundColor: `${BARCODE_ACCENT}24`, borderColor: `${BARCODE_ACCENT}55` },
          ]}
        >
          <Ionicons name="barcode" size={13} color={BARCODE_ACCENT} />
          <Text style={[styles.missionBadgeText, { color: BARCODE_ACCENT }]}>
            BARCODE MISSION
          </Text>
        </View>
        <View style={[styles.countPill, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.countPillText, { color: savedBarcodes.length > 0 ? BARCODE_ACCENT : theme.textMuted }]}>
            {savedBarcodes.length > 0 ? `${savedBarcodes.length} saved` : 'Tap below to register'}
          </Text>
        </View>
      </View>

      {/* Scanner View */}
      <View style={[styles.scannerContainer, { borderColor: `${BARCODE_ACCENT}4A` }]}>
        {Platform.OS !== 'web' ? (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torchOn}
              barcodeScannerSettings={{
                barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'code93'],
              }}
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
                  backgroundColor: torchOn ? BARCODE_ACCENT : 'rgba(9,11,16,0.68)',
                  borderColor: torchOn ? '#FFFFFF' : 'rgba(255,255,255,0.22)',
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Ionicons name={torchOn ? 'flashlight' : 'flashlight-outline'} size={18} color="#FFFFFF" />
            </Pressable>

            <View pointerEvents="none" style={styles.scannerOverlay}>
              <View style={[styles.scanFrame, { borderColor: BARCODE_ACCENT }]}>
                <Animated.View
                  style={[
                    styles.scanLineInner,
                    {
                      backgroundColor: BARCODE_ACCENT,
                      shadowColor: BARCODE_ACCENT,
                      transform: [{ translateY: scanLineY }],
                    },
                  ]}
                />
              </View>
              <View style={styles.hintPill}>
                <Text style={styles.scanHint}>Align barcode inside frame</Text>
              </View>
              <Text style={styles.scanSubHint}>EAN-13 · UPC · Code128</Text>
            </View>
          </>
        ) : (
          <View style={[styles.webScannerPlaceholder, { backgroundColor: theme.card }]}>
            <View style={[styles.webIconWrap, { backgroundColor: `${BARCODE_ACCENT}20`, borderColor: `${BARCODE_ACCENT}48` }]}>
              <Ionicons name="barcode" size={44} color={BARCODE_ACCENT} />
            </View>
            <Text style={[styles.webScannerText, { color: theme.textSecondary }]}>
              Barcode scanner runs on a physical device
            </Text>
            <Pressable
              onPress={() => {
                onTick?.();
                setScanned(true);
                setScannedData('1234567890123');
                triggerComplete();
              }}
              style={({ pressed }) => [
                styles.webTestBtnWrap,
                { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              <LinearGradient
                colors={['#EC4899', '#F43F5E']}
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
              { borderColor: isMatch ? theme.success : theme.danger },
            ]}
          >
            <Ionicons
              name={isMatch ? 'checkmark-circle' : 'close-circle'}
              size={22}
              color={isMatch ? theme.success : theme.danger}
            />
            <Text style={styles.resultText} numberOfLines={1}>
              {isMatch ? 'Valid Barcode · Dismissing...' : 'Unknown Barcode'}
            </Text>
          </View>
        )}
      </View>

      {/* Bottom Action */}
      <Pressable
        onPress={() => setShowBarcodeModal(true)}
        style={({ pressed }) => [
          styles.actionBtn,
          {
            backgroundColor: theme.card,
            borderColor: `${BARCODE_ACCENT}4A`,
            opacity: pressed ? 0.78 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
      >
        <Ionicons name="barcode-outline" size={18} color={BARCODE_ACCENT} />
        <Text style={[styles.actionBtnText, { color: theme.text }]}>
          {savedBarcodes.length > 0
            ? `Manage Barcodes (${savedBarcodes.length})`
            : 'Register Product Barcode'}
        </Text>
      </Pressable>

      {/* Barcode Management Modal */}
      <Modal
        visible={showBarcodeModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowBarcodeModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowBarcodeModal(false)}>
            <Pressable
              onPress={() => {}}
              style={[
                styles.modalSheet,
                { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
              ]}
            >
              <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Product Barcodes</Text>
                <Pressable
                  onPress={() => setShowBarcodeModal(false)}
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
                {/* Add Product */}
                <View style={styles.modalSection}>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>ADD PRODUCT</Text>
                  <TextInput
                    value={customLabel}
                    onChangeText={setCustomLabel}
                    placeholder="Product name (e.g. Toothpaste)"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.barcodeInput,
                      {
                        backgroundColor: theme.card,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                  <TextInput
                    value={customBarcode}
                    onChangeText={setCustomBarcode}
                    placeholder="Barcode number (EAN, UPC, etc.)"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="numeric"
                    returnKeyType="done"
                    onSubmitEditing={handleSaveCustomBarcode}
                    style={[
                      styles.barcodeInput,
                      {
                        backgroundColor: theme.card,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={handleSaveCustomBarcode}
                    disabled={!customBarcode.trim()}
                    style={({ pressed }) => [
                      styles.saveBtn,
                      {
                        backgroundColor: theme.accent,
                        opacity: !customBarcode.trim() ? 0.45 : pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text style={styles.saveBtnText}>Save Barcode</Text>
                  </Pressable>
                </View>

                {/* Saved Barcodes */}
                {savedBarcodes.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                      REGISTERED ({savedBarcodes.length})
                    </Text>
                    <View
                      style={[
                        styles.savedListCard,
                        { backgroundColor: theme.card, borderColor: theme.cardBorder },
                      ]}
                    >
                      {savedBarcodes.map((code, idx) => (
                        <View
                          key={code.id}
                          style={[
                            styles.savedRow,
                            idx < savedBarcodes.length - 1 && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: theme.cardBorder,
                            },
                          ]}
                        >
                          <View style={styles.savedInfo}>
                            <Text style={[styles.savedLabel, { color: theme.text }]}>
                              {code.label}
                            </Text>
                            <Text style={[styles.savedData, { color: theme.textMuted }]}>
                              {code.data}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => handleDeleteBarcode(code)}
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

                {/* How to Use */}
                <View style={styles.modalSection}>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>HOW TO USE</Text>
                  <View style={{ gap: 4 }}>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      1. Pick a product you use every morning (toothpaste, face wash, vitamins).
                    </Text>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      2. Enter its barcode number above and keep it in your bathroom or kitchen.
                    </Text>
                    <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                      3. When your alarm rings, scan that product to dismiss.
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
    gap: 12,
  },
  scanFrame: {
    width: 268,
    height: FRAME_HEIGHT,
    borderWidth: 2,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.16)',
  },
  scanLineInner: {
    width: '100%',
    height: LINE_HEIGHT,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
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
  scanSubHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.68)',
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
  barcodeInput: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  saveBtn: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 2,
  },
  saveBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  savedListCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 10,
  },
  savedInfo: {
    flex: 1,
  },
  savedLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  savedData: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  deleteIconBtn: {
    padding: 6,
  },
});