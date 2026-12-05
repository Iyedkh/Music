import { motion, useReducedMotion } from 'framer-motion';

// Hand-drawn SVG bouquet: stems grow, heads bloom, petals drift down.
// Everything animates with transform/opacity only.

const FLOWERS = [
  { x: 50, h: 230, tilt: 0, color: '#E8457A', center: '#FFD166', size: 1.15, delay: 0.2, kind: 'rose' },
  { x: 30, h: 190, tilt: -14, color: '#FF8FAB', center: '#FFE29A', size: 0.95, delay: 0.45, kind: 'daisy' },
  { x: 70, h: 200, tilt: 13, color: '#C9184A', center: '#FFD166', size: 1, delay: 0.6, kind: 'tulip' },
  { x: 16, h: 150, tilt: -24, color: '#FFB3C6', center: '#FFF1C1', size: 0.8, delay: 0.8, kind: 'daisy' },
  { x: 84, h: 160, tilt: 22, color: '#FF4D6D', center: '#FFE29A', size: 0.85, delay: 0.95, kind: 'rose' },
  { x: 41, h: 120, tilt: -6, color: '#FFC2D1', center: '#FFE29A', size: 0.7, delay: 1.1, kind: 'tulip' },
  { x: 60, h: 128, tilt: 8, color: '#F72585', center: '#FFF1C1', size: 0.72, delay: 1.2, kind: 'daisy' },
];

function Head({ kind, color, center }) {
  if (kind === 'tulip') {
    return (
      <g>
        <path d="M-22 4 C-24 -20 -12 -34 0 -38 C12 -34 24 -20 22 4 C14 14 -14 14 -22 4 Z" fill={color} />
        <path d="M0 -38 C-6 -24 -6 -6 0 10 C6 -6 6 -24 0 -38 Z" fill="#000" opacity="0.12" />
        <path d="M-22 4 C-16 -10 -8 -16 0 -18" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" fill="none" />
      </g>
    );
  }
  if (kind === 'rose') {
    return (
      <g>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="0" cy="-15" rx="14" ry="18" fill={color} transform={`rotate(${a})`} opacity="0.9" />
        ))}
        <circle r="15" fill={color} />
        <path d="M-8 -2 C-8 -12 8 -12 8 -2 C8 6 -4 8 -4 0 C-4 -5 3 -5 3 -1" stroke="#000" strokeOpacity="0.28" strokeWidth="2.2" fill="none" />
      </g>
    );
  }
  // daisy
  return (
    <g>
      {Array.from({ length: 10 }, (_, i) => (
        <ellipse key={i} cx="0" cy="-20" rx="7" ry="17" fill={color} transform={`rotate(${i * 36})`} />
      ))}
      <circle r="10" fill={center} />
      <circle r="10" fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="2" />
    </g>
  );
}

function Flower({ f, reduced }) {
  const base = 320; // ground line in the 100×320 viewBox
  return (
    <g transform={`translate(${f.x} ${base}) rotate(${f.tilt})`}>
      {/* stem grows upward from the ground */}
      <motion.g
        initial={reduced ? false : { scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ delay: f.delay, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{ originY: 1, originX: 0.5 }}
      >
        <path d={`M0 0 C-6 ${-f.h * 0.35} 6 ${-f.h * 0.65} 0 ${-f.h}`} stroke="#2D6A4F" strokeWidth="3.2" fill="none" />
        <path d={`M0 ${-f.h * 0.42} C12 ${-f.h * 0.5} 22 ${-f.h * 0.46} 26 ${-f.h * 0.38} C16 ${-f.h * 0.34} 6 ${-f.h * 0.36} 0 ${-f.h * 0.42} Z`} fill="#40916C" />
        <path d={`M0 ${-f.h * 0.6} C-12 ${-f.h * 0.68} -22 ${-f.h * 0.64} -26 ${-f.h * 0.56} C-16 ${-f.h * 0.52} -6 ${-f.h * 0.54} 0 ${-f.h * 0.6} Z`} fill="#52B788" />
      </motion.g>
      {/* head blooms once the stem is up */}
      <g transform={`translate(0 ${-f.h})`}>
        <motion.g
          initial={reduced ? false : { scale: 0, rotate: -90 }}
          animate={{ scale: f.size, rotate: 0 }}
          transition={{ delay: f.delay + 0.75, type: 'spring', stiffness: 160, damping: 11 }}
        >
          <Head kind={f.kind} color={f.color} center={f.center} />
        </motion.g>
      </g>
    </g>
  );
}

/** Petals drifting down the screen behind the bouquet. */
function Petals({ reduced }) {
  if (reduced) return null;
  const petals = Array.from({ length: 22 }, (_, i) => ({
    left: (i * 47) % 100,
    delay: (i % 11) * 0.55,
    dur: 6 + (i % 5),
    size: 10 + (i % 4) * 4,
    color: ['#FFB3C6', '#FF8FAB', '#FFC2D1', '#F72585', '#FF4D6D'][i % 5],
    sway: (i % 2 ? 1 : -1) * (20 + (i % 3) * 15),
  }));
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {petals.map((p, i) => (
        <motion.span
          key={i}
          className="absolute top-0 block rounded-[60%_0_60%_0]"
          style={{ left: `${p.left}%`, width: p.size, height: p.size * 0.8, backgroundColor: p.color, opacity: 0.85 }}
          initial={{ y: '-10vh', x: 0, rotate: 0 }}
          animate={{ y: '110vh', x: [0, p.sway, -p.sway / 2, p.sway / 3], rotate: 360 }}
          transition={{ delay: p.delay, duration: p.dur, repeat: Infinity, ease: 'linear' }}
        />
      ))}
    </div>
  );
}

export default function Flowers() {
  const reduced = useReducedMotion();
  return (
    <>
      <Petals reduced={reduced} />
      <svg viewBox="0 0 100 330" className="relative h-[46vh] max-h-[420px] w-auto overflow-visible" aria-hidden="true">
        {FLOWERS.map((f, i) => (
          <Flower key={i} f={f} reduced={reduced} />
        ))}
        <motion.g
          initial={reduced ? false : { scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 1.6, type: 'spring', stiffness: 220, damping: 14 }}
          style={{ originX: 0.5, originY: 0.5 }}
        >
          <path d="M38 300 L50 312 L62 300 L58 322 L50 314 L42 322 Z" fill="#F72585" />
          <circle cx="50" cy="309" r="4" fill="#C9184A" />
        </motion.g>
      </svg>
    </>
  );
}
