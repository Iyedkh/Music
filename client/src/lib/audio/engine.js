/**
 * The "pressing" engine: plays a generated, full-length track for any record,
 * entirely in the browser (Web Audio), free and without an account.
 *
 * It emits the same { isPaused, isBuffering, position, duration } updates
 * (milliseconds) as Spotify's embed, so the player store can drive the disc
 * and tonearm from either source with one code path.
 */
import { chordNotes, degreeToSemis, hash, rng } from './theory.js';
import { STYLES, TEMPO_OVERRIDES, styleFor } from './styles.js';
import { kick, noiseBuffer } from './instruments.js';

const NEEDLE_DROP = 0.9; // seconds of crackle before the music starts
const BLUES = [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 4];
// Measured with renderOffline() across the catalogue; brings styles to similar loudness.
const TRIM = { lofi: 1, jazz: 0.7, ambient: 2, synth: 0.85, techno: 0.85, groove: 0.85, rock: 0.6, folk: 2 };

// ── Plan: everything about a record's track, derived from its slug + genre ──

export function planFor(record) {
  const r = rng(hash(record.slug));
  const { name, style, overrides } = styleFor(record.genre);
  const [lo, hi] = TEMPO_OVERRIDES[record.genre] ?? style.tempo;
  const bpm = r.int(lo, hi);
  const blues = Boolean(overrides.blues);
  const mode = overrides.doom ? 'phrygian' : blues ? 'mixolydian' : r.pick(style.modes);
  const tonic = 48 + r.int(0, 11);
  const prog = blues ? BLUES : r.pick(style.progs);
  const barsPerChord = blues ? 1 : style.barsPerChord ?? 1;
  const params = { ...style.build(r), ...overrides };

  // A one-bar melodic motif in scale degrees relative to the chord, mostly on
  // 8th notes with a few 16th pickups, moving stepwise.
  const motif = Array(16).fill(null);
  let deg = r.pick([0, 2, 4]);
  for (let i = 0; i < 16; i++) {
    if (r.chance(i % 2 === 0 ? 0.42 : 0.12)) {
      motif[i] = deg;
      deg = Math.max(-2, Math.min(7, deg + r.pick([-2, -1, -1, 1, 1, 2, 0])));
    }
  }

  const sd = 60 / bpm / 4;
  const unit = blues ? 12 : 8;
  const target = r.int(150, 210); // seconds
  const bars = Math.max(unit * 4, Math.round((target / (sd * 16)) / unit) * unit);

  return {
    style: name,
    bpm,
    mode,
    tonic,
    prog,
    barsPerChord,
    chordSize: style.chordSize ?? 3,
    params,
    motif,
    sd,
    bars,
    totalSteps: bars * 16,
    duration: bars * 16 * sd,
    swing: blues ? 0 : style.swing ?? 0,
    swing8: blues ? 0.66 : style.swing8 ?? 0,
    crackle: style.crackle ?? 1,
    tone: style.tone ?? 8000,
    seed: hash(record.slug),
  };
}

/** Arrangement: 1 sparse · 2 groove · 3 full. Intro, breakdown, outro. */
function levelAt(bar, bars) {
  if (bar < 4 || bar >= bars - 4) return 1;
  if (bar >= bars - 8) return 2;
  const mid = Math.floor(bars / 2);
  if (bar >= mid - 4 && bar < mid) return 1;
  return bar % 16 >= 8 ? 3 : 2;
}

// ── Song: a sequencer for one plan, scheduling ahead on the audio clock ──

class Song {
  constructor(engine, plan, startAt) {
    this.engine = engine;
    this.ctx = engine.ctx;
    this.plan = plan;
    this.style = STYLES[plan.style];
    this.out = this.ctx.createGain();
    // Per-style loudness trim so moving between records doesn't jump in volume.
    const trim = this.ctx.createGain();
    trim.gain.value = TRIM[plan.style] ?? 1;
    this.out.connect(trim).connect(engine.songIn);
    const { dry, wet, delay } = engine.makeBuses(this.out, plan);
    this.bus = { dry, wet, delay };
    this.step = 0;
    this.nextTime = startAt;
    this.startTime = startAt;
    this.barRng = null;
    // Fade out over the last two bars.
    const end = startAt + plan.duration;
    this.out.gain.setValueAtTime(1, Math.max(startAt, end - plan.sd * 32));
    this.out.gain.linearRampToValueAtTime(0.0001, end);
  }

  get finished() {
    return this.step >= this.plan.totalSteps && this.ctx.currentTime >= this.startTime + this.plan.duration;
  }

  position(now = this.ctx.currentTime) {
    return Math.min(this.plan.duration, Math.max(0, now - this.startTime));
  }

  tick(lookahead) {
    const { plan } = this;
    while (this.nextTime < this.ctx.currentTime + lookahead && this.step < plan.totalSteps) {
      this.schedule(this.step, this.nextTime);
      this.step++;
      this.nextTime += plan.sd;
    }
  }

  schedule(n, t) {
    const p = this.plan;
    const bar = Math.floor(n / 16);
    const step = n % 16;
    if (step === 0) this.barRng = rng(p.seed + bar * 7919);
    let at = t;
    if (p.swing && step % 2 === 1) at += p.swing * p.sd;
    if (p.swing8 && step % 4 === 2) at += (p.swing8 - 0.5) * 4 * p.sd;

    const ci = Math.floor(bar / p.barsPerChord) % p.prog.length;
    const chordDeg = p.prog[ci];
    const nextDeg = p.prog[Math.floor((bar + 1) / p.barsPerChord) % p.prog.length];
    const bassRoot = (deg) => {
      let m = p.tonic - 12 + degreeToSemis(p.mode, deg);
      while (m >= 48) m -= 12;
      while (m < 36) m += 12;
      return m;
    };
    this.style.step(this.ctx, {
      t: at,
      sd: p.sd,
      bar,
      step,
      level: levelAt(bar, p.bars),
      chord: chordNotes(p.tonic, p.mode, chordDeg, p.chordSize),
      chordDeg,
      root: bassRoot(chordDeg),
      next: bassRoot(nextDeg),
      first: bar % p.barsPerChord === 0,
      scale: (d) => p.tonic + degreeToSemis(p.mode, d),
      motif: bar % 4 === 3 ? p.motif.map((v, i) => (i >= 8 && v != null ? v + 1 : v)) : p.motif,
      p: p.params,
      r: this.barRng,
      bus: this.bus,
    });
  }

  seek(seconds) {
    const now = this.ctx.currentTime + 0.05;
    this.step = Math.max(0, Math.min(this.plan.totalSteps, Math.floor(seconds / this.plan.sd)));
    this.startTime = now - this.step * this.plan.sd;
    this.nextTime = now;
    this.barRng = rng(this.plan.seed + Math.floor(this.step / 16) * 7919);
    const end = this.startTime + this.plan.duration;
    this.out.gain.cancelScheduledValues(0);
    this.out.gain.setValueAtTime(1, now);
    this.out.gain.setValueAtTime(1, Math.max(now, end - this.plan.sd * 32));
    this.out.gain.linearRampToValueAtTime(0.0001, end);
  }

  dispose() {
    const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(0.0001, t, 0.03);
    setTimeout(() => this.out.disconnect(), 300);
  }
}

// ── Engine: one AudioContext, master chain, crackle, transport ──

class PressingEngine {
  ctx = null;
  song = null;
  plan = null;
  record = null;
  playing = false;
  listeners = new Set();
  timer = null;
  ticks = 0;

  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    const duration = (this.plan?.duration ?? 0) * 1000;
    const position = (this.song ? this.song.position() : 0) * 1000;
    const update = { isPaused: !this.playing, isBuffering: false, position, duration };
    for (const fn of this.listeners) fn(update);
  }

  /** Created lazily inside a user gesture (autoplay policy). */
  ensureContext() {
    if (this.ctx) return;
    this.ctx = new AudioContext({ latencyHint: 'playback' });
    this.buildGraph();
    document.addEventListener('visibilitychange', () => this.tick());
  }

  buildGraph() {
    const { ctx } = this;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 8000;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    comp.attack.value = 0.01;
    comp.release.value = 0.2;
    // Brick-wall-ish limiter last, so nothing can clip the output.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.1;
    this.songIn = ctx.createGain();
    this.songIn.gain.value = 0.85;
    this.songIn.connect(this.tone).connect(comp).connect(this.master).connect(limiter).connect(ctx.destination);

    // Shared room reverb.
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = impulse(ctx, 2.6);
    const revOut = ctx.createGain();
    revOut.gain.value = 0.55;
    this.reverb.connect(revOut).connect(this.songIn);

    // Vinyl crackle runs whenever the context does (i.e. while playing).
    this.crackleGain = ctx.createGain();
    this.crackleGain.gain.value = 0;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 700;
    const src = ctx.createBufferSource();
    src.buffer = crackleBuffer(ctx);
    src.loop = true;
    src.connect(hp).connect(this.crackleGain).connect(this.master);
    src.start();
  }

  /** Per-song buses feeding the shared reverb. */
  makeBuses(out, plan) {
    const { ctx } = this;
    const dry = ctx.createGain();
    dry.connect(out);
    const wet = ctx.createGain();
    wet.connect(out);
    const send = ctx.createGain();
    send.gain.value = plan.style === 'ambient' ? 0.8 : 0.32;
    wet.connect(send).connect(this.reverb);

    // Dotted-8th echo with a darkening feedback loop.
    const delay = ctx.createGain();
    const d = ctx.createDelay(2);
    d.delayTime.value = plan.sd * 3;
    const fb = ctx.createGain();
    fb.gain.value = plan.style === 'ambient' ? 0.45 : 0.3;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    delay.connect(out);
    delay.connect(send);
    delay.connect(d);
    d.connect(lp).connect(fb).connect(d);
    const dOut = ctx.createGain();
    dOut.gain.value = 0.5;
    lp.connect(dOut).connect(out);
    return { dry, wet, delay };
  }

  /** Point at a record without playing (cheap: just computes the plan). */
  load(record) {
    if (this.record?.slug === record.slug) return;
    this.song?.dispose();
    this.song = null;
    this.record = record;
    this.plan = planFor(record);
    this.emit();
  }

  async play() {
    if (!this.plan) return;
    this.ensureContext();
    const { ctx } = this;
    await ctx.resume();
    const now = ctx.currentTime;
    if (!this.song || this.song.finished) {
      this.song?.dispose();
      this.tone.frequency.setValueAtTime(this.plan.tone, now);
      this.crackleGain.gain.setValueAtTime(0.11 * this.plan.crackle, now);
      kick(ctx, this.master, now + 0.04, { vel: 0.18, tune: 0.45, decay: 0.25 }); // needle touching down
      this.song = new Song(this, this.plan, now + NEEDLE_DROP);
    }
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.9, now, 0.04);
    this.playing = true;
    this.startTimer();
    this.tick();
    this.emit();
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    const { ctx } = this;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    // Suspending freezes the audio clock, so resuming continues seamlessly.
    setTimeout(() => !this.playing && ctx.suspend(), 180);
    this.stopTimer();
    this.emit();
  }

  seek(fraction) {
    if (!this.song) return;
    this.song.seek(fraction * this.plan.duration);
    this.emit();
  }

  /** Lookahead grows when the tab is hidden, since timers are throttled to ~1s there. */
  tick() {
    if (!this.playing || !this.song) return;
    this.song.tick(document.hidden ? 1.6 : 0.15);
    if (this.song.finished) {
      this.playing = false;
      this.stopTimer();
      this.emit();
      setTimeout(() => !this.playing && this.ctx.suspend(), 200);
      return;
    }
    if (++this.ticks % 10 === 0) this.emit();
  }

  startTimer() {
    if (!this.timer) this.timer = setInterval(() => this.tick(), 25);
  }

  stopTimer() {
    clearInterval(this.timer);
    this.timer = null;
  }
}

function impulse(ctx, seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
  }
  return buf;
}

function crackleBuffer(ctx) {
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  const hiss = noiseBuffer(ctx).getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = hiss[i % hiss.length] * 0.06;
  // Sparse clicks and the odd louder pop.
  const clicks = 4 * 14;
  for (let k = 0; k < clicks; k++) {
    const at = Math.floor(Math.random() * (len - 200));
    const amp = Math.random() < 0.12 ? 0.9 : 0.25 + Math.random() * 0.35;
    const w = 3 + Math.floor(Math.random() * 30);
    for (let j = 0; j < w; j++) d[at + j] += amp * (Math.random() * 2 - 1) * (1 - j / w);
  }
  return buf;
}

export const pressing = new PressingEngine();

/**
 * Render a slice of a record's track offline (faster than real time, silent).
 * Used to sanity-check every style for errors, silence and clipping; also
 * handy for future waveform thumbnails.
 */
export async function renderOffline(record, { seconds = 6, at = 0.3, sampleRate = 22050 } = {}) {
  const plan = planFor(record);
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
  const e = new PressingEngine();
  e.ctx = ctx;
  e.buildGraph();
  e.master.gain.value = 0.9;
  e.tone.frequency.value = plan.tone;
  const song = new Song(e, plan, 0);
  song.seek(at * plan.duration);
  song.tick(seconds);
  const buf = await ctx.startRendering();
  const d = buf.getChannelData(0);
  let sum = 0;
  let peak = 0;
  for (let i = 0; i < d.length; i++) {
    sum += d[i] * d[i];
    peak = Math.max(peak, Math.abs(d[i]));
  }
  return { rms: Math.sqrt(sum / d.length), peak, plan };
}

export const formatTime = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
