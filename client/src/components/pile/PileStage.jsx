import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { morphSpring, useShop } from '../../store/useShop.js';
import MorphIn from '../MorphIn.jsx';
import { armDown, usePlayer } from '../../store/usePlayer.js';
import { assetUrl, coverFallback } from '../../lib/api.js';
import { formatPrice } from '../../lib/format.js';
import PlayableDisc from '../player/PlayableDisc.jsx';
import Tonearm from '../Tonearm.jsx';

const EASE = [0.22, 1, 0.36, 1];
const ARM_PLAY_ANGLE = 30;
const SLEEVE_TILT = 7;

/*
 * Geometry (all in units of --d, the disc diameter):
 *   disc centre sits at (26vw, 60vh), so the disc is cropped left and bottom.
 *   tonearm (0.52d tall) pivots at (+0.55d, -0.415d) from the disc centre,
 *   outside the rim, so it rests clear of the record and above the sleeve,
 *   and at 30° lands about two-thirds of the way out.
 */
const discMotion = {
  // New disc emerges from the sleeve (bottom-right), turning as it comes.
  initial: { x: '42%', y: '30%', scale: 0.3, rotate: -80, opacity: 0 },
  animate: {
    x: 0,
    y: 0,
    scale: 1,
    rotate: 0,
    opacity: 1,
    transition: { delay: 0.32, type: 'spring', stiffness: 70, damping: 17, opacity: { delay: 0.32, duration: 0.2 } },
  },
  // Old disc rolls out to the left.
  exit: { x: '-115%', rotate: -140, transition: { duration: 0.6, ease: [0.55, 0, 0.75, 0.2] } },
};

function FlyingSleeve({ record, slotRef }) {
  const origin = useShop((s) => s.pullOrigin);
  const morph = useShop((s) => s.morph);
  // Computed once on mount: where the pulled spine was, relative to the slot.
  const [from] = useState(() => {
    const slot = slotRef.current?.getBoundingClientRect();
    if (!origin || !slot) return { x: 60, y: 80, scale: 0.85, rotate: SLEEVE_TILT + 6, opacity: 0 };
    return {
      x: origin.left + origin.width / 2 - (slot.left + slot.width / 2),
      y: origin.top + origin.height / 2 - (slot.top + slot.height / 2),
      scale: Math.max(0.12, origin.height / slot.height) * 2.2,
      rotate: -4,
      opacity: 0.4,
    };
  });

  return (
    <motion.figure
      className="absolute inset-0 m-0"
      initial={from}
      animate={{
        x: 0,
        y: 0,
        scale: 1,
        rotate: SLEEVE_TILT,
        opacity: 1,
        transition: { type: 'spring', stiffness: 120, damping: 18, mass: 0.8, opacity: { duration: 0.15 } },
      }}
      exit={{ y: 40, opacity: 0, rotate: SLEEVE_TILT + 4, transition: { duration: 0.3, ease: EASE } }}
      layoutId={morph ? `sleeve-${record.slug}` : undefined}
      transition={{ layout: morphSpring(0.08) }}
      style={{ boxShadow: '0 24px 50px -18px rgba(0,0,0,.6)' }}
    >
      <img
        src={assetUrl(record.coverUrl)}
        onError={coverFallback(record)}
        alt={`${record.title} by ${record.artist}, sleeve`}
        className="size-full object-cover select-none"
        draggable={false}
      />
    </motion.figure>
  );
}

export default function PileStage({ record }) {
  const slotRef = useRef(null);
  const currency = useShop((s) => s.store.currency);
  const down = usePlayer((s) => s.slug === record.slug && armDown(s.phase));
  const morph = useShop((s) => s.morph);

  return (
    // No overflow clip here: the sleeve flies in from the pile panel on the right.
    // Geometry per breakpoint lives in index.css (.pile-*).
    <section aria-label="Now showing" className="pile-stage">
      {/* disc + arm share one box of size --d centred on the disc */}
      <div className="pile-disc">
        <AnimatePresence initial={false}>
          <motion.div key={record.slug} className="absolute inset-0" {...discMotion}>
            <PlayableDisc
              record={record}
              layoutId={morph ? `disc-${record.slug}` : undefined}
              className="absolute inset-0 size-full"
            />
          </motion.div>
        </AnimatePresence>

        {/* No room for the arm on a phone: the pivot would sit off-screen. */}
        <MorphIn delay={0.5} className="pointer-events-none absolute inset-0 z-10 max-desk:hidden">
          <Tonearm
            angle={down ? ARM_PLAY_ANGLE : 0}
            className="absolute"
            style={{ left: '99.1%', top: '2.6%', height: '52%', width: 'auto' }}
          />
        </MorphIn>
      </div>

      {/* small tilted sleeve, bottom-right of the stage */}
      <div className="pile-sleeve-row z-30 flex items-end gap-5 max-desk:gap-3">
        {/* On phones the player takes this spot; title is on the label and the pulled spine. */}
        <MorphIn delay={0.45} y={10} className="max-desk:hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.p
            key={record.slug}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.35 } }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            className="max-w-[14rem] rounded-lg px-3 py-2 text-right"
            style={{ backgroundColor: 'var(--bg)' }}
            aria-live="polite"
          >
            <span className="block text-[15px] leading-tight font-semibold">{record.artist}</span>
            <span className="block text-[22px] max-desk:text-[18px] leading-[0.95] font-black tracking-[-0.03em]">{record.title}</span>
            <span className="mt-1.5 block font-mono text-[10px] tracking-[0.16em] uppercase">
              {record.condition} · {record.format} · {formatPrice(record.price, currency)}
            </span>
            {record.coverCredit && (
              <span className="mt-0.5 block font-mono text-[9px] tracking-[0.16em] uppercase opacity-60">
                Cover art: {record.coverCredit}
              </span>
            )}
          </motion.p>
        </AnimatePresence>
        </MorphIn>
        <div ref={slotRef} className="pile-sleeve relative shrink-0">
          <AnimatePresence initial={false}>
            <FlyingSleeve key={record.slug} record={record} slotRef={slotRef} />
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
