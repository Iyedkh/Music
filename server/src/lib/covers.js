/**
 * Deterministic generative SVG sleeve art. Same slug → same cover.
 * Kept dependency-free so the seed (and admin tools later) can call it anywhere.
 */
import { CREAM, INK, hexToRgb } from './colors.js';

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

const S = 600; // viewBox size
const f = (n) => Math.round(n * 10) / 10;

/** Mix two hex colors, t in [0,1]. */
function mix(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}

const styles = {
  rings(r, p) {
    const cx = f(S * (0.3 + r() * 0.4));
    const cy = f(S * (0.3 + r() * 0.4));
    const n = 7 + Math.floor(r() * 8);
    let out = '';
    for (let i = n; i > 0; i--) {
      const fill = i % 2 ? p.a : p.b;
      out += `<circle cx="${cx}" cy="${cy}" r="${f((i / n) * S * 0.62)}" fill="${fill}"/>`;
    }
    return `<rect width="${S}" height="${S}" fill="${p.b}"/>${out}`;
  },

  stripes(r, p) {
    const n = 6 + Math.floor(r() * 10);
    const w = (S * 1.6) / n;
    const angle = [0, 45, -30, 90, 15][Math.floor(r() * 5)];
    let out = '';
    for (let i = 0; i < n; i++) {
      const fill = [p.a, p.b, p.c][i % 3];
      out += `<rect x="${f(-S * 0.3 + i * w)}" y="${-S * 0.3}" width="${f(w + 1)}" height="${S * 1.6}" fill="${fill}"/>`;
    }
    return `<g transform="rotate(${angle} ${S / 2} ${S / 2})">${out}</g>`;
  },

  grid(r, p) {
    const n = 4 + Math.floor(r() * 5);
    const cell = S / n;
    let out = `<rect width="${S}" height="${S}" fill="${p.b}"/>`;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const k = r();
        const cx = f(x * cell + cell / 2);
        const cy = f(y * cell + cell / 2);
        const fill = k < 0.5 ? p.a : k < 0.8 ? p.c : p.b;
        if (k < 0.45) out += `<circle cx="${cx}" cy="${cy}" r="${f(cell * (0.2 + r() * 0.28))}" fill="${fill}"/>`;
        else if (k < 0.75) out += `<rect x="${f(x * cell + cell * 0.15)}" y="${f(y * cell + cell * 0.15)}" width="${f(cell * 0.7)}" height="${f(cell * 0.7)}" fill="${fill}"/>`;
        else out += `<path d="M${f(x * cell)} ${f(y * cell + cell)} A${f(cell)} ${f(cell)} 0 0 1 ${f(x * cell + cell)} ${f(y * cell)} L${f(x * cell + cell)} ${f(y * cell + cell)}Z" fill="${fill}"/>`;
      }
    }
    return out;
  },

  sun(r, p) {
    const horizon = f(S * (0.5 + r() * 0.15));
    const rad = f(S * (0.22 + r() * 0.14));
    const lines = 6 + Math.floor(r() * 6);
    let bars = '';
    for (let i = 0; i < lines; i++) {
      const y = horizon - rad + (i / lines) * rad;
      bars += `<rect x="0" y="${f(y)}" width="${S}" height="${f(2 + i * 1.6)}" fill="${p.b}"/>`;
    }
    return `<rect width="${S}" height="${S}" fill="${p.b}"/>
<circle cx="${S / 2}" cy="${horizon}" r="${rad}" fill="${p.a}"/>${bars}
<rect y="${horizon}" width="${S}" height="${f(S - horizon)}" fill="${p.c}"/>`;
  },

  blocks(r, p) {
    let out = `<rect width="${S}" height="${S}" fill="${p.b}"/>`;
    const count = 3 + Math.floor(r() * 4);
    for (let i = 0; i < count; i++) {
      const w = f(S * (0.2 + r() * 0.5));
      const h = f(S * (0.1 + r() * 0.5));
      const x = f(r() * (S - w));
      const y = f(r() * (S - h));
      out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${[p.a, p.c, p.d][i % 3]}"/>`;
    }
    out += `<circle cx="${f(S * r())}" cy="${f(S * r())}" r="${f(S * (0.08 + r() * 0.12))}" fill="${p.d}"/>`;
    return out;
  },

  waves(r, p) {
    const n = 8 + Math.floor(r() * 8);
    const amp = 12 + r() * 30;
    const freq = 1 + Math.floor(r() * 3);
    let out = `<rect width="${S}" height="${S}" fill="${p.b}"/>`;
    for (let i = 0; i < n; i++) {
      const y0 = (i / n) * S * 1.1;
      let d = `M0 ${f(y0)}`;
      for (let x = 0; x <= S; x += 20) {
        d += ` L${x} ${f(y0 + Math.sin((x / S) * Math.PI * 2 * freq + i * 0.6) * amp)}`;
      }
      d += ` L${S} ${S} L0 ${S}Z`;
      out += `<path d="${d}" fill="${i % 2 ? p.a : p.c}" opacity="${f(0.55 + (i / n) * 0.45)}"/>`;
    }
    return out;
  },

  letter(r, p, rec) {
    const ch = esc((rec.title.replace(/^the\s+/i, '')[0] ?? 'A').toUpperCase());
    const x = f(S * (0.05 + r() * 0.25));
    return `<rect width="${S}" height="${S}" fill="${p.a}"/>
<text x="${x}" y="${S * 0.92}" font-family="Helvetica Neue, Arial Black, Arial, sans-serif" font-weight="900" font-size="${S * 1.05}" fill="${p.b}" letter-spacing="-20">${ch}</text>
<rect x="${S * 0.62}" y="${S * 0.08}" width="${S * 0.3}" height="${S * 0.3}" fill="${p.d}"/>`;
  },

  halftone(r, p) {
    const n = 14;
    const cell = S / n;
    const fx = r() * S;
    const fy = r() * S;
    let out = `<rect width="${S}" height="${S}" fill="${p.b}"/>`;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const cx = x * cell + cell / 2;
        const cy = y * cell + cell / 2;
        const dist = Math.hypot(cx - fx, cy - fy) / (S * 1.1);
        const rad = Math.max(0.6, (1 - dist) * cell * 0.5);
        out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rad)}" fill="${p.a}"/>`;
      }
    }
    return out;
  },
};

export const COVER_STYLES = Object.keys(styles);

/**
 * @param {{slug:string,title:string,artist:string,bgColor:string,spineColor:string}} rec
 * @returns {string} SVG markup
 */
export function renderCover(rec, styleName) {
  const r = mulberry32(hash(rec.slug));
  const style = styleName ?? COVER_STYLES[hash(rec.slug + ':style') % COVER_STYLES.length];

  // Palette built from the record's own colors so sleeve, spine and page feel related.
  const dark = r() > 0.5;
  const p = {
    a: rec.spineColor,
    b: dark ? mix(rec.bgColor, INK, 0.55) : mix(rec.bgColor, CREAM, 0.6),
    c: rec.bgColor,
    d: dark ? CREAM : INK,
  };
  const art = styles[style](r, p, rec);
  const labelInk = dark ? CREAM : INK;
  const showType = style !== 'letter';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" role="img" aria-label="${esc(rec.artist)} – ${esc(rec.title)}">
<defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0"/></filter></defs>
${art}
${showType ? `<text x="28" y="${S - 54}" font-family="Helvetica Neue, Arial, sans-serif" font-weight="800" font-size="30" fill="${labelInk}" letter-spacing="-0.5">${esc(rec.title.toUpperCase())}</text>
<text x="28" y="${S - 24}" font-family="Menlo, Consolas, monospace" font-size="16" fill="${labelInk}" letter-spacing="2">${esc(rec.artist.toUpperCase())}</text>` : ''}
<rect width="${S}" height="${S}" filter="url(#grain)"/>
</svg>`;
}
