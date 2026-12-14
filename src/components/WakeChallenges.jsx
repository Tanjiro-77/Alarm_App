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
  'stroop',
  'order',
  'memory',
  'shake30',
  'reflex30',
  'balance30',
  'steps',
  'typing',
];

let lastPickedType = null;

export function pickDynamicChallengeType(requestedType = 'random') {
  if (requestedType && requestedType !== 'random' && requestedType !== 'none') {
    if (requestedType === 'shake') return 'shake30';
    return requestedType;
  }
  const candidates = DYNAMIC_CHALLENGE_POOL.filter((t) => t !== lastPickedType);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  lastPickedType = chosen;
  return chosen;
}

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createMathEquation(difficulty = 'medium') {
  const kind = randInt(0, 3);
  if (difficulty === 'easy') {
    const a = randInt(12, 55);
    const b = randInt(11, 45);
    if (kind === 0) return { prompt: `${a} + ${b} = ?`, answer: a + b };
    if (kind === 1) {
      const hi = Math.max(a, b) + 14;
      const lo = Math.min(a, b);
      return { prompt: `${hi} - ${lo} = ?`, answer: hi - lo };
    }
    return { prompt: `${a} + ? = ${a + b}`, answer: b };
  }

  if (difficulty === 'hard') {
    const a = randInt(11, 24);
    const b = randInt(4, 12);
    const c = randInt(12, 48);
    if (kind === 0) return { prompt: `${a} × ${b} + ${c} = ?`, answer: a * b + c };
    if (kind === 1) return { prompt: `(${randInt(6, 15)} + ${randInt(5, 14)}) × ${randInt(3, 8)}`, answer: 0 };
    if (kind === 2) return { prompt: `${a} × ${b} - ${c} = ?`, answer: a * b - c };
    return { prompt: `${a} × ? = ${a * b}`, answer: b };
  }

  const a = randInt(11, 22);
  const b = randInt(3, 9);
  const c = randInt(8, 28);
  if (kind === 0) return { prompt: `${a} × ${b} + ${c} = ?`, answer: a * b + c };
  if (kind === 1) return { prompt: `${a} × ${b} - ${c} = ?`, answer: a * b - c };
  if (kind === 2) return { prompt: `${a + c} + ? = ${a + c + b * 4}`, answer: b * 4 };
  return { prompt: `${randInt(28, 86)} + ${randInt(19, 74)} = ?`, answer: 0 };
}

function createSafeMath(difficulty) {
  if (difficulty === 'hard' && Math.random() < 0.35) {
    const x = randInt(6, 16);
    const y = randInt(5, 14);
    const z = randInt(3, 8);
    return { prompt: `(${x} + ${y}) × ${z} = ?`, answer: (x + y) * z };
  }
  const eq = createMathEquation(difficulty);
  if (eq.answer === 0) {
    const x = randInt(24, 78);
    const y = randInt(18, 69);
    return { prompt: `${x} + ${y} = ?`, answer: x + y };
  }
  return eq;
}

function generateWakeCode(difficulty = 'medium') {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const groups = difficulty === 'hard' ? 3 : 2;
  const len = difficulty === 'easy' ? 3 : 4;
  const out = [];
  for (let g = 0; g < groups; g++) {
    let chunk = '';
    for (let i = 0; i < len; i++) {
      const pool = Math.random() < 0.45 ? digits : letters;
      chunk += pool[Math.floor(Math.random() * pool.length)];
    }
    out.push(chunk);
  }
  return out.join('-');
}

// 1. Procedural Math Sprint
function MathMission({ difficulty, onComplete }) {
  const totalRounds = difficulty === 'hard' ? 4 : difficulty === 'medium' ? 3 : 2;
  const [round, setRound] = useState(1);
  const [problem, setProblem] = useState(() => createSafeMath(difficulty));
  const [input, setInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const submit = () => {
    if (parseInt(input.trim(), 10) === problem.answer) {
      if (round >= totalRounds) {
        onComplete();
      } else {
        setRound((r) => r + 1);
        setProblem(createSafeMath(difficulty));
        setInput('');
        setErrorMsg('');
      }
    } else {
      setErrorMsg('Incorrect — new problem generated');
      setInput('');
      setProblem(createSafeMath(difficulty));
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="calculator-outline" size={17} color="#F59E0B" />
        <Text style={styles.title}>Math Mission • {round} / {totalRounds}</Text>
      </View>
      <Text style={styles.mathPrompt}>{problem.prompt}</Text>
      <TextInput
        value={input}
        onChangeText={(t) => {
          setInput(t);
          setErrorMsg('');
        }}
        keyboardType="numbers-and-punctuation"
        placeholder="Enter answer"
        placeholderTextColor="rgba(255,255,255,0.4)"
        style={styles.input}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
      <Pressable onPress={submit} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>
          {round >= totalRounds ? 'Verify & Dismiss' : 'Next'}
        </Text>
      </Pressable>
    </View>
  );
}

// 2. Color-Word Stroop Cognitive Test
const STROOP_COLORS = [
  { id: 'RED', label: 'RED', hex: '#EF4444' },
  { id: 'BLUE', label: 'BLUE', hex: '#3B82F6' },
  { id: 'GREEN', label: 'GREEN', hex: '#10B981' },
  { id: 'GOLD', label: 'GOLD', hex: '#F59E0B' },
];

function createStroopRound() {
  const wordColor = STROOP_COLORS[randInt(0, STROOP_COLORS.length - 1)];
  const others = STROOP_COLORS.filter((c) => c.id !== wordColor.id);
  const inkColor = others[randInt(0, others.length - 1)];
  const askInk = Math.random() < 0.65;
  return {
    wordText: wordColor.label,
    inkHex: inkColor.hex,
    askInk,
    targetId: askInk ? inkColor.id : wordColor.id,
    options: shuffle(STROOP_COLORS),
  };
}

function StroopMission({ difficulty, onComplete }) {
  const totalRounds = difficulty === 'hard' ? 5 : difficulty === 'medium' ? 4 : 3;
  const [round, setRound] = useState(1);
  const [trial, setTrial] = useState(() => createStroopRound());
  const [errorMsg, setErrorMsg] = useState('');

  const pick = (optId) => {
    if (optId === trial.targetId) {
      if (round >= totalRounds) {
        onComplete();
      } else {
        setRound((r) => r + 1);
        setTrial(createStroopRound());
        setErrorMsg('');
      }
    } else {
      setErrorMsg('Wrong! Focus and try the new card');
      setTrial(createStroopRound());
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="color-palette-outline" size={17} color="#F59E0B" />
        <Text style={styles.title}>Color Match • {round} / {totalRounds}</Text>
      </View>
      <Text style={styles.subCaption}>
        {trial.askInk ? 'Tap the INK COLOR of this word:' : 'Tap the WRITTEN WORD meaning:'}
      </Text>
      <View style={styles.stroopStage}>
        <Text style={[styles.stroopWord, { color: trial.inkHex }]}>{trial.wordText}</Text>
      </View>
      <View style={styles.stroopGrid}>
        {trial.options.map((opt) => (
          <Pressable
            key={opt.id}
            onPress={() => pick(opt.id)}
            style={styles.stroopBtn}
          >
            <View style={[styles.stroopDot, { backgroundColor: opt.hex }]} />
            <Text style={styles.stroopBtnText}>{opt.label}</Text>
          </Pressable>
        ))}
      </View>
      {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
    </View>
  );
}

// 3. Ascending Number Order Blitz (1 -> 9 / 12)
function OrderMission({ difficulty, onComplete }) {
  const count = difficulty === 'hard' ? 12 : 9;
  const totalRounds = difficulty === 'easy' ? 1 : 2;
  const [round, setRound] = useState(1);
  const [tiles, setTiles] = useState(() => shuffle(Array.from({ length: count }, (_, i) => i + 1)));
  const [nextNum, setNextNum] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');

  const tapNum = (n) => {
    if (n !== nextNum) {
      setErrorMsg(`Expected ${nextNum}! Board reshuffled`);
      setNextNum(1);
      setTiles(shuffle(Array.from({ length: count }, (_, i) => i + 1)));
      return;
    }
    setErrorMsg('');
    if (n >= count) {
      if (round >= totalRounds) {
        onComplete();
      } else {
        setRound((r) => r + 1);
        setNextNum(1);
        setTiles(shuffle(Array.from({ length: count }, (_, i) => i + 1)));
      }
    } else {
      setNextNum(n + 1);
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="apps-outline" size={17} color="#F59E0B" />
        <Text style={styles.title}>Tap 1 → {count} in Order • Round {round}/{totalRounds}</Text>
      </View>
      <Text style={styles.subCaption}>Next number: {nextNum}</Text>
      <View style={styles.orderGrid}>
        {tiles.map((n) => {
          const done = n < nextNum;
          return (
            <Pressable
              key={n}
              disabled={done}
              onPress={() => tapNum(n)}
              style={[styles.orderCell, done && styles.orderCellDone]}
            >
              <Text style={[styles.orderNum, done && { opacity: 0.25 }]}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
      {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
    </View>
  );
}

// 4. Ordered Path Memory Grid
function MemoryMission({ difficulty, onComplete }) {
  const isHard = difficulty === 'hard';
  const cols = isHard ? 4 : 3;
  const totalCells = cols * cols;
  const seqLen = isHard ? 6 : difficulty === 'medium' ? 5 : 4;
  const totalRounds = 2;

  const [round, setRound] = useState(1);
  const [sequence, setSequence] = useState(() =>
    shuffle(Array.from({ length: totalCells }, (_, i) => i)).slice(0, seqLen)
  );
  const [flashCell, setFlashCell] = useState(-1);
  const [phase, setPhase] = useState('preview');
  const [step, setStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (phase !== 'preview') return;
    let i = 0;
    setFlashCell(sequence[0]);
    const id = setInterval(() => {
      i += 1;
      if (i >= sequence.length) {
        clearInterval(id);
        setFlashCell(-1);
        setPhase('input');
      } else {
        setFlashCell(sequence[i]);
      }
    }, 480);
    return () => clearInterval(id);
  }, [phase, sequence]);

  const tapCell = (cellIdx) => {
    if (phase !== 'input') return;
    if (sequence[step] !== cellIdx) {
      setErrorMsg('Wrong order — generating new path');
      setStep(0);
      setSequence(shuffle(Array.from({ length: totalCells }, (_, i) => i)).slice(0, seqLen));
      setPhase('preview');
      return;
    }
    const nextStep = step + 1;
    setStep(nextStep);
    setErrorMsg('');
    if (nextStep >= sequence.length) {
      if (round >= totalRounds) onComplete();
      else {
        setRound((r) => r + 1);
        setStep(0);
        setSequence(shuffle(Array.from({ length: totalCells }, (_, i) => i)).slice(0, seqLen));
        setPhase('preview');
      }
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="grid-outline" size={17} color="#F59E0B" />
        <Text style={styles.title}>Memory Path • Round {round}/{totalRounds}</Text>
      </View>
      <Text style={styles.subCaption}>
        {phase === 'preview' ? 'Watch sequence...' : `Repeat exact order (${step}/${seqLen})`}
      </Text>
      <View style={[styles.memGrid, { width: cols * 54 + (cols - 1) * 8 }]}>
        {Array.from({ length: totalCells }, (_, idx) => {
          const flashing = phase === 'preview' && flashCell === idx;
          const matchedOrder = sequence.slice(0, step).indexOf(idx);
          const matched = matchedOrder !== -1;
          return (
            <Pressable
              key={idx}
              onPress={() => tapCell(idx)}
              style={[styles.memCell, (flashing || matched) && styles.memCellLit]}
            >
              {matched && <Text style={styles.memNum}>{matchedOrder + 1}</Text>}
            </Pressable>
          );
        })}
      </View>
      {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
    </View>
  );
}

// 5. 30-Second Active Shake & Motion
function Shake30Mission({ difficulty, onComplete }) {
  const durationSec = difficulty === 'hard' ? 35 : difficulty === 'easy' ? 20 : 30;
  const [activeMs, setActiveMs] = useState(0);
  const [moving, setMoving] = useState(false);
  const lastMoveRef = useRef(0);
  const doneRef = useRef(false);

  const pulseMotion = () => {
    lastMoveRef.current = Date.now();
    setMoving(true);
  };

  useEffect(() => {
    if (!Accelerometer) return;
    let sub = null;
    try {
      Accelerometer.setUpdateInterval(90);
      sub = Accelerometer.addListener(({ x, y, z }) => {
        if (Math.sqrt(x * x + y * y + z * z) > 1.48) pulseMotion();
      });
    } catch {
      // fallback via tap button
    }
    return () => sub?.remove?.();
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const active = Date.now() - lastMoveRef.current < 1000;
      setMoving(active);
      if (!active) return;
      setActiveMs((prev) => {
        const next = prev + 100;
        if (next >= durationSec * 1000 && !doneRef.current) {
          doneRef.current = true;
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
        <Ionicons name="flash-outline" size={17} color="#F59E0B" />
        <Text style={styles.title}>Active Motion ({durationSec}s)</Text>
      </View>
      <Text style={styles.bigCounter}>{remaining}s</Text>
      <Text style={styles.subCaption}>
        {moving ? 'Moving! Keep shaking or tapping' : 'Paused — shake phone or tap continuously'}
      </Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: moving ? '#10B981' : '#F59E0B' }]} />
      </View>
      <Pressable onPress={pulseMotion} style={[styles.motionPad, moving && styles.motionPadActive]}>
        <Ionicons name="hand-left-outline" size={19} color="#FFFFFF" />
        <Text style={styles.motionPadText}>Shake Phone or Tap Repeatedly</Text>
      </Pressable>
    </View>
  );
}

// 6. 30-Second Pixel-Bounded Target Reflex Blitz
function Reflex30Mission({ difficulty, onComplete }) {
  const durationSec = difficulty === 'hard' ? 35 : difficulty === 'easy' ? 20 : 30;
  const [elapsedMs, setElapsedMs] = useState(0);
  const [hits, setHits] = useState(0);
  const [arenaSize, setArenaSize] = useState({ w: 260, h: 170 });
  const [target, setTarget] = useState({ x: 80, y: 60, color: '#10B981' });
  const lastTapRef = useRef(Date.now());
  const doneRef = useRef(false);

  const spawnNext = (w, h) => {
    const pad = 10;
    const size = 44;
    const maxX = Math.max(pad + 10, w - size - pad);
    const maxY = Math.max(pad + 10, h - size - pad);
    const palette = ['#10B981', '#3B82F6', '#F59E0B', '#EC4899'];
    setTarget({
      x: randInt(pad, Math.floor(maxX)),
      y: randInt(pad, Math.floor(maxY)),
      color: palette[randInt(0, palette.length - 1)],
    });
  };

  useEffect(() => {
    const id = setInterval(() => {
      if (Date.now() - lastTapRef.current > 2400) return;
      setElapsedMs((prev) => {
        const next = prev + 100;
        if (next >= durationSec * 1000 && !doneRef.current) {
          doneRef.current = true;
          setTimeout(() => onComplete(), 50);
        }
        return Math.min(durationSec * 1000, next);
      });
    }, 100);
    return () => clearInterval(id);
  }, [durationSec, onComplete]);

  const remaining = Math.max(0, durationSec - elapsedMs / 1000).toFixed(1);
  const pct = Math.min(100, Math.round((elapsedMs / (durationSec * 1000)) * 100));

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="locate-outline" size={17} color="#F59E0B" />
        <Text style={styles.title}>{durationSec}s Reflex Targets • {hits} hits</Text>
      </View>
      <Text style={styles.subCaption}>{remaining}s remaining — keep tapping targets</Text>
      <View style={[styles.progressTrack, { marginBottom: 12 }]}>
        <View style={[styles.progressFill, { width: `${pct}%` }]} />
      </View>
      <View
        style={styles.arena}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 60 && height > 60) {
            setArenaSize({ w: width, h: height });
          }
        }}
      >
        <Pressable
          onPress={() => {
            lastTapRef.current = Date.now();
            setHits((h) => h + 1);
            spawnNext(arenaSize.w, arenaSize.h);
          }}
          style={[styles.reflexTarget, { left: target.x, top: target.y, backgroundColor: target.color }]}
        >
          <Text style={styles.reflexNum}>{hits + 1}</Text>
        </Pressable>
      </View>
    </View>
  );
}

// 7. 30-Second Steady Focus Balance (fixed drag math + pixel bounds)
function Balance30Mission({ difficulty, onComplete }) {
  const durationSec = difficulty === 'hard' ? 35 : difficulty === 'easy' ? 20 : 30;
  const [holdMs, setHoldMs] = useState(0);
  const [arena, setArena] = useState({ w: 260, h: 170 });
  const [zone, setZone] = useState({ x: 130, y: 85 });
  const [orb, setOrb] = useState({ x: 130, y: 85 });

  const arenaRef = useRef(arena);
  arenaRef.current = arena;
  const orbRef = useRef(orb);
  orbRef.current = orb;
  const zoneRef = useRef(zone);
  zoneRef.current = zone;
  const dragOriginRef = useRef({ x: 130, y: 85 });
  const doneRef = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      const { w, h } = arenaRef.current;
      setZone({
        x: randInt(36, Math.max(40, Math.floor(w - 36))),
        y: randInt(36, Math.max(40, Math.floor(h - 36))),
      });
    }, 4500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!Accelerometer) return;
    let sub = null;
    try {
      Accelerometer.setUpdateInterval(70);
      sub = Accelerometer.addListener(({ x, y }) => {
        const { w, h } = arenaRef.current;
        setOrb((prev) => ({
          x: Math.max(18, Math.min(w - 18, prev.x + x * 5.5)),
          y: Math.max(18, Math.min(h - 18, prev.y - y * 5.5)),
        }));
      });
    } catch {
      // drag fallback
    }
    return () => sub?.remove?.();
  }, []);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        dragOriginRef.current = { ...orbRef.current };
      },
      onPanResponderMove: (_, gs) => {
        const { w, h } = arenaRef.current;
        setOrb({
          x: Math.max(18, Math.min(w - 18, dragOriginRef.current.x + gs.dx)),
          y: Math.max(18, Math.min(h - 18, dragOriginRef.current.y + gs.dy)),
        });
      },
    })
  ).current;

  const inside = Math.hypot(orb.x - zone.x, orb.y - zone.y) <= 28;

  useEffect(() => {
    const id = setInterval(() => {
      const d = Math.hypot(orbRef.current.x - zoneRef.current.x, orbRef.current.y - zoneRef.current.y);
      if (d <= 28) {
        setHoldMs((prev) => {
          const next = prev + 100;
          if (next >= durationSec * 1000 && !doneRef.current) {
            doneRef.current = true;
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
        <Ionicons name="compass-outline" size={17} color="#F59E0B" />
        <Text style={styles.title}>Focus Balance ({remaining}s)</Text>
      </View>
      <Text style={styles.subCaption}>
        {inside ? 'Locked on target!' : 'Tilt or drag white orb inside dashed ring'}
      </Text>
      <View style={[styles.progressTrack, { marginBottom: 12 }]}>
        <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: inside ? '#10B981' : '#F59E0B' }]} />
      </View>
      <View
        {...panResponder.panHandlers}
        style={styles.arena}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 60 && height > 60) {
            setArena({ w: width, h: height });
          }
        }}
      >
        <View
          pointerEvents="none"
          style={[
            styles.targetRing,
            {
              left: zone.x - 28,
              top: zone.y - 28,
              borderColor: inside ? '#10B981' : '#F59E0B',
            },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.balanceOrb,
            {
              left: orb.x - 14,
              top: orb.y - 14,
              backgroundColor: inside ? '#10B981' : '#FFFFFF',
            },
          ]}
        />
      </View>
    </View>
  );
}

// 8. Out-of-Bed Step Counter
function StepsMission({ difficulty, onComplete }) {
  const goal = difficulty === 'hard' ? 40 : difficulty === 'medium' ? 28 : 18;
  const [steps, setSteps] = useState(0);
  const lastStepRef = useRef(0);
  const doneRef = useRef(false);

  const addStep = () => {
    setSteps((s) => {
      const next = Math.min(goal, s + 1);
      if (next >= goal && !doneRef.current) {
        doneRef.current = true;
        setTimeout(() => onComplete(), 80);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!Accelerometer) return;
    let sub = null;
    try {
      Accelerometer.setUpdateInterval(80);
      sub = Accelerometer.addListener(({ x, y, z }) => {
        const mag = Math.sqrt(x * x + y * y + z * z);
        const now = Date.now();
        if (mag > 1.32 && now - lastStepRef.current > 360) {
          lastStepRef.current = now;
          addStep();
        }
      });
    } catch {
      // tap fallback
    }
    return () => sub?.remove?.();
  }, []);

  const pct = Math.min(100, Math.round((steps / goal) * 100));

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="walk-outline" size={17} color="#F59E0B" />
        <Text style={styles.title}>Walk {goal} Steps</Text>
      </View>
      <Text style={styles.bigCounter}>{steps} / {goal}</Text>
      <Text style={styles.subCaption}>Stand up and walk with your phone</Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%` }]} />
      </View>
      <Pressable onPress={addStep} style={styles.motionPad}>
        <Ionicons name="footsteps-outline" size={18} color="#FFFFFF" />
        <Text style={styles.motionPadText}>Manual Step Tap (Simulator Fallback)</Text>
      </Pressable>
    </View>
  );
}

// 9. Procedural Dynamic Alphanumeric Wake Code
function TypingMission({ difficulty, onComplete }) {
  const code = useMemo(() => generateWakeCode(difficulty), [difficulty]);
  const [typed, setTyped] = useState('');

  const handleChange = (text) => {
    const val = text.toUpperCase();
    setTyped(val);
    if (val.trim() === code) onComplete();
  };

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <Ionicons name="key-outline" size={17} color="#F59E0B" />
        <Text style={styles.title}>Enter Verification Code</Text>
      </View>
      <Text style={styles.phraseText}>{code}</Text>
      <TextInput
        value={typed}
        onChangeText={handleChange}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="Type code above..."
        placeholderTextColor="rgba(255,255,255,0.4)"
        style={styles.input}
      />
    </View>
  );
}

export default function WakeChallenges({ resolvedType, difficulty = 'medium', onComplete }) {
  if (resolvedType === 'math') return <MathMission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'stroop') return <StroopMission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'order') return <OrderMission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'memory') return <MemoryMission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'shake30') return <Shake30Mission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'reflex30') return <Reflex30Mission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'balance30') return <Balance30Mission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'steps') return <StepsMission difficulty={difficulty} onComplete={onComplete} />;
  if (resolvedType === 'typing') return <TypingMission difficulty={difficulty} onComplete={onComplete} />;
  return null;
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    backgroundColor: 'rgba(15, 18, 28, 0.92)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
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
    color: '#F8FAFC',
  },
  subCaption: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 12,
  },
  mathPrompt: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 30,
    color: '#FFFFFF',
    marginVertical: 10,
  },
  input: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  primaryBtn: {
    marginTop: 12,
    width: '100%',
    backgroundColor: '#FF3B5C',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  errorText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    color: '#FCA5A5',
    marginTop: 8,
    textAlign: 'center',
  },
  stroopStage: {
    paddingVertical: 14,
    paddingHorizontal: 26,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginBottom: 14,
  },
  stroopWord: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 34,
    letterSpacing: 1.5,
  },
  stroopGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stroopBtn: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  stroopDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  stroopBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  orderGrid: {
    width: 224,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  orderCell: {
    width: 68,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderCellDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10B981',
  },
  orderNum: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
    color: '#FFFFFF',
  },
  memGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  memCell: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memCellLit: {
    backgroundColor: '#F59E0B',
    borderColor: '#FFFFFF',
  },
  memNum: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    color: '#0F172A',
  },
  bigCounter: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 40,
    color: '#FFFFFF',
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
  },
  motionPad: {
    marginTop: 14,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  motionPadActive: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
  },
  motionPadText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#FFFFFF',
  },
  arena: {
    width: '100%',
    height: 170,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    position: 'relative',
    overflow: 'hidden',
  },
  reflexTarget: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reflexNum: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    color: '#0F172A',
  },
  targetRing: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2.5,
    borderStyle: 'dashed',
  },
  balanceOrb: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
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
