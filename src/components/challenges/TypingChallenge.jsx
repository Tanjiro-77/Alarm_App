import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { generateTypingPrompt } from '../../constants/challenges';
import { isLightSurface, withAlpha } from '../LiquidGlass';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function resolvePalette(theme) {
  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.card || theme?.bg);
  const accent = theme?.accent || '#FF5A1F';
  return {
    isLight,
    accent,
    accentGradEnd: theme?.accentGradEnd || accent,
    accentSoft: theme?.accentSoft || withAlpha(accent, isLight ? 0.1 : 0.15),
    cardBg: theme?.card || (isLight ? '#FFFFFF' : '#1C1C1E'),
    cardElevated: theme?.cardElevated || (isLight ? '#FAF9F6' : '#1A1A22'),
    surfaceSunken: theme?.surfaceSunken || (isLight ? '#EBE7DF' : '#0A0A0E'),
    border:
      theme?.cardBorder ||
      (isLight ? 'rgba(60, 60, 67, 0.10)' : 'rgba(255,255,255,0.10)'),
    divider: isLight ? 'rgba(60, 60, 67, 0.08)' : 'rgba(255,255,255,0.08)',
    text: theme?.text || (isLight ? '#000000' : '#F6F4EF'),
    textSecondary: theme?.textSecondary || (isLight ? '#52525B' : '#A1A1AA'),
    textMuted: theme?.textMuted || '#71717A',
    success: theme?.success || '#10B981',
    warning: theme?.warning || '#F59E0B',
    danger: theme?.danger || '#EF4444',
  };
}

export default function TypingChallenge({
  difficulty = 'Medium',
  onComplete,
  theme,
  onTick,
}) {
  const palette = resolvePalette(theme);

  const [target, setTarget] = useState(() => generateTypingPrompt(difficulty));
  const [typed, setTyped] = useState('');
  const [completed, setCompleted] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const completeTimerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setTarget(generateTypingPrompt(difficulty));
    setTyped('');
    setCompleted(false);
  }, [difficulty]);

  useEffect(() => {
    return () => {
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, []);

  const stats = useMemo(() => {
    let correct = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === target[i]) correct += 1;
    }
    const accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 100) : 100;
    const progress = target.length > 0 ? Math.min(1, correct / target.length) : 0;
    const exactMatch = typed === target;
    return { correct, accuracy, progress, exactMatch };
  }, [target, typed]);

  const triggerShake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 40, easing: Easing.out(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 40, easing: Easing.out(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 40, easing: Easing.out(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 40, easing: Easing.out(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
    ]).start();
  };

  const handleChangeText = (value) => {
    if (completed) return;
    if (value.length > typed.length) {
      onTick?.();
    }
    setTyped(value);

    if (value === target) {
      setCompleted(true);
      completeTimerRef.current = setTimeout(() => {
        onComplete?.();
      }, 450);
    }
  };

  const handleSubmitCheck = () => {
    if (completed) return;
    if (typed === target) {
      setCompleted(true);
      completeTimerRef.current = setTimeout(() => onComplete?.(), 350);
    } else {
      triggerShake();
    }
  };

  const handleNewPhrase = () => {
    if (completed) return;
    onTick?.();
    setTarget(generateTypingPrompt(difficulty, target));
    setTyped('');
    inputRef.current?.focus?.();
  };

  const progressPct = Math.round(stats.progress * 100);
  const railColor = completed || stats.exactMatch ? palette.success : palette.accent;
  const accuracyColor =
    stats.accuracy === 100
      ? palette.success
      : stats.accuracy >= 70
      ? palette.warning
      : palette.danger;

  return (
    <Animated.View
      style={[
        styles.consoleCard,
        {
          backgroundColor: palette.cardBg,
          borderColor: completed ? withAlpha(palette.success, 0.72) : palette.border,
          transform: [{ translateX: shakeAnim }],
        },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={
          completed
            ? [palette.success, palette.success]
            : [palette.accent, palette.accentGradEnd]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topAccentBar}
      />

      {/* Console Header */}
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          <View
            style={[
              styles.iconTile,
              {
                backgroundColor: palette.accentSoft,
                borderColor: withAlpha(palette.accent, 0.36),
              },
            ]}
          >
            <Ionicons name="terminal-outline" size={16} color={palette.accent} />
          </View>
          <View style={styles.titleTextCol}>
            <Text style={[styles.microEyebrow, { color: palette.textMuted }]}>
              TRANSCRIPTION
            </Text>
            <Text style={[styles.title, { color: palette.text }]}>
              Type to Wake Up
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.difficultyChip,
            {
              backgroundColor: palette.accentSoft,
              borderColor: withAlpha(palette.accent, 0.36),
            },
          ]}
        >
          <Text style={[styles.difficultyChipText, { color: palette.accent }]}>
            {difficulty}
          </Text>
        </View>
      </View>

      {/* Progress Meter Bar */}
      <View style={styles.meterSection}>
        <View style={styles.meterHeader}>
          <Text style={[styles.microEyebrow, { color: palette.textMuted }]}>
            PROGRESS
          </Text>
          <Text style={[styles.meterValue, { color: railColor }]}>
            {progressPct}%
          </Text>
        </View>
        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor: palette.surfaceSunken,
              borderColor: palette.border,
            },
          ]}
        >
          <LinearGradient
            colors={
              completed
                ? [palette.success, palette.success]
                : [palette.accent, palette.accentGradEnd]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[
              styles.progressFill,
              { width: `${Math.max(progressPct > 0 ? 4 : 0, progressPct)}%` },
            ]}
          />
          <View pointerEvents="none" style={styles.tickOverlay}>
            {[25, 50, 75].map((pos) => (
              <View
                key={pos}
                style={[
                  styles.trackTick,
                  {
                    left: `${pos}%`,
                    backgroundColor: palette.isLight
                      ? 'rgba(60, 60, 67, 0.14)'
                      : 'rgba(255,255,255,0.16)',
                  },
                ]}
              />
            ))}
          </View>
        </View>
      </View>

      {/* Recessed Prompt Display Panel */}
      <Pressable
        onPress={() => inputRef.current?.focus?.()}
        style={[
          styles.promptPanel,
          {
            backgroundColor: palette.surfaceSunken,
            borderColor: palette.border,
          },
        ]}
      >
        <View style={[styles.promptRail, { backgroundColor: railColor }]} />

        <View
          style={[
            styles.promptMetaBar,
            { borderBottomColor: palette.divider },
          ]}
        >
          <View style={styles.promptMetaLeft}>
            <View style={[styles.ledDot, { backgroundColor: railColor }]} />
            <Text style={[styles.promptMetaLabel, { color: palette.textMuted }]}>
              TARGET STRING
            </Text>
          </View>
          <Text style={[styles.promptMetaCount, { color: palette.textMuted }]}>
            {target.length} CHAR
          </Text>
        </View>

        <Text style={styles.promptText}>
          {target.split('').map((ch, idx) => {
            let color = palette.textMuted;
            let bgColor = 'transparent';
            let underline = 'none';

            if (idx < typed.length) {
              if (typed[idx] === ch) {
                color = palette.success;
              } else {
                color = palette.danger;
                underline = 'underline';
                bgColor = withAlpha(palette.danger, 0.14);
              }
            } else if (idx === typed.length) {
              color = palette.text;
              bgColor = withAlpha(palette.accent, palette.isLight ? 0.18 : 0.24);
            }

            return (
              <Text
                key={idx}
                style={{
                  color,
                  backgroundColor: bgColor,
                  textDecorationLine: underline,
                }}
              >
                {ch}
              </Text>
            );
          })}
        </Text>
      </Pressable>

      {/* Monospace-Style Input Well */}
      <TextInput
        ref={inputRef}
        value={typed}
        onChangeText={handleChangeText}
        onSubmitEditing={handleSubmitCheck}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        autoFocus
        placeholder="Type the exact phrase above..."
        placeholderTextColor={palette.textMuted}
        testID="typing-challenge-input"
        style={[
          styles.input,
          {
            color: palette.text,
            backgroundColor: palette.cardElevated,
            borderColor: stats.exactMatch
              ? palette.success
              : withAlpha(palette.accent, 0.52),
          },
        ]}
      />

      {/* Footer Telemetry Row */}
      <View
        style={[
          styles.footerRow,
          { borderTopColor: palette.divider },
        ]}
      >
        <View style={styles.footerLeft}>
          <View style={[styles.ledDot, { backgroundColor: accuracyColor }]} />
          <Text style={[styles.metaText, { color: palette.textSecondary }]}>
            {stats.correct}/{target.length} chars · {stats.accuracy}% accuracy
          </Text>
        </View>

        <Pressable
          onPress={handleNewPhrase}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="New phrase"
          style={({ pressed }) => [
            styles.swapBtn,
            {
              backgroundColor: palette.cardElevated,
              borderColor: palette.border,
              transform: [{ scale: pressed ? 0.96 : 1 }],
            },
          ]}
        >
          <Ionicons name="refresh-outline" size={12} color={palette.accent} />
          <Text style={[styles.swapText, { color: palette.accent }]}>
            New phrase
          </Text>
        </Pressable>
      </View>

      {completed && (
        <View
          style={[
            styles.successBanner,
            {
              backgroundColor: withAlpha(
                palette.success,
                palette.isLight ? 0.12 : 0.15
              ),
              borderColor: withAlpha(palette.success, 0.5),
            },
          ]}
        >
          <Ionicons name="checkmark-circle-outline" size={16} color={palette.success} />
          <Text style={[styles.successText, { color: palette.success }]}>
            Perfect! Turning off alarm…
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  consoleCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 15,
    gap: 13,
    overflow: 'hidden',
    position: 'relative',
  },
  topAccentBar: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleTextCol: {
    gap: 1,
    flexShrink: 1,
  },
  microEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.4,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    letterSpacing: -0.3,
  },
  difficultyChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  difficultyChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.3,
  },
  meterSection: {
    gap: 6,
  },
  meterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meterValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 7,
    borderRadius: 3,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  tickOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  trackTick: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
  },
  promptPanel: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingLeft: 15,
    paddingRight: 13,
    paddingTop: 9,
    paddingBottom: 13,
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  promptRail: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 3,
  },
  promptMetaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  promptMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ledDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  promptMetaLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
  },
  promptMetaCount: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1,
    fontVariant: ['tabular-nums'],
  },
  promptText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16.5,
    lineHeight: 26,
    letterSpacing: 0.35,
  },
  input: {
    borderRadius: 999,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  metaText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  swapText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  successText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
});
