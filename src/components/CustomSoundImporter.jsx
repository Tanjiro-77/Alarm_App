import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, Alert, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { audioEngine } from '../services/audioEngine';

export default function CustomSoundImporter({ 
  onSoundImported, 
  theme,
  haptic 
}) {
  const [showModal, setShowModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [customSounds, setCustomSounds] = useState([]);
  const [previewingId, setPreviewingId] = useState(null);

  // Load custom sounds from storage
  const loadCustomSounds = useCallback(async () => {
    try {
      const { getItem } = require('../services/storage');
      const raw = await getItem('@bydrop_custom_sounds_v1');
      if (raw) {
        setCustomSounds(JSON.parse(raw));
      }
    } catch {
      // Ignore
    }
  }, []);

  React.useEffect(() => {
    loadCustomSounds();
  }, [loadCustomSounds]);

  const handleImport = async () => {
    try {
      setImporting(true);
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) {
        setImporting(false);
        return;
      }

      const asset = result.assets[0];
      const name = asset.name.replace(/\.[^/.]+$/, ''); // Remove extension
      
      // Generate a unique ID
      const soundId = `custom_${Date.now()}`;
      
      // For Expo managed workflow, we'll use the file URI directly
      // In a production app, you'd copy to a permanent location
      const newSound = {
        id: soundId,
        name: name.length > 30 ? name.substring(0, 30) + '...' : name,
        originalName: asset.name,
        uri: asset.uri,
        mimeType: asset.mimeType,
        size: asset.size,
        custom: true,
        createdAt: Date.now(),
      };

      // Save to storage
      const { setItem } = require('../services/storage');
      const updated = [newSound, ...customSounds];
      await setItem('@bydrop_custom_sounds_v1', JSON.stringify(updated));
      
      setCustomSounds(updated);
      setImporting(false);
      haptic('success');
      Alert.alert('Sound Imported', `"${newSound.name}" has been added to your custom sounds.`);
      
      if (onSoundImported) {
        onSoundImported(newSound);
      }
    } catch (error) {
      console.error('Import failed:', error);
      setImporting(false);
      Alert.alert('Import Failed', 'Could not import the audio file. Please try again.');
    }
  };

  const handleDelete = async (soundId) => {
    Alert.alert(
      'Delete Custom Sound',
      'Are you sure you want to delete this custom sound?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            const updated = customSounds.filter((s) => s.id !== soundId);
            const { setItem } = require('../services/storage');
            await setItem('@bydrop_custom_sounds_v1', JSON.stringify(updated));
            setCustomSounds(updated);
            haptic('warning');
          }
        },
      ]
    );
  };

  const handlePreview = async (sound) => {
    if (previewingId === sound.id) {
      await audioEngine.stopAlarmSound();
      setPreviewingId(null);
      return;
    }
    setPreviewingId(sound.id);
    try {
      // For custom sounds, we need to use the URI directly
      await audioEngine.startAlarmSound({
        soundId: sound.id,
        volume: 0.7,
        crescendo: false,
        vibrate: false,
        loop: false,
        customUri: sound.uri,
      });
      setTimeout(() => {
        audioEngine.stopAlarmSound();
        setPreviewingId(null);
      }, 5000);
    } catch (e) {
      setPreviewingId(null);
    }
  };

  if (!showModal) {
    return (
      <Pressable
        onPress={() => { haptic('light'); setShowModal(true); }}
        style={[
          styles.triggerBtn,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <Ionicons name="folder-open-outline" size={20} color={theme.secondary} />
        <Text style={[styles.triggerBtnText, { color: theme.text }]}>Import Custom Sound</Text>
      </Pressable>
    );
  }

  return (
    <Modal visible={showModal} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
      <Pressable style={styles.backdrop} onPress={() => setShowModal(false)}>
        <Pressable onPress={() => {}} style={[
          styles.modalSheet,
          { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
        ]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Custom Sounds</Text>
            <Pressable onPress={() => setShowModal(false)}>
              <Ionicons name="close" size={22} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Import Button */}
            <Pressable
              onPress={handleImport}
              disabled={importing}
              style={[
                styles.importBtn,
                { backgroundColor: theme.accent, opacity: importing ? 0.7 : 1 },
              ]}
            >
              {importing ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.importBtnText}>Importing...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.importBtnText}>Import Audio File</Text>
                </>
              )}
            </Pressable>

            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Supported Formats</Text>
            <Text style={[styles.formatText, { color: theme.textMuted }]}>MP3, WAV, M4A, AAC, OGG, FLAC (max 50MB)</Text>

            {/* Custom Sounds List */}
            {customSounds.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Your Sounds ({customSounds.length})</Text>
                {customSounds.map((sound) => (
                  <View key={sound.id} style={styles.soundRow}>
                    <View style={[
                      styles.soundIcon,
                      { backgroundColor: theme.cardElevated },
                    ]}>
                      <Ionicons name="music-outline" size={20} color={theme.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.soundName, { color: theme.text }]}>{sound.name}</Text>
                      <Text style={[styles.soundMeta, { color: theme.textMuted }]}>
                        {sound.originalName} • {formatFileSize(sound.size)}
                      </Text>
                    </View>
                    <View style={styles.soundActions}>
                      <Pressable
                        onPress={() => handlePreview(sound)}
                        style={[
                          styles.actionBtn,
                          { backgroundColor: previewingId === sound.id ? theme.accent : theme.cardElevated },
                        ]}
                      >
                        <Ionicons 
                          name={previewingId === sound.id ? 'stop' : 'play'} 
                          size={18} 
                          color={previewingId === sound.id ? '#FFFFFF' : theme.text} 
                        />
                      </Pressable>
                      <Pressable
                        onPress={() => handleDelete(sound.id)}
                        style={styles.actionBtn}
                      >
                        <Ionicons name="trash-outline" size={18} color={theme.danger} />
                      </Pressable>
                    </View>
                  </View>
                ))}
              </>
            )}

            {customSounds.length === 0 && !importing && (
              <View style={styles.emptyState}>
                <Ionicons name="musical-notes-outline" size={48} color={theme.textMuted} />
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No custom sounds yet</Text>
                <Text style={[styles.emptySub, { color: theme.textMuted }]}>Import your own audio files for alarms</Text>
              </View>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const styles = StyleSheet.create({
  triggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  triggerBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  modalContent: {
    padding: 20,
    gap: 16,
  },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 14,
  },
  importBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    letterSpacing: 0.5,
    marginTop: 8,
  },
  formatText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 18,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    marginBottom: 8,
  },
  soundIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  soundMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  soundActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    gap: 12,
  },
  emptyText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  emptySub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
});