import { useSyncExternalStore } from 'react';

/** Subscribes to a media query. */
export function useMedia(query) {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', cb);
      return () => mql.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Matches the CSS `max-width: 899px` tier (see index.css). */
export const COMPACT_QUERY = '(max-width: 899px)';
export const useCompact = () => useMedia(COMPACT_QUERY);
