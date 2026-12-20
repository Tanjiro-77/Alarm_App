import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlowSwitch from './GlowSwitch';

const SENSITIVITY_OPTIONS = [
  { id: 'low', label: 'Low', desc: 'Only significant movement', threshold: 0.75 },
  { id: 'medium', label: 'Medium', desc: 'Balanced detection', threshold: 0.5 },
  { id: 'high', label: 'High', desc: 'Sensitive to slight movement', threshold: 0.3 },
];

const BAR_COUNT = 28;
const MIN_WINDOW = 10;
const MAX_WINDOW = 60;

export default function SmartAlarmSettings({ alarm, onUpdate, theme, haptic }) {
  const insets = useSafeAreaInsets();
  const [smartAlarmEnabled, setSmartAlarmEnabled] = useState(
    Boolean(alarm?.smartAlarm?.enabled)
  );
  const [smartWindow, setSmartWindow] = useState(alarm?.smartAlarm?.windowMinutes || 30);
  const [sensitivity, setSensitivity] = useState(alarm?.smartAlarm?.sensitivity || 'medium');
  const [showInfo, setShowInfo] = useState(false);
  const [motionDetected, setMotionDetected] = useState(false);
  const [motionHistory, setMotionHistory] = useState([]);

  const selectedSensitivity =
    SENSITIVITY_OPTIONS.find((s) => s.id === sensitivity) || SENSITIVITY_OPTIONS[1];
  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;

  const emitUpdate = useCallback(
    (nextEnabled, nextWindow, nextSensitivity) => {
      onUpdate?.(alarm?.id || 'new', {
        smartAlarm: {
          enabled: nextEnabled,
          windowMinutes: nextWindow,
          sensitivity: nextSensitivity,
        },
      });
    },
    [alarm?.id, onUpdate]
  );

  // Live motion preview using the active sensitivity threshold
  useEffect(() => {
    if (!smartAlarmEnabled) {
      setMotionDetected(false);
      setMotionHistory([]);
      return;
    }

    const interval = setInterval(() => {
      const motion = Math.random();
      setMotionDetected(motion >= selectedSensitivity.threshold);
      setMotionHistory((prev) => [
        ...prev.slice(-(BAR_COUNT - 1)),
        { time: Date.now(), value: motion },
      ]);
    }, 900);

    return () => clearInterval(interval);
  }, [smartAlarmEnabled, selectedSensitivity.threshold]);

  const handleToggle = () => {
    haptic?.('light');
    const next = !smartAlarmEnabled;
    setSmartAlarmEnabled(next);
    emitUpdate(next, smartWindow, sensitivity);
  };

  const handleStepWindow = (delta) => {
    const next = Math.max(MIN_WINDOW, Math.min(MAX_WINDOW, smartWindow + delta));
    if (next === smartWindow) return;
    haptic?.('light');
    setSmartWindow(next);
    emitUpdate(smartAlarmEnabled, next, sensitivity);
  };

  const handleSelectSensitivity = (nextId) => {
    if (nextId === sensitivity) return;
    haptic?.('light');
    setSensitivity(nextId);
    emitUpdate(smartAlarmEnabled, smartWindow, nextId);
  };

  return (
    <View style={styles.root}>
      {/* Smart Alarm Toggle */}
      <View
        style={[
          styles.row,
          {
            borderBottomWidth: smartAlarmEnabled ? StyleSheet.hairlineWidth : 0,
            borderBottomColor: theme.cardBorder,
          },
        ]}
      >
        <View style={{ flex: 1, paddingRight: 12 }}>
          <View style={styles.titleRow}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Smart Alarm</Text>
            <Pressable
              onPress={() => {
                haptic?.('light');
                setShowInfo(true);
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="How Smart Alarm works"
              style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
            >
              <Ionicons name="information-circle-outline" size={16} color={theme.textMuted} />
            </Pressable>
          </View>
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>
            Wake during light sleep ({smartWindow}m window)
          </Text>
        </View>

        <GlowSwitch
          value={smartAlarmEnabled}
          onValueChange={handleToggle}
          theme={theme}
          accessibilityLabel="Enable Smart Alarm"
        />
      </View>

      {smartAlarmEnabled && (
        <>
          {/* Window Setting */}
          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Wake Window</Text>
            <View style={styles.stepRow}>
              <Pressable
                onPress={() => handleStepWindow(-5)}
                disabled={smartWindow <= MIN_WINDOW}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.stepBtn,
                  {
                    borderColor: theme.cardBorder,
                    opacity: smartWindow <= MIN_WINDOW ? 0.35 : pressed ? 0.5 : 1,
                  },
                ]}
              >
                <Text style={[styles.stepText, { color: theme.textSecondary }]}>-5m</Text>
              </Pressable>
              <Text style={[styles.timeVal, { color: theme.text }]}>{smartWindow}m</Text>
              <Pressable
                onPress={() => handleStepWindow(5)}
                disabled={smartWindow >= MAX_WINDOW}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.stepBtn,
                  {
                    borderColor: theme.cardBorder,
                    opacity: smartWindow >= MAX_WINDOW ? 0.35 : pressed ? 0.5 : 1,
                  },
                ]}
              >
                <Text style={[styles.stepText, { color: theme.textSecondary }]}>+5m</Text>
              </Pressable>
            </View>
          </View>

          {/* Sensitivity */}
          <View style={[styles.blockRow, { borderBottomColor: theme.cardBorder }]}>
            <View style={styles.blockHeader}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Sensitivity</Text>
              <Text style={[styles.rowSubInline, { color: theme.textMuted }]}>
                {selectedSensitivity.desc}
              </Text>
            </View>
            <View style={styles.sensitivityRow}>
              {SENSITIVITY_OPTIONS.map((opt) => {
                const active = sensitivity === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => handleSelectSensitivity(opt.id)}
                    style={({ pressed }) => [
                      styles.sensitivityChip,
                      {
                        backgroundColor: active ? theme.accent : 'transparent',
                        borderColor: active ? theme.accent : theme.cardBorder,
                        opacity: pressed ? 0.65 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.sensitivityChipText,
                        { color: active ? '#FFFFFF' : theme.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Motion Preview */}
          <View style={styles.motionSection}>
            <View style={styles.motionTopRow}>
              <View style={styles.motionStatusRow}>
                <View
                  style={[
                    styles.motionStatusDot,
                    { backgroundColor: motionDetected ? theme.accent : theme.success },
                  ]}
                />
                <Text style={[styles.motionStatusText, { color: theme.textSecondary }]}>
                  {motionDetected ? 'Light Sleep Movement' : 'Still'}
                </Text>
              </View>
              <Text style={[styles.previewTag, { color: theme.textMuted }]}>Preview</Text>
            </View>

            <View style={[styles.motionGraph, { borderColor: theme.cardBorder }]}>
              <View
                pointerEvents="none"
                style={[
                  styles.thresholdLine,
                  {
                    bottom: 10 + selectedSensitivity.threshold * 44,
                    borderColor: `${theme.accent}55`,
                  },
                ]}
              />
              <View style={styles.motionWaveform}>
                {Array.from({ length: BAR_COUNT }).map((_, i) => {
                  const point = motionHistory[i];
                  const barHeight = point ? Math.max(3, point.value * 44) : 3;
                  const triggered = point && point.value >= selectedSensitivity.threshold;
                  return (
                    <View
                      key={i}
                      style={[
                        styles.motionBar,
                        {
                          height: barHeight,
                          backgroundColor: !point
                            ? theme.cardBorder
                            : triggered
                            ? theme.accent
                            : theme.success,
                          opacity: point ? 0.8 : 0.35,
                        },
                      ]}
                    />
                  );
                })}
              </View>
            </View>
          </View>
        </>
      )}

      {/* Info Modal */}
      <Modal
        visible={showInfo}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInfo(false)}
      >
        <Pressable style={styles.infoBackdrop} onPress={() => setShowInfo(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.infoSheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={styles.infoHeader}>
              <Text style={[styles.infoTitle, { color: theme.text }]}>How Smart Alarm Works</Text>
              <Pressable
                onPress={() => setShowInfo(false)}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[styles.infoContent, { paddingBottom: sheetBottomPad }]}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Sleep Cycles</Text>
                <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                  Your sleep follows ~90-minute cycles: Light Sleep → Deep Sleep → REM. Waking
                  during Light Sleep feels natural and refreshing, while waking during Deep Sleep
                  causes grogginess.
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Smart Window</Text>
                <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                  Set a window (e.g., 30 minutes) before your alarm time. The app monitors movement
                  to detect Light Sleep and wakes you at the best moment inside that window.
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>
                  Sensitivity Levels
                </Text>
                <View style={styles.sensitivityInfoList}>
                  {SENSITIVITY_OPTIONS.map((opt) => (
                    <View key={opt.id} style={styles.sensitivityInfoItem}>
                      <View
                        style={[
                          styles.sensitivityInfoDot,
                          {
                            backgroundColor:
                              opt.id === 'high'
                                ? theme.accent
                                : opt.id === 'medium'
                                ? theme.secondary
                                : theme.success,
                          },
                        ]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sensitivityInfoLabel, { color: theme.text }]}>
                          {opt.label}
                        </Text>
                        <Text style={[styles.sensitivityInfoDesc, { color: theme.textMuted }]}>
                          {opt.desc}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Requirements</Text>
                <View style={styles.requirementsList}>
                  <Text style={[styles.requirementItem, { color: theme.textSecondary }]}>
                    • Place phone on mattress near pillow (not on nightstand)
                  </Text>
                  <Text style={[styles.requirementItem, { color: theme.textSecondary }]}>
                    • Keep phone plugged in while monitoring overnight
                  </Text>
                  <Text style={[styles.requirementItem, { color: theme.textSecondary }]}>
                    • Grant motion/accelerometer permissions
                  </Text>
                  <Text style={[styles.requirementItem, { color: theme.textSecondary }]}>
                    • Works best on firm mattresses
                  </Text>
                </View>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Privacy</Text>
                <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                  All motion data is processed locally on your device. No sleep data is uploaded to
                  any server.
                </Text>
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  blockRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.75,
  },
  rowSubInline: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.75,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  timeVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    minWidth: 34,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  sensitivityRow: {
    flexDirection: 'row',
    gap: 6,
  },
  sensitivityChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  sensitivityChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  motionSection: {
    paddingTop: 12,
    gap: 8,
  },
  motionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  motionStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  motionStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  motionStatusText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  previewTag: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    opacity: 0.65,
  },
  motionGraph: {
    position: 'relative',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  thresholdLine: {
    position: 'absolute',
    left: 10,
    right: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
  },
  motionWaveform: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 46,
    gap: 2,
  },
  motionBar: {
    flex: 1,
    borderRadius: 2,
    minWidth: 2,
  },
  infoBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  infoSheet: {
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
    opacity: 0.55,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  infoTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  infoContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 18,
  },
  infoSection: {
    gap: 6,
  },
  infoSectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  infoText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
  sensitivityInfoList: {
    gap: 10,
    marginTop: 2,
  },
  sensitivityInfoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  sensitivityInfoDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginTop: 6,
    flexShrink: 0,
  },
  sensitivityInfoLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  sensitivityInfoDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  requirementsList: {
    gap: 6,
  },
  requirementItem: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 19,
  },
});