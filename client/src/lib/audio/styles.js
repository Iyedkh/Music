// Eight style families cover every genre in the catalogue. Each style picks
// its tempo, mode, progression and patterns from the record's seeded RNG in
// build(), then step() is called for every 16th note to schedule sound.
import * as I from './instruments.js';
import { pattern, voice } from './theory.js';

/*
 * step() receives `s`:
 *   t        audio time of this 16th        sd      16th duration (s)
 *   bar      bar index                       step    0–15 within the bar
 *   level    1 sparse · 2 groove · 3 full (from the arrangement)
 *   chord    chord MIDI notes (root position, 7ths where the style wants)
 *   root     chord root in bass register     next    next bar's root
 *   scale(d) MIDI of scale degree d above the tonic (melody register)
 *   chordDeg scale degree of the current chord
 *   p        params from build()             r       RNG seeded per bar
 *   bus      { dry, wet, delay }             first   true on the first step of a chord
 */

const lofi = {
  tempo: [70, 88],
  swing: 0.2,
  modes: ['dorian', 'ionian', 'aeolian'],
  chordSize: 4,
  progs: [[1, 4, 0, 0], [5, 3, 0, 4], [0, 5, 1, 4], [3, 2, 1, 4], [0, 3, 1, 4]],
  crackle: 1.6,
  tone: 5200,
  build: (r) => ({
    kicks: [0, ...(r.chance(0.6) ? [7] : []), 10, ...(r.chance(0.4) ? [11] : [])],
    keysAt: r.pick([[0, 10], [0, 7], [0, 6, 14]]),
    bassAt: r.pick([[0, 10], [0, 7, 10], [0, 3, 10]]),
  }),
  step(ctx, s) {
    const { t, step, level, p, bus, sd } = s;
    if (level >= 2) {
      if (p.kicks.includes(step)) I.kick(ctx, bus.dry, t, { vel: 0.85, decay: 0.3 });
      if (step === 4 || step === 12) I.snare(ctx, bus.wet, t, { vel: 0.55, decay: 0.12 });
      if (step % 2 === 0) I.hat(ctx, bus.dry, t, { vel: step % 4 === 0 ? 0.45 : 0.28 });
      if (p.bassAt.includes(step)) I.bass(ctx, bus.dry, t, sd * 3, step === 10 && s.r.chance(0.4) ? s.root + 7 : s.root, { cutoff: 380 });
    }
    if (p.keysAt.includes(step)) I.keys(ctx, bus.wet, t, sd * 6, voice(s.chord, 57), { vel: step ? 0.55 : 0.8 });
    if (level >= 3 && s.motif[step % 16] != null && s.bar % 2 === 0)
      I.bell(ctx, bus.delay, t, s.scale(s.chordDeg + s.motif[step]) + 12, { vel: 0.5, decay: 1.6 });
  },
};

const jazz = {
  tempo: [112, 150],
  swing8: 0.62,
  modes: ['ionian', 'dorian'],
  chordSize: 4,
  progs: [[1, 4, 0, 5], [1, 4, 0, 0], [0, 5, 1, 4], [2, 5, 1, 4]],
  crackle: 1.2,
  tone: 7000,
  build: (r) => ({
    comp: Array.from({ length: 16 }, (_, i) => i % 2 === 0 && r.chance(i % 4 === 2 ? 0.45 : 0.15)),
    bossa: false,
  }),
  step(ctx, s) {
    const { t, step, level, p, bus, sd } = s;
    if (p.bossa) return bossaStep(ctx, s);
    // ride "ding, ding-da ding"
    if (level >= 2 && [0, 4, 6, 8, 12, 14].includes(step)) I.ride(ctx, bus.wet, t, { vel: step % 4 === 0 ? 0.9 : 0.6 });
    if (level >= 2 && (step === 4 || step === 12)) I.hat(ctx, bus.dry, t, { vel: 0.35, pan: -0.1 });
    // walking bass: chord tones, chromatic approach on beat 4
    if (step % 4 === 0) {
      const beat = step / 4;
      const tones = [s.root, s.root + (s.chord[1] - s.chord[0]), s.root + 7];
      const n = beat === 3 ? s.next + (s.r.chance(0.5) ? 1 : -1) : tones[beat % 3];
      I.bass(ctx, bus.dry, t, sd * 3.6, n, { wave: 'sine', cutoff: 900, vel: 1.1 });
    }
    if (p.comp[step] && level >= 1) I.keys(ctx, bus.wet, t, sd * 2, voice(s.chord, 55), { vel: 0.6, decay: 0.8 });
    if (level >= 3 && s.motif[step] != null)
      I.lead(ctx, bus.delay, t, sd * 1.8, s.scale(s.chordDeg + s.motif[step]), { wave: 'sawtooth', cutoff: 1500, vibrato: 18, vel: 0.9 });
  },
};

function bossaStep(ctx, s) {
  const { t, step, level, bus, sd } = s;
  if ([0, 3, 6, 10, 13].includes(step)) I.snare(ctx, bus.wet, t, { vel: 0.22, tone: 420, decay: 0.04, pan: 0.2 });
  if (level >= 2 && step % 2 === 0) I.shaker(ctx, bus.dry, t, { vel: step % 4 === 2 ? 0.8 : 0.5 });
  if (step === 0 || step === 6) I.bass(ctx, bus.dry, t, sd * 4, step === 0 ? s.root : s.root + 7, { wave: 'sine', cutoff: 700 });
  if ([0, 3, 6, 8, 11, 14].includes(step))
    for (const [i, n] of voice(s.chord, 55).entries()) I.pluck(ctx, bus.wet, t + i * 0.012, n, { vel: 0.55, wave: 'triangle', bright: 2200, decay: 0.6 });
  if (level >= 3 && s.motif[step] != null)
    I.lead(ctx, bus.delay, t, sd * 2, s.scale(s.chordDeg + s.motif[step]) + 12, { wave: 'sine', vibrato: 12, vel: 1.2 });
}

const ambient = {
  tempo: [58, 74],
  modes: ['lydian', 'ionian', 'aeolian', 'dorian'],
  chordSize: 4,
  barsPerChord: 2,
  progs: [[0, 3, 5, 4], [0, 5, 3, 4], [0, 1, 3, 0], [5, 3, 0, 4]],
  crackle: 0.9,
  tone: 8000,
  build: (r) => ({
    bells: pattern(r, 0.14),
    pulse: false,
    wave: r.pick(['triangle', 'sawtooth']),
  }),
  step(ctx, s) {
    const { t, step, level, p, bus, sd } = s;
    if (step === 0 && s.first) {
      I.pad(ctx, bus.wet, t, sd * 30, voice(s.chord, 52), { wave: p.wave, cutoff: p.wave === 'sawtooth' ? 900 : 1600, vel: 1.1, attack: 1.6, release: 2.5 });
      I.bass(ctx, bus.dry, t, sd * 30, s.root - 12 + 12, { wave: 'sine', cutoff: 300, vel: 0.7 });
    }
    if (p.bells[step] && (level >= 2 || step % 8 === 0))
      I.bell(ctx, bus.delay, t, s.scale(s.r.pick([0, 2, 4, 7, 9])) + 12, { vel: 0.7, decay: 3.2, pan: s.r() - 0.5 });
    if (p.pulse && level >= 2 && (step === 0 || step === 8)) I.kick(ctx, bus.wet, t, { vel: 0.45, decay: 0.5 });
  },
};

const synth = {
  tempo: [96, 122],
  modes: ['aeolian', 'dorian', 'ionian'],
  chordSize: 3,
  progs: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 3, 0, 4], [0, 6, 5, 6]],
  crackle: 0.8,
  tone: 9000,
  build: (r) => ({
    fourFloor: r.chance(0.5),
    arp: r.pick([[0, 1, 2, 1], [0, 2, 1, 2], [0, 1, 2, 3]]),
    bassOct: r.chance(0.6),
  }),
  step(ctx, s) {
    const { t, step, level, p, bus, sd } = s;
    if (level >= 2) {
      if (p.fourFloor ? step % 4 === 0 : step === 0 || step === 8 || step === 10) I.kick(ctx, bus.dry, t, { vel: 0.9 });
      if (step === 4 || step === 12) (p.fourFloor ? I.clap : I.snare)(ctx, bus.wet, t, { vel: 0.7 });
      if (step % 2 === 0) I.hat(ctx, bus.dry, t, { vel: 0.3, open: p.fourFloor && step % 4 === 2 });
    }
    if (step % 2 === 0 && level >= 1) {
      const n = p.bassOct && step % 4 === 2 ? s.root + 12 : s.root;
      I.bass(ctx, bus.dry, t, sd * 1.6, n, { wave: 'sawtooth', cutoff: 520, q: 4, vel: 0.8 });
    }
    if (step === 0) I.pad(ctx, bus.wet, t, sd * 15, voice(s.chord, 60), { cutoff: 1800, vel: level >= 2 ? 0.8 : 1 });
    if (level >= 2) {
      const notes = voice(s.chord, 64);
      I.pluck(ctx, bus.delay, t, notes[p.arp[step % 4] % notes.length] + (step >= 8 ? 12 : 0), { vel: 0.4, bright: 4200, decay: 0.25, wave: 'square', pan: 0.3 });
    }
    if (level >= 3 && s.motif[step] != null)
      I.lead(ctx, bus.delay, t, sd * 2.5, s.scale(s.chordDeg + s.motif[step]) + 12, { wave: 'sawtooth', cutoff: 3000, vibrato: 10 });
  },
};

const techno = {
  tempo: [122, 132],
  modes: ['phrygian', 'aeolian', 'dorian'],
  chordSize: 3,
  barsPerChord: 4,
  progs: [[0, 0, 5, 6], [0, 6, 0, 5], [0, 0, 0, 1]],
  crackle: 0.5,
  tone: 11000,
  build: (r) => ({
    acid: pattern(r, 0.55, [0]),
    accents: pattern(r, 0.3),
    oct: pattern(r, 0.25),
    chip: false,
    motorik: false,
  }),
  step(ctx, s) {
    const { t, step, level, p, bus, sd, bar } = s;
    if (p.motorik) {
      if (step === 0 || step === 8 || (level >= 2 && step === 10)) I.kick(ctx, bus.dry, t, { vel: 0.8 });
      if (level >= 2 && (step === 4 || step === 12)) I.snare(ctx, bus.wet, t, { vel: 0.5 });
      if (step % 2 === 0) I.hat(ctx, bus.dry, t, { vel: 0.3 });
      if (step % 2 === 0) I.bass(ctx, bus.dry, t, sd * 1.7, s.root, { wave: 'sawtooth', cutoff: 600, vel: 0.8 });
      if (level >= 2 && step % 4 === 0) I.pluck(ctx, bus.delay, t, voice(s.chord, 62)[(step / 4) % 3], { vel: 0.35, decay: 0.5 });
      if (level >= 3 && s.motif[step] != null) I.lead(ctx, bus.delay, t, sd * 3, s.scale(s.chordDeg + s.motif[step]) + 12, { wave: 'triangle', vibrato: 14 });
      return;
    }
    const wave = p.chip ? 'square' : 'sawtooth';
    if (step % 4 === 0 && (level >= 2 || step === 0)) I.kick(ctx, bus.dry, t, { vel: 1, decay: 0.28 });
    if (level >= 2) {
      if (step % 4 === 2) I.hat(ctx, bus.dry, t, { vel: 0.5, open: !p.chip });
      else if (level >= 3) I.hat(ctx, bus.dry, t, { vel: 0.18 });
      if (step === 4 || step === 12) I.clap(ctx, bus.wet, t, { vel: 0.55 });
    }
    if (p.acid[step]) {
      const sweep = 300 + 1500 * (0.5 + 0.5 * Math.sin((bar * 16 + step) / 40));
      I.bass(ctx, bus.dry, t, sd * 0.9, s.root + (p.oct[step] ? 12 : 0), { wave, cutoff: sweep, q: p.chip ? 1 : 9, env: p.accents[step] ? 3 : 1.6, vel: p.accents[step] ? 0.9 : 0.6 });
    }
    if (level >= 3 && step % 8 === 6) I.pluck(ctx, bus.delay, t, voice(s.chord, 60)[0] + 12, { vel: 0.5, decay: 0.3, wave });
  },
};

const groove = {
  tempo: [100, 118],
  modes: ['mixolydian', 'dorian', 'ionian'],
  chordSize: 3,
  barsPerChord: 2,
  progs: [[0, 3, 0, 4], [0, 6, 3, 0], [1, 4, 1, 4], [0, 3, 4, 3]],
  crackle: 1,
  tone: 8000,
  build: (r) => ({
    congaHi: pattern(r, 0.3, [3, 11]),
    congaLo: pattern(r, 0.2, [6, 14]),
    bell: r.pick([[0, 3, 6, 10, 12], [0, 2, 5, 7, 9, 12, 14], [0, 3, 7, 10, 12]]),
    gtrA: pattern(r, 0.45),
    gtrB: pattern(r, 0.35),
    bassLine: Array.from({ length: 16 }, (_, i) => (i === 0 ? 0 : r.chance(0.28) ? r.pick([0, 0, 7, 12, 10, 5]) : null)),
    horns: true,
    pentatonic: false,
  }),
  step(ctx, s) {
    const { t, step, level, p, bus, sd } = s;
    if (level >= 2) {
      if (step === 0 || step === 8 || step === 11) I.kick(ctx, bus.dry, t, { vel: 0.85 });
      if (step === 4 || step === 12) I.snare(ctx, bus.wet, t, { vel: 0.4 });
      I.shaker(ctx, bus.dry, t, { vel: step % 2 ? 0.45 : 0.75 });
      if (p.bell.includes(step)) I.cowbell(ctx, bus.wet, t, { vel: 0.8 });
    }
    if (p.congaHi[step]) I.conga(ctx, bus.wet, t, { freq: 330, vel: 0.7, pan: -0.4 });
    if (p.congaLo[step]) I.conga(ctx, bus.wet, t, { freq: 210, vel: 0.8, pan: -0.2 });
    if (p.bassLine[step] != null && level >= 1) I.bass(ctx, bus.dry, t, sd * 1.8, s.root + p.bassLine[step], { wave: 'triangle', cutoff: 650 });
    const notes = voice(s.chord, 62);
    if (p.gtrA[step]) I.pluck(ctx, bus.wet, t, notes[step % 3] + 12, { vel: 0.45, bright: 3800, decay: 0.22, pan: 0.45 });
    if (level >= 2 && p.gtrB[step]) I.pluck(ctx, bus.wet, t, notes[(step + 1) % 3], { vel: 0.4, bright: 2600, decay: 0.3, pan: -0.45, wave: 'triangle' });
    if (level >= 3 && p.horns && (step === 0 || step === 6) && s.bar % 2 === 1)
      I.brass(ctx, bus.wet, t, sd * (step ? 1.5 : 3), voice(s.chord, 60), { vel: 0.9 });
    if (level >= 3 && !p.horns && s.motif[step] != null)
      I.pluck(ctx, bus.delay, t, s.scale(s.chordDeg + s.motif[step]) + 12, { vel: 0.6, decay: 0.7, bright: 2400 });
  },
};

const rock = {
  tempo: [104, 148],
  modes: ['aeolian', 'mixolydian', 'dorian'],
  chordSize: 3,
  progs: [[0, 5, 6, 0], [0, 3, 4, 3], [0, 6, 5, 6], [5, 3, 0, 4]],
  crackle: 0.9,
  tone: 7500,
  build: (r) => ({
    kicks: r.pick([[0, 8, 10], [0, 6, 8], [0, 7, 10, 14]]),
    chug: r.chance(0.6),
    doom: false,
    surf: false,
  }),
  step(ctx, s) {
    const { t, step, level, p, bus, sd, bar } = s;
    const power = [s.root + 12, s.root + 19, s.root + 24];
    if (p.doom) {
      if (step === 0 || step === 8) I.kick(ctx, bus.dry, t, { vel: 1, tune: 0.8, decay: 0.55 });
      if (level >= 2 && step === 8) I.snare(ctx, bus.wet, t, { vel: 0.8, tone: 150, decay: 0.3 });
      if (level >= 2 && step % 4 === 0) I.ride(ctx, bus.wet, t, { vel: 0.5 });
      if (step === 0) {
        I.guitar(ctx, bus.wet, t, sd * 15, power.map((n) => n - 12), { drive: 40, cutoff: 1600, vel: 1.2 });
        I.bass(ctx, bus.dry, t, sd * 15, s.root - 12 + 12, { wave: 'sawtooth', cutoff: 220 });
      }
      return;
    }
    if (level >= 2) {
      if (p.kicks.includes(step)) I.kick(ctx, bus.dry, t, { vel: 0.95 });
      if (step === 4 || step === 12) I.snare(ctx, bus.wet, t, { vel: 0.85 });
      if (step % 2 === 0) I.hat(ctx, bus.dry, t, { vel: step % 4 === 0 ? 0.42 : 0.28, pan: 0.2 });
      if (level >= 3 && step === 0 && bar % 4 === 0) I.crash(ctx, bus.wet, t);
    }
    if (step % 2 === 0) I.bass(ctx, bus.dry, t, sd * 1.7, s.root, { wave: 'sawtooth', cutoff: 420, vel: 0.75 });
    if (p.surf) {
      // tremolo-picked lead with lots of spring
      if (level >= 2 && s.motif[step & ~1] != null) I.pluck(ctx, bus.delay, t, s.scale(s.chordDeg + s.motif[step & ~1]) + 12, { vel: 0.5, decay: 0.15, bright: 3000 });
      if (step === 0 || step === 6 || step === 10) I.pluck(ctx, bus.wet, t, voice(s.chord, 55)[0], { vel: 0.5 });
      return;
    }
    if (p.chug ? step % 2 === 0 : step === 0 || step === 6 || step === 10)
      I.guitar(ctx, bus.wet, t, p.chug ? sd * 1.2 : sd * 3.5, power, { vel: p.chug ? 0.8 : 1, pan: -0.25 });
    if (level >= 3 && s.motif[step] != null)
      I.lead(ctx, bus.delay, t, sd * 2, s.scale(s.chordDeg + s.motif[step]) + 12, { wave: 'sawtooth', cutoff: 2200, vibrato: 25, pan: 0.25 });
  },
};

const folk = {
  tempo: [84, 112],
  modes: ['ionian', 'mixolydian', 'dorian'],
  chordSize: 3,
  progs: [[0, 4, 5, 3], [0, 3, 0, 4], [0, 5, 3, 4], [5, 3, 0, 4]],
  crackle: 1.3,
  tone: 6500,
  build: (r) => ({
    picking: r.pick([[0, 2, 1, 2], [0, 2, 1, 3], [0, 1, 2, 1]]),
    boomChick: false,
    whistle: r.chance(0.5),
  }),
  step(ctx, s) {
    const { t, step, level, p, bus, sd } = s;
    const notes = voice(s.chord, 55);
    if (p.boomChick) {
      if (step % 4 === 0) I.bass(ctx, bus.dry, t, sd * 2, step % 8 === 0 ? s.root : s.root + 7, { cutoff: 600 });
      if (step % 4 === 2) for (const [i, n] of notes.entries()) I.pluck(ctx, bus.wet, t + i * 0.01, n + 12, { vel: 0.35, decay: 0.3 });
      if (level >= 2 && step % 4 === 2) I.snare(ctx, bus.wet, t, { vel: 0.25, decay: 0.06 });
    } else {
      // travis picking: thumb on beats, fingers on the off-16ths
      if (step % 4 === 0) I.pluck(ctx, bus.wet, t, (step % 8 === 0 ? s.root : s.root + 7) + 12, { vel: 0.6, decay: 1, wave: 'triangle', bright: 1600 });
      if (step % 2 === 1 || step % 4 === 2) I.pluck(ctx, bus.wet, t, notes[p.picking[step % 4] % 3] + 12, { vel: 0.38, decay: 0.8, wave: 'triangle', bright: 2600, pan: 0.2 });
      if (level >= 2 && (step === 0 || step === 8)) I.kick(ctx, bus.dry, t, { vel: 0.5, decay: 0.25 });
      if (level >= 2 && step % 2 === 0) I.shaker(ctx, bus.dry, t, { vel: 0.35 });
    }
    if (level >= 3 && s.motif[step] != null)
      (p.whistle ? I.lead : I.lead)(ctx, bus.delay, t, sd * 2.5, s.scale(s.chordDeg + s.motif[step]) + 12, { wave: p.whistle ? 'sine' : 'triangle', vibrato: 16, vel: 1.4 });
  },
};

export const STYLES = { lofi, jazz, ambient, synth, techno, groove, rock, folk };

/** genre → [style, param overrides] */
const GENRES = {
  'Lo-Fi': ['lofi'], 'Neo-Soul': ['lofi'], 'R&B': ['lofi'], Soul: ['lofi'], 'Southern Soul': ['lofi'],
  Gospel: ['lofi'], 'Jazz Vocal': ['jazz'], 'Dream Pop': ['lofi'], 'Singer-Songwriter': ['folk'],
  Jazz: ['jazz'], 'Hard Bop': ['jazz'], Lounge: ['jazz'], Chanson: ['jazz'], Fado: ['jazz', { bossa: true }],
  'Latin Jazz': ['jazz', { bossa: true }], 'Bossa Nova': ['jazz', { bossa: true }],
  Ambient: ['ambient'], 'Modern Classical': ['ambient', { wave: 'triangle' }], 'Post-Rock': ['ambient', { pulse: true }],
  Slowcore: ['ambient', { pulse: true }], Shoegaze: ['ambient', { wave: 'sawtooth', pulse: true }], 'Folk Horror': ['ambient'],
  Synthpop: ['synth'], Synthwave: ['synth', { bassOct: true }], 'City Pop': ['synth'], 'Space Disco': ['synth', { fourFloor: true, bassOct: true }],
  Electro: ['synth'], Darkwave: ['synth'], 'Post-Punk': ['synth', { fourFloor: false }], 'Art Pop': ['synth'], 'Indie Pop': ['synth'], 'Power Pop': ['rock'],
  Techno: ['techno'], IDM: ['techno'], Electronic: ['techno'], Krautrock: ['techno', { motorik: true }], Chiptune: ['techno', { chip: true }],
  Afrobeat: ['groove'], Highlife: ['groove'], Cumbia: ['groove'], Mbalax: ['groove'], 'World Fusion': ['groove', { horns: false }],
  'Desert Blues': ['groove', { horns: false }],
  'Indie Rock': ['rock'], 'Surf Rock': ['rock', { surf: true }], 'Garage Rock': ['rock'], 'Hard Rock': ['rock'], 'Psych Rock': ['rock'],
  'Prog Rock': ['rock'], 'Riot Grrrl': ['rock', { chug: true }], 'Doom Metal': ['rock', { doom: true }], 'Folk Rock': ['folk'],
  Folk: ['folk'], 'Psych Folk': ['folk'], 'Indie Folk': ['folk'], Country: ['folk', { boomChick: true }], Americana: ['folk'],
  Blues: ['folk', { blues: true }],
  // Genres used by the real releases (they play Spotify, but keep the map complete).
  'Thrash Metal': ['rock', { chug: true }], 'Heavy Metal': ['rock', { chug: true }], Grunge: ['rock'], Rock: ['rock'],
};

export function styleFor(genre) {
  const [name, overrides = {}] = GENRES[genre] ?? ['lofi'];
  return { name, style: STYLES[name], overrides };
}

/** Per-genre tempo tweaks where the family default would be wrong. */
export const TEMPO_OVERRIDES = {
  'Doom Metal': [58, 68],
  'Hard Bop': [150, 176],
  Slowcore: [56, 64],
  'Riot Grrrl': [150, 168],
  'Garage Rock': [138, 156],
  'Bossa Nova': [118, 132],
  Fado: [70, 84],
  'Desert Blues': [92, 104],
  Gospel: [64, 76],
  Blues: [72, 90],
};
