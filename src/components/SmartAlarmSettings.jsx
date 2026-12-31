import React, { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlowSwitch from './GlowSwitch';
import { GlassSegmentedControl, isLightSurface, withAlpha } from './LiquidGlass';

const MIN_WINDOW = 10;
const MAX_WINDOW = 60;
const WINDOW_PRESETS = [10, 15, 20, 30, 45, 60];
const RAIL_TICKS = [0, 1, 2, 3, 4, 5, 6];

export default function SmartAlarmSettings({ alarm, onUpdate, theme, haptic }) {
  const insets = useSafeAreaInsets();
  const [smartAlarmEnabled, setSmartAlarmEnabled] = useState(
    Boolean(alarm?.smartAlarm?.enabled)
  );
  const [smartWindow, setSmartWindow] = useState(alarm?.smartAlarm?.windowMinutes || 30);
  const [showInfo, setShowInfo] = useState(false);

  const sheetBottomPad = Math.max(insets.bottom, 20) + 14;
  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);

  const accentEnd = theme.accentGradEnd || theme.secondary || theme.accent;
  const rackBg = theme.surfaceSunken || theme.card;
  const panelBg = theme.card;
  const sheetBg = theme.bgSecondary || theme.card;
  const borderCol = theme.cardBorder;
  const windowRatio = Math.max(0.16, Math.min(1, smartWindow / MAX_WINDOW));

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

  const handleSelectPreset = (minutes) => {
    if (minutes === smartWindow) return;
    haptic?.('light');
    setSmartWindow(minutes);
    emitUpdate(smartAlarmEnabled, minutes);
  };

  return (
    <View style={styles.root}>
      {/* Matte Instrument Rack */}
      <View
        style={[
          styles.rack,
          {
            backgroundColor: rackBg,
            borderColor: smartAlarmEnabled ? withAlpha(theme.accent, isLight ? 0.36 : 0.42) : borderCol,
          },
        ]}
      >
        {/* Top armed signal strip */}
        {smartAlarmEnabled ? (
          <LinearGradient
            pointerEvents="none"
            colors={[theme.accent, accentEnd]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.topStrip}
          />
        ) : (
          <View style={[styles.topStripIdle, { backgroundColor: borderCol }]} />
        )}

        {/* Row 01: Smart Alarm Toggle */}
        <View
          style={[
            styles.toggleRow,
            {
              borderBottomWidth: smartAlarmEnabled ? StyleSheet.hairlineWidth : 0,
              borderBottomColor: borderCol,
            },
          ]}
        >
          <View style={styles.toggleMeta}>
            <View style={styles.eyebrowRow}>
              <View
                style={[
                  styles.ledDot,
                  {
                    backgroundColor: smartAlarmEnabled ? theme.accent : theme.textMuted,
                    shadowColor: smartAlarmEnabled ? theme.accent : 'transparent',
                    shadowOpacity: smartAlarmEnabled ? 0.75 : 0,
                    shadowRadius: 5,
                    shadowOffset: { width: 0, height: 0 },
                  },
                ]}
              />
              <Text
                style={[
                  styles.eyebrow,
                  { color: smartAlarmEnabled ? theme.accent : theme.textMuted },
                ]}
              >
                {smartAlarmEnabled ? 'WINDOW ARMED' : 'SMART WAKE'}
              </Text>
              <Pressable
                onPress={() => {
                  haptic?.('light');
                  setShowInfo(true);
                }}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="How Smart Wake Window works"
                style={({ pressed }) => [
                  styles.infoKey,
                  {
                    backgroundColor: panelBg,
                    borderColor: borderCol,
                    opacity: pressed ? 0.55 : 1,
                  },
                ]}
              >
                <Ionicons name="information" size={11} color={theme.textSecondary} />
              </Pressable>
            </View>

            <Text style={[styles.rowTitle, { color: theme.text }]}>Smart Wake Window</Text>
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
            {/* Row 02: Precision Window Selector & Stepper */}
            <View style={[styles.windowSection, { borderBottomColor: borderCol }]}>
              <View style={styles.windowHeader}>
                <View>
                  <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
                    WAKE WINDOW
                  </Text>
                  <Text style={[styles.windowReadout, { color: theme.text }]}>
                    {smartWindow}
                    <Text style={[styles.windowUnit, { color: theme.accent }]}> MIN</Text>
                  </Text>
                </View>

                <View style={styles.stepRow}>
                  <Pressable
                    onPress={() => handleStepWindow(-5)}
                    disabled={smartWindow <= MIN_WINDOW}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Decrease wake window by 5 minutes"
                    style={({ pressed }) => [
                      styles.stepBtn,
                      {
                        backgroundColor: panelBg,
                        borderColor: borderCol,
                        opacity: smartWindow <= MIN_WINDOW ? 0.35 : pressed ? 0.6 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.stepText, { color: theme.textSecondary }]}>-5m</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleStepWindow(5)}
                    disabled={smartWindow >= MAX_WINDOW}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Increase wake window by 5 minutes"
                    style={({ pressed }) => [
                      styles.stepBtn,
                      {
                        backgroundColor: panelBg,
                        borderColor: borderCol,
                        opacity: smartWindow >= MAX_WINDOW ? 0.35 : pressed ? 0.6 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.stepText, { color: theme.textSecondary }]}>+5m</Text>
                  </Pressable>
                </View>
              </View>

              {/* Sliding Liquid Glass Window Presets */}
              <GlassSegmentedControl
                options={WINDOW_PRESETS.map((minutes) => ({ key: minutes, label: `${minutes}m` }))}
                value={smartWindow}
                onChange={(minutes) => handleSelectPreset(minutes)}
                theme={theme}
                height={38}
                accentTint
                style={{ marginTop: 4 }}
              />

              {/* Calibration Range Rail */}
              <View style={styles.railBlock}>
                <View style={styles.railLabels}>
                  <Text style={[styles.railLabel, { color: theme.accent }]}>
                    -{smartWindow}M EARLY
                  </Text>
                  <Text style={[styles.railLabel, { color: theme.textMuted }]}>SET TIME</Text>
                </View>
                <View
                  style={[
                    styles.railTrack,
                    {
                      backgroundColor: panelBg,
                      borderColor: borderCol,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.railActiveSpan,
                      {
                        width: `${Math.round(windowRatio * 100)}%`,
                        backgroundColor: withAlpha(theme.accent, isLight ? 0.22 : 0.28),
                        borderColor: withAlpha(theme.accent, 0.55),
                      },
                    ]}
                  />
                  <View pointerEvents="none" style={styles.railTickRow}>
                    {RAIL_TICKS.map((tick) => (
                      <View
                        key={tick}
                        style={[
                          styles.railTick,
                          {
                            backgroundColor:
                              tick === RAIL_TICKS.length - 1
                                ? theme.accent
                                : isLight
                                  ? 'rgba(60, 60, 67, 0.22)'
                                  : 'rgba(255,255,255,0.22)',
                            height: tick === 0 || tick === RAIL_TICKS.length - 1 ? 10 : 6,
                          },
                        ]}
                      />
                    ))}
                  </View>
                </View>
              </View>
            </View>

            {/* Row 03: Explanation Readout */}
            <View
              style={[
                styles.explainRow,
                { backgroundColor: panelBg },
              ]}
            >
              <View style={[styles.explainRail, { backgroundColor: theme.accent }]} />
              <View style={styles.explainBody}>
                <Text style={[styles.explainEyebrow, { color: theme.textMuted }]}>
                  DETERMINISTIC SCHEDULE
                </Text>
                <Text style={[styles.rowSubInline, { color: theme.textSecondary }]}>
                  This alarm may ring anywhere between{' '}
                  <Text style={[styles.inlineEmphasis, { color: theme.text }]}>
                    {smartWindow} minutes early
                  </Text>{' '}
                  and its set time. The exact moment is fixed per day, so it will not jump around
                  between app opens.
                </Text>
              </View>
            </View>
          </>
        )}
      </View>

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

            <View style={[styles.infoHeader, { borderBottomColor: borderCol }]}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <View style={styles.eyebrowRow}>
                  <View style={[styles.ledDot, { backgroundColor: theme.accent }]} />
                  <Text style={[styles.eyebrow, { color: theme.accent }]}>SYSTEM BRIEF</Text>
                </View>
                <Text style={[styles.infoTitle, { color: theme.text }]}>
                  How Smart Wake Window Works
                </Text>
              </View>
              <Pressable
                onPress={() => setShowInfo(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={({ pressed }) => [
                  styles.closeKey,
                  {
                    backgroundColor: panelBg,
                    borderColor: borderCol,
                    opacity: pressed ? 0.55 : 1,
                  },
                ]}
              >
                <Ionicons name="close" size={18} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[styles.infoContent, { paddingBottom: sheetBottomPad }]}
              showsVerticalScrollIndicator={false}
            >
              <View
                style={[
                  styles.infoRack,
                  { backgroundColor: panelBg, borderColor: borderCol },
                ]}
              >
                <View style={[styles.infoSection, { borderBottomColor: borderCol }]}>
                  <Text style={[styles.infoIndex, { color: theme.accent }]}>WAKE EARLIER</Text>
                  <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Wake Earlier</Text>
                  <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                    Instead of always ringing at the exact set time, Smart Wake Window picks a
                    moment inside the window you choose (for example, anywhere in the 30 minutes
                    before 7:00 AM) and rings you there. Waking a little earlier in a lighter
                    phase often feels more natural than a hard stop at the top of the hour.
                  </Text>
                </View>

                <View style={[styles.infoSection, { borderBottomColor: borderCol }]}>
                  <Text style={[styles.infoIndex, { color: theme.accent }]}>REPEATABLE</Text>
                  <Text style={[styles.infoSectionTitle, { color: theme.text }]}>
                    Consistent, Not Random Every Time
                  </Text>
                  <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                    The ring moment is derived from the alarm and the date, so it stays the same if
                    you reopen the app or the alarm is rescheduled. It only differs between different
                    alarms and different days.
                  </Text>
                </View>

                <View style={[styles.infoSection, { borderBottomWidth: 0 }]}>
                  <Text style={[styles.infoIndex, { color: theme.success }]}>LOCAL ONLY</Text>
                  <Text style={[styles.infoSectionTitle, { color: theme.text }]}>Privacy</Text>
                  <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                    No sensors, microphones, or sleep tracking are used. Everything is computed
                    locally on your device from the alarm time and your window setting.
                  </Text>
                </View>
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
  rack: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  topStrip: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  topStripIdle: {
    height: 1,
    width: '100%',
    opacity: 0.45,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  toggleMeta: {
    flex: 1,
    paddingRight: 12,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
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
  infoKey: {
    width: 18,
    height: 18,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
  },
  windowSection: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  windowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
  },
  windowReadout: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  windowUnit: {
    fontSize: 11,
    letterSpacing: 1.2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    minWidth: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  presetGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    flex: 1,
    height: 34,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  presetText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  railBlock: {
    gap: 5,
  },
  railLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  railLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  railTrack: {
    height: 16,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  railActiveSpan: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    borderLeftWidth: 2,
  },
  railTickRow: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
  railTick: {
    width: 1.5,
    borderRadius: 1,
  },
  explainRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  explainRail: {
    width: 3,
  },
  explainBody: {
    flex: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 4,
  },
  explainEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.3,
  },
  rowSubInline: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  inlineEmphasis: {
    fontFamily: 'Ubuntu_700Bold',
  },
  infoBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  infoSheet: {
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
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.5,
  },
  closeKey: {
    width: 34,
    height: 34,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  infoRack: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  infoSection: {
    padding: 15,
    gap: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoIndex: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  infoSectionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
  infoText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    lineHeight: 19,
  },
});
