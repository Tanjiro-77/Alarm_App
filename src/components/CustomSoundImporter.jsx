import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Modal,
  Alert,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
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
      <View style={[styles.triggerWrap, { borderTopColor: theme.cardBorder }]}>
        <Pressable
          onPress={() => { haptic('light'); setShowModal(true); }}
          style={({ pressed }) => [
            styles.triggerBtn,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
              opacity: pressed ? 0.65 : 1,
            },
          ]}
        >
          <Ionicons name="folder-open-outline" size={17} color={theme.accent} />
          <Text style={[styles.triggerBtnText, { color: theme.text }]}>
            Import Custom Sound
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Modal
      visible={showModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowModal(false)}
    >
      <Pressable style={styles.backdrop} onPress={() => setShowModal(false)}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.modalSheet,
            { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
          ]}
        >
          <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Custom Sounds</Text>
            <Pressable
              onPress={() => setShowModal(false)}
              hitSlop={10}
              style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
            >
              <Ionicons name="close" size={20} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Import Button */}
            <View style={styles.importBlock}>
              <Pressable
                onPress={handleImport}
                disabled={importing}
                style={({ pressed }) => [
                  styles.importBtn,
                  {
                    backgroundColor: theme.accent,
                    opacity: importing ? 0.65 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                {importing ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.importBtnText}>Importing...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.importBtnText}>Import Audio File</Text>
                  </>
                )}
              </Pressable>

              <Text style={[styles.formatText, { color: theme.textMuted }]}>
                MP3, WAV, M4A, AAC, OGG, FLAC • Max 50MB
              </Text>
            </View>

            {/* Custom Sounds List */}
            {customSounds.length > 0 && (
              <View style={styles.listSection}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  YOUR SOUNDS ({customSounds.length})
                </Text>
                {customSounds.map((sound, index) => {
                  const isPreviewing = previewingId === sound.id;
                  const isLast = index === customSounds.length - 1;
                  return (
                    <View
                      key={sound.id}
                      style={[
                        styles.soundRow,
                        {
                          borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                          borderBottomColor: theme.cardBorder,
                        },
                      ]}
                    >
                      <Ionicons
                        name="musical-note-outline"
                        size={17}
                        color={isPreviewing ? theme.accent : theme.textMuted}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.soundName, { color: theme.text }]}
                          numberOfLines={1}
                        >
                          {sound.name}
                        </Text>
                        <Text
                          style={[styles.soundMeta, { color: theme.textMuted }]}
                          numberOfLines={1}
                        >
                          {sound.originalName} • {formatFileSize(sound.size)}
                        </Text>
                      </View>
                      <View style={styles.soundActions}>
                        <Pressable
                          onPress={() => handlePreview(sound)}
                          hitSlop={8}
                          style={({ pressed }) => [
                            styles.actionBtn,
                            { opacity: pressed ? 0.45 : 1 },
                          ]}
                        >
                          <Ionicons
                            name={isPreviewing ? 'stop' : 'play-outline'}
                            size={18}
                            color={isPreviewing ? theme.accent : theme.textSecondary}
                          />
                        </Pressable>
                        <Pressable
                          onPress={() => handleDelete(sound.id)}
                          hitSlop={8}
                          style={({ pressed }) => [
                            styles.actionBtn,
                            { opacity: pressed ? 0.45 : 0.75 },
                          ]}
                        >
                          <Ionicons name="trash-outline" size={17} color={theme.danger} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {customSounds.length === 0 && !importing && (
              <View style={styles.emptyState}>
                <Ionicons
                  name="musical-notes-outline"
                  size={28}
                  color={theme.textMuted}
                  style={{ opacity: 0.45 }}
                />
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  No custom sounds yet
                </Text>
                <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                  Import your own audio files for alarms
                </Text>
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
  triggerWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  triggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  triggerBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    maxHeight: '84%',
    paddingTop: 12,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
    opacity: 0.6,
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
  modalContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 34,
    gap: 20,
  },
  importBlock: {
    gap: 8,
    alignItems: 'center',
  },
  importBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 999,
  },
  importBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  formatText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.7,
    textAlign: 'center',
  },
  listSection: {
    gap: 4,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    marginBottom: 6,
    opacity: 0.75,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  soundName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  soundMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.7,
  },
  soundActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 6,
  },
  emptyText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    marginTop: 4,
  },
  emptySub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.75,
    textAlign: 'center',
  },
});