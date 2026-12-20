import React, { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlowSwitch from './GlowSwitch';

const MIN_WINDOW = 10;
const MAX_WINDOW = 60;

export default function SmartAlarmSettings({ alarm, onUpdate, theme, haptic }) {
  const insets = useSafeAreaInsets();
  const [smartAlarmEnabled, setSmartAlarmEnabled] = useState(
    Boolean(alarm?.smartAlarm?.enabled)
  );
  const [smartWindow, setSmartWindow] = useState(alarm?.smartAlarm?.windowMinutes || 30);
  const [showInfo, setShowInfo] = useState(false);

  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;

  const emitUpdate = useCallback(
    (nextEnabled, nextWindow) => {
      onUpdate?.(alarm?.id || 'new', {
        smartAlarm: {
          enabled: nextEnabled,
          windowMinutes: nextWindow,
        },
      });
    },
    [alarm?.id, onUpdate]
  );

  const handleToggle = () => {
    haptic?.('light');
    const next = !smartAlarmEnabled;
    setSmartAlarmEnabled(next);
    emitUpdate(next, smartWindow);
  };

  const handleStepWindow = (delta) => {
    const next = Math.max(MIN_WINDOW, Math.min(MAX_WINDOW, smartWindow + delta));
    if (next === smartWindow) return;
    haptic?.('light');
    setSmartWindow(next);
    emitUpdate(smartAlarmEnabled, next);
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
            <Text style={[styles.rowTitle, { color: theme.text }]}>Smart Wake Window</Text>
            <Pressable
              onPress={() => {
                haptic?.('light');
                setShowInfo(true);
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="How Smart Wake Window works"
              style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
            >
              <Ionicons name="information-circle-outline" size={16} color={theme.textMuted} />
            </Pressable>
          </View>
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>
            {smartAlarmEnabled
              ? `Rings randomly in the ${smartWindow}m before alarm`
              : 'Wake earlier within a window before your alarm'}
          </Text>
        </View>

        <GlowSwitch
          value={smartAlarmEnabled}
          onValueChange={handleToggle}
          theme={theme}
          accessibilityLabel="Enable Smart Wake Window"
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

          {/* Example preview of the window */}
          <View style={[styles.previewRow, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowSubInline, { color: theme.textMuted }]}>
              This alarm may ring anywhere between{' '}
              <Text style={{ color: theme.textSecondary }}>
                {smartWindow} minutes early
              </Text>{' '}
              and its set time. The exact moment is fixed per day, so it will not jump around
              between app opens.
            </Text>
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
              <Text style={[styles.infoTitle, { color: theme.text }]}>How Smart Wake Window Works</Text>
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
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Wake Earlier</Text>
                <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                  Instead of always ringing at the exact set time, Smart Wake Window picks a
                  moment inside the window you choose (for example, anywhere in the 30 minutes
                  before 7:00 AM) and rings you there. Waking a little earlier in a lighter
                  phase often feels more natural than a hard stop at the top of the hour.
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>
                  Consistent, Not Random Every Time
                </Text>
                <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                  The ring moment is derived from the alarm and the date, so it stays the same if
                  you reopen the app or the alarm is rescheduled. It only differs between different
                  alarms and different days.
                </Text>
              </View>

              <View style={styles.infoSection}>
                <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Privacy</Text>
                <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                  No sensors, microphones, or sleep tracking are used. Everything is computed
                  locally on your device from the alarm time and your window setting.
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
  rowTitle: {
    fontFamily: 'Ubuntu_500Medium',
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
    fontSize: 12,
    lineHeight: 18,
  },
  previewRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
});
