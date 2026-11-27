// Loads Spotify's iFrame API once and resolves with the IFrameAPI object.
// Docs: https://developer.spotify.com/documentation/embeds/references/iframe-api
//
// No timeout: on slow networks (or a throttled background tab) the API can
// take a while, and giving up early would leave the player dead even after it
// arrives. Callers can show a "connecting" state instead. Only a hard script
// error rejects.
const SRC = 'https://open.spotify.com/embed/iframe-api/v1';
let promise;

export function loadSpotifyIframeApi() {
  if (promise) return promise;
  promise = new Promise((resolve, reject) => {
    const prev = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = (api) => {
      prev?.(api);
      resolve(api);
    };
    const s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onerror = () => {
      promise = undefined; // allow a retry later
      reject(new Error('Spotify player failed to load'));
    };
    document.head.appendChild(s);
  });
  return promise;
}
