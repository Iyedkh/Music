import { memo } from 'react';
import { motion } from 'framer-motion';
import { morphSpring } from '../../store/useShop.js';
import { spineArtStyle } from '../../lib/api.js';

export const SPINE_W = 44;

// Stable per-record height so the shelf looks hand-filed, not machine-cut.
const heightFor = (slug) => {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) | 0;
  return 74 + (Math.abs(h) % 19); // 74–92 % of rail height
};

const lift = {
  rest: { y: 0 },
  hover: { y: -12, transition: { type: 'spring', stiffness: 520, damping: 30 } },
  // "Pulled": rises most of the way out and stays proud of the row.
  pulled: { y: '-28%', transition: { type: 'spring', stiffness: 260, damping: 22 } },
};

/**
 * @param morph       view switch in progress: share layoutId with the Pile spine
 * @param morphDelay  stagger for this spine's layout spring
 * @param mountedInMorph set on spines created by the switch; their text fades in
 *                    after the box has morphed, so the squash isn't visible
 */
function Spine({ record, abs, selected, active, onPick, morph, morphDelay = 0, mountedInMorph }) {
  return (
    <div
      className="absolute bottom-0 h-full"
      style={{ width: SPINE_W, transform: `translateX(${abs * SPINE_W}px)` }}
    >
      <motion.button
        type="button"
        role="option"
        id={active ? 'spine-active' : undefined}
        aria-selected={selected}
        tabIndex={-1}
        data-slug={record.slug}
        onClick={onPick}
        initial={false}
        animate={selected ? 'pulled' : 'rest'}
        whileHover={selected ? undefined : 'hover'}
        variants={lift}
        layoutId={morph ? `spine-${record.slug}` : undefined}
        transition={{ layout: morphSpring(morphDelay) }}
        className="absolute bottom-0 left-0 flex w-full cursor-pointer items-center justify-center overflow-hidden outline-none"
        style={{
          height: `${heightFor(record.slug)}%`,
          backgroundColor: record.spineColor,
          color: record.spineText,
          boxShadow: 'inset 1px 0 0 rgba(255,255,255,.14), inset -1px 0 0 rgba(0,0,0,.22)',
          // Real releases: the album cover runs down the spine.
          ...spineArtStyle(record, 'to bottom'),
        }}
      >
        <motion.span
          initial={mountedInMorph ? { opacity: 0 } : false}
          animate={{ opacity: 1, transition: { delay: 0.45 + morphDelay, duration: 0.3 } }}
          className="vertical-text flex max-h-[90%] items-center gap-2.5 overflow-hidden whitespace-nowrap"
        >
          {/* Title keeps its length; the artist gives way first. */}
          <span className="min-h-0 shrink truncate text-[12.5px] leading-none font-extrabold tracking-[-0.01em] uppercase">
            {record.title}
          </span>
          <span className="min-h-0 shrink-[60] truncate font-mono text-[9px] leading-none tracking-[0.12em] uppercase opacity-75">
            {record.artist}
          </span>
        </motion.span>
      </motion.button>
    </div>
  );
}

export default memo(Spine);
