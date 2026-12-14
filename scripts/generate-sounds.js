const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', 'assets', 'sounds');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SAMPLE_RATE = 22050; // Crisp, compact size for mobile bundle & Android res/raw

function writeWav(filename, samples) {
  const numSamples = samples.length;
  const byteRate = SAMPLE_RATE * 2; // 16-bit mono
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20);  // PCM format
  buffer.writeUInt16LE(1, 22);  // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(2, 32);  // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(path.join(OUT_DIR, filename), buffer);
  console.log(`Generated ${filename} (${(buffer.length / 1024).toFixed(1)} KB)`);
}

function makeSamples(durationSec, fn) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = fn(i / SAMPLE_RATE, i, len);
  }
  return out;
}

function envelope(t, start, dur, attack = 0.015, release = 0.08) {
  const local = t - start;
  if (local < 0 || local > dur) return 0;
  if (local < attack) return local / attack;
  if (local > dur - release) return Math.max(0, (dur - local) / release);
  return 1;
}

// 1. Classic Electronic Radar Pulse (4.0s loopable)
writeWav('alarm_radar.wav', makeSamples(4.0, (t) => {
  const cycle = t % 1.0;
  let val = 0;
  // 4 rapid crisp pulses every 1.0s
  const pulses = [0.0, 0.14, 0.28, 0.42];
  for (const p of pulses) {
    const env = envelope(cycle, p, 0.10, 0.008, 0.025);
    if (env > 0) {
      val += env * (
        0.55 * Math.sin(2 * Math.PI * 1046.5 * t) +
        0.30 * Math.sin(2 * Math.PI * 2093.0 * t) +
        0.15 * Math.sin(2 * Math.PI * 3139.5 * t)
      );
    }
  }
  return val * 0.85;
}));

// 2. Sunrise Chime (6.0s warm ascending major-9th arpeggio)
writeWav('alarm_sunrise.wav', makeSamples(6.0, (t) => {
  const notes = [
    { start: 0.0, freq: 523.25 },  // C5
    { start: 0.35, freq: 659.25 }, // E5
    { start: 0.70, freq: 783.99 }, // G5
    { start: 1.05, freq: 987.77 }, // B5
    { start: 1.40, freq: 1174.66 },// D6
    { start: 2.20, freq: 1046.50 },// C6
    { start: 3.00, freq: 587.33 }, // D5
    { start: 3.35, freq: 783.99 }, // G5
    { start: 3.70, freq: 987.77 }, // B5
    { start: 4.05, freq: 1318.51 },// E6
  ];
  let sum = 0;
  for (const n of notes) {
    const dt = t - n.start;
    if (dt >= 0 && dt < 2.2) {
      const att = Math.min(1, dt / 0.02);
      const dec = Math.exp(-dt * 2.4);
      const tone =
        0.65 * Math.sin(2 * Math.PI * n.freq * dt) +
        0.25 * Math.sin(2 * Math.PI * n.freq * 2 * dt) * Math.exp(-dt * 4) +
        0.10 * Math.sin(2 * Math.PI * n.freq * 3 * dt) * Math.exp(-dt * 6);
      sum += att * dec * tone;
    }
  }
  return Math.tanh(sum * 0.7);
}));

// 3. Cyber Siren (4.0s futuristic dual-oscillator sweep)
writeWav('alarm_cyber.wav', makeSamples(4.0, (t) => {
  const cycle = t % 1.0;
  const env = envelope(cycle, 0.02, 0.72, 0.02, 0.08);
  const sweep = 660 + 440 * Math.sin(Math.PI * Math.min(1, cycle / 0.72));
  const sub = sweep * 0.5;
  const s1 = Math.sin(2 * Math.PI * sweep * t);
  const s2 = Math.sin(2 * Math.PI * sub * t);
  const harm = Math.sin(2 * Math.PI * sweep * 1.5 * t) * 0.25;
  return env * Math.tanh((0.55 * s1 + 0.35 * s2 + harm) * 1.1) * 0.85;
}));

// 4. Zen Singing Bowl (6.0s meditative resonant bell)
writeWav('alarm_zen.wav', makeSamples(6.0, (t) => {
  const hits = [0.05, 3.05];
  let sum = 0;
  for (const h of hits) {
    const dt = t - h;
    if (dt >= 0 && dt < 3.0) {
      const att = Math.min(1, dt / 0.04);
      const beat = 1 + 0.12 * Math.sin(2 * Math.PI * 2.5 * dt);
      const f = 432;
      const bowl =
        0.60 * Math.sin(2 * Math.PI * f * dt) * Math.exp(-dt * 0.9) +
        0.25 * Math.sin(2 * Math.PI * f * 2.756 * dt) * Math.exp(-dt * 1.6) +
        0.15 * Math.sin(2 * Math.PI * f * 5.404 * dt) * Math.exp(-dt * 2.5);
      sum += att * beat * bowl;
    }
  }
  return sum * 0.85;
}));

// 5. Urgency Double-Tone (3.0s crisp high-contrast wake alarm)
writeWav('alarm_urgency.wav', makeSamples(3.0, (t) => {
  const cycle = t % 0.75;
  let val = 0;
  if (cycle < 0.22) {
    const env = envelope(cycle, 0, 0.22, 0.008, 0.02);
    val = env * (0.6 * Math.sin(2 * Math.PI * 880 * t) + 0.4 * Math.sin(2 * Math.PI * 1320 * t));
  } else if (cycle >= 0.28 && cycle < 0.50) {
    const env = envelope(cycle, 0.28, 0.22, 0.008, 0.02);
    val = env * (0.6 * Math.sin(2 * Math.PI * 1174.66 * t) + 0.4 * Math.sin(2 * Math.PI * 1760 * t));
  }
  return val * 0.9;
}));

// 6. Sleep Rain / Pink-Brown Noise Ambience (8.0s smooth seamless loop)
writeWav('sleep_rain.wav', (() => {
  const dur = 8.0;
  const len = Math.floor(SAMPLE_RATE * dur);
  const raw = new Float32Array(len);
  let b0 = 0, b1 = 0, b2 = 0, brown = 0;
  // Deterministic PRNG for clean repeatable build
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 4294967296) * 2 - 1;
  };
  for (let i = 0; i < len; i++) {
    const white = rand();
    b0 = 0.99765 * b0 + white * 0.0990460;
    b1 = 0.96300 * b1 + white * 0.2965164;
    b2 = 0.57000 * b2 + white * 1.0526913;
    const pink = (b0 + b1 + b2 + white * 0.1848) * 0.12;
    brown = (brown + 0.02 * white) / 1.02;
    raw[i] = 0.55 * pink + 0.45 * brown * 1.8;
  }
  // Crossfade edges for seamless looping
  const fade = Math.floor(SAMPLE_RATE * 0.5);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = raw[i];
  }
  for (let i = 0; i < fade; i++) {
    const alpha = i / fade;
    out[i] = raw[i] * alpha + raw[len - fade + i] * (1 - alpha);
  }
  // Normalize gently
  let max = 0;
  for (let i = 0; i < len; i++) max = Math.max(max, Math.abs(out[i]));
  const scale = max > 0 ? 0.38 / max : 1;
  for (let i = 0; i < len; i++) out[i] *= scale;
  return out;
})());
