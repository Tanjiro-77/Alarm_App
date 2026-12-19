import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, ScrollView, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAlarmStore } from '../context/AlarmContext';
import { loadSettings, saveSettings } from '../services/storage';

export default function SmartAlarmSettings({ 
  alarm, 
  onUpdate, 
  theme,
  haptic 
}) {
  const [smartAlarmEnabled, setSmartAlarmEnabled] = useState(alarm.smartAlarm?.enabled || false);
  const [smartWindow, setSmartWindow] = useState(alarm.smartAlarm?.windowMinutes || 30);
  const [sensitivity, setSensitivity] = useState(alarm.smartAlarm?.sensitivity || 'medium');
  const [showInfo, setShowInfo] = useState(false);
  const [motionDetected, setMotionDetected] = useState(false);
  const [motionHistory, setMotionHistory] = useState([]);
  
  const sensitivityOptions = [
    { id: 'low', label: 'Low', desc: 'Only significant movement', threshold: 0.8 },
    { id: 'medium', label: 'Medium', desc: 'Balanced detection', threshold: 0.5 },
    { id: 'high', label: 'High', desc: 'Sensitive to slight movement', threshold: 0.3 },
  ];

  const selectedSensitivity = sensitivityOptions.find((s) => s.id === sensitivity) || sensitivityOptions[1];

  // Simulate motion detection for demo
  useEffect(() => {
    if (!smartAlarmEnabled) return;
    
    const interval = setInterval(() => {
      // Simulate motion data
      const motion = Math.random();
      setMotionDetected(motion > 0.5);
      setMotionHistory((prev) => [...prev.slice(-50), { time: Date.now(), value: motion }]);
    }, 1000);
    
    return () => clearInterval(interval);
  }, [smartAlarmEnabled]);

  const handleSave = useCallback(async () => {
    haptic('medium');
    const smartAlarmConfig = {
      enabled: smartAlarmEnabled,
      windowMinutes: smartWindow,
      sensitivity,
    };
    
    await onUpdate(alarm.id, { smartAlarm: smartAlarmConfig });
  }, [alarm.id, onUpdate, smartAlarmEnabled, smartWindow, sensitivity, haptic]);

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
          <Text style={[styles.rowTitle, { color: theme.text }]}>Smart Alarm</Text>
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>
            Wake during light sleep ({smartWindow}m window)
          </Text>
        </View>
        <Switch
          value={smartAlarmEnabled}
          onValueChange={setSmartAlarmEnabled}
          trackColor={{ false: theme.switchOff, true: theme.accent }}
          thumbColor="#FFFFFF"
        />
      </View>

      {smartAlarmEnabled && (
        <>
          {/* Window Setting */}
          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Window</Text>
            <View style={styles.stepRow}>
              <Pressable
                onPress={() => { haptic('light'); setSmartWindow(Math.max(10, smartWindow - 5)); }}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.stepBtn,
                  { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
                ]}
              >
                <Text style={[styles.stepText, { color: theme.textSecondary }]}>-5m</Text>
              </Pressable>
              <Text style={[styles.timeVal, { color: theme.text }]}>{smartWindow}m</Text>
              <Pressable
                onPress={() => { haptic('light'); setSmartWindow(Math.min(60, smartWindow + 5)); }}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.stepBtn,
                  { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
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
              {sensitivityOptions.map((opt) => {
                const active = sensitivity === opt.id;
                const activeColor = opt.threshold > 0.5 ? theme.accent : theme.success;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => { haptic('light'); setSensitivity(opt.id); }}
                    style={({ pressed }) => [
                      styles.sensitivityChip,
                      {
                        backgroundColor: active ? activeColor : 'transparent',
                        borderColor: active ? activeColor : theme.cardBorder,
                        opacity: pressed ? 0.6 : 1,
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

          {/* Motion Visualization (Demo) */}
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
                  {motionDetected ? 'Movement Detected' : 'Still'}
                </Text>
              </View>
              <Pressable
                onPress={() => { haptic('light'); setShowInfo(true); }}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="information-circle-outline" size={17} color={theme.textMuted} />
              </Pressable>
            </View>

            <View style={[styles.motionGraph, { borderColor: theme.cardBorder }]}>
              <View style={styles.motionWaveform}>
                {motionHistory.map((point, i) => (
                  <View
                    key={i}
                    style={[
                      styles.motionBar,
                      {
                        height: Math.max(3, point.value * 44),
                        backgroundColor: point.value > 0.5 ? theme.accent : theme.success,
                        opacity: 0.75,
                      },
                    ]}
                  />
                ))}
              </View>
            </View>
          </View>

          {/* Save Button */}
          <Pressable
            onPress={handleSave}
            style={({ pressed }) => [
              styles.saveBtn,
              { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text style={styles.saveBtnText}>Save Smart Alarm</Text>
          </Pressable>
        </>
      )}

      {/* Info Modal */}
      <Modal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}>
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

            <ScrollView contentContainerStyle={styles.infoContent} showsVerticalScrollIndicator={false}>
              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Sleep Cycles</Text>
                <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                  Your sleep follows ~90-minute cycles: Light Sleep → Deep Sleep → REM. Waking during Light Sleep feels natural and refreshing. Waking during Deep Sleep causes grogginess (sleep inertia).
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Smart Window</Text>
                <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                  Set a window (e.g., 30 minutes) before your alarm time. The app monitors your movement to detect when you're in Light Sleep and wakes you at the optimal moment within that window.
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Sensitivity Levels</Text>
                <View style={styles.sensitivityInfoList}>
                  {sensitivityOptions.map((opt) => (
                    <View key={opt.id} style={styles.sensitivityInfoItem}>
                      <View
                        style={[
                          styles.sensitivityInfoDot,
                          { backgroundColor: opt.threshold > 0.5 ? theme.accent : theme.success },
                        ]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sensitivityInfoLabel, { color: theme.text }]}>{opt.label}</Text>
                        <Text style={[styles.sensitivityInfoDesc, { color: theme.textMuted }]}>{opt.desc}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Requirements</Text>
                <View style={styles.requirementsList}>
                  <Text style={[styles.requirementItem, { color: theme.textSecondary }]}>• Place phone on mattress near pillow (not on nightstand)</Text>
                  <Text style={[styles.requirementItem, { color: theme.textSecondary }]}>• Keep phone plugged in (accelerometer runs all night)</Text>
                  <Text style={[styles.requirementItem, { color: theme.textSecondary }]}>• Grant motion/accelerometer permissions</Text>
                  <Text style={[styles.requirementItem, { color: theme.textSecondary }]}>• Works best on firm mattresses</Text>
                </View>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Privacy</Text>
                <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                  All motion data is processed locally on your device. No sleep data is uploaded to any server. Data is only kept temporarily for the current night's analysis.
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
  motionGraph: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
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
  saveBtn: {
    marginTop: 14,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
  },
  saveBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#FFFFFF',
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
    opacity: 0.6,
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
    paddingBottom: 34,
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