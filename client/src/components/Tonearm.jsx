import { motion } from 'framer-motion';

/**
 * Line-drawn tonearm in the current text colour. The pivot is at (70, 70) in a
 * 140×620 box; `angle` swings it about that point (0 = rest, ~24 = on record).
 */
export default function Tonearm({ angle = 0, className = '', style }) {
  return (
    <motion.svg
      viewBox="0 0 140 620"
      className={className}
      style={{ ...style, originX: 0.5, originY: 70 / 620 }}
      animate={{ rotate: angle }}
      transition={{ type: 'spring', stiffness: 60, damping: 14 }}
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {/* base + pivot */}
      <circle cx="70" cy="70" r="58" strokeWidth="2" opacity="0.5" />
      <circle cx="70" cy="70" r="30" strokeWidth="3" />
      <circle cx="70" cy="70" r="8" fill="currentColor" />
      {/* counterweight */}
      <rect x="54" y="0" width="32" height="34" rx="5" fill="currentColor" stroke="none" />
      {/* tube */}
      <path d="M70 70 L70 470 Q70 500 52 525" strokeWidth="7" strokeLinecap="round" />
      {/* headshell */}
      <path d="M36 518 L70 538 L58 590 L26 572 Z" fill="currentColor" stroke="none" />
      <path d="M58 590 L50 604" strokeWidth="3" strokeLinecap="round" />
      {/* lift lever */}
      <path d="M70 120 L104 120" strokeWidth="3" strokeLinecap="round" />
    </motion.svg>
  );
}
