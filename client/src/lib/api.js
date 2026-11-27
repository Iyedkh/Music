const BASE = import.meta.env.VITE_API_URL ?? '';

async function get(path, { signal } = {}) {
  const res = await fetch(`${BASE}${path}`, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  records: (opts) => get('/api/records', opts).then((d) => d.records),
  store: (opts) => get('/api/store', opts).then((d) => d.store),
};

export const assetUrl = (path) => (path?.startsWith('http') ? path : `${BASE}${path}`);

/** Smaller (300px) variant of a Spotify cover, for spines and thumbnails. */
export const coverThumb = (url) => assetUrl(url?.replace('ab67616d0000b273', 'ab67616d00001e02'));

/**
 * Inline style for a spine showing its album cover: the cover fills the
 * spine, darkened towards the text so the title stays readable. The record's
 * cover-derived spineColor shows while the image loads (or if it fails).
 */
export const spineArtStyle = (record, direction = 'to right') =>
  record.coverCredit && record.coverUrl
    ? {
        backgroundColor: record.spineColor,
        backgroundImage: `linear-gradient(${direction}, rgba(0,0,0,.62), rgba(0,0,0,.28) 70%, rgba(0,0,0,.45)), url("${coverThumb(record.coverUrl)}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        color: '#F2EBDD',
        textShadow: '0 1px 2px rgba(0,0,0,.6)',
      }
    : null;

/**
 * <img> onError handler for sleeves: if a remote cover (e.g. Spotify's) fails,
 * fall back once to the shop's generated sleeve for that record.
 */
export const coverFallback = (record) => (e) => {
  const img = e.currentTarget;
  if (img.dataset.fellBack) return;
  img.dataset.fellBack = '1';
  img.src = assetUrl(`/covers/${record.slug}.svg`);
};
