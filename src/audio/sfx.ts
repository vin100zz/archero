import { save } from '../state/save';

// All sounds are synthesized with WebAudio: no audio files to ship.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;
let noise: AudioBuffer | null = null;
let waxStep = 0;
let lastWax = 0;
const lastPlayed: Record<string, number> = {};

export function audio(): { ctx: AudioContext; sfx: GainNode; music: GainNode } | null {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = save.opts.sfx ? 0.55 : 0;
    sfxBus.connect(master);
    musicBus = ctx.createGain();
    musicBus.gain.value = save.opts.music ? 0.32 : 0;
    musicBus.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return { ctx, sfx: sfxBus!, music: musicBus! };
}

/** Browsers start audio suspended: call this from a user gesture. */
export function unlockAudio(): void {
  const a = audio();
  if (a && a.ctx.state !== 'running') void a.ctx.resume();
}

export function applyVolumes(): void {
  if (!ctx) return;
  sfxBus!.gain.setTargetAtTime(save.opts.sfx ? 0.55 : 0, ctx.currentTime, 0.05);
  musicBus!.gain.setTargetAtTime(save.opts.music ? 0.32 : 0, ctx.currentTime, 0.2);
}

function ready(key: string, gapMs = 30): AudioContext | null {
  if (!save.opts.sfx) return null;
  const a = audio();
  if (!a || a.ctx.state !== 'running') return null;
  const now = performance.now();
  if (now - (lastPlayed[key] ?? 0) < gapMs) return null;
  lastPlayed[key] = now;
  return a.ctx;
}

interface ToneOpts {
  type?: OscillatorType;
  from: number;
  to?: number;
  dur: number;
  vol?: number;
  attack?: number;
  delay?: number;
  curve?: 'exp' | 'lin';
}

function tone(c: AudioContext, o: ToneOpts): void {
  const t0 = c.currentTime + (o.delay ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.from, t0);
  if (o.to) {
    if (o.curve === 'lin') osc.frequency.linearRampToValueAtTime(o.to, t0 + o.dur);
    else osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + o.dur);
  }
  const v = o.vol ?? 0.3;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  osc.connect(g).connect(sfxBus!);
  osc.start(t0);
  osc.stop(t0 + o.dur + 0.05);
}

function hiss(c: AudioContext, o: { dur: number; vol?: number; from?: number; to?: number; q?: number; type?: BiquadFilterType; delay?: number }): void {
  const t0 = c.currentTime + (o.delay ?? 0);
  const src = c.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = o.type ?? 'bandpass';
  f.frequency.setValueAtTime(o.from ?? 1200, t0);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
  f.Q.value = o.q ?? 1;
  const g = c.createGain();
  g.gain.setValueAtTime(o.vol ?? 0.3, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  src.connect(f).connect(g).connect(sfxBus!);
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + o.dur + 0.05);
}

const vary = (f: number, pct = 0.06) => f * (1 + (Math.random() * 2 - 1) * pct);

export function vibrate(ms: number | number[]): void {
  if (!save.opts.vibrate) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}

export const sfx = {
  click() {
    const c = ready('click');
    if (!c) return;
    tone(c, { type: 'triangle', from: 880, to: 660, dur: 0.07, vol: 0.18 });
  },
  shoot() {
    const c = ready('shoot', 55);
    if (!c) return;
    tone(c, { type: 'triangle', from: vary(1400), to: 500, dur: 0.07, vol: 0.07 });
    hiss(c, { dur: 0.05, vol: 0.05, from: 5000, q: 0.8, type: 'highpass' });
  },
  hit() {
    const c = ready('hit', 40);
    if (!c) return;
    tone(c, { type: 'square', from: vary(320), to: 120, dur: 0.06, vol: 0.06 });
    hiss(c, { dur: 0.06, vol: 0.12, from: 2500, to: 800, q: 1.2 });
  },
  crit() {
    const c = ready('crit', 60);
    if (!c) return;
    tone(c, { type: 'sine', from: 185, to: 62, dur: .13, vol: .17 });
    tone(c, { type: 'square', from: vary(900), to: 300, dur: 0.09, vol: 0.08 });
    hiss(c, { dur: 0.1, vol: 0.18, from: 4000, to: 1200, q: 1.5 });
  },
  tink() {
    const c = ready('tink', 70);
    if (!c) return;
    tone(c, { type: 'sine', from: vary(2400, 0.03), dur: 0.18, vol: 0.12 });
    tone(c, { type: 'sine', from: vary(3600, 0.03), dur: 0.12, vol: 0.06 });
  },
  kill() {
    const c = ready('kill', 50);
    if (!c) return;
    hiss(c, { dur: 0.28, vol: 0.28, from: 1800, to: 200, q: 0.9 });
    tone(c, { type: 'sine', from: vary(220), to: 60, dur: 0.22, vol: 0.2 });
  },
  hurt() {
    const c = ready('hurt', 120);
    if (!c) return;
    tone(c, { type: 'sawtooth', from: 260, to: 90, dur: 0.22, vol: 0.16 });
    hiss(c, { dur: 0.2, vol: 0.2, from: 900, to: 300, q: 0.7, type: 'lowpass' });
  },
  dodge() {
    const c = ready('dodge', 100);
    if (!c) return;
    hiss(c, { dur: 0.18, vol: 0.18, from: 600, to: 3000, q: 2 });
  },
  shield() {
    const c = ready('shield', 100);
    if (!c) return;
    tone(c, { type: 'sine', from: 1800, dur: 0.35, vol: 0.14 });
    tone(c, { type: 'sine', from: 2700, dur: 0.25, vol: 0.08 });
  },
  wax() {
    const c = ready('wax', 35);
    if (!c) return;
    waxStep = c.currentTime - lastWax < .4 ? (waxStep + 1) % 5 : 0;
    lastWax = c.currentTime;
    const pitch = [880, 990, 1109, 1319, 1480][waxStep];
    tone(c, { type: 'sine', from: pitch, to: pitch * 1.2, dur: .11, vol: .07 });
  },
  coin() {
    const c = ready('coin', 45);
    if (!c) return;
    tone(c, { type: 'square', from: 1320, dur: 0.05, vol: 0.05 });
    tone(c, { type: 'square', from: 1760, dur: 0.12, vol: 0.05, delay: 0.05 });
  },
  heal() {
    const c = ready('heal', 200);
    if (!c) return;
    [523, 659, 784].forEach((f, i) => tone(c, { type: 'triangle', from: f, dur: 0.3, vol: 0.1, delay: i * 0.07 }));
  },
  level() {
    const c = ready('level', 300);
    if (!c) return;
    [392, 523, 659, 784, 1046].forEach((f, i) => tone(c, { type: 'triangle', from: f, dur: 0.28, vol: 0.13, delay: i * 0.06 }));
    hiss(c, { dur: 0.6, vol: 0.06, from: 6000, q: 0.5, type: 'highpass', delay: 0.2 });
  },
  pick() {
    const c = ready('pick', 80);
    if (!c) return;
    tone(c, { type: 'triangle', from: 660, to: 1320, dur: 0.14, vol: 0.14 });
    tone(c, { type: 'sine', from: 1320, dur: 0.25, vol: 0.08, delay: 0.1 });
  },
  door() {
    const c = ready('door', 300);
    if (!c) return;
    hiss(c, { dur: 0.5, vol: 0.18, from: 300, to: 120, q: 1, type: 'lowpass' });
    [392, 523, 784].forEach((f, i) => tone(c, { type: 'sine', from: f, dur: 0.5, vol: 0.09, delay: 0.08 + i * 0.09 }));
  },
  enemyShot() {
    const c = ready('eshot', 70);
    if (!c) return;
    tone(c, { type: 'sine', from: vary(260), to: 140, dur: 0.12, vol: 0.09 });
    hiss(c, { dur: 0.1, vol: 0.06, from: 700, q: 1 });
  },
  telegraph() {
    const c = ready('tele', 150);
    if (!c) return;
    tone(c, { type: 'triangle', from: 300, to: 600, dur: 0.3, vol: 0.06, curve: 'lin' });
  },
  charge() {
    const c = ready('charge', 150);
    if (!c) return;
    hiss(c, { dur: 0.35, vol: 0.2, from: 400, to: 1500, q: 1.4 });
  },
  thud() {
    const c = ready('thud', 90);
    if (!c) return;
    tone(c, { type: 'sine', from: 140, to: 40, dur: 0.3, vol: 0.32 });
    hiss(c, { dur: 0.2, vol: 0.18, from: 500, to: 100, type: 'lowpass' });
  },
  boom() {
    const c = ready('boom', 90);
    if (!c) return;
    tone(c, { type: 'sine', from: 110, to: 30, dur: 0.6, vol: 0.4 });
    hiss(c, { dur: 0.5, vol: 0.32, from: 1200, to: 80, type: 'lowpass' });
  },
  spawn() {
    const c = ready('spawn', 120);
    if (!c) return;
    hiss(c, { dur: 0.35, vol: 0.08, from: 200, to: 900, q: 2 });
  },
  boss() {
    const c = ready('boss', 500);
    if (!c) return;
    tone(c, { type: 'sawtooth', from: 55, dur: 1.4, vol: 0.18, attack: 0.2 });
    tone(c, { type: 'sawtooth', from: 82.4, dur: 1.4, vol: 0.12, attack: 0.3 });
    hiss(c, { dur: 1.2, vol: 0.12, from: 200, to: 60, type: 'lowpass' });
  },
  win() {
    const c = ready('win', 500);
    if (!c) return;
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(c, { type: 'triangle', from: f, dur: 0.35, vol: 0.14, delay: i * 0.11 }));
  },
  lose() {
    const c = ready('lose', 500);
    if (!c) return;
    [392, 349, 311, 262].forEach((f, i) => tone(c, { type: 'triangle', from: f, to: f * 0.97, dur: 0.5, vol: 0.14, delay: i * 0.22 }));
  },
  upgrade() {
    const c = ready('upgrade', 120);
    if (!c) return;
    [659, 880, 1318].forEach((f, i) => tone(c, { type: 'square', from: f, dur: 0.12, vol: 0.06, delay: i * 0.05 }));
  },
  deny() {
    const c = ready('deny', 150);
    if (!c) return;
    tone(c, { type: 'square', from: 180, dur: 0.12, vol: 0.08 });
    tone(c, { type: 'square', from: 140, dur: 0.16, vol: 0.08, delay: 0.1 });
  },
};
