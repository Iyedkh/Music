import { motion, useReducedMotion } from 'framer-motion';
import { useSearchParams } from 'react-router';
import { useShop } from '../store/useShop.js';

const VIEWS = [
  { id: 'shelf', label: 'Shelf' },
  { id: 'pile', label: 'Pile' },
];

export default function Header({ view }) {
  const store = useShop((s) => s.store);
  const reduced = useReducedMotion();
  const [, setParams] = useSearchParams();

  const morphTo = useShop((s) => s.morphTo);
  const setView = (id) => {
    if (id === view) return;
    morphTo(() =>
      setParams((p) => {
        if (id === 'shelf') p.delete('view');
        else p.set('view', id);
        return p;
      }),
    );
  };

  return (
    <header className="absolute inset-x-0 top-0 z-30 grid grid-cols-[1fr_auto_1fr] items-start px-10 pt-7 max-desk:flex max-desk:items-center max-desk:justify-between max-desk:px-4 max-desk:pt-4">
      <a href="/" className="flex items-center gap-2.5 justify-self-start" aria-label={`${store.name} home`}>
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="currentColor" />
          <circle cx="12" cy="12" r="3.2" fill="none" stroke="var(--color-signal)" strokeWidth="2.4" />
        </svg>
        <span className="text-[22px] max-desk:text-[18px] leading-none font-black tracking-[-0.04em] uppercase">{store.name}</span>
      </a>

      <nav
        aria-label="View"
        className="relative flex rounded-full border border-current p-1 font-mono text-[11px] tracking-[0.18em] uppercase"
      >
        {VIEWS.map((v) => {
          const active = v.id === view;
          return (
            <button
              key={v.id}
              type="button"
              aria-pressed={active}
              onClick={() => setView(v.id)}
              className="relative px-4 py-1.5"
            >
              {active && (
                <motion.span
                  layoutId="view-pill"
                  className="absolute inset-0 rounded-full bg-current"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              <span className="relative" style={active ? { color: 'var(--bg)' } : undefined}>
                {v.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* In the Pile this sits over the cream panel, so it switches to ink. */}
      <p
        className={`flex items-center gap-2 justify-self-end pt-2 font-mono text-[11px] tracking-[0.18em] uppercase max-desk:hidden ${view === 'pile' ? 'text-ink' : ''}`}
      >
        <motion.span
          className="size-2 rounded-full bg-signal"
          animate={reduced ? undefined : { opacity: [1, 0.35, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden="true"
        />
        Booth 2 free · {store.city}
      </p>
    </header>
  );
}
