import { AnimatePresence, motion } from 'framer-motion';
import { assetUrl, coverFallback } from '../../lib/api.js';
import Tonearm from '../Tonearm.jsx';
import PlayableDisc from '../player/PlayableDisc.jsx';
import { armDown, usePlayer } from '../../store/usePlayer.js';
import { morphSpring, useShop } from '../../store/useShop.js';
import MorphIn from '../MorphIn.jsx';

// Swing that puts the stylus about three-quarters of the way out on the disc.
const ARM_PLAY_ANGLE = 24;

const EASE = [0.22, 1, 0.36, 1];

// The keyed group leaves as one piece; its children choreograph the arrival.
const group = {
  enter: { opacity: 1 },
  show: { opacity: 1 },
  leave: { opacity: 0, x: '-28%', rotate: -3, transition: { duration: 0.42, ease: EASE } },
};

const sleeve = {
  enter: { y: '70%', rotate: -4, opacity: 0, scale: 0.92 },
  show: { y: 0, rotate: 0, opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 } },
};

// Disc starts tucked inside the sleeve, then slides half out to the right.
const disc = {
  enter: { x: '-52%' },
  show: { x: '0%', transition: { delay: 0.38, type: 'spring', stiffness: 90, damping: 18 } },
  leave: { x: '-52%', transition: { duration: 0.22, ease: 'easeIn' } },
};

export default function RecordStage({ record }) {
  const down = usePlayer((s) => s.slug === record.slug && armDown(s.phase));
  const morph = useShop((s) => s.morph);
  return (
    <div className="shelf-stage">
      <AnimatePresence initial={false}>
        <motion.div
          key={record.slug}
          className="absolute inset-0"
          variants={group}
          initial="enter"
          animate="show"
          exit="leave"
        >
          <PlayableDisc
            record={record}
            variants={disc}
            layoutId={morph ? `disc-${record.slug}` : undefined}
            className="absolute top-[3%] left-[50%] w-[94%]"
          />

          <motion.figure
            variants={sleeve}
            layoutId={morph ? `sleeve-${record.slug}` : undefined}
            transition={{ layout: morphSpring(0.08) }}
            className="absolute inset-0 m-0 overflow-hidden"
            style={{ boxShadow: '0 28px 60px -24px rgba(0,0,0,.55), 0 2px 6px rgba(0,0,0,.18)' }}
          >
            <img
              src={assetUrl(record.coverUrl)}
              onError={coverFallback(record)}
              alt={`${record.title} by ${record.artist}, sleeve`}
              className="size-full object-cover select-none"
              draggable={false}
              decoding="async"
            />
            {/* worn edges + paper sheen */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(115deg, rgba(255,255,255,.12) 0%, transparent 28%, transparent 70%, rgba(0,0,0,.10) 100%)',
                boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.12)',
              }}
            />
          </motion.figure>
        </motion.div>
      </AnimatePresence>

      <MorphIn delay={0.5} className="pointer-events-none absolute inset-0">
        <Tonearm
          angle={down ? ARM_PLAY_ANGLE : 0}
          className="absolute"
          style={{ left: 'calc(1.447 * var(--s))', top: '0.7%', height: '82%', width: 'auto' }}
        />
      </MorphIn>
    </div>
  );
}
