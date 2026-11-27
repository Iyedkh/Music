import { useState } from 'react';
import { motion } from 'framer-motion';
import { armDown, usePlayer } from '../../store/usePlayer.js';
import { morphSpring } from '../../store/useShop.js';
import Vinyl, { VinylSheen } from '../Vinyl.jsx';
import DiscCursor, { useCursorPosition } from './DiscCursor.jsx';
import { useDiscSpin } from './useDiscSpin.js';

const finePointer = () => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;

/** The vinyl as a play/pause button, spinning at 33⅓ while Spotify plays. */
export default function PlayableDisc({ record, className = '', variants, layoutId }) {
  const isThis = usePlayer((s) => s.slug === record.slug);
  const phase = usePlayer((s) => s.phase);
  const toggle = usePlayer((s) => s.toggle);
  const playing = isThis && phase === 'playing';
  const engaged = isThis && armDown(phase);
  const rotate = useDiscSpin(playing);

  const [hover, setHover] = useState(false);
  const [fine] = useState(finePointer);
  const cursor = useCursorPosition();

  const verb = engaged ? 'Pause' : 'Play';
  return (
    <motion.button
      type="button"
      variants={variants}
      layoutId={layoutId}
      transition={{ layout: morphSpring(0.05) }}
      onClick={() => toggle(record)}
      onPointerEnter={(e) => {
        if (!fine) return;
        cursor.jump(e);
        setHover(true);
      }}
      onPointerMove={fine ? cursor.move : undefined}
      onPointerLeave={() => setHover(false)}
      aria-pressed={engaged}
      aria-label={`${verb} ${record.title} by ${record.artist}`}
      className={`rounded-full ${fine ? 'cursor-none' : 'cursor-pointer'} ${className}`}
    >
      <motion.div style={{ rotate }} className="will-change-transform">
        <Vinyl record={record} className="w-full" />
      </motion.div>
      <VinylSheen />
      {fine && (
        <DiscCursor
          visible={hover}
          x={cursor.x}
          y={cursor.y}
          playing={engaged}
          label={verb}
        />
      )}
    </motion.button>
  );
}
