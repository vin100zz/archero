import { audio } from './sfx';

// Four-bar loops played with a lookahead scheduler.

export type Mood = 'hub' | 'run' | 'boss' | 'cellar' | 'chapel' | 'tower';

interface MoodDef {
  chords?: number[][];
  voice?: 'drop' | 'organ' | 'bell';
  bpm: number;
  root: number; // MIDI offset
  kick: number[]; // steps (of 16) with a kick
  hat: number[];
  bassSteps: number[];
  bassWave: OscillatorType;
  arp: number[]; // chord-tone index per step, −1 for rest
  arpVol: number;
  pad: number;
}

const CHORDS = [
  [62, 65, 69], // Dm
  [58, 62, 65], // Bb
  [65, 69, 72], // F
  [60, 64, 67], // C
];

const MOODS: Record<Mood, MoodDef> = {
  cellar: {
    bpm: 82, root: -2, voice: 'drop',
    chords: [[62, 65, 69], [62, 63, 69], [58, 62, 65], [57, 64, 67]],
    kick: [0, 10], hat: [], bassSteps: [0, 6, 10], bassWave: 'triangle',
    arp: [-1, -1, 2, -1, -1, -1, -1, 1, -1, -1, -1, 3, -1, 2, -1, -1],
    arpVol: 0.058, pad: 0.024,
  },
  chapel: {
    bpm: 74, root: 0, voice: 'organ',
    chords: [[60, 64, 67], [55, 62, 67], [57, 60, 64], [53, 60, 65]],
    kick: [], hat: [], bassSteps: [0, 8], bassWave: 'sine',
    arp: [0, -1, -1, -1, 2, -1, -1, -1, 3, -1, 2, -1, 1, -1, -1, -1],
    arpVol: 0.035, pad: 0.048,
  },
  tower: {
    bpm: 120, root: 0, voice: 'bell',
    chords: [[57, 60, 64], [60, 64, 67], [55, 59, 62], [62, 66, 69]],
    kick: [0, 8], hat: [2, 6, 10, 14], bassSteps: [0, 3, 6, 8, 11, 14], bassWave: 'triangle',
    arp: [0, -1, 2, -1, 1, -1, 2, -1, 3, -1, 2, -1, 1, -1, 2, -1],
    arpVol: 0.04, pad: 0.016,
  },
  hub: {
    bpm: 72,
    root: 0,
    kick: [],
    hat: [],
    bassSteps: [0, 8],
    bassWave: 'sine',
    arp: [0, -1, 1, 2, 3, -1, 2, 1, 0, -1, 1, 2, 4, -1, 2, -1],
    arpVol: 0.07,
    pad: 0.03,
  },
  run: {
    bpm: 104,
    root: 0,
    kick: [0, 8],
    hat: [4, 12, 14],
    bassSteps: [0, 2, 4, 6, 8, 10, 12, 14],
    bassWave: 'sawtooth',
    arp: [0, -1, -1, 2, -1, -1, 1, -1, 3, -1, -1, 2, -1, 4, -1, -1],
    arpVol: 0.05,
    pad: 0.018,
  },
  boss: {
    bpm: 134,
    root: -2,
    kick: [0, 4, 8, 12],
    hat: [2, 6, 10, 14],
    bassSteps: [0, 1, 2, 4, 6, 8, 9, 10, 12, 14],
    bassWave: 'sawtooth',
    arp: [0, 2, 1, 3, 0, 2, 1, 4, 0, 2, 1, 3, 4, 3, 2, 1],
    arpVol: 0.04,
    pad: 0.02,
  },
};

let current: Mood | null = null;
let timer: number | null = null;
let nextTime = 0;
let step = 0;
let noiseBuf: AudioBuffer | null = null;

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function note(c: AudioContext, out: AudioNode, t: number, freq: number, dur: number, vol: number, type: OscillatorType, cutoff?: number) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (cutoff) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    o.connect(f).connect(g);
  } else {
    o.connect(g);
  }
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function playStep(c: AudioContext, out: AudioNode, m: MoodDef, s: number, t: number, stepDur: number) {
  const bar = Math.floor(s / 16) % 4;
  const i = s % 16;
  const chord = (m.chords ?? CHORDS)[bar].map((n) => n + m.root);
  if (m.kick.includes(i)) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.2);
  }
  if (m.hat.includes(i) && noiseBuf) {
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = c.createGain();
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 0.06);
  }
  if (m.bassSteps.includes(i)) {
    const long = m.bassSteps.length <= 2;
    note(c, out, t, hz(chord[0] - 24), long ? stepDur * 8 : stepDur * 0.9, long ? 0.16 : 0.1, m.bassWave, long ? undefined : 420);
  }
  const a = m.arp[i];
  if (a >= 0) {
    const tones = [...chord, chord[0] + 12, chord[1] + 12];
    const f = hz(tones[a] + 12);
    if (m.voice === 'drop') {
      note(c, out, t, f, 0.22, m.arpVol, 'sine');
      note(c, out, t + 0.23, f, 0.48, m.arpVol * 0.38, 'sine');
    } else if (m.voice === 'organ') {
      note(c, out, t, f, 1.65, m.arpVol, 'sine');
      note(c, out, t, f / 2, 1.9, m.arpVol * 0.65, 'triangle');
    } else if (m.voice === 'bell') {
      note(c, out, t, f, 0.65, m.arpVol, 'sine');
      note(c, out, t, f * 2.71, 0.23, 0.012, 'sine');
    } else note(c, out, t, f, stepDur * 2.5, m.arpVol, 'triangle');
  }
  if (i === 0 && m.pad > 0) {
    for (const n of chord) note(c, out, t, hz(n), stepDur * 15, m.pad, 'sine');
  }
}

export function playMusic(mood: Mood): void {
  if (current === mood) return;
  const a = audio();
  if (!a) return;
  current = mood;
  if (!noiseBuf) {
    noiseBuf = a.ctx.createBuffer(1, a.ctx.sampleRate / 2, a.ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (timer !== null) window.clearInterval(timer);
  step = 0;
  nextTime = a.ctx.currentTime + 0.1;
  timer = window.setInterval(() => {
    const c = a.ctx;
    if (c.state !== 'running' || !current) return;
    const m = MOODS[current];
    const stepDur = 60 / m.bpm / 4;
    if (nextTime < c.currentTime - 0.5) nextTime = c.currentTime + 0.05; // after a suspension
    while (nextTime < c.currentTime + 0.2) {
      playStep(c, a.music, m, step, nextTime, stepDur);
      nextTime += stepDur;
      step++;
    }
  }, 60);
}

export function stopMusic(): void {
  current = null;
  if (timer !== null) window.clearInterval(timer);
  timer = null;
}

document.addEventListener('visibilitychange', () => {
  const a = audio();
  if (!a) return;
  if (document.hidden) void a.ctx.suspend();
  else void a.ctx.resume();
});
