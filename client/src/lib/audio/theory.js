// Small music-theory toolkit for the generative pressings.

export const MODES = {
  ionian: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
};

export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

/** Semitone offset of scale degree `d` (can be negative or > 6) in `mode`. */
export function degreeToSemis(mode, d) {
  const steps = MODES[mode];
  const oct = Math.floor(d / 7);
  return steps[((d % 7) + 7) % 7] + 12 * oct;
}

/** MIDI notes of the chord built on scale degree `deg` (stacked thirds). */
export function chordNotes(tonic, mode, deg, size = 3) {
  const out = [];
  for (let i = 0; i < size; i++) out.push(tonic + degreeToSemis(mode, deg + i * 2));
  return out;
}

/** Move chord tones into [lo, lo+12) for smooth voice leading. */
export function voice(notes, lo) {
  return notes
    .map((n) => {
      let m = n;
      while (m < lo) m += 12;
      while (m >= lo + 12) m -= 12;
      return m;
    })
    .sort((a, b) => a - b);
}

// Deterministic PRNG so each record always sounds the same.
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function rng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (a, b) => a + Math.floor(next() * (b - a + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.chance = (p) => next() < p;
  return next;
}

/** A 16-step pattern: `density` chance per step, with forced hits. */
export function pattern(r, density, forced = []) {
  return Array.from({ length: 16 }, (_, i) => forced.includes(i) || r.chance(density));
}
