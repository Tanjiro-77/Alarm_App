import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { generateMemorySequence, MEMORY_COLORS, MEMORY_DIFFICULTY } from '../../constants/challenges';

const PHASES = {
  SHOWING: 'showing',
  INPUT: 'input',
  SUCCESS: 'success',
};

export default function MemoryChallenge({ 
  difficulty = 'Medium', 
  onComplete, 
  theme,
  onTick 
}) {
  const [phase, setPhase] = useState(PHASES.SHOWING);
  const [sequence, setSequence] = useState([]);
  const [userInput, setUserInput] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [shakeAnim] = useState(new Animated.Value(0));
  const configRef = useRef(null);
  const showTimeoutRef = useRef(null);

  useEffect(() => {
    const { sequence: newSequence, config } = generateMemorySequence(difficulty);
    setSequence(newSequence);
    configRef.current = config;
    setUserInput([]);
    setCurrentStep(0);
    setPhase(PHASES.SHOWING);
    setShowSuccess(false);
    
    // Start showing sequence after a brief delay
    showTimeoutRef.current = setTimeout(() => {
      setPhase(PHASES.INPUT);
    }, config.displayTime * newSequence.length + 500);
    
    return () => clearTimeout(showTimeoutRef.current);
  }, [difficulty]);

  const triggerShake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 15, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
      Animated.timing(shakeAnim, { toValue: -15, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
      Animated.timing(shakeAnim, { toValue: 15, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
      Animated.timing(shakeAnim, { toValue: -15, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true, easing: Easing.out(Easing.ease) }),
    ]).start();
  }, [shakeAnim]);

  const handleColorPress = (colorId) => {
    if (phase !== PHASES.INPUT) return;
    onTick?.();
    
    const expectedColor = sequence[currentStep];
    setUserInput((prev) => [...prev, colorId]);
    
    if (colorId === expectedColor) {
      // Correct!
      if (currentStep === sequence.length - 1) {
        // Sequence complete
        setPhase(PHASES.SUCCESS);
        setShowSuccess(true);
        setTimeout(() => onComplete?.(), 600);
      } else {
        setCurrentStep((prev) => prev + 1);
      }
    } else {
      // Wrong - shake and reset
      triggerShake();
      setUserInput([]);
      setCurrentStep(0);
      // Regenerate sequence
      const { sequence: newSequence } = generateMemorySequence(difficulty);
      setSequence(newSequence);
      setPhase(PHASES.SHOWING);
      showTimeoutRef.current = setTimeout(() => {
        setPhase(PHASES.INPUT);
      }, configRef.current?.displayTime * newSequence.length + 500);
    }
  };

  const getColorById = (id) => MEMORY_COLORS.find((c) => c.id === id) || MEMORY_COLORS[0];

  const progress = phase === PHASES.INPUT ? (currentStep + 1) / sequence.length : 1;

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <Animated.View
          style={[
            styles.progressBar,
            { backgroundColor: theme.accent },
            { width: `${progress * 100}%` },
          ]}
        />
        <Text style={[styles.progressText, { color: theme.textSecondary }]}>
          {phase === PHASES.SHOWING ? 'Watch the pattern...' : 
           phase === PHASES.INPUT ? `Repeat step ${currentStep + 1} of ${sequence.length}` :
           'Pattern complete!'}
        </Text>
      </View>

      {/* Sequence Display */}
      <View style={styles.sequenceCard}>
        {phase === PHASES.SHOWING && (
          <Text style={[styles.phaseLabel, { color: theme.textSecondary }]}>Memorize this sequence</Text>
        )}
        {phase === PHASES.INPUT && (
          <Text style={[styles.phaseLabel, { color: theme.textSecondary }]}>Tap the colors in order</Text>
        )}
        {phase === PHASES.SUCCESS && (
          <Text style={[styles.phaseLabel, { color: theme.success }]}>Perfect! Well done!</Text>
        )}

        <Animated.View
          style={[
            styles.sequenceRow,
            { transform: [{ translateX: shakeAnim }] },
          ]}
        >
          {sequence.map((colorId, idx) => {
            const colorDef = getColorById(colorId);
            const isCurrent = phase === PHASES.INPUT && idx === currentStep;
            const isCompleted = phase === PHASES.INPUT && idx < currentStep;
            const isUserInput = phase === PHASES.INPUT && userInput[idx] !== undefined;
            const userColorId = userInput[idx];
            const userColorDef = userColorId !== undefined ? getColorById(userColorId) : null;
            const isWrong = isUserInput && userColorId !== colorId;
            
            let bgColor = 'rgba(255,255,255,0.05)';
            let borderColor = 'rgba(255,255,255,0.1)';
            let showColor = false;
            
            if (phase === PHASES.SHOWING && idx <= currentStep) {
              bgColor = colorDef.color;
              showColor = true;
            } else if (phase === PHASES.INPUT) {
              if (isCompleted) {
                bgColor = colorDef.color + '80'; // 50% opacity
                showColor = true;
              } else if (isCurrent) {
                borderColor = theme.accent;
                borderWidth = 3;
              } else if (isWrong) {
                bgColor = '#EF444440';
                borderColor = '#EF4444';
              }
            } else if (phase === PHASES.SUCCESS) {
              bgColor = colorDef.color;
              showColor = true;
            }
            
            return (
              <View
                key={idx}
                style={[
                  styles.sequenceDot,
                  { 
                    backgroundColor: bgColor,
                    borderColor: borderColor,
                    borderWidth: borderWidth || 2,
                    transform: [{ scale: isCurrent ? 1.1 : 1 }],
                  ],
                ]}
              >
                {showColor && (
                  <View style={styles.dotGlow} />
                )}
              </View>
            );
          })}
        </Animated.View>
      </View>

      {/* Color Grid (Input Phase) */}
      {phase === PHASES.INPUT && (
        <View style={styles.colorGrid}>
          {MEMORY_COLORS.slice(0, configRef.current?.colors || 4).map((colorDef) => (
            <Pressable
              key={colorDef.id}
              onPress={() => handleColorPress(colorDef.id)}
              style={[
                styles.colorBtn,
                { backgroundColor: colorDef.color + '20', borderColor: colorDef.color + '60' },
              ]}
              android_ripple={{ color: colorDef.color }}
            >
              <View style={[
                styles.colorCircle,
                { backgroundColor: colorDef.color },
              ]} />
            </Pressable>
          ))}
        </View>
      )}

      {/* Success Animation */}
      {showSuccess && (
        <Animated.View style={styles.successOverlay}>
          <Ionicons name="checkmark-circle" size={80} color={theme.success} />
          <Text style={[styles.successText, { color: theme.text }]}>Sequence mastered! Alarm dismissed.</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  progressContainer: {
    marginBottom: 24,
    gap: 8,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#334155',
  },
  progressText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    textAlign: 'center',
  },
  sequenceCard: {
    backgroundColor: '#151924',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
  },
  phaseLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    marginBottom: 20,
    textAlign: 'center',
  },
  sequenceRow: {
    flexDirection: 'row',
    gap: 12,
  },
  sequenceDot: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  dotGlow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 24,
  },
  colorBtn: {
    width: 72,
    height: 72,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9, 11, 16, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  successText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginTop: 16,
    textAlign: 'center',
  },
});