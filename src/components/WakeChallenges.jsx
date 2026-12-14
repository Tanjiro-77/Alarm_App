import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

let Accelerometer = null;
try {
  Accelerometer = require('expo-sensors').Accelerometer;
} catch {
  Accelerometer = null;
}

export const DYNAMIC_CHALLENGE_POOL = [
  'math',
  'shake30',
  'reflex30',
  'balance30',
  'memory',
  'typing',
];

let lastSelectedDynamicType = null;

export function pickDynamicChallengeType(requestedType = 'random') {
  if (requestedType && requestedType !== 'random' && requestedType !== 'none') {
    if (requestedType === 'shake') return 'shake30';
    return requestedType;
  }
  const candidates = DYNAMIC_CHALLENGE_POOL.filter((t) => t !== lastSelectedDynamicType);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  lastSelectedDynamicType = chosen;
  return chosen;
}

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function generateProceduralMath(difficulty = 'medium') {
  const mode = randInt(0, difficulty === 'easy' ? 1 : 3);
  if (difficulty === 'easy') {
    const a = randInt(12, 58);
    const b = randInt(11, 47);
    if (mode === 0) return { prompt: `${a} + ${b}`, answer: a + b };
    const high = Math.max(a, b) + 15;
    const low = Math.min(a, b);
    return { prompt: `${high} - ${low}`, answer: high - low };
  }
  if (difficulty === 'hard') {
    const a = randInt(11, 29);
    const b = randInt(4, 12);
    const c = randInt(13, 49);
    if (mode === 0) return { prompt: `${a} × ${b} + ${c}`, answer: a * b + c };
    if (mode === 1) return { prompt: `(${randInt(6, 18)} + ${randInt(5, 16)}) × ${randInt(3, 9)}`, answer: 0 }; // handled cleanly below
    if (mode === 2) {
      const p = randInt(14, 28);
      const q = randInt(5, 11);
      const r = randInt(10, 35);
      return { prompt: `${p} × ${q} - ${r}`, answer: p * q - r };
    }
    const x = randInt(35, 95);
    const y = randInt(24, 88);
    const z = randInt(12, 45);
    return { prompt: `${x} + ${y} - ${z}`, answer: x + y - z };
  }
  // medium
  const a = randInt(11, 24);
  const b = randInt(3, 9);
  const c = randInt(7, 29);
  if (mode === 0) return { prompt: `${a} × ${b} + ${c}`, answer: a * b + c };
  if (mode === 1) return { prompt: `${a} × ${b} - ${c}`, answer: a * b - c };
  const x = randInt(25, 89);
  const y = randInt(19, 77);
  return { prompt: `${x} + ${y}`, answer: x + y };
}

function createSafeMathProblem(difficulty) {
  // Always compute exact numeric result cleanly from generated operands
  if (difficulty === 'hard' && Math.random() < 0.35) {
    const a = randInt(6, 19);
    const b = randInt(5, 17);
    const c = randInt(3, 9);
    return { prompt: `(${a} + ${b}) × ${c}`, answer: (a + b) * c };
  }
  const prob = generateProceduralMath(difficulty);
  if (prob.answer === 0 && prob.prompt.includes('(')) {
    const a = randInt(7, 16);
    const b = randInt(6, 14);
    const c = randInt(3, 8);
    return { prompt: `(${a} + ${b}) × ${c}`, answer: (a + b) * c };
  }
  return prob;
}

function generateProceduralCode(difficulty = 'medium') {
  // Dynamically construct an unguessable alphanumeric code (avoiding 0/O and 1/I confusion)
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const groupCount = difficulty === 'hard' ? 3 : 2;
  const groupLen = difficulty === 'easy' ? 3 : 4;
  const groups = [];

  for (let g = 0; g < groupCount; g++) {
    let part = '';
    for (let i = 0; i < groupLen; i++) {
      const useDigit = Math.random() < 0.45;
      const pool = useDigit ? digits : letters;
      part += pool[Math.floor(Math.random() * pool.length)];
    }
    groups.push(part);
  }
  return groups.join('-');
}

function generateOrderedSequence(gridSize, length) {
  const indices = Array.from({ length: gridSize }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, length);
}

// 1. Procedural Multi-Round Math Sprint
function MathMission({ difficulty, onComplete }) {
  const totalRounds = difficulty === 'hard' ? 4 : difficulty === 'medium' ? 3 : 2;
  const [round, setRound] = useState(1);
  const [problem, setProblem] = useState(() => createSafeMathProblem(difficulty));
  const [input, setInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const submit = () => {
    if (parseInt(input.trim(), 10) === problem.answer) {
      if (round >= totalRounds) {
        onComplete();
      } else {
        setRound((r) => r + 1);
        setProblem(createSafeMathProblem(difficulty));
        setInput('');
        setErrorMsg('');
      }
    } else {
      setErrorMsg('Wrong answer — generated a fresh equation!');
      setInput('');
      setProblem(createSafeMathProblem(difficulty));
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="calculator" size={18} color="#FDE68A" />
        <Text style={styles.title}>
          Math Sprint • Round {round} of {totalRounds}
        </Text>
      </View>
      <Text style={styles.mathPrompt}>{problem.prompt} = ?</Text>
      <TextInput
        value={input}
        onChangeText={(t) => {
          setInput(t);
          setErrorMsg('');
        }}
        keyboardType="numbers-and-punctuation"
        placeholder="Type answer..."
        placeholderTextColor="rgba(255,255,255,0.45)"
        style={styles.input}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
      <Pressable onPress={submit} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>
          {round >= totalRounds ? 'Submit & Stop Alarm' : 'Next Equation'}
        </Text>
      </Pressable>
    </View>
  );
}

// 2. 30-Second Active Shake & Move Mission
function Shake30Mission({ difficulty, onComplete }) {
  const durationSec = difficulty === 'hard' ? 35 : difficulty === 'easy' ? 20 : 30;
  const [activeMs, setActiveMs] = useState(0);
  const [isMoving, setIsMoving] = useState(false);
  const [intensity, setIntensity] = useState(0);
  const lastMotionRef = useRef(0);
  const completedRef = useRef(false);

  const registerMotion = (mag) => {
    lastMotionRef.current = Date.now();
    setIntensity(Math.min(100, Math.round(mag * 40)));
    setIsMoving(true);
  };

  useEffect(() => {
    if (!Accelerometer) return;
    let sub = null;
    try {
      Accelerometer.setUpdateInterval(90);
      sub = Accelerometer.addListener(({ x, y, z }) => {
        const mag = Math.sqrt(x * x + y * y + z * z);
        if (mag > 1.48) {
          registerMotion(mag);
        }
      });
    } catch {
      // Simulator/Web fallback via tap pad
    }
    return () => sub?.remove?.();
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const movingNow = Date.now() - lastMotionRef.current < 1100;
      setIsMoving(movingNow);
      if (!movingNow) {
        setIntensity((v) => Math.max(0, v - 12));
        return;
      }
      setActiveMs((prev) => {
        const next = prev + 100;
        if (next >= durationSec * 1000 && !completedRef.current) {
          completedRef.current = true;
          setTimeout(() => onComplete(), 50);
        }
        return Math.min(durationSec * 1000, next);
      });
    }, 100);
    return () => clearInterval(id);
  }, [durationSec, onComplete]);

  const remaining = Math.max(0, durationSec - activeMs / 1000).toFixed(1);
  const pct = Math.min(100, Math.round((activeMs / (durationSec * 1000)) * 100));

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="flash" size={18} color="#FDE68A" />
        <Text style={styles.title}>Keep Moving for {durationSec}s</Text>
      </View>

      <Text style={styles.bigCounter}>{remaining}s</Text>
      <Text style={styles.subCaption}>
        {isMoving ? 'Active motion detected — keep going!' : 'Paused! Shake phone or tap pad continuously'}
      </Text>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${pct}%`,
              backgroundColor: isMoving ? '#34D399' : '#F59E0B',
            },
          ]}
        />
      </View>

      <Pressable
        onPress={() => registerMotion(2.1)}
        style={[
          styles.motionPad,
          isMoving && { borderColor: '#34D399', backgroundColor: 'rgba(52, 211, 153, 0.18)' },
        ]}
      >
        <Ionicons name="hand-left" size={20} color="#FFFFFF" />
        <Text style={styles.motionPadText}>
          Shake Phone or Tap Continuously ({intensity}% energy)
        </Text>
      </Pressable>
    </View>
  );
}

// 3. 30-Second Procedural Reflex Target Blitz
function Reflex30Mission({ difficulty, onComplete }) {
  const durationSec = difficulty === 'hard' ? 35 : difficulty === 'easy' ? 20 : 30;
  const [elapsedMs, setElapsedMs] = useState(0);
  const [hits, setHits] = useState(0);
  const [targetPos, setTargetPos] = useState(() => ({
    x: randInt(12, 74),
    y: randInt(12, 70),
    hue: ['#34D399', '#38BDF8', '#FBBF24', '#F472B6'][randInt(0, 3)],
  }));
  const lastTapRef = useRef(Date.now());
  const completedRef = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      const recentlyActive = Date.now() - lastTapRef.current < 2600;
      if (!recentlyActive) return;
      setElapsedMs((prev) => {
        const next = prev + 100;
        if (next >= durationSec * 1000 && !completedRef.current) {
          completedRef.current = true;
          setTimeout(() => onComplete(), 50);
        }
        return Math.min(durationSec * 1000, next);
      });
    }, 100);
    return () => clearInterval(id);
  }, [durationSec, onComplete]);

  const hitTarget = () => {
    lastTapRef.current = Date.now();
    setHits((h) => h + 1);
    setTargetPos({
      x: randInt(10, 76),
      y: randInt(10, 70),
      hue: ['#34D399', '#38BDF8', '#FBBF24', '#F472B6', '#A78BFA'][randInt(0, 4)],
    });
  };

  const remaining = Math.max(0, durationSec - elapsedMs / 1000).toFixed(1);
  const activeNow = Date.now() - lastTapRef.current < 2600;
  const pct = Math.min(100, Math.round((elapsedMs / (durationSec * 1000)) * 100));

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="locate" size={18} color="#FDE68A" />
        <Text style={styles.title}>
          {durationSec}s Reflex Targets • {hits} hits
        </Text>
      </View>

      <Text style={styles.subCaption}>
        {remaining}s remaining {activeNow ? '• Active' : '• Tap target to keep timer running!'}
      </Text>

      <View style={[styles.progressTrack, { marginBottom: 12 }]}>
        <View style={[styles.progressFill, { width: `${pct}%` }]} />
      </View>

      <View style={styles.arena}>
        <Pressable
          onPress={hitTarget}
          style={[
            styles.reflexTarget,
            {
              left: `${targetPos.x}%`,
              top: `${targetPos.y}%`,
              backgroundColor: targetPos.hue,
            },
          ]}
        >
          <Text style={styles.reflexTargetNum}>{hits + 1}</Text>
        </Pressable>
      </View>
    </View>
  );
}

// 4. 30-Second Steady Focus / Balance Hold Mission
function Balance30Mission({ difficulty, onComplete }) {
  const durationSec = difficulty === 'hard' ? 35 : difficulty === 'easy' ? 20 : 30;
  const [holdMs, setHoldMs] = useState(0);
  const [zone, setZone] = useState(() => ({ x: randInt(25, 75), y: randInt(25, 75) }));
  const [orb, setOrb] = useState({ x: 50, y: 50 });
  const orbRef = useRef(orb);
  orbRef.current = orb;
  const zoneRef = useRef(zone);
  zoneRef.current = zone;
  const completedRef = useRef(false);

  // Move target zone randomly every 5 seconds so user cannot rest phone down
  useEffect(() => {
    const id = setInterval(() => {
      setZone({ x: randInt(20, 80), y: randInt(20, 80) });
    }, 5000);
    return () => clearInterval(id);
  }, []);

  // Optional accelerometer steering
  useEffect(() => {
    if (!Accelerometer) return;
    let sub = null;
    try {
      Accelerometer.setUpdateInterval(80);
      sub = Accelerometer.addListener(({ x, y }) => {
        setOrb((prev) => ({
          x: Math.max(8, Math.min(92, prev.x + x * 4.5)),
          y: Math.max(8, Math.min(92, prev.y - y * 4.5)),
        }));
      });
    } catch {
      // fallback to drag
    }
    return () => sub?.remove?.();
  }, []);

  const arenaWidthRef = useRef(260);
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        const w = Math.max(180, arenaWidthRef.current);
        setOrb((prev) => ({
          x: Math.max(8, Math.min(92, prev.x + (gs.vx * 18) / (w / 100))),
          y: Math.max(8, Math.min(92, prev.y + (gs.vy * 18) / (150 / 100))),
        }));
      },
    })
  ).current;

  const dist = Math.hypot(orb.x - zone.x, orb.y - zone.y);
  const inside = dist <= 22;

  useEffect(() => {
    const id = setInterval(() => {
      const d = Math.hypot(orbRef.current.x - zoneRef.current.x, orbRef.current.y - zoneRef.current.y);
      if (d <= 22) {
        setHoldMs((prev) => {
          const next = prev + 100;
          if (next >= durationSec * 1000 && !completedRef.current) {
            completedRef.current = true;
            setTimeout(() => onComplete(), 50);
          }
          return Math.min(durationSec * 1000, next);
        });
      }
    }, 100);
    return () => clearInterval(id);
  }, [durationSec, onComplete]);

  const remaining = Math.max(0, durationSec - holdMs / 1000).toFixed(1);
  const pct = Math.min(100, Math.round((holdMs / (durationSec * 1000)) * 100));

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="compass" size={18} color="#FDE68A" />
        <Text style={styles.title}>Hold Orb in Moving Ring ({remaining}s)</Text>
      </View>

      <Text style={styles.subCaption}>
        Tilt phone or drag inside box • {inside ? 'Locked in! Charging...' : 'Move orb into target ring'}
      </Text>

      <View style={[styles.progressTrack, { marginBottom: 12 }]}>
        <View
          style={[
            styles.progressFill,
            { width: `${pct}%`, backgroundColor: inside ? '#34D399' : '#F59E0B' },
          ]}
        />
      </View>

      <View
        {...panResponder.panHandlers}
        onLayout={(e) => {
          arenaWidthRef.current = e.nativeEvent.layout.width;
        }}
        style={styles.arena}
      >
        <View
          style={[
            styles.targetRing,
            {
              left: `${zone.x}%`,
              top: `${zone.y}%`,
              borderColor: inside ? '#34D399' : '#FDE68A',
            },
          ]}
        />
        <Pressable
          onPress={() => setOrb({ x: zone.x, y: zone.y })}
          style={[
            styles.balanceOrb,
            {
              left: `${orb.x}%`,
              top: `${orb.y}%`,
              backgroundColor: inside ? '#34D399' : '#FFFFFF',
            },
          ]}
        />
      </View>
    </View>
  );
}

// 5. Procedural Ordered Sequence Memory Grid
function MemoryMission({ difficulty, onComplete }) {
  const isHard = difficulty === 'hard';
  const gridCols = isHard ? 4 : 3;
  const gridSize = gridCols * gridCols;
  const seqLength = isHard ? 6 : difficulty === 'medium' ? 5 : 4;
  const totalRounds = 2;

  const [round, setRound] = useState(1);
  const [sequence, setSequence] = useState(() => generateOrderedSequence(gridSize, seqLength));
  const [activePreviewIdx, setActivePreviewIdx] = useState(-1);
  const [phase, setPhase] = useState('preview'); // 'preview' | 'input'
  const [step, setStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (phase !== 'preview') return;
    let idx = 0;
    setActivePreviewIdx(sequence[0]);
    const interval = setInterval(() => {
      idx += 1;
      if (idx >= sequence.length) {
        clearInterval(interval);
        setActivePreviewIdx(-1);
        setPhase('input');
      } else {
        setActivePreviewIdx(sequence[idx]);
      }
    }, 520);
    return () => clearInterval(interval);
  }, [phase, sequence]);

  const tapCell = (cellIdx) => {
    if (phase !== 'input') return;
    if (sequence[step] !== cellIdx) {
      setErrorMsg('Out of order! Generating new path...');
      setStep(0);
      setSequence(generateOrderedSequence(gridSize, seqLength));
      setPhase('preview');
      return;
    }

    const nextStep = step + 1;
    setStep(nextStep);
    setErrorMsg('');

    if (nextStep >= sequence.length) {
      if (round >= totalRounds) {
        onComplete();
      } else {
        setRound((r) => r + 1);
        setStep(0);
        setSequence(generateOrderedSequence(gridSize, seqLength));
        setPhase('preview');
      }
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="grid" size={18} color="#FDE68A" />
        <Text style={styles.title}>
          Memory Path • Round {round}/{totalRounds}
        </Text>
      </View>

      <Text style={styles.subCaption}>
        {phase === 'preview'
          ? `Watch the ${seqLength}-step order carefully...`
          : `Tap tiles in exact order (${step}/${seqLength})`}
      </Text>

      <View style={[styles.grid, { width: gridCols * 56 + (gridCols - 1) * 8 }]}>
        {Array.from({ length: gridSize }, (_, idx) => {
          const isFlashing = phase === 'preview' && activePreviewIdx === idx;
          const completedIdx = sequence.slice(0, step).indexOf(idx);
          const isMatched = completedIdx !== -1;
          return (
            <Pressable
              key={idx}
              onPress={() => tapCell(idx)}
              style={[
                styles.gridCell,
                (isFlashing || isMatched) && styles.gridCellLit,
              ]}
            >
              {isMatched && <Text style={styles.gridNum}>{completedIdx + 1}</Text>}
            </Pressable>
          );
        })}
      </View>
      {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
    </View>
  );
}

// 6. Procedural Dynamic Alphanumeric Code Typing
function TypingMission({ difficulty, onComplete }) {
  const code = useMemo(() => generateProceduralCode(difficulty), [difficulty]);
  const [typed, setTyped] = useState('');

  const handleChange = (text) => {
    const normalized = text.toUpperCase();
    setTyped(normalized);
    if (normalized.trim() === code) {
      onComplete();
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="key" size={18} color="#FDE68A" />
        <Text style={styles.title}>Type Unique Wake Code</Text>
      </View>
      <Text style={styles.phraseText}>{code}</Text>
      <TextInput
        value={typed}
        onChangeText={handleChange}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="Enter exact code (include dashes)"
        placeholderTextColor="rgba(255,255,255,0.45)"
        style={styles.input}
      />
    </View>
  );
}

export default function WakeChallenges({ resolvedType, difficulty = 'medium', onComplete }) {
  if (resolvedType === 'math') return <MathMission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'shake30') return <Shake30Mission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'reflex30') return <Reflex30Mission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'balance30') return <Balance30Mission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'memory') return <MemoryMission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'typing') return <TypingMission difficulty={difficulty} onComplete={onComplete} />;
  return null;
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    padding: 18,
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FDE68A',
  },
  subCaption: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.78)',
    textAlign: 'center',
    marginBottom: 10,
  },
  mathPrompt: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 30,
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
    fontSize: 12,
    color: '#FCA5A5',
    marginTop: 8,
    textAlign: 'center',
  },
  bigCounter: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 42,
    color: '#FFFFFF',
    marginBottom: 4,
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
  motionPad: {
    marginTop: 14,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  motionPadText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#FFFFFF',
  },
  arena: {
    width: '100%',
    height: 165,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    position: 'relative',
    overflow: 'hidden',
  },
  reflexTarget: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  reflexTargetNum: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#0F172A',
  },
  targetRing: {
    position: 'absolute',
    width: 58,
    height: 58,
    marginLeft: -29,
    marginTop: -29,
    borderRadius: 29,
    borderWidth: 2.5,
    borderStyle: 'dashed',
  },
  balanceOrb: {
    position: 'absolute',
    width: 28,
    height: 28,
    marginLeft: -14,
    marginTop: -14,
    borderRadius: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  gridCell: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridCellLit: {
    backgroundColor: '#FDE68A',
    borderColor: '#FFFFFF',
  },
  gridNum: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    color: '#0F172A',
  },
  phraseText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    color: '#FFFFFF',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 14,
  },
});
