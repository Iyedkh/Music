import jpeg from 'jpeg-js';
import { readableOn } from './colors.js';

const toHex = ([r, g, b]) =>
  '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

const saturation = ([r, g, b]) => {
  const max = Math.max(r, g, b);
  return max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
};

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const shade = (rgb, f) => rgb.map((v) => (f < 0 ? v * (1 + f) : v + (255 - v) * f));

/**
 * Pulls a page palette from a (small) JPEG cover:
 *   bgColor     the cover's dominant colour, nudged towards saturated tones so
 *               a large flat area of grey or black doesn't always win
 *   spineColor  the strongest colour clearly different from the background
 *   textColor   ink or cream, whichever reads better on bgColor
 *
 * Pixels are bucketed at 3 bits per channel (512 buckets) and each bucket
 * keeps its mean colour, so results are stable and fast on a 64px image.
 */
export function paletteFromJpeg(buffer) {
  const { data } = jpeg.decode(buffer, { useTArray: true, formatAsRGBA: true, maxResolutionInMP: 2 });
  const buckets = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    let e = buckets.get(key);
    if (!e) buckets.set(key, (e = { n: 0, r: 0, g: 0, b: 0 }));
    e.n++;
    e.r += r;
    e.g += g;
    e.b += b;
  }
  const colors = [...buckets.values()].map((e) => ({ n: e.n, rgb: [e.r / e.n, e.g / e.n, e.b / e.n] }));
  const best = (list, score) => list.reduce((a, c) => (score(c) > score(a) ? c : a), list[0]);

  const bg = best(colors, (c) => c.n * (0.55 + saturation(c.rgb)));
  const others = colors.filter((c) => distance(c.rgb, bg.rgb) > 90);
  const spineRgb = others.length
    ? best(others, (c) => c.n * (0.3 + 1.4 * saturation(c.rgb))).rgb
    : shade(bg.rgb, readableOn(toHex(bg.rgb)) === '#141210' ? -0.35 : 0.3);

  const bgColor = toHex(bg.rgb);
  return { bgColor, spineColor: toHex(spineRgb), textColor: readableOn(bgColor) };
}
