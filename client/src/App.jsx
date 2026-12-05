import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { useShop, useSelected } from './store/useShop.js';
import { CREAM, INK } from './lib/color.js';
import { assetUrl } from './lib/api.js';
import Backdrop from './components/Backdrop.jsx';
import Header from './components/Header.jsx';
import ShelfView from './components/shelf/ShelfView.jsx';
import PileView from './components/pile/PileView.jsx';
import PlayerDock from './components/player/PlayerDock.jsx';
import WelcomeOverlay from './components/welcome/WelcomeOverlay.jsx';
import { usePlayer } from './store/usePlayer.js';

export default function App() {
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'pile' ? 'pile' : 'shelf';
  const status = useShop((s) => s.status);
  const error = useShop((s) => s.error);
  const load = useShop((s) => s.load);
  const retry = useShop((s) => s.retry);
  const record = useSelected();

  // Initial load; a ?record= slug picks the starting record (QR codes link here).
  useEffect(() => {
    load(params.get('record'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  // Mirror the selection into the URL without adding history entries.
  useEffect(() => {
    if (!record || params.get('record') === record.slug) return;
    setParams(
      (p) => {
        p.set('record', record.slug);
        return p;
      },
      { replace: true },
    );
  }, [record, params, setParams]);

  // Selecting another record lifts the arm at once; the embed reloads after a
  // short pause so arrowing along the shelf doesn't hammer Spotify.
  useEffect(() => {
    if (!record) return;
    const player = usePlayer.getState();
    if (player.slug && player.slug !== record.slug) player.pause();
    const t = setTimeout(() => usePlayer.getState().cue(record), 250);
    return () => clearTimeout(t);
  }, [record]);

  // Page-level shortcuts, active when focus isn't on a control that owns the key:
  //   Space        play / pause the selected record
  //   ← → (Shelf), ↑ ↓ (Pile)  browse without focusing the list first
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat && e.code === 'Space') return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const el = document.activeElement;
      const onControl =
        el && el !== document.body && el.matches('button, a, input, textarea, select, [contenteditable], [role=listbox]');
      if (onControl) return;
      const shop = useShop.getState();
      const pile = new URLSearchParams(window.location.search).get('view') === 'pile';
      const steps = pile ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 };
      if (e.code === 'Space') {
        const current = shop.bySlug[shop.selectedSlug];
        if (!current) return;
        e.preventDefault();
        usePlayer.getState().toggle(current);
      } else if (e.key in steps) {
        e.preventDefault();
        shop.step(steps[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!record) return;
    document.title = `${record.title} – ${record.artist} · ${useShop.getState().store.name}`;
    // Warm the neighbours' sleeves so the next swap never waits on an image.
    const { records } = useShop.getState();
    const n = records.length;
    for (const d of [-2, -1, 1, 2]) {
      const img = new Image();
      img.decoding = 'async';
      img.src = assetUrl(records[(((record.index + d) % n) + n) % n].coverUrl);
    }
  }, [record]);

  const bg = record?.bgColor ?? CREAM;
  const fg = record?.textColor ?? INK;

  return (
    <div className="app fg fg-transition relative h-dvh w-full overflow-hidden" style={{ '--fg': fg, '--bg': bg }}>
      <Backdrop color={bg} />
      <Header view={view} />

      {status === 'error' && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center font-mono text-sm">
            <p className="mb-4">Couldn’t load the crates: {error}</p>
            <button onClick={retry} className="rounded-full border border-current px-4 py-2 uppercase tracking-widest">
              Retry
            </button>
          </div>
        </div>
      )}

      {status === 'ready' &&
        (view === 'shelf' ? <ShelfView /> : <PileView />)}

      {status === 'ready' && <PlayerDock view={view} />}

      <WelcomeOverlay />

      {(status === 'loading' || status === 'idle') && (
        <div className="shelf-rail absolute inset-x-0 bottom-0 bg-ledge" aria-busy="true" aria-label="Loading records" />
      )}
    </div>
  );
}
