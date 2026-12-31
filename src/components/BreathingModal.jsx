import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle as SvgCircle,
  Line as SvgLine,
} from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { audioEngine } from '../services/audioEngine';
import { isLightSurface, withAlpha } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const DIAL_SIZE = 276;
const DIAL_CENTER = DIAL_SIZE / 2;
const DIAL_OUTER_R = 130;

const DIAL_TICKS = Array.from({ length: 60 }, (_, idx) => {
  const angleRad = ((idx * 6 - 90) * Math.PI) / 180;
  const isMajor = idx % 5 === 0;
  const isCardinal = idx % 15 === 0;
  const outer = DIAL_OUTER_R;
  const inner = isCardinal ? DIAL_OUTER_R - 14 : isMajor ? DIAL_OUTER_R - 9 : DIAL_OUTER_R - 5;
  return {
    idx,
    isMajor,
    isCardinal,
    x1: DIAL_CENTER + inner * Math.cos(angleRad),
    y1: DIAL_CENTER + inner * Math.sin(angleRad),
    x2: DIAL_CENTER + outer * Math.cos(angleRad),
    y2: DIAL_CENTER + outer * Math.sin(angleRad),
  };
});

const BREATH_PATTERNS = [
  {
    id: '478',
    code: '01',
    name: '4-7-8 Sleep',
    subtitle: 'Slow your heart rate & drift off',
    icon: 'moon-outline',
    toneKey: 'accent',
    phases: [
      { key: 'inhale', label: 'Inhale', seconds: 4, scale: 1.18 },
      { key: 'hold1', label: 'Hold', seconds: 7, scale: 1.18 },
      { key: 'exhale', label: 'Exhale', seconds: 8, scale: 0.78 },
    ],
  },
  {
    id: 'box',
    code: '02',
    name: 'Box Calm',
    subtitle: 'Sharp focus & steady nervous system',
    icon: 'square-outline',
    toneKey: 'success',
    phases: [
      { key: 'inhale', label: 'Inhale', seconds: 4, scale: 1.16 },
      { key: 'hold1', label: 'Hold', seconds: 4, scale: 1.16 },
      { key: 'exhale', label: 'Exhale', seconds: 4, scale: 0.78 },
      { key: 'hold2', label: 'Rest', seconds: 4, scale: 0.78 },
    ],
  },
  {
    id: 'coherent',
    code: '03',
    name: 'Energize',
    subtitle: 'Balanced morning wake-up breath',
    icon: 'sunny-outline',
    toneKey: 'warning',
    phases: [
      { key: 'inhale', label: 'Inhale', seconds: 5, scale: 1.18 },
      { key: 'exhale', label: 'Exhale', seconds: 5, scale: 0.78 },
    ],
  },
];

const getPatternColors = (patternItem, theme) => {
  if (patternItem.toneKey === 'success') {
    return {
      accent: theme.success,
      accentEnd: theme.info || theme.success,
    };
  }
  if (patternItem.toneKey === 'warning') {
    return {
      accent: theme.warning,
      accentEnd: theme.secondary || theme.warning,
    };
  }
  return {
    accent: theme.accent,
    accentEnd: theme.accentGradEnd || theme.accent,
  };
};

export default function BreathingModal({ visible, onClose, theme, haptic }) {
  const insets = useSafeAreaInsets();
  const [patternId, setPatternId] = useState('478');
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cycles, setCycles] = useState(0);
  const [hapticCues, setHapticCues] = useState(true);

  const orbScale = useRef(new Animated.Value(0.84)).current;
  const haloPulse = useRef(new Animated.Value(0.32)).current;
  const animRef = useRef(null);
  const phaseEndRef = useRef(0);
  const phaseIdxRef = useRef(0);

  const pattern = useMemo(
    () => BREATH_PATTERNS.find((p) => p.id === patternId) || BREATH_PATTERNS[0],
    [patternId]
  );
  const activePhase = pattern.phases[phaseIdx] || pattern.phases[0];

  const stopAnimation = useCallback(() => {
    if (animRef.current) {
      animRef.current.stop();
      animRef.current = null;
    }
  }, []);

  const animatePhase = useCallback(
    (phase) => {
      stopAnimation();
      const durationMs = Math.max(400, phase.seconds * 1000);
      animRef.current = Animated.parallel([
        Animated.timing(orbScale, {
          toValue: phase.scale,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(haloPulse, {
          toValue: phase.key === 'exhale' || phase.key === 'hold2' ? 0.25 : 0.85,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
      animRef.current.start();
    },
    [haloPulse, orbScale, stopAnimation]
  );

  const resetSession = useCallback(
    (nextPattern = pattern) => {
      stopAnimation();
      setRunning(false);
      phaseIdxRef.current = 0;
      setPhaseIdx(0);
      setSecondsLeft(nextPattern.phases[0].seconds);
      setCycles(0);
      Animated.spring(orbScale, {
        toValue: 0.84,
        friction: 7,
        tension: 65,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
      Animated.timing(haloPulse, {
        toValue: 0.32,
        duration: 280,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    },
    [haloPulse, orbScale, pattern, stopAnimation]
  );

  useEffect(() => {
    if (!visible) {
      resetSession();
    }
  }, [visible, resetSession]);

  useEffect(() => {
    if (!running) return;

    const first = pattern.phases[phaseIdxRef.current] || pattern.phases[0];
    phaseEndRef.current = Date.now() + first.seconds * 1000;
    animatePhase(first);
    if (hapticCues) {
      audioEngine.triggerHaptic('light', true);
    }

    const timer = setInterval(() => {
      const remainingMs = phaseEndRef.current - Date.now();
      if (remainingMs <= 0) {
        const nextIdx = (phaseIdxRef.current + 1) % pattern.phases.length;
        if (nextIdx === 0) {
          setCycles((c) => c + 1);
        }
        phaseIdxRef.current = nextIdx;
        setPhaseIdx(nextIdx);
        const nextPhase = pattern.phases[nextIdx];
        phaseEndRef.current = Date.now() + nextPhase.seconds * 1000;
        setSecondsLeft(nextPhase.seconds);
        animatePhase(nextPhase);
        if (hapticCues) {
          audioEngine.triggerHaptic(nextIdx === 0 ? 'medium' : 'tick', true);
        }
      } else {
        setSecondsLeft(Math.max(1, Math.ceil(remainingMs / 1000)));
      }
    }, 120);

    return () => {
      clearInterval(timer);
      stopAnimation();
    };
  }, [running, pattern, animatePhase, hapticCues, stopAnimation]);

  const handlePatternChange = (next) => {
    haptic?.('light');
    setPatternId(next.id);
    resetSession(next);
  };

  const handleToggle = () => {
    haptic?.(running ? 'light' : 'medium');
    if (running) {
      stopAnimation();
      setRunning(false);
    } else {
      phaseIdxRef.current = phaseIdx;
      setRunning(true);
    }
  };

  const { accent, accentEnd } = getPatternColors(pattern, theme);
  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.bg || theme?.card);
  const surfaceBg = theme.bg;
  const panelBg = theme.card;
  const sunkenBg =
    theme.surfaceSunken || (isLight ? 'rgba(60, 60, 67, 0.045)' : 'rgba(0,0,0,0.34)');
  const borderCol = theme.cardBorder;
  const primaryFg = isLightSurface(accent) ? '#000000' : '#FFFFFF';
  const readoutNumber = String(running ? secondsLeft : pattern.phases[0].seconds).padStart(2, '0');

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          {
            backgroundColor: surfaceBg,
            paddingTop: Math.max(insets.top, 20) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 18,
          },
        ]}
      >
        {/* Top Accent Rail */}
        <LinearGradient
          pointerEvents="none"
          colors={[accent, accentEnd]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.topAccentRail}
        />

        {/* Top Instrument Bar */}
        <View style={[styles.topBar, { borderBottomColor: borderCol }]}>
          <View>
            <View style={styles.eyebrowRow}>
              <View
                style={[
                  styles.statusLed,
                  { backgroundColor: running ? accent : theme.textMuted },
                ]}
              />
              <Text style={[styles.eyebrow, { color: accent }]}>
                PRECISION BREATH PACER
              </Text>
            </View>
            <Text style={[styles.title, { color: theme.text }]}>{pattern.name}</Text>
          </View>

          <View style={styles.topRight}>
            <Pressable
              onPress={() => {
                haptic?.('light');
                setHapticCues((v) => !v);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Toggle haptic breathing cues"
              accessibilityState={{ selected: hapticCues }}
              style={({ pressed }) => [
                styles.topKeyBtn,
                {
                  backgroundColor: hapticCues
                    ? withAlpha(accent, isLight ? 0.12 : 0.18)
                    : panelBg,
                  borderColor: hapticCues ? withAlpha(accent, 0.52) : borderCol,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              <Ionicons
                name={hapticCues ? 'pulse' : 'pulse-outline'}
                size={18}
                color={hapticCues ? accent : theme.textMuted}
              />
            </Pressable>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close breathing studio"
              style={({ pressed }) => [
                styles.topKeyBtn,
                {
                  backgroundColor: panelBg,
                  borderColor: borderCol,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              <Ionicons name="close" size={19} color={theme.text} />
            </Pressable>
          </View>
        </View>

        {/* Tactile Pattern Selector Keys */}
        <View style={styles.patternRow}>
          {BREATH_PATTERNS.map((item) => {
            const active = item.id === pattern.id;
            const itemColors = getPatternColors(item, theme);
            return (
              <Pressable
                key={item.id}
                onPress={() => handlePatternChange(item)}
                accessibilityRole="button"
                accessibilityLabel={`Select ${item.name} pattern`}
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.patternKey,
                  {
                    backgroundColor: active
                      ? withAlpha(itemColors.accent, isLight ? 0.1 : 0.16)
                      : sunkenBg,
                    borderColor: active ? withAlpha(itemColors.accent, 0.58) : borderCol,
                    borderTopColor: active ? itemColors.accent : borderCol,
                    borderTopWidth: active ? 2 : 1,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
              >
                <View style={styles.patternKeyTop}>
                  <Text style={[styles.patternCode, { color: theme.textMuted }]}>
                    {item.code}
                  </Text>
                  <View
                    style={[
                      styles.patternLed,
                      {
                        backgroundColor: active
                          ? itemColors.accent
                          : withAlpha(theme.textMuted, 0.28),
                      },
                    ]}
                  />
                </View>
                <View style={styles.patternLabelLine}>
                  <Ionicons
                    name={item.icon}
                    size={13}
                    color={active ? itemColors.accent : theme.textMuted}
                  />
                  <Text
                    style={[
                      styles.patternText,
                      { color: active ? theme.text : theme.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Precision Geometric Pacer Dial */}
        <View style={styles.dialStage}>
          {/* Stationary SVG Bezel & 60 Hairline Tick Marks */}
          <View pointerEvents="none" style={styles.bezelWrap}>
            <Svg width={DIAL_SIZE} height={DIAL_SIZE} viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}>
              {/* Outer hairline bezel */}
              <SvgCircle
                cx={DIAL_CENTER}
                cy={DIAL_CENTER}
                r={DIAL_OUTER_R}
                stroke={borderCol}
                strokeWidth={1}
                fill="none"
              />
              {/* Inner dashed calibration ring */}
              <SvgCircle
                cx={DIAL_CENTER}
                cy={DIAL_CENTER}
                r={DIAL_OUTER_R - 26}
                stroke={theme.textMuted}
                strokeOpacity={0.28}
                strokeWidth={1}
                strokeDasharray="2 5"
                fill="none"
              />
              {/* Cardinal crosshair lines */}
              <SvgLine
                x1={DIAL_CENTER}
                y1={2}
                x2={DIAL_CENTER}
                y2={30}
                stroke={accent}
                strokeWidth={1.5}
              />
              <SvgLine
                x1={DIAL_CENTER}
                y1={DIAL_SIZE - 30}
                x2={DIAL_CENTER}
                y2={DIAL_SIZE - 2}
                stroke={theme.textMuted}
                strokeOpacity={0.45}
                strokeWidth={1}
              />
              <SvgLine
                x1={2}
                y1={DIAL_CENTER}
                x2={30}
                y2={DIAL_CENTER}
                stroke={theme.textMuted}
                strokeOpacity={0.45}
                strokeWidth={1}
              />
              <SvgLine
                x1={DIAL_SIZE - 30}
                y1={DIAL_CENTER}
                x2={DIAL_SIZE - 2}
                y2={DIAL_CENTER}
                stroke={theme.textMuted}
                strokeOpacity={0.45}
                strokeWidth={1}
              />
              {/* 60 radial precision ticks */}
              {DIAL_TICKS.map((tick) => (
                <SvgLine
                  key={tick.idx}
                  x1={tick.x1}
                  y1={tick.y1}
                  x2={tick.x2}
                  y2={tick.y2}
                  stroke={
                    tick.idx === 0
                      ? accent
                      : tick.isCardinal
                      ? theme.text
                      : tick.isMajor
                      ? theme.textSecondary
                      : theme.textMuted
                  }
                  strokeOpacity={
                    tick.idx === 0 ? 1 : tick.isCardinal ? 0.72 : tick.isMajor ? 0.5 : 0.25
                  }
                  strokeWidth={tick.isCardinal ? 1.5 : tick.isMajor ? 1.2 : 0.8}
                />
              ))}
            </Svg>
          </View>

          {/* Animated Sharp Geometric Indicator Ring */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pacerOuterRing,
              {
                borderColor: accent,
                opacity: haloPulse,
                transform: [{ scale: orbScale }],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pacerFillDisc,
              {
                backgroundColor: withAlpha(accent, isLight ? 0.14 : 0.18),
                borderColor: withAlpha(accent, 0.7),
                transform: [{ scale: orbScale }],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pacerInnerRing,
              {
                borderColor: withAlpha(accentEnd, 0.5),
                opacity: haloPulse,
                transform: [{ scale: orbScale }],
              },
            ]}
          />

          {/* Crisp Stationary Matte Readout Core */}
          <View
            pointerEvents="none"
            style={[
              styles.readoutCore,
              {
                backgroundColor: panelBg,
                borderColor: running ? withAlpha(accent, 0.6) : borderCol,
              },
            ]}
          >
            <View style={styles.corePhaseLine}>
              <View
                style={[
                  styles.coreLed,
                  { backgroundColor: running ? accent : theme.textMuted },
                ]}
              />
              <Text
                style={[
                  styles.phaseText,
                  { color: running ? accent : theme.textMuted },
                ]}
              >
                {running ? activePhase.label.toUpperCase() : 'READY'}
              </Text>
            </View>
            <Text style={[styles.phaseCount, { color: theme.text }]}>
              {readoutNumber}
            </Text>
            <Text style={[styles.coreUnit, { color: theme.textMuted }]}>
              {running ? 'SEC' : `CYC ${String(cycles).padStart(2, '0')}`}
            </Text>
          </View>
        </View>

        {/* Session Progress Strip & Telemetry Rack */}
        <View style={styles.metaBlock}>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {pattern.subtitle}
          </Text>

          {/* Proportional Phase Progress Strip */}
          <View
            style={[
              styles.progressStrip,
              { backgroundColor: sunkenBg, borderColor: borderCol },
            ]}
          >
            {pattern.phases.map((p, idx) => {
              const isCurrent = running && idx === phaseIdx;
              const isDone = running && idx < phaseIdx;
              return (
                <View
                  key={`seg_${p.key}`}
                  style={[
                    styles.progressSeg,
                    {
                      flex: p.seconds,
                      backgroundColor: isCurrent
                        ? accent
                        : isDone
                        ? withAlpha(accent, 0.45)
                        : withAlpha(theme.textMuted, 0.16),
                    },
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.tempoRow}>
            {pattern.phases.map((p, idx) => {
              const isCurrent = running && idx === phaseIdx;
              return (
                <View
                  key={p.key}
                  style={[
                    styles.tempoChip,
                    {
                      backgroundColor: isCurrent
                        ? withAlpha(accent, isLight ? 0.14 : 0.2)
                        : sunkenBg,
                      borderColor: isCurrent ? withAlpha(accent, 0.6) : borderCol,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tempoChipText,
                      { color: isCurrent ? accent : theme.textMuted },
                    ]}
                  >
                    {p.label.toUpperCase()} {p.seconds}S
                  </Text>
                </View>
              );
            })}
          </View>

          <View
            style={[
              styles.sessionStrip,
              { backgroundColor: sunkenBg, borderColor: borderCol },
            ]}
          >
            <Text style={[styles.cycleText, { color: theme.textMuted }]}>
              {cycles === 0
                ? 'Complete 3–5 cycles for best effect'
                : `${cycles} ${cycles === 1 ? 'cycle' : 'cycles'} completed`}
            </Text>
            <View style={styles.cycleDots}>
              {[1, 2, 3, 4, 5].map((dot) => (
                <View
                  key={dot}
                  style={[
                    styles.cycleDot,
                    {
                      backgroundColor:
                        dot <= cycles ? accent : withAlpha(theme.textMuted, 0.26),
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        </View>

        {/* Tactile Hardware Bottom Controls */}
        <View style={styles.controls}>
          <Pressable
            onPress={() => {
              haptic?.('light');
              resetSession();
            }}
            accessibilityRole="button"
            accessibilityLabel="Reset breathing session"
            style={({ pressed }) => [
              styles.resetKey,
              {
                backgroundColor: panelBg,
                borderColor: borderCol,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              },
            ]}
          >
            <Ionicons name="refresh" size={19} color={theme.textSecondary} />
          </Pressable>

          <Pressable
            onPress={handleToggle}
            accessibilityRole="button"
            accessibilityLabel={running ? 'Pause breathing' : 'Start breathing'}
            style={({ pressed }) => [
              styles.primaryKey,
              { transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
          >
            <LinearGradient
              colors={[accent, accentEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryGrad}
            >
              <Ionicons
                name={running ? 'pause' : 'play'}
                size={18}
                color={primaryFg}
              />
              <Text style={[styles.primaryText, { color: primaryFg }]}>
                {running ? 'Pause' : cycles > 0 ? 'Continue' : 'Begin Session'}
              </Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  topAccentRail: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  statusLed: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  eyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.6,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 25,
    letterSpacing: -0.9,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topKeyBtn: {
    width: 38,
    height: 38,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  patternRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  patternKey: {
    flex: 1,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 9,
    paddingHorizontal: 8,
    gap: 5,
  },
  patternKeyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  patternCode: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  patternLed: {
    width: 5,
    height: 5,
    borderRadius: 999,
  },
  patternLabelLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  patternText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    flexShrink: 1,
  },
  dialStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: DIAL_SIZE + 12,
  },
  bezelWrap: {
    position: 'absolute',
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pacerOuterRing: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pacerFillDisc: {
    position: 'absolute',
    width: 168,
    height: 168,
    borderRadius: 84,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pacerInnerRing: {
    position: 'absolute',
    width: 142,
    height: 142,
    borderRadius: 71,
    borderWidth: StyleSheet.hairlineWidth,
  },
  readoutCore: {
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  corePhaseLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  coreLed: {
    width: 5,
    height: 5,
    borderRadius: 999,
  },
  phaseText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.6,
  },
  phaseCount: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: -2.0,
    fontVariant: ['tabular-nums'],
  },
  coreUnit: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 1.3,
    fontVariant: ['tabular-nums'],
  },
  metaBlock: {
    alignItems: 'center',
    gap: 11,
    marginBottom: 16,
  },
  subtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
  progressStrip: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 1.5,
    flexDirection: 'row',
    gap: 3,
  },
  progressSeg: {
    height: '100%',
    borderRadius: 2,
  },
  tempoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 7,
  },
  tempoChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tempoChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  sessionStrip: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cycleText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  cycleDots: {
    flexDirection: 'row',
    gap: 4,
  },
  cycleDot: {
    width: 7,
    height: 7,
    borderRadius: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resetKey: {
    width: 52,
    height: 52,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryKey: {
    flex: 1,
    height: 52,
    borderRadius: 20,
    overflow: 'hidden',
  },
  primaryGrad: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
    letterSpacing: 0.3,
  },
});
