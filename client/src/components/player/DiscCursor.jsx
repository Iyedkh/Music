import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useSpring } from 'framer-motion';

/**
 * Circular cursor that replaces the pointer over the disc. Position comes from
 * motion values (no re-render per mousemove); it's portalled to <body> because
 * the stage's transformed ancestors would otherwise trap `position: fixed`.
 */
export function useCursorPosition() {
  const x = useSpring(0, { stiffness: 900, damping: 60, mass: 0.4 });
  const y = useSpring(0, { stiffness: 900, damping: 60, mass: 0.4 });
  const move = (e) => {
    x.set(e.clientX);
    y.set(e.clientY);
  };
  const jump = (e) => {
    x.jump(e.clientX);
    y.jump(e.clientY);
  };
  return { x, y, move, jump };
}

export default function DiscCursor({ visible, x, y, label, playing }) {
  return createPortal(
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-[100]"
          style={{ x, y }}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.4 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        >
          <div className="-translate-x-1/2 -translate-y-1/2">
            <div className="grid size-[88px] place-items-center rounded-full bg-cream/90 text-ink shadow-[0_8px_30px_rgba(0,0,0,.25)] backdrop-blur-sm">
              <div className="flex flex-col items-center gap-1">
                {playing ? (
                  <svg viewBox="0 0 16 16" className="size-4" fill="currentColor">
                    <rect x="3" y="2" width="3.5" height="12" />
                    <rect x="9.5" y="2" width="3.5" height="12" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" className="size-4" fill="currentColor">
                    <path d="M4 2 L14 8 L4 14 Z" />
                  </svg>
                )}
                <span className="font-mono text-[9px] tracking-[0.18em] uppercase">{label}</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
