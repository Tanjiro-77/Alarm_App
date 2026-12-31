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
const WAVEFORM_BARS = [4, 9, 13, 6, 12, 15, 7, 11, 14, 5, 10, 8];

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
  const sheetBottomPad = Math.max(insets.bottom, 20) + 14;
  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);

  const accentEnd = theme.accentGradEnd || theme.secondary || theme.accent;
  const textOnAccent = theme.textOnAccent || '#FFFFFF';
  const cardBg = theme.card;
  const sunkenBg = theme.surfaceSunken || theme.cardElevated || theme.card;
  const sheetBg = theme.bgSecondary || theme.card;
  const borderCol = theme.cardBorder;
  const hasSounds = customSounds.length > 0;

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
      {/* Studio Audio Slot Panel Trigger */}
      <View style={[styles.triggerWrap, { borderTopColor: borderCol }]}>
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
              backgroundColor: cardBg,
              borderColor: hasSounds ? withAlpha(theme.accent, 0.44) : borderCol,
              opacity: pressed ? 0.75 : 1,
              transform: [{ scale: pressed ? 0.985 : 1 }],
            },
          ]}
        >
          {hasSounds && (
            <View style={[styles.triggerAccentRail, { backgroundColor: theme.accent }]} />
          )}
          <View
            style={[
              styles.triggerIconBox,
              {
                backgroundColor: hasSounds
                  ? theme.accentSoft || withAlpha(theme.accent, 0.14)
                  : sunkenBg,
                borderColor: hasSounds ? withAlpha(theme.accent, 0.4) : borderCol,
              },
            ]}
          >
            <Ionicons name="folder-open-outline" size={16} color={theme.accent} />
          </View>
          <View style={styles.triggerTextWrap}>
            <Text style={[styles.triggerEyebrow, { color: hasSounds ? theme.accent : theme.textMuted }]}>
              STUDIO AUDIO BANK
            </Text>
            <Text style={[styles.triggerBtnText, { color: theme.text }]}>
              {hasSounds
                ? `Custom Sounds (${customSounds.length})`
                : 'Import Custom Sound'}
            </Text>
          </View>
          <View style={styles.triggerMiniWave}>
            {[6, 12, 8].map((h, i) => (
              <View
                key={i}
                style={[
                  styles.triggerMiniBar,
                  {
                    height: h,
                    backgroundColor: hasSounds
                      ? i === 1
                        ? theme.accent
                        : withAlpha(theme.accent, 0.5)
                      : borderCol,
                  },
                ]}
              />
            ))}
          </View>
          <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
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
                { backgroundColor: sheetBg, borderColor: borderCol },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={[theme.accent, accentEnd]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.sheetTopStrip}
              />
              <View
                style={[
                  styles.dragHandle,
                  { backgroundColor: isLight ? 'rgba(60, 60, 67, 0.20)' : 'rgba(255,255,255,0.24)' },
                ]}
              />

              <View style={[styles.modalHeader, { borderBottomColor: borderCol }]}>
                <View style={{ flex: 1 }}>
                  <View style={styles.eyebrowRow}>
                    <View style={[styles.ledDot, { backgroundColor: theme.accent }]} />
                    <Text style={[styles.eyebrow, { color: theme.accent }]}>
                      AUDIO SLOTS · MAX 50 MB
                    </Text>
                  </View>
                  <View style={styles.titleLine}>
                    <Text style={[styles.modalTitle, { color: theme.text }]}>Custom Sounds</Text>
                    <View
                      style={[
                        styles.countBadge,
                        {
                          backgroundColor: sunkenBg,
                          borderColor: borderCol,
                        },
                      ]}
                    >
                      <Text style={[styles.countBadgeText, { color: theme.textSecondary }]}>
                        {String(customSounds.length).padStart(2, '0')}
                      </Text>
                    </View>
                  </View>
                </View>

                <Pressable
                  onPress={closeModal}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  style={({ pressed }) => [
                    styles.closeKey,
                    {
                      backgroundColor: cardBg,
                      borderColor: borderCol,
                      opacity: pressed ? 0.55 : 1,
                    },
                  ]}
                >
                  <Ionicons name="close" size={18} color={theme.textSecondary} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={[styles.modalContent, { paddingBottom: sheetBottomPad }]}
                showsVerticalScrollIndicator={false}
              >
                {/* Import Hardware Key */}
                <View style={styles.importBlock}>
                  <Pressable
                    onPress={handleImport}
                    disabled={importing}
                    accessibilityRole="button"
                    accessibilityLabel="Import Audio File"
                    style={({ pressed }) => [
                      styles.importBtn,
                      {
                        opacity: importing ? 0.65 : pressed ? 0.88 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }],
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={[theme.accent, accentEnd]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.importBtnGrad}
                    >
                      {importing ? (
                        <>
                          <ActivityIndicator size="small" color={textOnAccent} />
                          <Text style={[styles.importBtnText, { color: textOnAccent }]}>
                            Importing...
                          </Text>
                        </>
                      ) : (
                        <>
                          <Ionicons name="cloud-upload-outline" size={18} color={textOnAccent} />
                          <Text style={[styles.importBtnText, { color: textOnAccent }]}>
                            Import Audio File
                          </Text>
                        </>
                      )}
                    </LinearGradient>
                  </Pressable>

                  <View
                    style={[
                      styles.formatStrip,
                      { backgroundColor: sunkenBg, borderColor: borderCol },
                    ]}
                  >
                    <Text style={[styles.formatText, { color: theme.textSecondary }]}>
                      MP3, WAV, M4A, AAC, OGG, FLAC • Max 50 MB
                    </Text>
                    <Text style={[styles.formatSubText, { color: theme.textMuted }]}>
                      Plays when ringing in-app (background alerts use Morning Clock)
                    </Text>
                  </View>
                </View>

                {/* Studio Audio Slot Rack */}
                {hasSounds ? (
                  <View style={styles.listSection}>
                    <View style={styles.listHeaderRow}>
                      <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                        YOUR SOUNDS ({customSounds.length})
                      </Text>
                      <Text style={[styles.tapHint, { color: theme.accent }]}>
                        TAP SLOT TO SELECT
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.listCard,
                        { backgroundColor: cardBg, borderColor: borderCol },
                      ]}
                    >
                      {customSounds.map((sound, index) => {
                        const isPreviewing = previewingId === sound.id;
                        const isLast = index === customSounds.length - 1;
                        const slotIndex = String(index + 1).padStart(2, '0');
                        return (
                          <Pressable
                            key={sound.id}
                            onPress={() => handleSelectSound(sound)}
                            style={({ pressed }) => [
                              styles.soundRow,
                              !isLast && {
                                borderBottomWidth: StyleSheet.hairlineWidth,
                                borderBottomColor: borderCol,
                              },
                              isPreviewing && {
                                backgroundColor: withAlpha(theme.accent, isLight ? 0.06 : 0.09),
                              },
                              { opacity: pressed ? 0.72 : 1 },
                            ]}
                          >
                            {isPreviewing && (
                              <View
                                style={[styles.slotActiveRail, { backgroundColor: theme.accent }]}
                              />
                            )}

                            <View style={styles.slotIndexCol}>
                              <View
                                style={[
                                  styles.slotLed,
                                  {
                                    backgroundColor: isPreviewing
                                      ? theme.accent
                                      : isLight
                                        ? 'rgba(60, 60, 67, 0.22)'
                                        : 'rgba(255,255,255,0.2)',
                                  },
                                ]}
                              />
                              <Text
                                style={[
                                  styles.slotIndexText,
                                  { color: isPreviewing ? theme.accent : theme.textMuted },
                                ]}
                              >
                                {slotIndex}
                              </Text>
                            </View>

                            <View style={styles.slotMain}>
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

                              {/* Static studio waveform bar */}
                              <View style={styles.waveformRow}>
                                {WAVEFORM_BARS.map((_, barIdx) => {
                                  const height =
                                    WAVEFORM_BARS[(barIdx + index * 2) % WAVEFORM_BARS.length];
                                  const lit = isPreviewing && barIdx < 9;
                                  return (
                                    <View
                                      key={barIdx}
                                      style={[
                                        styles.waveformBar,
                                        {
                                          height: Math.max(4, Math.round(height * 0.72)),
                                          backgroundColor: lit
                                            ? barIdx % 2 === 0
                                              ? theme.accent
                                              : accentEnd
                                            : isLight
                                              ? 'rgba(60, 60, 67, 0.14)'
                                              : 'rgba(255,255,255,0.14)',
                                        },
                                      ]}
                                    />
                                  );
                                })}
                                <Text
                                  style={[
                                    styles.slotStateTag,
                                    { color: isPreviewing ? theme.accent : theme.textMuted },
                                  ]}
                                >
                                  {isPreviewing ? 'PLAY' : 'READY'}
                                </Text>
                              </View>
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
                                  styles.actionKey,
                                  {
                                    backgroundColor: isPreviewing ? theme.accent : sunkenBg,
                                    borderColor: isPreviewing ? theme.accent : borderCol,
                                    opacity: pressed ? 0.65 : 1,
                                  },
                                ]}
                              >
                                <Ionicons
                                  name={isPreviewing ? 'stop' : 'play'}
                                  size={14}
                                  color={isPreviewing ? textOnAccent : theme.text}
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
                                  styles.actionKey,
                                  {
                                    backgroundColor:
                                      theme.dangerSoft || withAlpha(theme.danger, 0.12),
                                    borderColor: withAlpha(theme.danger, 0.32),
                                    opacity: pressed ? 0.55 : 1,
                                  },
                                ]}
                              >
                                <Ionicons name="trash-outline" size={14} color={theme.danger} />
                              </Pressable>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : (
                  !importing && (
                    <View
                      style={[
                        styles.emptyState,
                        { backgroundColor: sunkenBg, borderColor: borderCol },
                      ]}
                    >
                      <View
                        style={[
                          styles.emptyIconBox,
                          { backgroundColor: cardBg, borderColor: borderCol },
                        ]}
                      >
                        <Ionicons name="musical-notes-outline" size={22} color={theme.textMuted} />
                      </View>
                      <Text style={[styles.emptyEyebrow, { color: theme.textMuted }]}>
                        SLOT BANK EMPTY
                      </Text>
                      <Text style={[styles.emptyText, { color: theme.text }]}>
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
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  triggerAccentRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  triggerIconBox: {
    width: 32,
    height: 32,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerTextWrap: {
    flex: 1,
  },
  triggerEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.2,
  },
  triggerBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    letterSpacing: -0.2,
    marginTop: 1,
  },
  triggerMiniWave: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    marginRight: 2,
  },
  triggerMiniBar: {
    width: 2.5,
    borderRadius: 1.5,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxHeight: '84%',
    overflow: 'hidden',
    position: 'relative',
  },
  sheetTopStrip: {
    height: 3,
    width: '100%',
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
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  ledDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.4,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 19,
    letterSpacing: -0.6,
  },
  countBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  countBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.8,
  },
  closeKey: {
    width: 34,
    height: 34,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    gap: 18,
  },
  importBlock: {
    gap: 10,
  },
  importBtn: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  importBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  importBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14,
    letterSpacing: 0.2,
  },
  formatStrip: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 2,
    alignItems: 'center',
  },
  formatText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  formatSubText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    textAlign: 'center',
  },
  listSection: {
    gap: 8,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  tapHint: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1,
  },
  listCard: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    position: 'relative',
  },
  slotActiveRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  slotIndexCol: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    width: 24,
  },
  slotLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  slotIndexText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  slotMain: {
    flex: 1,
    minWidth: 0,
  },
  soundName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
    letterSpacing: -0.2,
  },
  soundMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 1,
  },
  waveformRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2.5,
    marginTop: 7,
    height: 13,
  },
  waveformBar: {
    width: 2.5,
    borderRadius: 1.5,
  },
  slotStateTag: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 1,
    marginLeft: 6,
    lineHeight: 11,
  },
  soundActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionKey: {
    width: 34,
    height: 34,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 5,
  },
  emptyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.4,
  },
  emptyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    letterSpacing: -0.3,
  },
  emptySub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    textAlign: 'center',
  },
});
