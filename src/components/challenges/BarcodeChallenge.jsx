import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, Alert, Platform, Animated, Easing } from 'react-native';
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

export default function BarcodeChallenge({ 
  onComplete, 
  theme,
  onTick 
}) {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [savedBarcodes, setSavedBarcodes] = useState([]);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [customBarcode, setCustomBarcode] = useState('');
  const scannerRef = useRef(null);
  const pulseAnimRef = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    requestPermission();
    loadSavedBarcodes();
    
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimRef, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulseAnimRef, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ])
    ).start();
    
    return () => pulseAnimRef.stopAnimation();
  }, []);

  const requestPermission = async () => {
    if (Platform.OS === 'web') {
      setHasPermission(true);
      return;
    }
    try {
      const { status } = await BarCodeScanner?.requestPermissionsAsync?.();
      setHasPermission(status === 'granted');
    } catch {
      setHasPermission(false);
    }
  };

  const loadSavedBarcodes = async () => {
    try {
      const storage = require('../../services/storage');
      const raw = await storage('@bydrop_barcodes_v1');
      if (raw) {
        setSavedBarcodes(JSON.parse(raw));
      }
    } catch {
      // Ignore
    }
  };

  const saveBarcode = async (data, label) => {
    try {
      const storage = require('../../services/storage');
      const newCode = { id: Date.now().toString(), data, label, createdAt: Date.now() };
      const updated = [newCode, ...savedBarcodes].slice(0, 10);
      setSavedBarcodes(updated);
      await storage.setItem('@bydrop_barcodes_v1', JSON.stringify(updated));
      setShowBarcodeModal(false);
      setCustomBarcode('');
      Alert.alert('Barcode Saved', `"${label}" will be required to dismiss alarms.`);
    } catch (e) {
      Alert.alert('Error', 'Failed to save barcode');
    }
  };

  const handleBarCodeScanned = ({ data, type }) => {
    if (scanned) return;
    onTick?.();
    setScanned(true);
    setScannedData(data);
    
    // Verify against saved barcodes
    const isValid = savedBarcodes.some((code) => code.data === data);
    
    if (isValid) {
      audioEngine.triggerHaptic('success');
      setTimeout(() => onComplete?.(), 500);
    } else {
      audioEngine.triggerHaptic('error');
      Alert.alert(
        'Barcode Not Recognized',
        'This barcode is not registered for any alarm. Please scan the correct product.',
        [{ text: 'Try Again', onPress: () => setScanned(false) }]
      );
    }
  };

  const handleSaveCustomBarcode = () => {
    if (!customBarcode.trim()) return;
    const label = `Product ${savedBarcodes.length + 1}`;
    saveBarcode(customBarcode.trim(), label);
  };

  if (hasPermission === false) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={styles.permissionCard}>
          <Ionicons name="barcode-outline" size={48} color={theme.textMuted} />
          <Text style={[styles.permissionTitle, { color: theme.text }]}>Camera Permission Required</Text>
          <Text style={[styles.permissionText, { color: theme.textSecondary }]}>
            Please enable camera access in settings to scan barcodes.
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
            barCodeTypes={[
              BarCodeScanner.Constants?.BarCodeType?.ean13,
              BarCodeScanner.Constants?.BarCodeType?.ean8,
              BarCodeScanner.Constants?.BarCodeType?.upc_a,
              BarCodeScanner.Constants?.BarCodeType?.upc_e,
              BarCodeScanner.Constants?.BarCodeType?.code128,
              BarCodeScanner.Constants?.BarCodeType?.code39,
              BarCodeScanner.Constants?.BarCodeType?.code93,
            ].filter(Boolean)}
            style={StyleSheet.absoluteFill}
          />
        )}
        {Platform.OS === 'web' && (
          <View style={styles.webScannerPlaceholder}>
            <Ionicons name="barcode-outline" size={64} color={theme.textMuted} />
            <Text style={[styles.webScannerText, { color: theme.textSecondary }]}>
              Barcode Scanner not available on web
            </Text>
            <Pressable
              onPress={() => {
                onTick?.();
                setScanned(true);
                const testData = '1234567890123';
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
          <View style={styles.scanLine}>
            <Animated.View
              style={[
                styles.scanLineInner,
                { transform: [{ translateY: pulseAnimRef.interpolate({ 
                  inputRange: [0, 1], 
                  outputRange: [-100, 100] 
                })}] },
              ]}
            />
          </View>
          <Text style={[styles.scanHint, { color: theme.text }]}>Align barcode within frame</Text>
          <Text style={[styles.scanSubHint, { color: theme.textMuted }]}>EAN-13, UPC, Code128, etc.</Text>
        </View>

        {/* Scanned Result */}
        {scanned && scannedData && (
          <View style={styles.resultBanner}>
            <Ionicons 
              name={savedBarcodes.some(c => c.data === scannedData) ? 'checkmark-circle' : 'close-circle'} 
              size={24} 
              color={savedBarcodes.some(c => c.data === scannedData) ? theme.success : theme.danger} 
            />
            <Text style={[styles.resultText, { color: theme.text }]}>
              {savedBarcodes.some(c => c.data === scannedData) ? 'Valid Barcode - Dismissing...' : 'Unknown Barcode'}
            </Text>
          </View>
        )}
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        <Pressable
          onPress={() => setShowBarcodeModal(true)}
          style={[
            styles.actionBtn,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Ionicons name="add-circle-outline" size={20} color={theme.accent} />
          <Text style={[styles.actionBtnText, { color: theme.text }]}>Register Barcode</Text>
        </Pressable>

        {savedBarcodes.length > 0 && (
          <Pressable
            onPress={() => setShowBarcodeModal(true)}
            style={[
              styles.actionBtn,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <Ionicons name="list-outline" size={20} color={theme.secondary} />
            <Text style={[styles.actionBtnText, { color: theme.text }]}>Manage Products ({savedBarcodes.length})</Text>
          </Pressable>
        )}
      </View>

      {/* Barcode Management Modal */}
      <Modal visible={showBarcodeModal} animationType="slide" transparent onRequestClose={() => setShowBarcodeModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowBarcodeModal(false)}>
          <Pressable onPress={() => {}} style={[
            styles.modalSheet,
            { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
          ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Product Barcode Manager</Text>
              <Pressable onPress={() => setShowBarcodeModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </Pressable>
            </View>

            {/* Create New Barcode */}
            <View style={styles.modalSection}>
              <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>Add Product</Text>
              <Text style={[styles.modalText, { color: theme.textMuted }]}>
                Scan or enter the barcode from your toothpaste, shampoo, vitamin bottle, etc.
              </Text>
              <TextInput
                value={customBarcode}
                onChangeText={setCustomBarcode}
                placeholder="Enter barcode (EAN, UPC, etc.)..."
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                style={[
                  styles.barcodeInput,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
              />
              <Pressable
                onPress={handleSaveCustomBarcode}
                disabled={!customBarcode.trim()}
                style={[
                  styles.saveBtn,
                  { backgroundColor: customBarcode.trim() ? theme.accent : theme.cardElevated },
                ]}
              >
                <Text style={styles.saveBtnText}>Save Barcode</Text>
              </Pressable>
            </View>

            {/* Saved Barcodes */}
            {savedBarcodes.length > 0 && (
              <View style={styles.modalSection}>
                <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>Registered Products</Text>
                {savedBarcodes.map((code) => (
                  <View key={code.id} style={styles.savedRow}>
                    <View style={styles.savedInfo}>
                      <Text style={[styles.savedLabel, { color: theme.text }]}>{code.label}</Text>
                      <Text style={[styles.savedData, { color: theme.textMuted }]}>{code.data}</Text>
                    </View>
                    <Pressable
                      onPress={() => setCustomBarcode(code.data)}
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
                  1. Choose a product you use every morning (toothpaste, face wash, vitamins)
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  2. Scan its barcode or enter the number manually
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  3. Keep that product where you start your day (bathroom, kitchen)
                </Text>
                <Text style={[styles.instructionItem, { color: theme.text }]}>
                  4. When alarm rings, scan that product's barcode to dismiss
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
    gap: 12,
  },
  scanLine: {
    width: 280,
    height: 140,
    borderWidth: 2,
    borderColor: '#FF3B5C',
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  scanLineInner: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: '#FF3B5C',
    top: 0,
  },
  scanHint: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
  },
  scanSubHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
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
  modalText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
  barcodeInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  saveBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginBottom: 8,
  },
  savedInfo: { flex: 1 },
  savedLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  savedData: {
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