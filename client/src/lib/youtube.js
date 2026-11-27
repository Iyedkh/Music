// YouTube IFrame Player API wrapper.
// Docs: https://developers.google.com/youtube/iframe_api_reference
//
// Normalises the player's state changes into the same
// { isPaused, isBuffering, position, duration } (ms) updates that the Spotify
// embed and the generated pressings emit, so the player store drives the
// disc and tonearm the same way for every source.

const SRC = 'https://www.youtube.com/iframe_api';
let apiPromise;

export function loadYouTubeApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onerror = () => {
      apiPromise = undefined;
      reject(new Error('YouTube player failed to load'));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

// YT.PlayerState: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;
const BUFFERING = 3;

/**
 * @param mount   element replaced by the iframe
 * @param ids     video ids, played in order
 * @param handlers { onUpdate(update), onReady(), onError(message) }
 */
export function createYouTubePlayer(YT, mount, ids, { onUpdate, onReady, onError }) {
  let timer = null;
  let loaded = ids.join(',');

  const snapshot = () => ({
    position: (player.getCurrentTime?.() ?? 0) * 1000,
    duration: (player.getDuration?.() ?? 0) * 1000,
  });

  const isLastInQueue = () => {
    const list = player.getPlaylist?.();
    const idx = player.getPlaylistIndex?.() ?? 0;
    return !list || list.length <= 1 || idx >= list.length - 1;
  };

  const stopTicking = () => {
    clearInterval(timer);
    timer = null;
  };

  const emit = (state) => {
    const { position, duration } = snapshot();
    if (state === PLAYING) {
      onUpdate({ isPaused: false, isBuffering: false, position, duration });
      if (!timer) timer = setInterval(() => onUpdate({ isPaused: false, isBuffering: false, ...snapshot() }), 500);
      return;
    }
    stopTicking();
    if (state === ENDED) {
      // Between songs in the queue YouTube briefly reports "ended": treat as buffering
      // so the arm stays down; only the last song ending lifts it.
      if (isLastInQueue()) onUpdate({ isPaused: true, isBuffering: false, position: duration, duration });
      else onUpdate({ isPaused: false, isBuffering: true, position, duration });
    } else if (state === BUFFERING) {
      onUpdate({ isPaused: false, isBuffering: true, position, duration });
    } else if (state === PAUSED) {
      onUpdate({ isPaused: true, isBuffering: false, position, duration });
    }
    // -1 (unstarted) and 5 (cued) carry no playback information.
  };

  const player = new YT.Player(mount, {
    width: '100%',
    height: '100%',
    videoId: ids[0],
    playerVars: {
      playlist: ids.slice(1).join(',') || undefined,
      rel: 0,
      playsinline: 1,
      origin: window.location.origin,
    },
    events: {
      onReady: () => onReady(),
      onStateChange: (e) => emit(e.data),
      onError: (e) => {
        stopTicking();
        // 101/150: the owner doesn't allow embedding; 100: removed; 2/5: bad request / HTML5 error
        const message =
          e.data === 101 || e.data === 150
            ? 'This video can’t be played outside YouTube.'
            : e.data === 100
              ? 'This video is no longer on YouTube.'
              : 'YouTube couldn’t play this video.';
        onError(message);
      },
    },
  });

  return {
    /** Queue a new set of videos without starting playback. */
    cue(nextIds) {
      const key = nextIds.join(',');
      if (key === loaded) return;
      loaded = key;
      stopTicking();
      player.cuePlaylist?.(nextIds);
    },
    play: () => player.playVideo?.(),
    pause: () => player.pauseVideo?.(),
    loaded: () => loaded,
  };
}
