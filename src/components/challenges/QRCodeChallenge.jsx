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
const SCAN_SIZE = 204;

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

  const isDark = theme?.isDark !== false;
  const cardBg = theme?.card || (isDark ? '#141417' : '#FFFFFF');
  const bgSecondary = theme?.bgSecondary || (isDark ? '#000000' : '#F2F2F7');
  const sunkenBg = theme?.surfaceSunken || (isDark ? '#0C0C0E' : '#EAE5DC');
  const borderCol = theme?.cardBorder || (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60, 60, 67, 0.10)');
  const textCol = theme?.text || (isDark ? '#F4F4F5' : '#000000');
  const textSecondary = theme?.textSecondary || (isDark ? '#A1A1AA' : '#52525B');
  const textMuted = theme?.textMuted || '#71717A';
  const textOnAccent = theme?.textOnAccent || '#FFFFFF';
  const accent = theme?.accent || '#10B981';
  const accentGradEnd = theme?.accentGradEnd || accent;
  const accentSoft = theme?.accentSoft || `${accent}1A`;
  const success = theme?.success || '#10B981';
  const danger = theme?.danger || '#EF4444';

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
    outputRange: [10, SCAN_SIZE - 12],
  });

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <View style={[styles.permissionCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <LinearGradient
            colors={[accent, accentGradEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topRail}
          />
          <View style={styles.permissionBody}>
            <View style={styles.eyebrowGroup}>
              <View style={[styles.ledDot, { backgroundColor: danger }]} />
              <Text style={[styles.eyebrowText, { color: textMuted }]}>
                OPTICAL · ACCESS REQUIRED
              </Text>
            </View>
            <View style={[styles.iconBadge, { backgroundColor: sunkenBg, borderColor: borderCol }]}>
              <Ionicons name="camera" size={26} color={accent} />
            </View>
            <Text style={[styles.permissionTitle, { color: textCol }]}>
              Camera Permission Needed
            </Text>
            <Text style={[styles.permissionText, { color: textSecondary }]}>
              Allow camera access to scan your wake-up QR code and dismiss alarms.
            </Text>
            <Pressable
              onPress={requestPermission}
              style={({ pressed }) => [
                styles.permissionBtnWrap,
                { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
              ]}
            >
              <LinearGradient
                colors={[accent, accentGradEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.permissionBtnGrad}
              >
                <Text style={[styles.permissionBtnText, { color: textOnAccent }]}>
                  Grant Camera Access
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  if (hasPermission === null) {
    return (
      <View style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Optical HUD Strip */}
      <View style={[styles.topBar, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <View style={styles.eyebrowGroup}>
          <View style={[styles.ledDot, { backgroundColor: scanned && isMatch ? success : accent }]} />
          <Text style={[styles.eyebrowText, { color: textMuted }]}>
            OPTICAL · QR MISSION
          </Text>
        </View>
        <View
          style={[
            styles.countPill,
            {
              backgroundColor: savedQrCodes.length > 0 ? accentSoft : sunkenBg,
              borderColor: savedQrCodes.length > 0 ? `${accent}55` : borderCol,
            },
          ]}
        >
          <Text
            style={[
              styles.countPillText,
              { color: savedQrCodes.length > 0 ? accent : textMuted },
            ]}
          >
            {savedQrCodes.length > 0 ? `${savedQrCodes.length} SAVED` : 'SETUP'}
          </Text>
        </View>
      </View>

      {/* Tactical Scanner Viewfinder */}
      <View style={[styles.scannerContainer, { borderColor: borderCol }]}>
        {Platform.OS !== 'web' ? (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torchOn}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            />

            {/* Top HUD Bar over Camera */}
            <View style={styles.hudTopRow}>
              <View style={styles.hudTag}>
                <View style={[styles.ledDotSmall, { backgroundColor: accent }]} />
                <Text style={styles.hudTagText}>ALIGN CODE IN FRAME</Text>
              </View>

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
                    backgroundColor: torchOn ? accent : 'rgba(12,12,14,0.82)',
                    borderColor: torchOn ? textOnAccent : 'rgba(255,255,255,0.22)',
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={torchOn ? 'flashlight' : 'flashlight-outline'}
                  size={17}
                  color={torchOn ? textOnAccent : '#FFFFFF'}
                />
              </Pressable>
            </View>

            {/* 4 L-Shaped Corner Reticles + Laser Scan Hairline */}
            <View pointerEvents="none" style={styles.scannerOverlay}>
              <View style={styles.scanFrame}>
                <View style={[styles.corner, styles.cornerTL, { borderColor: accent }]} />
                <View style={[styles.corner, styles.cornerTR, { borderColor: accent }]} />
                <View style={[styles.corner, styles.cornerBL, { borderColor: accent }]} />
                <View style={[styles.corner, styles.cornerBR, { borderColor: accent }]} />
                <View style={styles.crosshairH} />
                <View style={styles.crosshairV} />
                <Animated.View
                  style={[
                    styles.laserLine,
                    {
                      backgroundColor: scanned && isMatch ? success : accent,
                      transform: [{ translateY: scanLineY }],
                    },
                  ]}
                />
              </View>
            </View>

            {/* Matte Bottom Status Drawer */}
            <View style={styles.statusDrawer}>
              {scanned && scannedData ? (
                <View style={styles.drawerRow}>
                  <Ionicons
                    name={isMatch ? 'checkmark-circle' : 'close-circle'}
                    size={18}
                    color={isMatch ? success : danger}
                  />
                  <Text style={styles.resultText} numberOfLines={1}>
                    {isMatch ? 'Valid QR Code · Dismissing...' : 'Unknown QR Code'}
                  </Text>
                </View>
              ) : (
                <View style={styles.drawerRow}>
                  <View style={styles.drawerInfo}>
                    <Text style={styles.drawerEyebrow}>TARGET</Text>
                    <Text style={styles.drawerValue} numberOfLines={1}>
                      {savedQrCodes.length > 0
                        ? savedQrCodes[0].label
                        : 'First scan registers code'}
                    </Text>
                  </View>
                  <View style={styles.formatBadge}>
                    <Text style={styles.formatBadgeText}>QR-2D</Text>
                  </View>
                </View>
              )}
            </View>
          </>
        ) : (
          <View style={[styles.webScannerPlaceholder, { backgroundColor: cardBg }]}>
            <LinearGradient
              colors={[accent, accentGradEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.topRailAbs}
            />
            <View style={[styles.webReticleBox, { backgroundColor: sunkenBg, borderColor: borderCol }]}>
              <View style={[styles.miniCorner, styles.cornerTL, { borderColor: accent }]} />
              <View style={[styles.miniCorner, styles.cornerTR, { borderColor: accent }]} />
              <View style={[styles.miniCorner, styles.cornerBL, { borderColor: accent }]} />
              <View style={[styles.miniCorner, styles.cornerBR, { borderColor: accent }]} />
              <Ionicons name="qr-code" size={42} color={accent} />
            </View>
            <Text style={[styles.webEyebrow, { color: textMuted }]}>ALIGN CODE IN FRAME</Text>
            <Text style={[styles.webScannerText, { color: textSecondary }]}>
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
                { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
              ]}
            >
              <LinearGradient
                colors={[accent, accentGradEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.webTestBtnGrad}
              >
                <Text style={[styles.webTestBtnText, { color: textOnAccent }]}>
                  SIMULATE SCAN
                </Text>
              </LinearGradient>
            </Pressable>

            {scanned && scannedData && (
              <View
                style={[
                  styles.webResultBanner,
                  {
                    backgroundColor: sunkenBg,
                    borderColor: isMatch ? success : danger,
                  },
                ]}
              >
                <Ionicons
                  name={isMatch ? 'checkmark-circle' : 'close-circle'}
                  size={18}
                  color={isMatch ? success : danger}
                />
                <Text style={[styles.webResultText, { color: textCol }]} numberOfLines={1}>
                  {isMatch ? 'Valid QR Code · Dismissing...' : 'Unknown QR Code'}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Bottom Hardware Action Key */}
      <Pressable
        onPress={() => setShowQrModal(true)}
        style={({ pressed }) => [
          styles.actionBtn,
          {
            backgroundColor: cardBg,
            borderColor: borderCol,
            opacity: pressed ? 0.8 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
      >
        <View style={[styles.actionIconBox, { backgroundColor: accentSoft, borderColor: `${accent}44` }]}>
          <Ionicons name="qr-code-outline" size={16} color={accent} />
        </View>
        <Text style={[styles.actionBtnText, { color: textCol }]}>
          {savedQrCodes.length > 0
            ? `Manage QR Codes (${savedQrCodes.length})`
            : 'Register Wake-Up QR Code'}
        </Text>
        <Ionicons name="chevron-forward" size={16} color={textMuted} />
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
                  <Text style={[styles.modalTitle, { color: textCol }]}>QR Code Manager</Text>
                </View>
                <Pressable
                  onPress={() => setShowQrModal(false)}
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
                {/* Create New QR Code */}
                <View style={styles.modalSection}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={[styles.sectionLabel, { color: textMuted }]}>
                      ADD QR CODE
                    </Text>
                    <Pressable
                      onPress={() => setCustomQrData(generateQrCode())}
                      hitSlop={8}
                      style={({ pressed }) => [
                        styles.generateBtn,
                        {
                          backgroundColor: accentSoft,
                          borderColor: `${accent}55`,
                          opacity: pressed ? 0.65 : 1,
                        },
                      ]}
                    >
                      <Ionicons name="sparkles" size={12} color={accent} />
                      <Text style={[styles.generateBtnText, { color: accent }]}>
                        AUTO-GENERATE
                      </Text>
                    </Pressable>
                  </View>

                  <TextInput
                    value={customQrLabel}
                    onChangeText={setCustomQrLabel}
                    placeholder="Location name (e.g. Bathroom Mirror)"
                    placeholderTextColor={textMuted}
                    style={[
                      styles.qrInput,
                      {
                        backgroundColor: sunkenBg,
                        color: textCol,
                        borderColor: borderCol,
                      },
                    ]}
                  />
                  <TextInput
                    value={customQrData}
                    onChangeText={setCustomQrData}
                    placeholder="QR code text or URL..."
                    placeholderTextColor={textMuted}
                    returnKeyType="done"
                    onSubmitEditing={handleSaveCustomQr}
                    style={[
                      styles.qrInput,
                      {
                        backgroundColor: sunkenBg,
                        color: textCol,
                        borderColor: borderCol,
                      },
                    ]}
                  />
                  {customQrData.trim() ? (
                    <View style={[styles.qrPreviewWrap, { borderColor: borderCol }]}>
                      <QRCode
                        value={customQrData.trim()}
                        size={150}
                        backgroundColor="#FFFFFF"
                        color="#000000"
                      />
                      <Text style={[styles.qrPreviewHint, { color: '#52525B' }]}>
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
                        backgroundColor: accent,
                        opacity: !customQrData.trim() ? 0.42 : pressed ? 0.88 : 1,
                        transform: [{ scale: pressed && customQrData.trim() ? 0.98 : 1 }],
                      },
                    ]}
                  >
                    <Text style={[styles.saveQrBtnText, { color: textOnAccent }]}>
                      SAVE QR CODE
                    </Text>
                  </Pressable>
                </View>

                {/* Saved QR Codes */}
                {savedQrCodes.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.sectionLabel, { color: textMuted }]}>
                      REGISTERED ({savedQrCodes.length})
                    </Text>
                    <View
                      style={[
                        styles.savedListCard,
                        { backgroundColor: cardBg, borderColor: borderCol },
                      ]}
                    >
                      {savedQrCodes.map((code, idx) => (
                        <View
                          key={code.id}
                          style={[
                            styles.savedQrRow,
                            idx < savedQrCodes.length - 1 && {
                              borderBottomWidth: 1,
                              borderBottomColor: borderCol,
                            },
                          ]}
                        >
                          <View style={styles.savedQrInfo}>
                            <Text style={[styles.savedQrLabel, { color: textCol }]}>
                              {code.label}
                            </Text>
                            <Text
                              style={[styles.savedQrData, { color: textMuted }]}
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
                    {savedQrCodes.length > 0 ? 'HOW TO USE' : 'HOW TO USE'}
                  </Text>
                  <View
                    style={[
                      styles.instructionsCard,
                      { backgroundColor: sunkenBg, borderColor: borderCol },
                    ]}
                  >
                    <Text style={[styles.modalText, { color: textSecondary }]}>
                      1. Generate or enter a unique code above and save it.
                    </Text>
                    <Text style={[styles.modalText, { color: textSecondary }]}>
                      2. Print the QR code and place it where you start your morning (bathroom mirror, coffee maker, desk).
                    </Text>
                    <Text style={[styles.modalText, { color: textSecondary }]}>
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
    gap: 10,
  },
  topRail: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  topRailAbs: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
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
  ledDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  eyebrowText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  countPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.8,
  },
  permissionCard: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  permissionBody: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  permissionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 19,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  permissionText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  permissionBtnWrap: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    marginTop: 6,
  },
  permissionBtnGrad: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14,
    letterSpacing: 0.4,
  },
  scannerContainer: {
    flex: 1,
    minHeight: 290,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000000',
  },
  hudTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    zIndex: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  hudTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(12,12,14,0.82)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  hudTagText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
    color: '#FFFFFF',
  },
  torchBtn: {
    width: 38,
    height: 38,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 38,
  },
  scanFrame: {
    width: SCAN_SIZE,
    height: SCAN_SIZE,
    position: 'relative',
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  laserLine: {
    position: 'absolute',
    left: 6,
    right: 6,
    height: 2,
  },
  crosshairH: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 14,
    height: 1,
    marginLeft: -7,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  crosshairV: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 1,
    height: 14,
    marginTop: -7,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
  },
  miniCorner: {
    position: 'absolute',
    width: 14,
    height: 14,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
    borderTopLeftRadius: 16,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
    borderTopRightRadius: 16,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
    borderBottomLeftRadius: 16,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
    borderBottomRightRadius: 16,
  },
  statusDrawer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(12,12,14,0.92)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  drawerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  drawerInfo: {
    flex: 1,
    gap: 1,
  },
  drawerEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.4,
    color: 'rgba(255,255,255,0.58)',
  },
  drawerValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#FFFFFF',
  },
  formatBadge: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  formatBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
    color: '#FFFFFF',
  },
  resultText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    color: '#FFFFFF',
    flex: 1,
  },
  webScannerPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
    position: 'relative',
  },
  webReticleBox: {
    width: 96,
    height: 96,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  webEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
    marginTop: 2,
  },
  webScannerText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
  webTestBtnWrap: {
    borderRadius: 24,
    overflow: 'hidden',
    marginTop: 2,
  },
  webTestBtnGrad: {
    paddingHorizontal: 26,
    paddingVertical: 13,
  },
  webTestBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    letterSpacing: 1.0,
  },
  webResultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 4,
  },
  webResultText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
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
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  generateBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.8,
  },
  qrInput: {
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  saveQrBtn: {
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 2,
  },
  saveQrBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: 1.0,
  },
  qrPreviewWrap: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    marginVertical: 4,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
  },
  qrPreviewHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 16,
  },
  savedListCard: {
    borderRadius: 24,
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
});
