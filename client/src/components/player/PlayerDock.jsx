import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { loadSpotifyIframeApi } from '../../lib/spotify.js';
import { createYouTubePlayer, loadYouTubeApi } from '../../lib/youtube.js';
import { sourceFor, sourcesFor, usePlayer } from '../../store/usePlayer.js';
import { useSelected } from '../../store/useShop.js';
import PressingPlayer from './PressingPlayer.jsx';

const H = 80; // Spotify's compact embed height; the pressing player matches it
const YT_H = 200; // YouTube requires embedded players to be at least 200×200

const label = { idle: 'Cued', starting: 'Dropping the needle', playing: 'Now playing', paused: 'Paused' };
const SOURCE_LABEL = { pressing: 'Pressing', youtube: 'YouTube', spotify: 'Spotify' };
// After logging in, land on Spotify's account status page rather than
// open.spotify.com: devices with the Spotify app hand open.spotify.com links to
// the app, which takes the visitor out of the browser (where the embed needs the login).
const SPOTIFY_LOGIN = 'https://accounts.spotify.com/login?continue=https%3A%2F%2Faccounts.spotify.com%2Fstatus';

/** Creates a third-party player inside the returned host the first time `active` is true. */
function useLazyPlayer(active, create) {
  const hostRef = useRef(null);
  const created = useRef(false);
  const createRef = useRef(create);
  createRef.current = create;
  useEffect(() => {
    if (created.current || !active || !hostRef.current) return;
    created.current = true;
    const mount = document.createElement('div'); // replaced by the iframe; kept outside React's tree
    hostRef.current.appendChild(mount);
    createRef.current(mount);
  }, [active]);
  return hostRef;
}

/**
 * The player for every record.
 *   fictional records: their free generated pressing (or Spotify, where they have a test track)
 *   real releases:     full songs from official YouTube uploads (default), or the Spotify album
 * Third-party players are created the first time they're needed, then kept
 * (hidden and paused) so switching sources is instant.
 */
export default function PlayerDock({ view }) {
  const record = useSelected();
  const api = usePlayer((s) => s.api);
  const yt = usePlayer((s) => s.yt);
  const phase = usePlayer((s) => s.phase);
  const notice = usePlayer((s) => s.notice);
  const preferred = usePlayer((s) => s.source);
  const officialSource = usePlayer((s) => s.officialSource);
  const spotifyMode = usePlayer((s) => s.spotifyMode);
  const setSource = usePlayer((s) => s.setSource);
  const ytFailed = usePlayer((s) => s.ytFailed);
  const source = sourceFor(record, { source: preferred, officialSource, ytFailed });
  const options = sourcesFor(record, ytFailed);

  const spotifyHost = useLazyPlayer(source === 'spotify', (mount) => {
    const { attach, fail } = usePlayer.getState();
    usePlayer.setState({ cuedUri: record.spotifyUri });
    loadSpotifyIframeApi()
      .then((IFrameAPI) =>
        IFrameAPI.createController(mount, { uri: record.spotifyUri, width: '100%', height: H }, (ctrl) => attach(ctrl)),
      )
      .catch((err) => fail(err.message));
  });

  const youtubeHost = useLazyPlayer(source === 'youtube', (mount) => {
    usePlayer.getState().ytLoading();
    loadYouTubeApi()
      .then((YT) => {
        const player = createYouTubePlayer(YT, mount, record.youtubeIds, {
          onUpdate: (u) => usePlayer.getState().ytUpdate(u),
          onReady: () => usePlayer.getState().ytReady(),
          onError: (m) => usePlayer.getState().ytError(m),
        });
        usePlayer.getState().attachYouTube(player);
      })
      .catch((err) => usePlayer.getState().ytFail(err.message));
  });

  // Lets the compact layout make room for the taller YouTube player (index.css).
  useEffect(() => {
    document.documentElement.dataset.dock = source;
  }, [source]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => usePlayer.getState().dismissNotice(), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  const connecting =
    (source === 'spotify' && api === 'loading') || (source === 'youtube' && yt !== 'ready' && yt !== 'error');
  const status =
    source === 'spotify' && api === 'error'
      ? 'Spotify offline'
      : source === 'youtube' && yt === 'error'
        ? 'YouTube offline'
        : connecting && phase === 'idle'
          ? 'Connecting…'
          : label[phase];

  const show = (s) => ({ opacity: source === s ? 1 : 0, pointerEvents: source === s ? 'auto' : 'none' });

  return (
    // Position and width per view/breakpoint: .dock-* in index.css.
    <aside aria-label="Player" className={`dock z-40 ${view === 'pile' ? 'dock-pile' : 'dock-shelf'}`}>
      {/* In the Pile the dock sits over the black disc, so its label gets the page colour behind it. */}
      <div
        className={`mb-1.5 flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.18em] uppercase ${view === 'pile' ? 'rounded-full px-2.5 py-1' : ''}`}
        style={view === 'pile' ? { backgroundColor: 'var(--bg)' } : undefined}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            className={`size-1.5 shrink-0 rounded-full ${phase === 'playing' ? 'bg-signal' : 'bg-current opacity-40'}`}
            aria-hidden="true"
          />
          <span aria-live="polite" className="truncate">
            {status}
          </span>
        </span>
        {options.length > 1 ? (
          <span role="group" aria-label="Source" className="flex shrink-0 overflow-hidden rounded-full border border-current/40">
            {options.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={source === id}
                onClick={() => setSource(id)}
                className={`px-2 py-0.5 tracking-[0.14em] uppercase ${source === id ? 'bg-current' : 'opacity-60'}`}
              >
                <span style={source === id ? { color: 'var(--bg)' } : undefined}>{SOURCE_LABEL[id]}</span>
              </button>
            ))}
          </span>
        ) : (
          <span className="shrink-0 opacity-55">
            {{ pressing: 'Free · full track', youtube: 'YouTube · full songs', spotify: 'Spotify' }[source]}
          </span>
        )}
      </div>

      <div
        className="relative w-full overflow-hidden rounded-xl bg-black/10"
        style={{ height: source === 'youtube' ? YT_H : H }}
      >
        <div
          ref={spotifyHost}
          className="absolute inset-0 transition-opacity duration-300"
          style={show('spotify')}
          aria-hidden={source !== 'spotify'}
        />
        <div
          ref={youtubeHost}
          className="absolute inset-0 transition-opacity duration-300 [&>iframe]:size-full"
          style={show('youtube')}
          aria-hidden={source !== 'youtube'}
        />
        {source === 'pressing' && record && <PressingPlayer record={record} />}
        {connecting && (
          <div className="pointer-events-none absolute inset-0 animate-pulse rounded-xl bg-current/10" aria-hidden="true" />
        )}
      </div>

      {/* Option 1: Spotify plays full songs only for logged-in listeners. */}
      {source === 'spotify' && spotifyMode !== 'full' && (
        <p className="mt-1.5 font-mono text-[10px] leading-snug tracking-[0.08em] uppercase opacity-75">
          {spotifyMode === 'preview' ? '30-second preview. ' : 'Full songs need a Spotify login. '}
          <a href={SPOTIFY_LOGIN} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            Log in to Spotify ↗
          </a>{' '}
          then reload this page.
        </p>
      )}

      <AnimatePresence>
        {notice && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-full mb-8 w-full rounded-lg px-2.5 py-1.5 font-mono text-[10px] leading-snug tracking-[0.12em] uppercase shadow-[0_4px_16px_rgba(0,0,0,.25)]"
            style={{ backgroundColor: 'var(--bg)' }}
          >
            {notice}
          </motion.p>
        )}
      </AnimatePresence>
    </aside>
  );
}
