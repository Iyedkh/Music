import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { useShop } from '../../store/useShop.js';
import Spine, { SPINE_W } from './Spine.jsx';

const mod = (a, n) => ((a % n) + n) % n;
const DRAG_SLOP = 6;

/**
 * Infinite, virtualised shelf. `target` is the logical scroll offset in px;
 * `pos` follows it with a spring. Only the ~viewport's worth of spines is
 * mounted, each placed at its absolute slot, and the strip is moved with a
 * single translateX, so scrolling never re-renders unless a slot boundary is
 * crossed.
 */
export default function SpineRail() {
  const records = useShop((s) => s.records);
  const selectedSlug = useShop((s) => s.selectedSlug);
  const select = useShop((s) => s.select);
  const step = useShop((s) => s.step);
  const n = records.length;
  const selectedIndex = useShop((s) => s.bySlug[s.selectedSlug]?.index ?? 0);
  const morph = useShop((s) => s.morph);
  const [mountedInMorph] = useState(() => useShop.getState().morph);

  const reduced = useReducedMotion();
  const viewportRef = useRef(null);
  const [viewW, setViewW] = useState(() => window.innerWidth);
  // Start already centred on the selection. Centring later (in an effect) would
  // move every spine after Framer has measured them for the view-switch morph.
  const [startAt] = useState(() => selectedIndex * SPINE_W + SPINE_W / 2 - window.innerWidth / 2);
  const target = useMotionValue(startAt);
  const smooth = useSpring(target, { stiffness: 320, damping: 40, mass: 0.7 });
  const pos = reduced ? target : smooth;
  const stripX = useTransform(pos, (v) => -v);
  const [first, setFirst] = useState(() => Math.floor(startAt / SPINE_W) - 1);
  const inertia = useRef(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startTarget: 0, samples: [] });

  useMotionValueEvent(pos, 'change', (v) => setFirst(Math.floor(v / SPINE_W) - 1));

  useLayoutEffect(() => {
    const el = viewportRef.current;
    const ro = new ResizeObserver(([e]) => setViewW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stopInertia = () => inertia.current?.stop();

  /** Absolute slot of the copy of `index` nearest the viewport centre. */
  const nearestAbs = useCallback(
    (index, at = pos.get()) => {
      const centre = (at + viewW / 2) / SPINE_W;
      return index + n * Math.round((centre - index) / n);
    },
    [n, viewW, pos],
  );

  const centreOn = useCallback(
    (abs, instant = false) => {
      const to = abs * SPINE_W + SPINE_W / 2 - viewW / 2;
      stopInertia();
      if (instant) {
        target.jump(to);
        smooth.jump(to);
        setFirst(Math.floor(to / SPINE_W) - 1);
      } else target.set(to);
    },
    [target, smooth, viewW],
  );

  // Start with the selected record centred.
  const didInit = useRef(false);
  useLayoutEffect(() => {
    if (didInit.current || !n) return;
    didInit.current = true;
    centreOn(selectedIndex, true);
  }, [n, selectedIndex, centreOn]);

  // Keep the selection in view (keyboard / URL changes); clicks on visible spines don't scroll.
  useEffect(() => {
    if (!didInit.current) return;
    const abs = nearestAbs(selectedIndex, target.get());
    const left = abs * SPINE_W - target.get();
    const margin = SPINE_W * 3;
    if (left < margin || left > viewW - SPINE_W - margin) centreOn(abs);
  }, [selectedIndex, nearestAbs, centreOn, target, viewW]);

  // Wheel needs a non-passive listener to stop the page from trying to scroll.
  useEffect(() => {
    const el = viewportRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      stopInertia();
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? viewW : 1;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      target.set(target.get() + d * unit);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [target, viewW]);

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    stopInertia();
    drag.current = { active: true, moved: false, startX: e.clientX, startTarget: target.get(), samples: [{ x: e.clientX, t: e.timeStamp }] };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) > DRAG_SLOP) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (!d.moved) return;
    target.set(d.startTarget - dx);
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 5) d.samples.shift();
  };

  const onPointerUp = (e) => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    if (!d.moved) return;
    const a = d.samples[0];
    const b = d.samples[d.samples.length - 1];
    const v = b.t > a.t ? ((b.x - a.x) / (b.t - a.t)) * 1000 : 0; // px/s
    if (!reduced && Math.abs(v) > 50) {
      inertia.current = animate(target, target.get(), {
        type: 'inertia',
        velocity: -v,
        power: 0.6,
        timeConstant: 320,
      });
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  // One stable handler for every spine; the slug comes from the element.
  const onPick = useCallback(
    (e) => {
      if (drag.current.moved) return; // the gesture was a drag, not a click
      select(e.currentTarget.dataset.slug);
    },
    [select],
  );

  const onKeyDown = (e) => {
    const keys = { ArrowLeft: -1, ArrowRight: 1, PageUp: -8, PageDown: 8 };
    if (e.key in keys) {
      e.preventDefault();
      step(keys[e.key]);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      select(records[e.key === 'Home' ? 0 : n - 1].slug);
    }
  };

  if (!n) return null;
  const count = Math.ceil(viewW / SPINE_W) + 3;
  const activeAbs = nearestAbs(selectedIndex);
  const slots = [];
  for (let k = 0; k < count; k++) {
    const abs = first + k;
    const rec = records[mod(abs, n)];
    // On very wide screens a record can be on screen twice; only one copy may own the layoutId.
    const shares = morph && k < n;
    slots.push(
      <Spine
        key={abs}
        abs={abs}
        record={rec}
        selected={rec.slug === selectedSlug}
        active={abs === activeAbs}
        onPick={onPick}
        morph={shares}
        // Ripple outwards from the selected record.
        morphDelay={shares ? Math.min(Math.abs(abs - activeAbs) * 0.016, 0.4) : 0}
        mountedInMorph={morph && mountedInMorph}
      />,
    );
  }

  return (
    <section aria-label="Record shelf" className="shelf-rail absolute inset-x-0 bottom-0 text-ink">
      {/* The ledge is its own layer so it can rise in on a view switch without
          transforming the spines' ancestors (which would skew their morph). */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-ledge"
        initial={mountedInMorph ? { y: '100%' } : false}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 32 }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-black/10" />
        <div className="absolute inset-x-0 bottom-0 h-[16%] border-t border-black/10 bg-[#e2d7c0]" />
      </motion.div>

      <div
        ref={viewportRef}
        role="listbox"
        tabIndex={0}
        aria-label="Records, use arrow keys to browse"
        aria-activedescendant="spine-active"
        aria-orientation="horizontal"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="absolute inset-x-0 top-[-8%] bottom-[16%] cursor-grab touch-pan-y overflow-x-clip overflow-y-visible select-none focus-visible:outline-offset-[-4px] active:cursor-grabbing"
      >
        <motion.div className="absolute inset-y-0 left-0 will-change-transform" style={{ x: stripX }}>
          <div className="absolute inset-x-0 top-[12%] bottom-0">{slots}</div>
        </motion.div>
      </div>

      <p className="pointer-events-none absolute right-10 bottom-[4%] max-desk:right-4 max-desk:hidden font-mono text-[10px] tracking-[0.18em] text-ink/55 uppercase">
        {n} in the crate · scroll, drag or ← →
      </p>
    </section>
  );
}
