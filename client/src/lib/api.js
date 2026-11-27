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
