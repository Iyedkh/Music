import { useEffect, useRef } from 'react';
import { useAnimationFrame, useMotionValue, useReducedMotion } from 'framer-motion';

export const RPM = 100 / 3; // 33⅓
const DEG_PER_S = (RPM * 360) / 60; // 200°/s
const SPIN_UP = 0.8; // seconds to reach speed (platter torque)
const SPIN_DOWN = 1.6; // seconds to coast to a stop

/**
 * Returns a rotate motion value for the disc. Speed ramps up after `delay` ms
 * (so the arm lands first) and coasts down when inactive. Writes straight to a
 * motion value every frame, so React never re-renders while it spins.
 */
export function useDiscSpin(active, { delay = 420 } = {}) {
  const rotate = useMotionValue(0);
  const speed = useRef(0);
  const want = useRef(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!active || reduced) {
      want.current = 0;
      return;
    }
    const t = setTimeout(() => (want.current = DEG_PER_S), delay);
    return () => clearTimeout(t);
  }, [active, delay, reduced]);

  useAnimationFrame((_, delta) => {
    const dt = Math.min(delta, 64) / 1000; // clamp after tab switches
    const s = speed.current;
    if (s === 0 && want.current === 0) return;
    const accel = want.current > s ? DEG_PER_S / SPIN_UP : -DEG_PER_S / SPIN_DOWN;
    let next = s + accel * dt;
    next = accel > 0 ? Math.min(next, want.current) : Math.max(next, want.current);
    speed.current = next;
    rotate.set((rotate.get() + next * dt) % 360);
  });

  return rotate;
}
