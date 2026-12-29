import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { audioEngine } from '../services/audioEngine';
import { getItem, setItem } from '../services/storage';
import { showAlert } from './AppAlert';
import { isLightSurface, withAlpha } from './LiquidGlass';

const STORAGE_KEY = '@mornix_custom_sounds_v1';
const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes <= 0) return 'Audio file';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function CustomSoundImporter({ onSoundImported, theme, haptic }) {
  const insets = useSafeAreaInsets();
  const [showModal, setShowModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [customSounds, setCustomSounds] = useState([]);
  const [previewingId, setPreviewingId] = useState(null);

  const previewTimerRef = useRef(null);
  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;
  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);
  const glassCardBg = isLight
    ? 'rgba(255,255,255,0.74)'
    : withAlpha(theme.card, 0.74, 'rgba(18,24,40,0.74)');
  const glassSheetBg = isLight
    ? 'rgba(255,255,255,0.94)'
    : withAlpha(theme.bgSecondary || theme.card, 0.94, 'rgba(16,21,34,0.94)');
  const glassBorder = isLight ? 'rgba(255,255,255,0.88)' : 'rgba(182,204,255,0.20)';
  const specularPeak = isLight ? 'rgba(255,255,255,0.96)' : 'rgba(232,242,255,0.44)';

  const stopPreview = useCallback(async () => {
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    setPreviewingId(null);
    await audioEngine.stopPreviewSound();
  }, []);

  const loadCustomSounds = useCallback(async () => {
    try {
      const raw = await getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCustomSounds(parsed);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    loadCustomSounds();
    return () => {
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
      audioEngine.stopPreviewSound();
    };
  }, [loadCustomSounds]);

  const closeModal = async () => {
    await stopPreview();
    setShowModal(false);
  };

  const handleSelectSound = async (sound) => {
    haptic?.('light');
    await stopPreview();
    setShowModal(false);
    onSoundImported?.(sound);
  };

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
      if (asset.size && asset.size > MAX_FILE_BYTES) {
        setImporting(false);
        showAlert('File Too Large', 'Please choose an audio file under 50 MB.');
        return;
      }

      const cleanName = (asset.name || 'Custom Sound').replace(/\.[^/.]+$/, '');
      const newSound = {
        id: `custom_${Date.now()}`,
        name: cleanName.length > 30 ? `${cleanName.substring(0, 30)}...` : cleanName,
        originalName: asset.name || cleanName,
        uri: asset.uri,
        mimeType: asset.mimeType,
        size: asset.size,
        custom: true,
        createdAt: Date.now(),
      };

      // Copy the picked file into persistent app storage so it survives cache
      // clears and remains playable for alarms and previews.
      try {
        const ext = (asset.name?.match(/\.[^/.]+$/)?.[0]) || '.audio';
        const dir = `${FileSystem.documentDirectory}custom-sounds`;
        await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
        const dest = `${dir}/${newSound.id}${ext}`;
        await FileSystem.copyAsync({ from: asset.uri, to: dest });
        newSound.uri = dest;
        newSound.persistent = true;
      } catch {
        // Fall back to the picker's cache URI if copying fails.
      }

      const updated = [newSound, ...customSounds];
      await setItem(STORAGE_KEY, JSON.stringify(updated));

      setCustomSounds(updated);
      setImporting(false);
      haptic?.('success');

      await stopPreview();
      setShowModal(false);
      onSoundImported?.(newSound);
    } catch (error) {
      console.error('Import failed:', error);
      setImporting(false);
      showAlert('Import Failed', 'Could not import the audio file. Please try again.');
    }
  };

  const handleDelete = (sound) => {
    showAlert('Delete Custom Sound', `Delete "${sound.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (previewingId === sound.id) {
            await stopPreview();
          }
          const updated = customSounds.filter((s) => s.id !== sound.id);
          await setItem(STORAGE_KEY, JSON.stringify(updated));
          setCustomSounds(updated);
          haptic?.('warning');
        },
      },
    ]);
  };

  const handlePreview = async (sound) => {
    haptic?.('light');
    if (previewingId === sound.id) {
      await stopPreview();
      return;
    }

    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }

    setPreviewingId(sound.id);
    try {
      await audioEngine.startAlarmSound({
        soundId: sound.id,
        volume: 0.7,
        crescendo: false,
        vibrate: false,
        loop: false,
        customUri: sound.uri,
        isPreview: true,
      });
      previewTimerRef.current = setTimeout(() => {
        audioEngine.stopPreviewSound();
        setPreviewingId(null);
        previewTimerRef.current = null;
      }, 5000);
    } catch {
      setPreviewingId(null);
    }
  };

  return (
    <>
      <View style={[styles.triggerWrap, { borderTopColor: theme.cardBorder }]}>
        <Pressable
          onPress={() => {
            haptic?.('light');
            setShowModal(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Import custom sound"
          style={({ pressed }) => [
            styles.triggerBtn,
            {
              backgroundColor: glassCardBg,
              borderColor: isLight ? 'rgba(255,255,255,0.88)' : withAlpha(theme.accent, 0.24),
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={
              isLight
                ? ['rgba(255,255,255,0.72)', 'rgba(244,248,255,0.16)']
                : ['rgba(224,236,255,0.14)', 'rgba(156,184,240,0.02)']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 16 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', specularPeak, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.triggerSpecularTop}
          />
          <Ionicons name="folder-open-outline" size={17} color={theme.accent} />
          <Text style={[styles.triggerBtnText, { color: theme.text }]}>
            {customSounds.length > 0
              ? `Custom Sounds (${customSounds.length})`
              : 'Import Custom Sound'}
          </Text>
        </Pressable>
      </View>

      {showModal && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <Pressable style={styles.backdrop} onPress={closeModal}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalSheet,
              { backgroundColor: glassSheetBg, borderColor: glassBorder },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={
                isLight
                  ? ['rgba(255,255,255,0.82)', 'rgba(244,248,255,0.2)', 'transparent']
                  : ['rgba(224,236,255,0.14)', 'rgba(156,184,240,0.03)', 'transparent']
              }
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.45 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', specularPeak, 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.sheetSpecularTop}
            />
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.28)' },
              ]}
            />

            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Custom Sounds</Text>
              <Pressable
                onPress={closeModal}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[styles.modalContent, { paddingBottom: sheetBottomPad }]}
              showsVerticalScrollIndicator={false}
            >
              {/* Import Button */}
              <View style={styles.importBlock}>
                <Pressable
                  onPress={handleImport}
                  disabled={importing}
                  style={({ pressed }) => [
                    styles.importBtn,
                    {
                      shadowColor: theme.accent,
                      opacity: importing ? 0.65 : pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <LinearGradient
                    colors={[theme.accent, theme.accentGradEnd || theme.secondary || theme.accent]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.importBtnGrad}
                  >
                    <LinearGradient
                      pointerEvents="none"
                      colors={['transparent', 'rgba(255,255,255,0.48)', 'transparent']}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.btnSpecularTop}
                    />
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
                  </LinearGradient>
                </Pressable>

                <View style={styles.formatWrap}>
                  <Text style={[styles.formatText, { color: theme.textMuted }]}>
                    MP3, WAV, M4A, AAC, OGG, FLAC • Max 50 MB
                  </Text>
                  <Text style={[styles.formatText, { color: theme.textMuted }]}>
                    Plays when ringing in-app (background alerts use Morning Clock)
                  </Text>
                </View>
              </View>

              {/* Custom Sounds List */}
              {customSounds.length > 0 ? (
                <View style={styles.listSection}>
                  <View style={styles.listHeaderRow}>
                    <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                      YOUR SOUNDS ({customSounds.length})
                    </Text>
                    <Text style={[styles.tapHint, { color: theme.textMuted }]}>
                      Tap to select
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.listCard,
                      {
                        backgroundColor: isLight ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.045)',
                        borderColor: isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.12)',
                      },
                    ]}
                  >
                    {customSounds.map((sound, index) => {
                      const isPreviewing = previewingId === sound.id;
                      const isLast = index === customSounds.length - 1;
                      return (
                        <Pressable
                          key={sound.id}
                          onPress={() => handleSelectSound(sound)}
                          style={({ pressed }) => [
                            styles.soundRow,
                            !isLast && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: theme.cardBorder,
                            },
                            { opacity: pressed ? 0.65 : 1 },
                          ]}
                        >
                          <View
                            style={[
                              styles.soundIconBadge,
                              {
                                backgroundColor: isPreviewing
                                  ? `${theme.accent}1F`
                                  : 'transparent',
                              },
                            ]}
                          >
                            <Ionicons
                              name="musical-note-outline"
                              size={16}
                              color={isPreviewing ? theme.accent : theme.textMuted}
                            />
                          </View>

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
                              onPress={(e) => {
                                e?.stopPropagation?.();
                                handlePreview(sound);
                              }}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={
                                isPreviewing ? `Stop ${sound.name}` : `Preview ${sound.name}`
                              }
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
                              onPress={(e) => {
                                e?.stopPropagation?.();
                                handleDelete(sound);
                              }}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={`Delete ${sound.name}`}
                              style={({ pressed }) => [
                                styles.actionBtn,
                                { opacity: pressed ? 0.45 : 0.75 },
                              ]}
                            >
                              <Ionicons name="trash-outline" size={17} color={theme.danger} />
                            </Pressable>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : (
                !importing && (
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
                )
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  triggerWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  triggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  triggerSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  triggerBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,6,12,0.58)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    maxHeight: '84%',
    paddingTop: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  sheetSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 32,
    right: 32,
    height: 1.2,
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
  modalContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 20,
  },
  importBlock: {
    gap: 8,
    alignItems: 'center',
  },
  importBtn: {
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
    shadowOpacity: 0.34,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  importBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    position: 'relative',
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.2,
  },
  importBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  formatWrap: {
    gap: 2,
    alignItems: 'center',
  },
  formatText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.72,
    textAlign: 'center',
  },
  listSection: {
    gap: 8,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    opacity: 0.75,
  },
  tapHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.6,
  },
  listCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  soundIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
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
    opacity: 0.7,
  },
  soundActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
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