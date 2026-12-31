import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import PrecisionRing from './PrecisionRing';
import {
  GlassButton,
  GlassIconButton,
  GlassPress,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from './LiquidGlass';
import { audioEngine } from '../services/audioEngine';
import { DEFAULT_MORNING_ROUTINE } from '../services/storage';
import { formatTimerRemaining } from '../utils/time';

/**
 * Apple iOS 26 Liquid Glass chained Morning Routine Timer Flow.
 * Runs step-by-step countdowns after dismissing an alarm (or anytime from Settings).
 */
export default function MorningRoutineModal({
  visible,
  onClose,
  theme,
  steps = DEFAULT_MORNING_ROUTINE,
  onUpdateSteps,
  haptic,
}) {
  const safeSteps = useMemo(
    () => (Array.isArray(steps) && steps.length > 0 ? steps : DEFAULT_MORNING_ROUTINE),
    [steps]
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [remaining, setRemaining] = useState(safeSteps[0]?.seconds || 120);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [editing, setEditing] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMins, setNewMins] = useState('2');
  const tickRef = useRef(null);

  const isDark = theme?.isDark !== false;
  const accent = theme?.accent || '#0A84FF';
  const success = theme?.success || '#30D158';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textMuted = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.60)' : '#63636A');
  const currentStep = safeSteps[Math.min(stepIndex, safeSteps.length - 1)] || safeSteps[0];
  const stepColor = currentStep?.color || accent;

  useEffect(() => {
    if (visible) {
      setStepIndex(0);
      setRemaining(safeSteps[0]?.seconds || 120);
      setRunning(true);
      setDone(false);
      setEditing(false);
    } else {
      setRunning(false);
      if (tickRef.current) clearInterval(tickRef.current);
    }
  }, [visible, safeSteps]);

  useEffect(() => {
    if (!visible || !running || done || editing) {
      if (tickRef.current) clearInterval(tickRef.current);
      return;
    }
    tickRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          haptic?.('success');
          audioEngine.previewAlarmSound('zen', 0.55);
          if (stepIndex + 1 < safeSteps.length) {
            const nextIdx = stepIndex + 1;
            setStepIndex(nextIdx);
            return safeSteps[nextIdx].seconds || 120;
          }
          setRunning(false);
          setDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [visible, running, done, editing, stepIndex, safeSteps, haptic]);

  const handleSkip = () => {
    haptic?.('light');
    if (stepIndex + 1 < safeSteps.length) {
      const nextIdx = stepIndex + 1;
      setStepIndex(nextIdx);
      setRemaining(safeSteps[nextIdx].seconds || 120);
    } else {
      setRunning(false);
      setDone(true);
    }
  };

  const handleAddStep = () => {
    const title = newTitle.trim();
    if (!title) return;
    const mins = Math.max(1, Math.min(60, parseInt(newMins, 10) || 2));
    const next = [
      ...safeSteps,
      {
        id: `step_${Date.now().toString(36)}`,
        title,
        seconds: mins * 60,
        icon: 'checkmark-circle-outline',
        color: accent,
      },
    ];
    onUpdateSteps?.(next);
    setNewTitle('');
    setNewMins('2');
    haptic?.('success');
  };

  const handleRemoveStep = (id) => {
    if (safeSteps.length <= 1) return;
    const next = safeSteps.filter((s) => s.id !== id);
    onUpdateSteps?.(next);
    haptic?.('light');
  };

  if (!visible) return null;

  const progress =
    currentStep?.seconds > 0
      ? Math.max(0, Math.min(1, remaining / currentStep.seconds))
      : 0;
  const totalMins = Math.round(
    safeSteps.reduce((acc, s) => acc + (Number(s.seconds) || 60), 0) / 60
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: isDark ? '#02040A' : '#EEF2F8' }]}>
        <LiquidBackdrop theme={theme} secondaryColor={stepColor} intensity={1.25} />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <LiquidGlass
            tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'}
            intensity="elevated"
            radius={32}
            accentColor={done ? success : stepColor}
            useBlur
          >
            <LinearGradient
              pointerEvents="none"
              colors={[withAlpha(done ? success : stepColor, isDark ? 0.18 : 0.1), 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0.7 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.cardBody}>
              <View style={styles.topRow}>
                <View>
                  <Text style={[styles.eyebrow, { color: done ? success : stepColor }]}>
                    {done ? 'COMPLETE' : `STEP ${stepIndex + 1} OF ${safeSteps.length} · ${totalMins}M TOTAL`}
                  </Text>
                  <Text style={[styles.title, { color: textColor }]}>
                    {done ? 'Routine Complete!' : editing ? 'Edit Routine' : currentStep.title}
                  </Text>
                </View>
                <View style={styles.topActions}>
                  {!done && (
                    <GlassIconButton
                      icon={editing ? 'checkmark' : 'create-outline'}
                      size={18}
                      diameter={38}
                      theme={theme}
                      color={accent}
                      onPress={() => {
                        haptic?.('light');
                        setEditing((prev) => !prev);
                      }}
                      accessibilityLabel={editing ? 'Done editing' : 'Edit steps'}
                    />
                  )}
                  <GlassIconButton
                    icon="close"
                    size={18}
                    diameter={38}
                    theme={theme}
                    color={textMuted}
                    onPress={onClose}
                    accessibilityLabel="Close routine"
                  />
                </View>
              </View>

              {done ? (
                <View style={styles.doneWrap}>
                  <View style={[styles.doneCircle, { backgroundColor: withAlpha(success, 0.2) }]}>
                    <Ionicons name="checkmark-done" size={44} color={success} />
                  </View>
                  <Text style={[styles.doneText, { color: textMuted }]}>
                    You crushed all {safeSteps.length} morning steps. Have a productive day!
                  </Text>
                  <GlassButton
                    label="Finish"
                    variant="primary"
                    theme={theme}
                    onPress={onClose}
                    fullWidth
                  />
                </View>
              ) : editing ? (
                <View style={styles.editWrap}>
                  {safeSteps.map((st, idx) => (
                    <View
                      key={st.id}
                      style={[
                        styles.editRow,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' },
                      ]}
                    >
                      <Ionicons name={st.icon || 'ellipse-outline'} size={18} color={st.color || accent} />
                      <Text style={[styles.editTitle, { color: textColor }]} numberOfLines={1}>
                        {idx + 1}. {st.title}
                      </Text>
                      <Text style={[styles.editDur, { color: textMuted }]}>
                        {Math.round(st.seconds / 60)}m
                      </Text>
                      <GlassIconButton
                        icon="trash-outline"
                        size={15}
                        diameter={30}
                        theme={theme}
                        color={theme?.danger || '#FF453A'}
                        onPress={() => handleRemoveStep(st.id)}
                      />
                    </View>
                  ))}

                  <View style={styles.addRow}>
                    <TextInput
                      value={newTitle}
                      onChangeText={setNewTitle}
                      placeholder="New step (e.g. Journal)"
                      placeholderTextColor={textMuted}
                      style={[
                        styles.input,
                        {
                          flex: 1,
                          color: textColor,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                        },
                      ]}
                    />
                    <TextInput
                      value={newMins}
                      onChangeText={setNewMins}
                      keyboardType="number-pad"
                      maxLength={2}
                      placeholder="m"
                      placeholderTextColor={textMuted}
                      style={[
                        styles.input,
                        {
                          width: 54,
                          textAlign: 'center',
                          color: textColor,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                        },
                      ]}
                    />
                    <GlassIconButton
                      icon="add"
                      size={20}
                      diameter={42}
                      theme={theme}
                      active
                      onPress={handleAddStep}
                    />
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.ringCenterWrap}>
                    <PrecisionRing
                      size={196}
                      strokeWidth={12}
                      progress={progress}
                      color={stepColor}
                      secondaryColor={accent}
                      trackColor={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.08)'}
                      active={running}
                      gradientId="routineRing"
                    >
                      <View style={styles.ringInner}>
                        <Ionicons name={currentStep.icon || 'sparkles-outline'} size={24} color={stepColor} />
                        <Text style={[styles.timerDigits, { color: textColor }]}>
                          {formatTimerRemaining(remaining)}
                        </Text>
                        <Text style={[styles.timerState, { color: textMuted }]}>
                          {running ? 'In progress' : 'Paused'}
                        </Text>
                      </View>
                    </PrecisionRing>
                  </View>

                  {/* Mini step queue pills */}
                  <View style={styles.stepQueue}>
                    {safeSteps.map((st, idx) => {
                      const active = idx === stepIndex;
                      const past = idx < stepIndex;
                      return (
                        <GlassPress
                          key={st.id}
                          onPress={() => {
                            haptic?.('light');
                            setStepIndex(idx);
                            setRemaining(st.seconds || 120);
                          }}
                          style={[
                            styles.queuePill,
                            {
                              backgroundColor: active
                                ? withAlpha(stepColor, isDark ? 0.24 : 0.16)
                                : past
                                  ? withAlpha(success, 0.14)
                                  : isDark
                                    ? 'rgba(255,255,255,0.06)'
                                    : 'rgba(0,0,0,0.05)',
                              borderColor: active ? withAlpha(stepColor, 0.5) : 'transparent',
                            },
                          ]}
                        >
                          <Ionicons
                            name={past ? 'checkmark-circle' : st.icon || 'ellipse-outline'}
                            size={14}
                            color={past ? success : active ? stepColor : textMuted}
                          />
                          <Text
                            style={[
                              styles.queueText,
                              { color: active ? stepColor : past ? success : textMuted },
                            ]}
                            numberOfLines={1}
                          >
                            {st.title}
                          </Text>
                        </GlassPress>
                      );
                    })}
                  </View>

                  <View style={styles.controlsRow}>
                    <GlassIconButton
                      icon={running ? 'pause' : 'play'}
                      size={24}
                      diameter={58}
                      theme={theme}
                      active
                      onPress={() => {
                        haptic?.('medium');
                        setRunning((prev) => !prev);
                      }}
                    />
                    <GlassButton
                      label={stepIndex + 1 < safeSteps.length ? 'Next Step' : 'Complete'}
                      icon="arrow-forward"
                      variant="glass"
                      theme={theme}
                      onPress={handleSkip}
                      style={{ flex: 1 }}
                    />
                  </View>
                </>
              )}
            </View>
          </LiquidGlass>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  cardBody: {
    padding: 22,
    gap: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  eyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 24,
    letterSpacing: -0.4,
  },
  ringCenterWrap: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  ringInner: {
    alignItems: 'center',
    gap: 4,
  },
  timerDigits: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 38,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  timerState: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  stepQueue: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  queuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  queueText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    maxWidth: 120,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  doneWrap: {
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
  },
  doneCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  editWrap: {
    gap: 10,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
  },
  editTitle: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  editDur: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  input: {
    height: 42,
    borderRadius: 14,
    paddingHorizontal: 12,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
});
