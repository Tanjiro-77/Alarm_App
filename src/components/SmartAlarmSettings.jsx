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
    <View>
      {/* Smart Alarm Toggle */}
      <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>Smart Alarm</Text>
          <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
            Wake during light sleep within {smartWindow} min window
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
            <Text style={[styles.rowTitle, { color: theme.text }]}>Smart Window</Text>
            <View style={styles.stepRow}>
              <Pressable
                onPress={() => { haptic('light'); setSmartWindow(Math.max(10, smartWindow - 5)); }}
                style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.stepText, { color: theme.text }]}>-5m</Text>
              </Pressable>
              <Text style={[styles.timeVal, { color: theme.text }]}>{smartWindow} min</Text>
              <Pressable
                onPress={() => { haptic('light'); setSmartWindow(Math.min(60, smartWindow + 5)); }}
                style={[styles.stepBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.stepText, { color: theme.text }]}>+5m</Text>
              </Pressable>
            </View>
          </View>

          {/* Sensitivity */}
          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Sensitivity</Text>
            <View style={styles.sensitivityRow}>
              {sensitivityOptions.map((opt) => (
                <Pressable
                  key={opt.id}
                  onPress={() => { haptic('light'); setSensitivity(opt.id); }}
                  style={[
                    styles.sensitivityChip,
                    { 
                      backgroundColor: sensitivity === opt.id ? opt.threshold > 0.5 ? theme.accent : theme.success : theme.cardElevated,
                      borderColor: sensitivity === opt.id ? opt.threshold > 0.5 ? theme.accent : theme.success : theme.cardBorder,
                    },
                  ]}
                >
                  <Text style={[styles.sensitivityChipText, { color: sensitivity === opt.id ? '#FFFFFF' : theme.text }]}>{opt.label}</Text>
                  <Text style={[styles.sensitivityChipDesc, { color: sensitivity === opt.id ? 'rgba(255,255,255,0.8)' : theme.textMuted }]}>{opt.desc}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Motion Visualization (Demo) */}
          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Motion Detection</Text>
            <Pressable onPress={() => { haptic('light'); setShowInfo(true); }} style={styles.infoBtn}>
              <Ionicons name="information-circle-outline" size={18} color={theme.textMuted} />
            </Pressable>
          </View>

          <View style={styles.motionGraph}>
            <View style={styles.motionGraphHeader}>
              <View style={[
                styles.motionStatusDot,
                { backgroundColor: motionDetected ? theme.accent : theme.success },
              ]} />
              <Text style={[styles.motionStatusText, { color: theme.text }]}>
                {motionDetected ? 'Movement Detected' : 'Still'}
              </Text>
            </View>
            <View style={styles.motionWaveform}>
              {motionHistory.map((point, i) => (
                <View
                  key={i}
                  style={[
                    styles.motionBar,
                    { 
                      height: Math.max(4, point.value * 60),
                      backgroundColor: point.value > 0.5 ? theme.accent : theme.success,
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          {/* Save Button */}
          <Pressable onPress={handleSave} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>Save Smart Alarm Settings</Text>
          </Pressable>
        </>
      )}

      {/* Info Modal */}
      <Modal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}>
        <Pressable style={styles.infoBackdrop} onPress={() => setShowInfo(false)}>
          <Pressable onPress={() => {}} style={[
            styles.infoSheet,
            { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
          ]}>
            <View style={styles.infoHeader}>
              <Text style={[styles.infoTitle, { color: theme.text }]}>How Smart Alarm Works</Text>
              <Pressable onPress={() => setShowInfo(false)}>
                <Ionicons name="close" size={22} color={theme.text} />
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
                      <View style={[
                        styles.sensitivityInfoDot,
                        { backgroundColor: opt.threshold > 0.5 ? theme.accent : theme.success },
                      ]} />
                      <View>
                        <Text style={[styles.sensitivityInfoLabel, { color: theme.text }]}>{opt.label}</Text>
                        <Text style={[styles.sensitivityInfoDesc, { color: theme.textSecondary }]}>{opt.desc}</Text>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  stepText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  timeVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  sensitivityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sensitivityChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  sensitivityChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  sensitivityChipDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 9,
    textAlign: 'center',
  },
  infoBtn: {
    padding: 4,
  },
  motionGraph: {
    marginTop: 12,
    padding: 16,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  motionGraphHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  motionStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  motionStatusText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  motionWaveform: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 80,
    gap: 2,
  },
  motionBar: {
    flex: 1,
    borderRadius: 2,
    minWidth: 2,
  },
  saveBtn: {
    marginTop: 16,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#FF3B5C',
  },
  saveBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  infoBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  infoSheet: {
    borderRadius: 24,
    maxHeight: '85%',
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  infoContent: {
    padding: 20,
    gap: 20,
  },
  infoSection: { gap: 8 },
  infoSectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  infoText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
  sensitivityInfoList: { gap: 10 },
  sensitivityInfoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  sensitivityInfoDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 2,
    flexShrink: 0,
  },
  sensitivityInfoLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  sensitivityInfoDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 18,
  },
  requirementsList: { gap: 8 },
  requirementItem: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
});