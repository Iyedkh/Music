import { create } from 'zustand';
import { pressing } from '../lib/audio/engine.js';

/**
 * Playback state machine over three sources:
 *   pressing  the generated, full-length track every fictional record has (free, in-browser)
 *   youtube   full songs from official YouTube uploads (real releases), free, no account
 *   spotify   the real Spotify album/track; full songs only when the visitor is logged in
 *
 * phase:
 *   idle      nothing playing (arm up, disc still)
 *   starting  user asked to play; arm swings in while the source spins up
 *   playing   the source reported playback (disc spins)
 *   paused    paused by us or by the source's own controls
 *
 * Every source emits { isPaused, isBuffering, position, duration } in ms and
 * only the active source's updates are applied, so the UI has one code path.
 */
let spotify = null; // Spotify embed controller
let youtube = null; // YouTube player wrapper (lib/youtube.js)
let startTimer = null;
const START_TIMEOUT = 9000;
const SPOTIFY_PREVIEW_MS = 31000; // Spotify serves 30s previews to logged-out listeners

const clearStart = () => {
  clearTimeout(startTimer);
  startTimer = null;
};

export const usePlayer = create((set, get) => {
  const prefs = () => ({ source: get().source, officialSource: get().officialSource, ytFailed: get().ytFailed });
  const activeSource = (record = null) => sourceFor(record ?? get().record, prefs());

  const pauseAll = () => {
    pressing.pause();
    spotify?.pause();
    youtube?.pause();
  };

  pressing.on((u) => {
    if (activeSource() === 'pressing') get()._onUpdate(u);
  });

  const startTimeout = () => {
    clearStart();
    startTimer = setTimeout(() => {
      if (get().phase === 'starting') set({ phase: 'idle', notice: 'Couldn’t start playback. Try again.' });
    }, START_TIMEOUT);
  };

  return {
    source: 'pressing', // fictional records: pressing | spotify (where they have a test track)
    // Real albums: youtube (free full songs; on phones the video sits at the
    // bottom of the screen, see index.css) | spotify. Kept apart from `source`.
    officialSource: 'youtube',
    api: 'loading', // Spotify embed: loading | ready | error
    yt: 'idle', // YouTube player: idle | loading | ready | error
    ytFailed: {}, // slug → true when YouTube refused that record's videos (embedding off, region…)
    spotifyMode: 'unknown', // unknown | preview (30s clips: not logged in) | full
    phase: 'idle',
    cuedUri: null, // what the Spotify embed currently has loaded
    slug: null, // record the player is cued to
    record: null,
    position: 0,
    duration: 0,
    pendingPlay: false,
    notice: null,

    // ── Spotify ──
    attach(ctrl) {
      spotify = ctrl;
      ctrl.addListener('ready', () => {
        set({ api: 'ready' });
        if (get().pendingPlay && activeSource() === 'spotify') {
          set({ pendingPlay: false });
          spotify.play();
        }
      });
      ctrl.addListener('playback_update', (e) => {
        if (get().api === 'loading' && e.data.duration > 0) set({ api: 'ready' }); // some loads skip 'ready'
        if (activeSource() !== 'spotify') return;
        if (e.data.duration > 0) set({ spotifyMode: e.data.duration <= SPOTIFY_PREVIEW_MS ? 'preview' : 'full' });
        get()._onUpdate(e.data);
      });
    },

    fail(message) {
      set({ api: 'error' });
      if (activeSource() === 'spotify') set({ notice: message, phase: 'idle' });
    },

    // ── YouTube ──
    ytLoading() {
      set({ yt: 'loading' });
    },
    attachYouTube(player) {
      youtube = player;
    },
    ytReady() {
      set({ yt: 'ready' });
      const record = get().record;
      if (record?.youtubeIds?.length) youtube.cue(record.youtubeIds);
      if (get().pendingPlay && activeSource() === 'youtube') {
        set({ pendingPlay: false });
        youtube.play();
      }
    },
    ytUpdate(u) {
      if (activeSource() === 'youtube') get()._onUpdate(u);
    },
    /**
     * YouTube refused a video (embedding disabled by the label, removed, or
     * blocked in this country). Mark the record so it falls back to Spotify,
     * and carry on playing there if the visitor had pressed play.
     */
    ytError(message) {
      const record = get().record;
      if (!record || activeSource() !== 'youtube') return;
      clearStart();
      const wasStarting = get().phase === 'starting' || get().pendingPlay;
      youtube?.pause();
      set({
        ytFailed: { ...get().ytFailed, [record.slug]: true },
        phase: 'idle',
        pendingPlay: false,
        position: 0,
        duration: 0,
        notice: record.spotifyUri ? `${message} Playing it from Spotify instead.` : message,
      });
      if (wasStarting && record.spotifyUri) get().toggle(record);
    },
    ytFail(message) {
      set({ yt: 'error' });
      if (activeSource() === 'youtube') set({ phase: 'idle', notice: message });
    },

    /** Point the player at a record without playing it. */
    cue(record) {
      const { slug, cuedUri } = get();
      if (record.slug === slug) return;
      pauseAll();
      clearStart();
      pressing.load(record);
      set({
        slug: record.slug,
        record,
        phase: 'idle',
        position: 0,
        duration: sourceFor(record, prefs()) === 'pressing' ? pressing.plan.duration * 1000 : 0,
        pendingPlay: false,
        notice: null,
      });
      const uri = record.spotifyUri;
      if (uri && spotify && uri !== cuedUri) {
        set({ cuedUri: uri, api: 'loading' });
        spotify.loadUri(uri);
      }
      if (record.youtubeIds?.length && youtube && get().yt === 'ready') youtube.cue(record.youtubeIds);
    },

    /**
     * The dock's source switch. Real albums (YouTube | Spotify) and fictional
     * records (Pressing | Spotify) keep separate preferences.
     */
    setSource(source) {
      const record = get().record;
      const key = record?.official ? 'officialSource' : 'source';
      if (source === get()[key]) return;
      pauseAll();
      clearStart();
      set({
        [key]: source,
        phase: 'idle',
        position: 0,
        pendingPlay: false,
        notice: null,
      });
      set({ duration: record && sourceFor(record, prefs()) === 'pressing' ? pressing.plan.duration * 1000 : 0 });
    },

    toggle(record) {
      if (!record) return;
      if (record.slug !== get().slug) get().cue(record);
      const { phase } = get();
      const which = activeSource(record);

      if (phase === 'playing' || phase === 'starting') {
        get().pause();
        return;
      }

      if (which === 'spotify' && get().api === 'error') {
        set({ notice: 'Spotify is unavailable right now.' });
        return;
      }
      if (which === 'youtube' && get().yt === 'error') {
        set({ notice: 'YouTube is unavailable right now. Try Spotify.' });
        return;
      }

      set({ phase: 'starting', notice: null });
      startTimeout();

      if (which === 'pressing') {
        pressing.load(record);
        pressing.play().catch(() => set({ phase: 'idle', notice: 'Audio is blocked in this browser.' }));
        return;
      }

      if (which === 'youtube') {
        // The dock creates the YouTube player the first time it's needed;
        // ytReady() then starts playback.
        if (!youtube || get().yt !== 'ready') {
          set({ pendingPlay: true });
          return;
        }
        youtube.cue(record.youtubeIds);
        youtube.play();
        return;
      }

      const { cuedUri } = get();
      if (!spotify || cuedUri !== record.spotifyUri || get().api !== 'ready') {
        set({ pendingPlay: true });
        if (spotify && cuedUri !== record.spotifyUri) {
          set({ cuedUri: record.spotifyUri, api: 'loading' });
          spotify.loadUri(record.spotifyUri);
        }
        // Fallback in case the embed never emits 'ready' for this load.
        setTimeout(() => {
          if (get().pendingPlay && spotify && activeSource() === 'spotify') {
            set({ pendingPlay: false });
            spotify.play();
          }
        }, 1800);
        return;
      }
      if (phase === 'paused' && get().position > 0) spotify.resume();
      else spotify.play();
    },

    pause() {
      const { phase } = get();
      if (phase !== 'playing' && phase !== 'starting') return;
      clearStart();
      const which = activeSource();
      if (which === 'pressing') pressing.pause();
      else if (which === 'youtube') youtube?.pause();
      else spotify?.pause();
      set({ phase: 'paused', pendingPlay: false });
    },

    /** Seek the pressing to a fraction of its length. */
    seek(fraction) {
      if (activeSource() !== 'pressing') return;
      pressing.seek(Math.min(1, Math.max(0, fraction)));
    },

    dismissNotice() {
      set({ notice: null });
    },

    _onUpdate({ isPaused, isBuffering, position = 0, duration = 0 }) {
      const { phase } = get();
      const ended = isPaused && duration > 0 && position >= duration - 250;
      const next = { position, duration };
      if (!isPaused && !isBuffering) {
        clearStart();
        next.phase = 'playing';
      } else if (ended && phase !== 'idle') {
        clearStart();
        next.phase = 'idle';
        next.position = 0;
      } else if (isPaused && phase === 'playing') {
        next.phase = 'paused'; // paused from the source's own controls
      }
      set(next);
    },
  };
});

/** Arm should be on the record. */
export const armDown = (phase) => phase === 'starting' || phase === 'playing';

/**
 * Which source plays `record`, given the visitor's preferences
 * `{ source, officialSource, ytFailed }`.
 *
 * Real releases (`official`) never use the generated pressing, which would pass
 * synth music off as the band. They use `officialSource`: YouTube (full songs,
 * no account) by default, Spotify when the visitor picks it, and
 * Spotify whenever YouTube refused that album's videos.
 */
export function sourceFor(record, { source = 'pressing', officialSource = 'youtube', ytFailed = {} } = {}) {
  if (!record) return 'pressing';
  const hasYT = Boolean(record.youtubeIds?.length) && !ytFailed[record.slug];
  const hasSpotify = Boolean(record.spotifyUri);
  if (record.official) {
    if (officialSource === 'spotify' && hasSpotify) return 'spotify';
    if (hasYT) return 'youtube';
    return hasSpotify ? 'spotify' : 'pressing';
  }
  return source === 'spotify' && hasSpotify ? 'spotify' : 'pressing';
}

/** Sources the visitor can switch between for `record`. */
export function sourcesFor(record, ytFailed = {}) {
  if (!record) return [];
  if (record.official) {
    const hasYT = record.youtubeIds?.length && !ytFailed[record.slug];
    return [hasYT && 'youtube', record.spotifyUri && 'spotify'].filter(Boolean);
  }
  return record.spotifyUri ? ['pressing', 'spotify'] : ['pressing'];
}
