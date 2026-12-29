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

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const TYPING_ACCENT = '#EC4899';

export default function TypingChallenge({
  difficulty = 'Medium',
  onComplete,
  theme,
  onTick,
}) {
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

  const accent = TYPING_ACCENT;

  return (
    <Animated.View
      style={[
        styles.card,
        {
          backgroundColor: theme?.card || '#141A29',
          borderColor: completed ? `${theme?.success || '#4CC39B'}88` : `${accent}48`,
          transform: [{ translateX: shakeAnim }],
        },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[`${accent}20`, 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          <View style={[styles.iconBadge, { backgroundColor: `${accent}24` }]}>
            <Ionicons name="keypad-outline" size={16} color={accent} />
          </View>
          <Text style={[styles.title, { color: theme?.text || '#FFFFFF' }]}>
            Type to Wake Up
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: `${accent}20` }]}>
          <Text style={[styles.badgeText, { color: accent }]}>{difficulty}</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={[styles.progressTrack, { backgroundColor: `${theme?.text || '#FFF'}14` }]}>
        <LinearGradient
          colors={completed ? [theme?.success || '#4CC39B', '#38BDF8'] : [accent, '#8B7EF8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.progressFill, { width: `${Math.max(4, Math.round(stats.progress * 100))}%` }]}
        />
      </View>

      {/* Target Phrase with Live Character Coloring */}
      <Pressable
        onPress={() => inputRef.current?.focus?.()}
        style={[
          styles.promptBox,
          {
            backgroundColor: 'rgba(0,0,0,0.28)',
            borderColor: `${theme?.text || '#FFF'}14`,
          },
        ]}
      >
        <Text style={styles.promptText}>
          {target.split('').map((ch, idx) => {
            let color = 'rgba(255,255,255,0.42)';
            if (idx < typed.length) {
              color =
                typed[idx] === ch
                  ? theme?.success || '#4CC39B'
                  : theme?.danger || '#F06A7E';
            } else if (idx === typed.length) {
              color = '#FFFFFF';
            }
            return (
              <Text
                key={idx}
                style={{
                  color,
                  textDecorationLine:
                    idx < typed.length && typed[idx] !== ch ? 'underline' : 'none',
                }}
              >
                {ch}
              </Text>
            );
          })}
        </Text>
      </Pressable>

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
        placeholderTextColor="rgba(255,255,255,0.34)"
        testID="typing-challenge-input"
        style={[
          styles.input,
          {
            color: theme?.text || '#FFFFFF',
            backgroundColor: 'rgba(255,255,255,0.06)',
            borderColor: stats.exactMatch
              ? theme?.success || '#4CC39B'
              : `${accent}44`,
          },
        ]}
      />

      <View style={styles.footerRow}>
        <Text style={[styles.metaText, { color: theme?.textSecondary || '#9FB0CC' }]}>
          {stats.correct}/{target.length} chars · {stats.accuracy}% accuracy
        </Text>
        <Pressable
          onPress={handleNewPhrase}
          hitSlop={8}
          style={({ pressed }) => ({ opacity: pressed ? 0.55 : 0.85 })}
        >
          <Text style={[styles.swapText, { color: accent }]}>New phrase</Text>
        </Pressable>
      </View>

      {completed && (
        <View style={[styles.successPill, { backgroundColor: `${theme?.success || '#4CC39B'}24` }]}>
          <Ionicons name="checkmark-circle" size={16} color={theme?.success || '#4CC39B'} />
          <Text style={[styles.successText, { color: theme?.success || '#4CC39B' }]}>
            Perfect! Turning off alarm…
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  promptBox: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  promptText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    lineHeight: 25,
    letterSpacing: 0.3,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 15,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  swapText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  successPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
  },
  successText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
});
