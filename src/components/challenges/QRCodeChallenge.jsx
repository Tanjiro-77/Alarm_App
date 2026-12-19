import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { audioEngine } from '../../services/audioEngine';

// Lazy load native modules to avoid crashes in Expo Go
let BarCodeScanner = null;
let Camera = null;
try {
  BarCodeScanner = require('expo-barcode-scanner');
} catch {
  BarCodeScanner = null;
}
try {
  Camera = require('expo-camera').Camera;
} catch {
  Camera = null;
}

export default function QRCodeChallenge({ 
  onComplete, 
  theme,
  onTick 
}) {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [customQrData, setCustomQrData] = useState('');
  const [savedQrCodes, setSavedQrCodes] = useState([]);
  const scannerRef = useRef(null);
  
  // Load saved QR codes from storage
  useEffect(() => {
    loadSavedQrCodes();
    requestPermission();
  }, []);

  const requestPermission = async () => {
    if (Platform.OS === 'web') {
      setHasPermission(true);
      return;
    }
    try {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setHasPermission(status === 'granted');
    } catch {
      setHasPermission(false);
    }
  };

  const loadSavedQrCodes = async () => {
    try {
      const storage = require('../../services/storage');
      const raw = await storage('@bydrop_qr_codes_v1');
      if (raw) {
        setSavedQrCodes(JSON.parse(raw));
      }
    } catch {
      // Ignore
    }
  };

  const saveQrCode = async (data, label) => {
    try {
      const storage = require('../../services/storage');
      const newCode = { id: Date.now().toString(), data, label, createdAt: Date.now() };
      const updated = [newCode, ...savedQrCodes].slice(0, 10);
      setSavedQrCodes(updated);
      await storage.setItem('@bydrop_qr_codes_v1', JSON.stringify(updated));
      setShowQrModal(false);
      setCustomQrData('');
      Alert.alert('QR Code Saved', `"${label}" will be required to dismiss alarms.`);
    } catch (e) {
      Alert.alert('Error', 'Failed to save QR code');
    }
  };

  const handleBarCodeScanned = ({ data, type }) => {
    if (scanned) return;
    onTick?.();
    setScanned(true);
    setScannedData(data);
    
    // Verify against saved QR codes
    const isValid = savedQrCodes.some((code) => code.data === data);
    
    if (isValid) {
      audioEngine.triggerHaptic('success');
      setTimeout(() => onComplete?.(), 500);
    } else {
      audioEngine.triggerHaptic('error');
      Alert.alert(
        'QR Code Not Recognized',
        'This QR code is not registered for any alarm. Please scan the correct code.',
        [{ text: 'Try Again', onPress: () => setScanned(false) }]
      );
    }
  };

  const generateQrCode = () => {
    // Generate a unique QR code data string
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `BYDROP_ALARM_${timestamp}_${random}`;
  };

  const handleSaveCustomQr = () => {
    if (!customQrData.trim()) return;
    const label = `Custom QR ${savedQrCodes.length + 1}`;
    saveQrCode(customQrData.trim(), label);
  };

  if (hasPermission === false) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={styles.permissionCard}>
          <Ionicons name="camera-outline" size={48} color={theme.textMuted} />
          <Text style={[styles.permissionTitle, { color: theme.text }]}>Camera Permission Required</Text>
          <Text style={[styles.permissionText, { color: theme.textSecondary }]}>
            Please enable camera access in settings to scan QR codes.
          </Text>
          <Pressable
            onPress={requestPermission}
            style={[styles.permissionBtn, { backgroundColor: theme.accent }]}
          >
            <Text style={styles.permissionBtnText}>Retry Permission</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (hasPermission === null) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <Ionicons name="hourglass" size={48} color={theme.accent} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Scanner View */}
      <View style={styles.scannerContainer}>
        {Platform.OS !== 'web' && Camera && BarCodeScanner && (
          <BarCodeScanner
            ref={scannerRef}
            onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
            barCodeTypes={[BarCodeScanner.Constants?.BarCodeType?.qr]}
            style={StyleSheet.absoluteFill}
          />
        )}
        {Platform.OS === 'web' && (
          <View style={styles.webScannerPlaceholder}>
            <Ionicons name="qr-code-outline" size={64} color={theme.textMuted} />
            <Text style={[styles.webScannerText, { color: theme.textSecondary }]}>
              QR Scanner not available on web
            </Text>
            <Pressable
              onPress={() => {
                onTick?.();
                setScanned(true);
                const testData = 'BYDROP_ALARM_TEST_123';
                setScannedData(testData);
                setTimeout(() => onComplete?.(), 500);
              }}
              style={[styles.webTestBtn, { backgroundColor: theme.accent }]}
            >
              <Text style={styles.webTestBtnText}>Simulate Scan (Test)</Text>
            </Pressable>
          </View>
        )}

        {/* Scanner Overlay */}
        <View style={styles.scannerOverlay}>
          <View style={styles.scanFrame}>
            <View style={styles.corner} />
            <View style={[styles.corner, { transform: [{ rotate: '90deg' }] }]} />
            <View style={[styles.corner, { transform: [{ rotate: '180deg' }] }]} />
            <View style={[styles.corner, { transform: [{ rotate: '270deg' }] }]} />
          </View>
          <Text style={[styles.scanHint, { color: theme.text }]}>Align QR code within frame</Text>
        </View>

        {/* Scanned Result */}
        {scanned && scannedData && (
          <View style={styles.resultBanner}>
            <Ionicons 
              name={savedQrCodes.some(c => c.data === scannedData) ? 'checkmark-circle' : 'close-circle'} 
              size={24} 
              color={savedQrCodes.some(c => c.data === scannedData) ? theme.success : theme.danger} 
            />
            <Text style={[styles.resultText, { color: theme.text }]}>
              {savedQrCodes.some(c => c.data === scannedData) ? 'Valid QR Code - Dismissing...' : 'Unknown QR Code'}
            </Text>
          </View>
        )}
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        <Pressable
          onPress={() => setShowQrModal(true)}
          style={[
            styles.actionBtn,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Ionicons name="add-circle-outline" size={20} color={theme.accent} />
          <Text style={[styles.actionBtnText, { color: theme.text }]}>Register QR Code</Text>
        </Pressable>

        {savedQrCodes.length > 0 && (
          <Pressable
            onPress={() => setShowQrModal(true)}
            style={[
              styles.actionBtn,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <Ionicons name="list-outline" size={20} color={theme.secondary} />
            <Text style={[styles.actionBtnText, { color: theme.text }]}>Manage Codes ({savedQrCodes.length})</Text>
          </Pressable>
        )}
      </View>

      {/* QR Code Management Modal */}
      <Modal visible={showQrModal} animationType="slide" transparent onRequestClose={() => setShowQrModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowQrModal(false)}>
          <Pressable onPress={() => {}} style={[
            styles.modalSheet,
            { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
          ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>QR Code Manager</Text>
              <Pressable onPress={() => setShowQrModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </Pressable>
            </View>

            {/* Create New QR Code */}
            <View style={styles.modalSection}>
              <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>Create New Code</Text>
              <View style={styles.qrInputRow}>
                <Pressable
                  onPress={() => {
                    const newCode = generateQrCode();
                    setCustomQrData(newCode);
                  }}
                  style={[styles.generateBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                >
                  <Ionicons name="sparkles" size={16} color={theme.accent} />
                  <Text style={[styles.generateBtnText, { color: theme.accent }]}>Auto-Generate</Text>
                </Pressable>
              </View>
              <TextInput
                value={customQrData}
                onChangeText={setCustomQrData}
                placeholder="Or enter custom code..."
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.qrInput,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
              <Pressable
                onPress={handleSaveCustomQr}
                disabled={!customQrData.trim()}
                style={[
                  styles.saveQrBtn,
                  { backgroundColor: customQrData.trim() ? theme.accent : theme.cardElevated },
                ]}
              >
                <Text style={styles.saveQrBtnText}>Save QR Code</Text>
              </Pressable>
            </View>

            {/* Saved QR Codes */}
            {savedQrCodes.length > 0 && (
              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>Saved Codes</Text>
                {savedQrCodes.map((code) => (
                  <View key={code.id} style={styles.savedQrRow}>
                    <View style={styles.savedQrInfo}>
                      <Text style={[styles.savedQrLabel, { color: theme.text }]}>{code.label}</Text>
                      <Text style={[styles.savedQrData, { color: theme.textMuted }]}>{code.data}</Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setCustomQrData(code.data);
                      }}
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
                  1. Generate or enter a unique code above
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  2. Save it and print/write it down
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  3. Place it where you wake up (bathroom mirror, coffee maker, etc.)
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  4. When alarm rings, scan this code to dismiss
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
  permissionCard: {
    backgroundColor: '#151924',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 16,
  },
  permissionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    textAlign: 'center',
  },
  permissionText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  permissionBtn: {
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
  },
  permissionBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  scannerContainer: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000',
    marginBottom: 16,
  },
  webScannerPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    backgroundColor: '#151924',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
  },
  webScannerText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    textAlign: 'center',
  },
  webTestBtn: {
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
  },
  webTestBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  scannerOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  scanFrame: {
    width: 200,
    height: 200,
    borderWidth: 2,
    borderColor: '#FF3B5C',
    borderRadius: 16,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    top: -2,
    left: -2,
    width: 30,
    height: 30,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#FF3B5C',
    borderRadius: 8,
  },
  scanHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  resultBanner: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 14,
    backgroundColor: 'rgba(9, 11, 16, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  resultText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    flex: 1,
  },
  bottomActions: {
    gap: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  actionBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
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
  qrInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  generateBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  qrInput: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  saveQrBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveQrBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  savedQrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginBottom: 8,
  },
  savedQrInfo: { flex: 1 },
  savedQrLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  savedQrData: {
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