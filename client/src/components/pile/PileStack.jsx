import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { morphSpring, useShop } from '../../store/useShop.js';
import { formatPrice } from '../../lib/format.js';
import { spineArtStyle } from '../../lib/api.js';
import { useCompact } from '../../lib/useMedia.js';

const ROW = 43; // h-10 + 3px gap
const TOP_PAD = 12; // pt-3

// Deterministic "dropped on the pile" jitter per record.
function jitter(slug) {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (Math.imul(h, 31) + slug.charCodeAt(i)) | 0;
  const r = (n) => ((Math.abs(h >> n) % 1000) / 1000) * 2 - 1; // [-1, 1]
  return { x: r(0) * 14, rotate: r(5) * 0.9, width: 86 + ((r(10) + 1) / 2) * 12 };
}

const item = {
  rest: { x: 0 },
  hover: { x: -14, transition: { type: 'spring', stiffness: 500, damping: 30 } },
  pulled: { x: -34, transition: { type: 'spring', stiffness: 300, damping: 24 } },
};

const PileSpine = memo(function PileSpine({ record, selected, currency, onPick, morph, morphDelay, mountedInMorph }) {
  const j = jitter(record.slug);
  return (
    <li className="relative flex justify-end" style={{ transform: `translateX(${j.x}px) rotate(${j.rotate}deg)` }}>
      <motion.button
        type="button"
        role="option"
        id={`pile-${record.slug}`}
        aria-selected={selected}
        tabIndex={-1}
        data-slug={record.slug}
        onClick={onPick}
        initial={false}
        animate={selected ? 'pulled' : 'rest'}
        whileHover={selected ? undefined : 'hover'}
        variants={item}
        layoutId={morph ? `spine-${record.slug}` : undefined}
        transition={{ layout: morphSpring(morphDelay) }}
        className="flex h-10 cursor-pointer items-center px-3.5 text-left outline-none"
        style={{
          width: `${j.width}%`,
          backgroundColor: record.spineColor,
          color: record.spineText,
          boxShadow: '0 1px 0 rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.12)',
          // Real releases: the album cover runs along the spine.
          ...spineArtStyle(record, 'to right'),
        }}
      >
        {/* Text waits for the box to finish morphing, so the squash never shows. */}
        <motion.span
          initial={mountedInMorph ? { opacity: 0 } : false}
          animate={{ opacity: 1, transition: { delay: 0.45 + morphDelay, duration: 0.3 } }}
          className="flex w-full min-w-0 items-center justify-between gap-3"
        >
          {/* Title wins the space; artist truncates first, price never does. */}
          <span className="min-w-0 shrink truncate text-[13px] font-extrabold tracking-[-0.01em] uppercase">
            {record.title}
          </span>
          <span className="flex min-w-0 shrink-[4] items-center gap-3 font-mono text-[9.5px] tracking-[0.12em] uppercase opacity-80">
            <span className="min-w-0 truncate">{record.artist}</span>
            <span className="shrink-0">{formatPrice(record.price, currency)}</span>
          </span>
        </motion.span>
      </motion.button>
    </li>
  );
});

const FADE_MASK = 'linear-gradient(to bottom, transparent 0, #000 24px, #000 calc(100% - 56px), transparent)';

export default function PileStack() {
  const records = useShop((s) => s.records);
  const selectedSlug = useShop((s) => s.selectedSlug);
  const selectedIndex = useShop((s) => s.bySlug[s.selectedSlug]?.index ?? 0);
  const currency = useShop((s) => s.store.currency);
  const select = useShop((s) => s.select);
  const step = useShop((s) => s.step);
  const morph = useShop((s) => s.morph);
  const listRef = useRef(null);
  const [mountedInMorph] = useState(() => useShop.getState().morph);
  const compact = useCompact();

  // Where the list should be scrolled so the selection sits in the upper third.
  // While morphing, the list can't be a scroll container (it would clip the
  // spines flying in from the shelf), so the same offset is applied as a
  // transform, then handed to scrollTop once the morph ends.
  const [offset, setOffset] = useState(() => Math.max(0, selectedIndex * ROW - 160));
  useLayoutEffect(() => {
    const ul = listRef.current;
    const max = Math.max(0, ul.scrollHeight - ul.clientHeight);
    setOffset((o) => Math.min(o, max));
  }, []);
  const scrolling = !morph;
  useLayoutEffect(() => {
    if (scrolling) listRef.current.scrollTop = offset;
    // Only when switching into scroll mode; afterwards the user owns scrollTop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrolling]);

  const onPick = useCallback(
    (e) => select(e.currentTarget.dataset.slug, e.currentTarget.getBoundingClientRect()),
    [select],
  );

  // Keep the pulled record in view when the selection changes from elsewhere.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    document.getElementById(`pile-${selectedSlug}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedSlug]);

  const onKeyDown = (e) => {
    const keys = { ArrowUp: -1, ArrowDown: 1, PageUp: -8, PageDown: 8 };
    if (e.key in keys) {
      e.preventDefault();
      step(keys[e.key]);
    }
  };

  // Stagger from the top of the visible window downwards.
  const firstVisible = Math.floor(offset / ROW);

  return (
    <>
      {/* Panel background slides in separately: transforming the list's own
          ancestor would throw off the spines' shared-layout projection. */}
      <motion.div
        aria-hidden="true"
        className="pile-panel z-20 bg-cream"
        initial={mountedInMorph ? (compact ? { y: '100%' } : { x: '100%' }) : false}
        animate={{ x: 0, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 32 }}
      />
      <section
        aria-labelledby="pile-heading"
        className="pile-panel z-20 flex flex-col pt-24 text-ink max-desk:pt-5"
      >
        <motion.div
          className="px-9 pb-5 max-desk:flex max-desk:items-baseline max-desk:justify-between max-desk:px-4 max-desk:pb-2"
          initial={mountedInMorph ? { opacity: 0, y: 12 } : false}
          animate={{ opacity: 1, y: 0, transition: { delay: 0.35, duration: 0.4 } }}
        >
          <h2
            id="pile-heading"
            className="text-[clamp(30px,2.6vw,46px)] leading-[0.92] font-black tracking-[-0.045em] max-desk:text-[26px]"
          >
            Pull one from the pile.
          </h2>
          <p className="mt-3 max-desk:mt-0 max-desk:hidden font-mono text-[10px] tracking-[0.18em] uppercase opacity-60">
            {records.length} records · ↑ ↓ to dig
          </p>
        </motion.div>

        <div
          ref={listRef}
          className={`no-scrollbar min-h-0 flex-1 overscroll-contain px-9 pb-16 max-desk:px-4 ${scrolling ? 'overflow-y-auto' : 'overflow-visible'}`}
          style={
            scrolling
              ? { maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK, paddingTop: TOP_PAD }
              : { clipPath: 'inset(0 -200vw 0 -200vw)', paddingTop: TOP_PAD }
          }
        >
          <ul
            role="listbox"
            tabIndex={0}
            aria-labelledby="pile-heading"
            aria-activedescendant={selectedSlug ? `pile-${selectedSlug}` : undefined}
            onKeyDown={onKeyDown}
            className="space-y-[3px] focus-visible:outline-offset-4"
            style={scrolling ? undefined : { transform: `translateY(${-offset}px)` }}
          >
            {records.map((r, i) => (
              <PileSpine
                key={r.slug}
                record={r}
                selected={r.slug === selectedSlug}
                currency={currency}
                onPick={onPick}
                morph={morph}
                morphDelay={morph ? Math.min(Math.max(0, i - firstVisible) * 0.018, 0.4) : 0}
                mountedInMorph={morph && mountedInMorph}
              />
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
