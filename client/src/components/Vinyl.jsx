import { memo, useId, useState } from 'react';
import { assetUrl } from '../lib/api.js';

// Groove radii are computed once; the disc is a static SVG so spinning it is a
// pure compositor transform.
const GROOVES = (() => {
  const out = [];
  for (let r = 180; r <= 488; r += 5.5) {
    // A few wider dark bands read as gaps between tracks.
    const gap = [250, 318, 392, 446].some((g) => Math.abs(r - g) < 3);
    out.push({ r, gap });
  }
  return out;
})();

/**
 * @param {{record: object, className?: string}} props
 * Renders at whatever size its box is (viewBox 1000×1000).
 */
function Vinyl({ record, className = '' }) {
  const uid = useId().replace(/:/g, '');
  // Only real releases carry an original cover (credited); fictional ones keep the text label.
  const [artFailed, setArtFailed] = useState(false);
  const showArt = Boolean(record.coverCredit && record.coverUrl) && !artFailed;
  const label = record.bgColor;
  const ink = record.textColor;
  const title = record.title.toUpperCase();
  const artistLine = `${record.artist.toUpperCase()} · 33⅓`;
  // Shrink the curved text so long names fit their half-circle instead of being cut off.
  // Arc lengths: top π·118 ≈ 370, bottom π·132 ≈ 415 (viewBox units); per-glyph advance
  // is roughly 0.68em (bold grotesk) / 0.6em (mono) plus letter-spacing.
  const titleSize = Math.min(30, (355 / title.length - 2) / 0.68);
  const artistSize = Math.min(18, (400 / artistLine.length - 4) / 0.6);

  return (
    <div className={`relative aspect-square ${className}`}>
      <svg viewBox="0 0 1000 1000" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <radialGradient id={`disc-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1d1b19" />
            <stop offset="70%" stopColor="#0e0d0c" />
            <stop offset="100%" stopColor="#1a1817" />
          </radialGradient>
          <path id={`arc-top-${uid}`} d="M 500 500 m -118 0 a 118 118 0 1 1 236 0" />
          <path id={`arc-bot-${uid}`} d="M 500 500 m -132 0 a 132 132 0 0 0 264 0" />
          <radialGradient id={`label-shade-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="80%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.3" />
          </radialGradient>
        </defs>

        <circle cx="500" cy="500" r="499" fill={`url(#disc-${uid})`} />
        <g fill="none">
          {GROOVES.map(({ r, gap }) => (
            <circle
              key={r}
              cx="500"
              cy="500"
              r={r}
              stroke={gap ? '#050505' : '#ffffff'}
              strokeOpacity={gap ? 0.9 : r % 11 < 5.5 ? 0.05 : 0.025}
              strokeWidth={gap ? 4 : 1.4}
            />
          ))}
        </g>
        <circle cx="500" cy="500" r="495" fill="none" stroke="#000" strokeWidth="8" />

        {/* centre label */}
        <circle cx="500" cy="500" r="172" fill={label} />
        {showArt ? (
          // Real releases: the album cover printed on the label (spins with the disc).
          <>
            <defs>
              <clipPath id={`label-${uid}`}>
                <circle cx="500" cy="500" r="172" />
              </clipPath>
            </defs>
            <image
              href={assetUrl(record.coverUrl)}
              x="328"
              y="328"
              width="344"
              height="344"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#label-${uid})`}
              onError={() => setArtFailed(true)}
            />
            {/* soft vignette so the label reads as printed paper, not a sticker */}
            <circle cx="500" cy="500" r="172" fill={`url(#label-shade-${uid})`} />
          </>
        ) : null}
        <circle cx="500" cy="500" r="172" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="3" />
        {!showArt && (
        <>
        <text
          fill={ink}
          fontFamily="var(--font-display)"
          fontWeight="800"
          fontSize={titleSize}
          letterSpacing="2"
          textAnchor="middle"
        >
          <textPath href={`#arc-top-${uid}`} startOffset="50%">
            {title}
          </textPath>
        </text>
        <text
          fill={ink}
          fontFamily="var(--font-mono)"
          fontSize={artistSize}
          letterSpacing="4"
          textAnchor="middle"
          opacity="0.8"
        >
          <textPath href={`#arc-bot-${uid}`} startOffset="50%">
            {artistLine}
          </textPath>
        </text>
        </>
        )}
        <circle cx="500" cy="500" r="11" fill="#e9e2d2" />
        <circle cx="500" cy="500" r="11" fill="none" stroke="#000" strokeOpacity=".4" strokeWidth="2" />
      </svg>
    </div>
  );
}

export default memo(Vinyl, (a, b) => a.record.slug === b.record.slug && a.className === b.className);

/** Static light reflection; sits above a spinning disc but never rotates itself. */
export function VinylSheen({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 rounded-full ${className}`}
      style={{
        background:
          'conic-gradient(from 20deg, transparent 0deg, rgba(255,255,255,.10) 30deg, transparent 70deg, transparent 180deg, rgba(255,255,255,.08) 215deg, transparent 255deg)',
        maskImage: 'radial-gradient(circle, transparent 0 34.5%, #000 35.5%)',
        WebkitMaskImage: 'radial-gradient(circle, transparent 0 34.5%, #000 35.5%)',
      }}
    />
  );
}
