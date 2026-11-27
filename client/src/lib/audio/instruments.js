// Synthesised instruments. Each schedules its own short-lived nodes at time `t`
// and lets them garbage-collect after they stop. Nothing here allocates per
// frame; everything is scheduled ahead by the sequencer.
import { mtof } from './theory.js';

const E = 0.0001; // exponential ramps can't touch 0
const noiseCache = new WeakMap();

export function noiseBuffer(ctx) {
  if (!noiseCache.has(ctx)) {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noiseCache.set(ctx, buf);
  }
  return noiseCache.get(ctx);
}

function out(ctx, dest, pan = 0) {
  if (!pan) return dest;
  const p = ctx.createStereoPanner();
  p.pan.value = pan;
  p.connect(dest);
  return p;
}

function adsr(param, t, { a = 0.005, d = 0.2, s = 0, r = 0.05, peak = 1, dur = 0 }) {
  param.setValueAtTime(E, t);
  param.exponentialRampToValueAtTime(peak, t + a);
  if (s > 0) {
    param.exponentialRampToValueAtTime(Math.max(E, peak * s), t + a + d);
    param.setValueAtTime(Math.max(E, peak * s), t + Math.max(a + d, dur));
    param.exponentialRampToValueAtTime(E, t + Math.max(a + d, dur) + r);
    return t + Math.max(a + d, dur) + r;
  }
  param.exponentialRampToValueAtTime(E, t + a + d);
  return t + a + d;
}

function osc(ctx, type, freq, t, stop) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.start(t);
  o.stop(stop + 0.02);
  return o;
}

function noise(ctx, t, stop) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer(ctx);
  s.loop = true;
  s.start(t, Math.random() * 1.5);
  s.stop(stop + 0.02);
  return s;
}

// ── Drums ──────────────────────────────────────────────────────────────

export function kick(ctx, dest, t, { vel = 1, tune = 1, decay = 0.38 } = {}) {
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.002, d: decay, peak: 0.95 * vel });
  const o = osc(ctx, 'sine', 155 * tune, t, end);
  o.frequency.exponentialRampToValueAtTime(44 * tune, t + 0.12);
  o.connect(g).connect(dest);
}

export function snare(ctx, dest, t, { vel = 1, tone = 190, decay = 0.17, pan = 0 } = {}) {
  const o = out(ctx, dest, pan);
  const ng = ctx.createGain();
  const nEnd = adsr(ng.gain, t, { a: 0.001, d: decay, peak: 0.5 * vel });
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1900;
  bp.Q.value = 0.7;
  noise(ctx, t, nEnd).connect(bp).connect(ng).connect(o);
  const tg = ctx.createGain();
  const tEnd = adsr(tg.gain, t, { a: 0.001, d: 0.09, peak: 0.35 * vel });
  osc(ctx, 'triangle', tone, t, tEnd).connect(tg).connect(o);
}

export function clap(ctx, dest, t, { vel = 1 } = {}) {
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1200;
  bp.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(E, t);
  for (const [dt, p] of [[0, 0.5], [0.011, 0.45], [0.022, 0.55]]) {
    g.gain.setValueAtTime(p * vel, t + dt);
    g.gain.exponentialRampToValueAtTime(0.05 * vel, t + dt + 0.009);
  }
  g.gain.exponentialRampToValueAtTime(E, t + 0.2);
  noise(ctx, t, t + 0.22).connect(bp).connect(g).connect(dest);
}

export function hat(ctx, dest, t, { vel = 1, open = false, pan = 0.25 } = {}) {
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 7200;
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.001, d: open ? 0.28 : 0.045, peak: 0.22 * vel });
  noise(ctx, t, end).connect(hp).connect(g).connect(out(ctx, dest, pan));
}

export function ride(ctx, dest, t, { vel = 1, pan = -0.3 } = {}) {
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.value = 6500;
  hp.Q.value = 0.8;
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.001, d: 0.55, peak: 0.13 * vel });
  const o = out(ctx, dest, pan);
  noise(ctx, t, end).connect(hp).connect(g).connect(o);
  const pg = ctx.createGain();
  const pEnd = adsr(pg.gain, t, { a: 0.001, d: 0.4, peak: 0.025 * vel });
  osc(ctx, 'square', 5100, t, pEnd).connect(pg).connect(o);
}

export function crash(ctx, dest, t, { vel = 1 } = {}) {
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 4000;
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.002, d: 1.6, peak: 0.2 * vel });
  noise(ctx, t, end).connect(hp).connect(g).connect(dest);
}

export function shaker(ctx, dest, t, { vel = 1, pan = 0.4 } = {}) {
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 5200;
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.012, d: 0.06, peak: 0.12 * vel });
  noise(ctx, t, end).connect(bp).connect(g).connect(out(ctx, dest, pan));
}

export function conga(ctx, dest, t, { freq = 220, vel = 1, pan = -0.35 } = {}) {
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.002, d: 0.22, peak: 0.45 * vel });
  const o = osc(ctx, 'sine', freq * 1.6, t, end);
  o.frequency.exponentialRampToValueAtTime(freq, t + 0.025);
  o.connect(g).connect(out(ctx, dest, pan));
}

export function cowbell(ctx, dest, t, { vel = 1, pan = 0.5 } = {}) {
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.001, d: 0.18, peak: 0.08 * vel });
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 900;
  const o = out(ctx, dest, pan);
  for (const f of [540, 800]) osc(ctx, 'square', f, t, end).connect(bp);
  bp.connect(g).connect(o);
}

// ── Tonal ──────────────────────────────────────────────────────────────

export function bass(ctx, dest, t, dur, midi, { wave = 'triangle', cutoff = 500, q = 1, vel = 1, env = 2.5 } = {}) {
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(cutoff * env, t);
  f.frequency.exponentialRampToValueAtTime(cutoff, t + 0.12);
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.006, d: 0.1, s: 0.75, r: 0.07, dur, peak: 0.42 * vel });
  osc(ctx, wave, mtof(midi), t, end).connect(f).connect(g).connect(dest);
}

/** Electric-piano-ish: sine fundamental plus a bell partial, natural decay. */
export function keys(ctx, dest, t, dur, notes, { vel = 1, pan = 0, decay = 2.2 } = {}) {
  const o = out(ctx, dest, pan);
  for (const m of notes) {
    const g = ctx.createGain();
    const end = adsr(g.gain, t, { a: 0.004, d: Math.min(decay, dur + 0.6), peak: 0.12 * vel });
    const f = mtof(m);
    osc(ctx, 'sine', f, t, end).connect(g);
    const g2 = ctx.createGain();
    adsr(g2.gain, t, { a: 0.002, d: 0.35, peak: 0.035 * vel });
    osc(ctx, 'sine', f * 4.01, t, t + 0.4).connect(g2).connect(g);
    g.connect(o);
  }
}

export function pad(ctx, dest, t, dur, notes, { wave = 'sawtooth', cutoff = 1100, vel = 1, attack = 0.7, release = 1.3 } = {}) {
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const g = ctx.createGain();
  const stop = t + dur + release;
  g.gain.setValueAtTime(E, t);
  g.gain.linearRampToValueAtTime(0.05 * vel, t + attack);
  g.gain.setValueAtTime(0.05 * vel, t + dur);
  g.gain.linearRampToValueAtTime(E, stop);
  for (const m of notes) {
    for (const det of [-7, 7]) {
      const o = osc(ctx, wave, mtof(m), t, stop);
      o.detune.value = det;
      o.connect(f);
    }
  }
  f.connect(g).connect(dest);
}

/** Plucked string: bright attack that darkens fast. */
export function pluck(ctx, dest, t, midi, { vel = 1, bright = 3200, decay = 0.9, pan = 0, wave = 'sawtooth' } = {}) {
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(bright, t);
  f.frequency.exponentialRampToValueAtTime(260, t + decay * 0.7);
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.002, d: decay, peak: 0.2 * vel });
  osc(ctx, wave, mtof(midi), t, end).connect(f).connect(g).connect(out(ctx, dest, pan));
}

export function lead(ctx, dest, t, dur, midi, { wave = 'square', cutoff = 2400, vel = 1, vibrato = 0, pan = 0, glideFrom } = {}) {
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.012, d: 0.12, s: 0.7, r: 0.12, dur, peak: 0.1 * vel });
  const o = osc(ctx, wave, mtof(glideFrom ?? midi), t, end);
  if (glideFrom) o.frequency.exponentialRampToValueAtTime(mtof(midi), t + 0.06);
  if (vibrato) {
    const lfo = osc(ctx, 'sine', 5.2, t, end);
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(vibrato, t + Math.min(0.35, dur));
    lfo.connect(lg).connect(o.detune);
  }
  o.connect(f).connect(g).connect(out(ctx, dest, pan));
}

export function bell(ctx, dest, t, midi, { vel = 1, decay = 2.4, pan = 0 } = {}) {
  const o = out(ctx, dest, pan);
  const f = mtof(midi);
  for (const [ratio, amp] of [[1, 0.1], [2.76, 0.035], [5.4, 0.015]]) {
    const g = ctx.createGain();
    const end = adsr(g.gain, t, { a: 0.002, d: decay / ratio ** 0.5, peak: amp * vel });
    osc(ctx, 'sine', f * ratio, t, end).connect(g).connect(o);
  }
}

const curves = new Map();
function driveCurve(amount) {
  if (!curves.has(amount)) {
    const n = 1024;
    const c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / n) * 2 - 1;
      c[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
    }
    curves.set(amount, c);
  }
  return curves.get(amount);
}

/** Distorted guitar-ish chord. */
export function guitar(ctx, dest, t, dur, notes, { vel = 1, drive = 18, cutoff = 2800, pan = 0 } = {}) {
  const ws = ctx.createWaveShaper();
  ws.curve = driveCurve(drive);
  ws.oversample = '2x';
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.004, d: 0.15, s: 0.6, r: 0.08, dur, peak: 0.07 * vel });
  const pre = ctx.createGain();
  pre.gain.value = 0.35;
  for (const m of notes) {
    const o = osc(ctx, 'sawtooth', mtof(m), t, end);
    o.detune.value = (Math.random() - 0.5) * 8;
    o.connect(pre);
  }
  pre.connect(ws).connect(f).connect(g).connect(out(ctx, dest, pan));
}

export function brass(ctx, dest, t, dur, notes, { vel = 1 } = {}) {
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(500, t);
  f.frequency.exponentialRampToValueAtTime(2600, t + 0.06);
  f.frequency.exponentialRampToValueAtTime(1400, t + dur);
  const g = ctx.createGain();
  const end = adsr(g.gain, t, { a: 0.03, d: 0.1, s: 0.7, r: 0.1, dur, peak: 0.05 * vel });
  for (const m of notes) osc(ctx, 'sawtooth', mtof(m), t, end).connect(f);
  f.connect(g).connect(dest);
}
