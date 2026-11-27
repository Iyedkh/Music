import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { loadSpotifyIframeApi } from '../../lib/spotify.js';
import { formatTime } from '../../lib/audio/engine.js';
import { assetUrl } from '../../lib/api.js';
import { sourceFor, usePlayer } from '../../store/usePlayer.js';
import { useSelected } from '../../store/useShop.js';

const H = 80; // matches Spotify's compact embed so both sources share one box

const label = { idle: 'Cued', starting: 'Dropping the needle', playing: 'Now playing', paused: 'Paused' };

/**
 * The player for every record. By default it plays the record's free,
 * full-length generated pressing; records with a real Spotify track can switch
 * to Spotify. The Spotify embed is created the first time it's needed and then
 * kept (hidden) so switching back and forth is instant.
 */
export default function PlayerDock({ view }) {
  const hostRef = useRef(null);
  const created = useRef(false);
  const record = useSelected();
  const api = usePlayer((s) => s.api);
  const phase = usePlayer((s) => s.phase);
  const notice = usePlayer((s) => s.notice);
  const preferred = usePlayer((s) => s.source);
  const setSource = usePlayer((s) => s.setSource);
  const source = sourceFor(record, preferred);
  const hasSpotify = Boolean(record?.spotifyUri);

  // Create the Spotify embed lazily, the first time Spotify is the source.
  useEffect(() => {
    if (created.current || source !== 'spotify' || !hostRef.current) return;
    created.current = true;
    const mount = document.createElement('div'); // replaced by the iframe; kept outside React's tree
    hostRef.current.appendChild(mount);
    const { attach, fail } = usePlayer.getState();
    usePlayer.setState({ cuedUri: record.spotifyUri });
    loadSpotifyIframeApi()
      .then((IFrameAPI) =>
        IFrameAPI.createController(mount, { uri: record.spotifyUri, width: '100%', height: H }, (ctrl) => attach(ctrl)),
      )
      .catch((err) => fail(err.message));
  }, [source, record]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => usePlayer.getState().dismissNotice(), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const status =
    source === 'spotify' && api === 'error'
      ? 'Spotify offline'
      : source === 'spotify' && api === 'loading' && phase === 'idle'
        ? 'Connecting…'
        : label[phase];

  return (
    // Position and width per view/breakpoint: .dock-* in index.css.
    <aside aria-label="Player" className={`dock z-40 ${view === 'pile' ? 'dock-pile' : 'dock-shelf'}`}>
      {/* In the Pile the dock sits over the black disc, so its label gets the page colour behind it. */}
      <div
        className={`mb-1.5 flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.18em] uppercase ${view === 'pile' ? 'rounded-full px-2.5 py-1' : ''}`}
        style={view === 'pile' ? { backgroundColor: 'var(--bg)' } : undefined}
      >
        <span className="flex items-center gap-1.5">
          <span
            className={`size-1.5 rounded-full ${phase === 'playing' ? 'bg-signal' : 'bg-current opacity-40'}`}
            aria-hidden="true"
          />
          <span aria-live="polite">{status}</span>
        </span>
        {record?.official ? (
          // Real release: the actual album via Spotify; full tracks need a Spotify login.
          <span className="opacity-55">Original album · Spotify</span>
        ) : hasSpotify ? (
          <span role="group" aria-label="Source" className="flex overflow-hidden rounded-full border border-current/40">
            {[
              ['pressing', 'Pressing'],
              ['spotify', 'Spotify'],
            ].map(([id, text]) => (
              <button
                key={id}
                type="button"
                aria-pressed={source === id}
                onClick={() => setSource(id)}
                className={`px-2 py-0.5 tracking-[0.14em] uppercase ${source === id ? 'bg-current' : 'opacity-60'}`}
              >
                <span style={source === id ? { color: 'var(--bg)' } : undefined}>{text}</span>
              </button>
            ))}
          </span>
        ) : (
          <span className="opacity-55">Free · full track</span>
        )}
      </div>

      <div className="relative w-full overflow-hidden rounded-xl" style={{ height: H }}>
        <div
          ref={hostRef}
          className="absolute inset-0 transition-opacity duration-300"
          style={{ opacity: source === 'spotify' ? 1 : 0, pointerEvents: source === 'spotify' ? 'auto' : 'none' }}
          aria-hidden={source !== 'spotify'}
        />
        {source === 'pressing' && record && <PressingPlayer record={record} />}
        {source === 'spotify' && api === 'loading' && (
          <div className="pointer-events-none absolute inset-0 animate-pulse rounded-xl bg-current/10" aria-hidden="true" />
        )}
      </div>

      <AnimatePresence>
        {notice && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-full mb-7 w-full font-mono text-[10px] tracking-[0.12em] uppercase"
          >
            {notice}
          </motion.p>
        )}
      </AnimatePresence>
    </aside>
  );
}

function PressingPlayer({ record }) {
  const phase = usePlayer((s) => s.phase);
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration);
  const toggle = usePlayer((s) => s.toggle);
  const seek = usePlayer((s) => s.seek);
  const engaged = phase === 'playing' || phase === 'starting';
  const progress = duration ? position / duration : 0;

  const onSeek = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    seek((e.clientX - r.left) / r.width);
  };
  const onSeekKey = (e) => {
    const d = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    seek(Math.min(0.999, Math.max(0, progress + d)));
  };

  return (
    <div
      className="absolute inset-0 flex items-center gap-3 rounded-xl px-2.5"
      style={{ backgroundColor: 'color-mix(in srgb, var(--fg) 12%, var(--bg))' }}
    >
      <img
        src={assetUrl(record.coverUrl)}
        alt=""
        className="size-[60px] shrink-0 rounded-md object-cover shadow-[0_2px_8px_rgba(0,0,0,.25)]"
        draggable={false}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] leading-tight font-bold">{record.title}</p>
        <p className="truncate text-[12px] leading-tight opacity-70">{record.artist}</p>
        <div className="mt-2 flex items-center gap-2 font-mono text-[9.5px] tabular-nums opacity-80">
          <span>{formatTime(position)}</span>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration / 1000)}
            aria-valuenow={Math.round(position / 1000)}
            aria-valuetext={`${formatTime(position)} of ${formatTime(duration)}`}
            onClick={onSeek}
            onKeyDown={onSeekKey}
            className="relative h-3 flex-1 cursor-pointer"
          >
            <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-current/20">
              {/* transform-only progress */}
              <div
                className="h-full origin-left rounded-full bg-current transition-transform duration-300 ease-linear"
                style={{ transform: `scaleX(${progress})` }}
              />
            </div>
          </div>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => toggle(record)}
        aria-label={engaged ? `Pause ${record.title}` : `Play ${record.title}`}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-current"
      >
        <svg viewBox="0 0 16 16" className="size-4" style={{ fill: 'var(--bg)' }} aria-hidden="true">
          {engaged ? (
            <>
              <rect x="3" y="2" width="3.5" height="12" />
              <rect x="9.5" y="2" width="3.5" height="12" />
            </>
          ) : (
            <path d="M4.5 2 L14 8 L4.5 14 Z" />
          )}
        </svg>
      </button>
    </div>
  );
}
