import { create } from 'zustand';
import { pressing } from '../lib/audio/engine.js';

/**
 * Playback state machine over two sources:
 *   pressing  the generated, full-length track every record has (free, in-browser)
 *   spotify   the real Spotify track, for records that carry a spotifyUri
 *
 * phase:
 *   idle      nothing playing (arm up, disc still)
 *   starting  user asked to play; arm swings in while the source spins up
 *   playing   the source reported playback (disc spins)
 *   paused    paused by us or by the source's own controls
 *
 * Both sources emit { isPaused, isBuffering, position, duration } in ms, and
 * only the active source's updates are applied, so the UI has one code path.
 */
let controller = null; // Spotify embed controller
let startTimer = null;
const START_TIMEOUT = 9000;

const clearStart = () => {
  clearTimeout(startTimer);
  startTimer = null;
};

export const usePlayer = create((set, get) => {
  const activeSource = (record = null) => sourceFor(record ?? get().record, get().source);

  const backendPause = () => {
    pressing.pause();
    controller?.pause();
  };

  pressing.on((u) => {
    if (activeSource(get().record) === 'pressing') get()._onUpdate(u);
  });

  return {
    source: 'pressing', // preferred source when a record has both
    api: 'loading', // Spotify embed: loading | ready | error
    phase: 'idle',
    cuedUri: null, // what the Spotify embed currently has loaded
    slug: null, // record the player is cued to
    record: null,
    position: 0,
    duration: 0,
    pendingPlay: false,
    notice: null,

    attach(ctrl) {
      controller = ctrl;
      ctrl.addListener('ready', () => {
        set({ api: 'ready' });
        if (get().pendingPlay && activeSource(get().record) === 'spotify') {
          set({ pendingPlay: false });
          controller.play();
        }
      });
      ctrl.addListener('playback_update', (e) => {
        if (get().api === 'loading' && e.data.duration > 0) set({ api: 'ready' }); // some loads skip 'ready'
        if (activeSource(get().record) === 'spotify') get()._onUpdate(e.data);
      });
    },

    fail(message) {
      set({ api: 'error' });
      if (activeSource(get().record) === 'spotify') set({ notice: message, phase: 'idle' });
    },

    /** Point the player at a record without playing it. */
    cue(record) {
      const { slug, cuedUri } = get();
      if (record.slug === slug) return;
      backendPause();
      clearStart();
      pressing.load(record);
      set({
        slug: record.slug,
        record,
        phase: 'idle',
        position: 0,
        duration: sourceFor(record, get().source) === 'pressing' ? pressing.plan.duration * 1000 : 0,
        pendingPlay: false,
        notice: null,
      });
      const uri = record.spotifyUri;
      if (uri && controller && uri !== cuedUri) {
        set({ cuedUri: uri, api: 'loading' });
        controller.loadUri(uri);
      }
    },

    /** Switch between the pressing and Spotify for records that have both. */
    setSource(source) {
      if (source === get().source) return;
      backendPause();
      clearStart();
      const record = get().record;
      set({
        source,
        phase: 'idle',
        position: 0,
        duration: source === 'pressing' && record ? pressing.plan.duration * 1000 : 0,
        pendingPlay: false,
      });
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
        set({
          notice: record.official
            ? 'Spotify is unavailable right now. Ask at the counter to hear it.'
            : 'Spotify is unavailable. Switch to the free pressing.',
        });
        return;
      }

      set({ phase: 'starting', notice: null });
      clearStart();
      startTimer = setTimeout(() => {
        if (get().phase === 'starting') set({ phase: 'idle', notice: 'Couldn’t start playback. Try again.' });
      }, START_TIMEOUT);

      if (which === 'pressing') {
        pressing.load(record);
        pressing.play().catch(() => set({ phase: 'idle', notice: 'Audio is blocked in this browser.' }));
        return;
      }

      const { cuedUri } = get();
      if (!controller || cuedUri !== record.spotifyUri || get().api !== 'ready') {
        set({ pendingPlay: true });
        if (controller && cuedUri !== record.spotifyUri) {
          set({ cuedUri: record.spotifyUri, api: 'loading' });
          controller.loadUri(record.spotifyUri);
        }
        // Fallback in case the embed never emits 'ready' for this load.
        setTimeout(() => {
          if (get().pendingPlay && controller) {
            set({ pendingPlay: false });
            controller.play();
          }
        }, 1800);
        return;
      }
      if (phase === 'paused' && get().position > 0) controller.resume();
      else controller.play();
    },

    pause() {
      const { phase } = get();
      if (phase !== 'playing' && phase !== 'starting') return;
      clearStart();
      if (activeSource(get().record) === 'pressing') pressing.pause();
      else controller?.pause();
      set({ phase: 'paused', pendingPlay: false });
    },

    /** Seek the pressing to a fraction of its length. */
    seek(fraction) {
      if (activeSource(get().record) !== 'pressing') return;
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
 * Which source will play for `record` right now. Real releases (`official`)
 * always play Spotify: the generated pressing would pass synth music off as the band.
 */
export function sourceFor(record, source) {
  if (record?.official && record.spotifyUri) return 'spotify';
  return source === 'spotify' && record?.spotifyUri ? 'spotify' : 'pressing';
}
