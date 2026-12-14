import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

let Accelerometer = null;
try {
  Accelerometer = require('expo-sensors').Accelerometer;
} catch {
  Accelerometer = null;
}

const TYPING_PHRASES = {
  easy: ['I AM AWAKE NOW', 'RISE AND SHINE', 'GOOD MORNING TODAY'],
  medium: ['TODAY WILL BE PRODUCTIVE', 'NO SNOOZING FOR CHAMPIONS', 'DISCIPLINE BEATS SLEEP'],
  hard: ['EARLY MORNINGS BUILD MOMENTUM', 'WAKE UP AND CHASE YOUR GOALS', 'CONSISTENCY CREATES GREATNESS'],
};

function generateMathProblem(difficulty = 'easy') {
  if (difficulty === 'hard') {
    const a = 14 + Math.floor(Math.random() * 18);
    const b = 6 + Math.floor(Math.random() * 9);
    const c = 12 + Math.floor(Math.random() * 25);
    return { prompt: `${a} × ${b} + ${c}`, answer: a * b + c };
  }
  if (difficulty === 'medium') {
    const a = 12 + Math.floor(Math.random() * 25);
    const b = 4 + Math.floor(Math.random() * 9);
    const c = 5 + Math.floor(Math.random() * 15);
    return { prompt: `${a} × ${b} - ${c}`, answer: a * b - c };
  }
  const a = 15 + Math.floor(Math.random() * 45);
  const b = 12 + Math.floor(Math.random() * 40);
  return { prompt: `${a} + ${b}`, answer: a + b };
}

function MathMission({ difficulty, onComplete }) {
  const [problem, setProblem] = useState(() => generateMathProblem(difficulty));
  const [input, setInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const submit = () => {
    if (parseInt(input.trim(), 10) === problem.answer) {
      onComplete();
    } else {
      setErrorMsg('Not quite — try again!');
      setInput('');
      setProblem(generateMathProblem(difficulty));
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="calculator" size={18} color="#FDE68A" />
        <Text style={styles.title}>Solve to Dismiss ({difficulty})</Text>
      </View>
      <Text style={styles.mathPrompt}>{problem.prompt} = ?</Text>
      <TextInput
        value={input}
        onChangeText={(t) => {
          setInput(t);
          setErrorMsg('');
        }}
        keyboardType="number-pad"
        placeholder="Enter answer"
        placeholderTextColor="rgba(255,255,255,0.45)"
        style={styles.input}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
      <Pressable onPress={submit} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>Verify Answer</Text>
      </Pressable>
    </View>
  );
}

function ShakeMission({ difficulty, onComplete }) {
  const target = difficulty === 'hard' ? 35 : difficulty === 'medium' ? 22 : 12;
  const [count, setCount] = useState(0);
  const lastShakeRef = useRef(0);

  useEffect(() => {
    if (count >= target) {
      onComplete();
    }
  }, [count, onComplete, target]);

  useEffect(() => {
    if (!Accelerometer) return;
    let sub = null;
    try {
      Accelerometer.setUpdateInterval(90);
      sub = Accelerometer.addListener(({ x, y, z }) => {
        const mag = Math.sqrt(x * x + y * y + z * z);
        const now = Date.now();
        if (mag > 1.75 && now - lastShakeRef.current > 180) {
          lastShakeRef.current = now;
          setCount((c) => Math.min(target, c + 1));
        }
      });
    } catch {
      // Simulator / web fallback handled by tap button
    }
    return () => {
      sub?.remove?.();
    };
  }, [target]);

  const progressPct = Math.min(100, Math.round((count / target) * 100));

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="phone-portrait" size={18} color="#FDE68A" />
        <Text style={styles.title}>Shake Phone vigorously!</Text>
      </View>
      <Text style={styles.bigCounter}>
        {count} / {target}
      </Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
      </View>
      <Pressable
        onPress={() => setCount((c) => Math.min(target, c + 1))}
        style={styles.secondaryTapBtn}
      >
        <Text style={styles.secondaryTapText}>Or tap rapidly (Simulator Fallback)</Text>
      </Pressable>
    </View>
  );
}

function MemoryMission({ difficulty, onComplete }) {
  const patternLength = difficulty === 'hard' ? 5 : difficulty === 'medium' ? 4 : 3;
  const pattern = useMemo(() => {
    const cells = Array.from({ length: 9 }, (_, i) => i);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    return cells.slice(0, patternLength);
  }, [patternLength]);

  const [phase, setPhase] = useState('preview'); // 'preview' | 'input'
  const [selected, setSelected] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (phase !== 'preview') return;
    const t = setTimeout(() => setPhase('input'), 2200);
    return () => clearTimeout(t);
  }, [phase]);

  const tapCell = (idx) => {
    if (phase !== 'input' || selected.includes(idx)) return;
    if (!pattern.includes(idx)) {
      setErrorMsg('Wrong tile! Watch pattern again.');
      setSelected([]);
      setPhase('preview');
      return;
    }
    const next = [...selected, idx];
    setSelected(next);
    setErrorMsg('');
    if (next.length === pattern.length) {
      onComplete();
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="grid" size={18} color="#FDE68A" />
        <Text style={styles.title}>
          {phase === 'preview'
            ? `Memorize ${patternLength} glowing tiles...`
            : `Tap the ${patternLength} tiles (${selected.length}/${patternLength})`}
        </Text>
      </View>
      <View style={styles.grid}>
        {Array.from({ length: 9 }, (_, idx) => {
          const isLit =
            (phase === 'preview' && pattern.includes(idx)) ||
            selected.includes(idx);
          return (
            <Pressable
              key={idx}
              onPress={() => tapCell(idx)}
              style={[
                styles.gridCell,
                isLit && styles.gridCellLit,
              ]}
            />
          );
        })}
      </View>
      {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
    </View>
  );
}

function TypingMission({ difficulty, onComplete }) {
  const phrase = useMemo(() => {
    const list = TYPING_PHRASES[difficulty] || TYPING_PHRASES.easy;
    return list[Math.floor(Math.random() * list.length)];
  }, [difficulty]);

  const [typed, setTyped] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const verify = (text) => {
    setTyped(text);
    setErrorMsg('');
    if (text.trim().toUpperCase() === phrase) {
      onComplete();
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="text" size={18} color="#FDE68A" />
        <Text style={styles.title}>Type exact phrase to wake up</Text>
      </View>
      <Text style={styles.phraseText}>{phrase}</Text>
      <TextInput
        value={typed}
        onChangeText={verify}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="Type phrase above..."
        placeholderTextColor="rgba(255,255,255,0.45)"
        style={styles.input}
      />
      {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
    </View>
  );
}

export default function WakeChallenges({ challenge, onComplete }) {
  const type = challenge?.type || 'none';
  const difficulty = challenge?.difficulty || 'easy';

  if (type === 'math') return <MathMission difficulty={difficulty} onComplete={onComplete} />;
  if (type === 'shake') return <ShakeMission difficulty={difficulty} onComplete={onComplete} />;
  if (type === 'memory') return <MemoryMission difficulty={difficulty} onComplete={onComplete} />;
  if (type === 'typing') return <TypingMission difficulty={difficulty} onComplete={onComplete} />;
  return null;
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.34)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    padding: 18,
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FDE68A',
  },
  mathPrompt: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 32,
    color: '#FFFFFF',
    marginBottom: 14,
  },
  input: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  primaryBtn: {
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  primaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#7F1D2E',
  },
  errorText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    color: '#FCA5A5',
    marginTop: 8,
  },
  bigCounter: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 36,
    color: '#FFFFFF',
    marginBottom: 12,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34D399',
  },
  secondaryTapBtn: {
    marginTop: 14,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  secondaryTapText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
  },
  grid: {
    width: 198,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    justifyContent: 'center',
  },
  gridCell: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  gridCellLit: {
    backgroundColor: '#FDE68A',
    borderColor: '#FFFFFF',
  },
  phraseText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.7,
    textAlign: 'center',
    marginBottom: 12,
  },
});
