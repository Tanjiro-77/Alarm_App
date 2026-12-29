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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { audioEngine } from '../services/audioEngine';
import { isLightSurface, withAlpha } from './LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const BREATH_PATTERNS = [
  {
    id: '478',
    name: '4-7-8 Sleep',
    subtitle: 'Slow your heart rate & drift off',
    icon: 'moon-outline',
    color: '#8B7EF8',
    gradEnd: '#5B8DEF',
    phases: [
      { key: 'inhale', label: 'Inhale', seconds: 4, scale: 1.24 },
      { key: 'hold1', label: 'Hold', seconds: 7, scale: 1.24 },
      { key: 'exhale', label: 'Exhale', seconds: 8, scale: 0.72 },
    ],
  },
  {
    id: 'box',
    name: 'Box Calm',
    subtitle: 'Sharp focus & steady nervous system',
    icon: 'square-outline',
    color: '#4CC39B',
    gradEnd: '#38BDF8',
    phases: [
      { key: 'inhale', label: 'Inhale', seconds: 4, scale: 1.22 },
      { key: 'hold1', label: 'Hold', seconds: 4, scale: 1.22 },
      { key: 'exhale', label: 'Exhale', seconds: 4, scale: 0.72 },
      { key: 'hold2', label: 'Rest', seconds: 4, scale: 0.72 },
    ],
  },
  {
    id: 'coherent',
    name: 'Energize',
    subtitle: 'Balanced morning wake-up breath',
    icon: 'sunny-outline',
    color: '#F0B262',
    gradEnd: '#F27D52',
    phases: [
      { key: 'inhale', label: 'Inhale', seconds: 5, scale: 1.24 },
      { key: 'exhale', label: 'Exhale', seconds: 5, scale: 0.74 },
    ],
  },
];

export default function BreathingModal({ visible, onClose, theme, haptic }) {
  const insets = useSafeAreaInsets();
  const [patternId, setPatternId] = useState('478');
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cycles, setCycles] = useState(0);
  const [hapticCues, setHapticCues] = useState(true);

  const orbScale = useRef(new Animated.Value(0.84)).current;
  const haloPulse = useRef(new Animated.Value(0.35)).current;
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
          toValue: phase.key === 'exhale' || phase.key === 'hold2' ? 0.22 : 0.78,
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
        toValue: 0.35,
        duration: 300,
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

  const accent = pattern.color || theme.accent;
  const accentEnd = pattern.gradEnd || theme.accentGradEnd || accent;
  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.bg || theme?.card);
  const glassSurface = isLight ? 'rgba(255,255,255,0.74)' : 'rgba(255,255,255,0.08)';
  const glassBorder = isLight ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.16)';
  const specularPeak = isLight ? 'rgba(255,255,255,0.96)' : 'rgba(255,255,255,0.44)';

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
            backgroundColor: isLight ? theme.bg : '#070A12',
            paddingTop: Math.max(insets.top, 20) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 20,
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[withAlpha(accent, isLight ? 0.14 : 0.2), 'transparent', withAlpha(accentEnd, isLight ? 0.12 : 0.16)]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Top Bar */}
        <View style={styles.topBar}>
          <View>
            <Text style={[styles.eyebrow, { color: accent }]}>BREATHING STUDIO</Text>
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
              style={({ pressed }) => [
                styles.topIconBtn,
                {
                  backgroundColor: hapticCues ? withAlpha(accent, isLight ? 0.16 : 0.22) : glassSurface,
                  borderColor: hapticCues ? withAlpha(accent, 0.42) : glassBorder,
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', specularPeak, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.iconSpecularTop}
              />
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
                styles.topIconBtn,
                {
                  backgroundColor: glassSurface,
                  borderColor: glassBorder,
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', specularPeak, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.iconSpecularTop}
              />
              <Ionicons name="close" size={20} color={theme.text} />
            </Pressable>
          </View>
        </View>

        {/* Pattern Selector Pills */}
        <View style={styles.patternRow}>
          {BREATH_PATTERNS.map((item) => {
            const active = item.id === pattern.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => handlePatternChange(item)}
                style={({ pressed }) => [
                  styles.patternPill,
                  {
                    backgroundColor: active ? withAlpha(item.color, isLight ? 0.14 : 0.2) : glassSurface,
                    borderColor: active ? withAlpha(item.color, 0.46) : glassBorder,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <LinearGradient
                  pointerEvents="none"
                  colors={['transparent', active ? 'rgba(255,255,255,0.58)' : specularPeak, 'transparent']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.pillSpecularTop}
                />
                <Ionicons
                  name={item.icon}
                  size={14}
                  color={active ? item.color : theme.textMuted}
                />
                <Text
                  style={[
                    styles.patternText,
                    { color: active ? theme.text : theme.textSecondary },
                  ]}
                >
                  {item.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Center Luminous Breathing Orb */}
        <View style={styles.orbStage}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.outerHalo,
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
              styles.midGlow,
              {
                backgroundColor: accent,
                opacity: Animated.multiply(haloPulse, 0.22),
                transform: [{ scale: orbScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.orbCore,
              {
                shadowColor: accent,
                transform: [{ scale: orbScale }],
              },
            ]}
          >
            <LinearGradient
              colors={[accent, accentEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.42)', 'rgba(255,255,255,0.06)', 'transparent']}
              start={{ x: 0.25, y: 0 }}
              end={{ x: 0.75, y: 0.75 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.orbInnerGlass} />
          </Animated.View>

          <View pointerEvents="none" style={styles.orbLabelWrap}>
            <Text style={styles.phaseCount}>
              {running ? secondsLeft : '●'}
            </Text>
            <Text style={styles.phaseText}>
              {running ? activePhase.label.toUpperCase() : 'READY'}
            </Text>
          </View>
        </View>

        {/* Cycle / Pattern Telemetry */}
        <View style={styles.metaBlock}>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {pattern.subtitle}
          </Text>
          <View style={styles.tempoRow}>
            {pattern.phases.map((p, idx) => {
              const isCurrent = running && idx === phaseIdx;
              return (
                <View
                  key={p.key}
                  style={[
                    styles.tempoChip,
                    {
                      backgroundColor: isCurrent ? withAlpha(accent, isLight ? 0.16 : 0.22) : glassSurface,
                      borderColor: isCurrent ? withAlpha(accent, 0.48) : glassBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tempoChipText,
                      { color: isCurrent ? accent : theme.textMuted },
                    ]}
                  >
                    {p.label} {p.seconds}s
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={[styles.cycleText, { color: theme.textMuted }]}>
            {cycles === 0
              ? 'Complete 3–5 cycles for best effect'
              : `${cycles} ${cycles === 1 ? 'cycle' : 'cycles'} completed`}
          </Text>
        </View>

        {/* Bottom Controls */}
        <View style={styles.controls}>
          <Pressable
            onPress={() => {
              haptic?.('light');
              resetSession();
            }}
            accessibilityRole="button"
            accessibilityLabel="Reset breathing session"
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                backgroundColor: glassSurface,
                borderColor: glassBorder,
                opacity: pressed ? 0.65 : 1,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', specularPeak, 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.iconSpecularTop}
            />
            <Ionicons name="refresh" size={19} color={theme.textSecondary} />
          </Pressable>

          <Pressable
            onPress={handleToggle}
            accessibilityRole="button"
            accessibilityLabel={running ? 'Pause breathing' : 'Start breathing'}
            style={({ pressed }) => [
              styles.primaryBtn,
              {
                shadowColor: accent,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
          >
            <LinearGradient
              colors={[accent, accentEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryGrad}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', 'rgba(255,255,255,0.52)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.btnSpecularTop}
              />
              <Ionicons
                name={running ? 'pause' : 'play'}
                size={19}
                color="#FFFFFF"
              />
              <Text style={styles.primaryText}>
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
    paddingHorizontal: 22,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.4,
    marginBottom: 2,
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 26,
    letterSpacing: -0.6,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  iconSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1.2,
  },
  patternRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  patternPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  pillSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1.2,
  },
  patternText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  orbStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    minHeight: 260,
  },
  outerHalo: {
    position: 'absolute',
    width: 214,
    height: 214,
    borderRadius: 107,
    borderWidth: 1.5,
  },
  midGlow: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
  },
  orbCore: {
    width: 158,
    height: 158,
    borderRadius: 79,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    shadowOpacity: 0.72,
    shadowRadius: 34,
    shadowOffset: { width: 0, height: 0 },
    elevation: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbInnerGlass: {
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  orbLabelWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseCount: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 44,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  phaseText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 1.8,
    marginTop: 2,
  },
  metaBlock: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  subtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
  },
  tempoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  tempoChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  tempoChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  cycleText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  secondaryBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  primaryBtn: {
    flex: 1,
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    shadowOpacity: 0.48,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  primaryGrad: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    position: 'relative',
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 26,
    right: 26,
    height: 1.2,
  },
  primaryText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});
