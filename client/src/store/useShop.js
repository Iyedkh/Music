import { create } from 'zustand';
import { api } from '../lib/api.js';
import { readableOn } from '../lib/color.js';

export const MORPH_MS = 1600;

/** Shared-element transition between Shelf and Pile. */
export const morphSpring = (delay = 0) => ({ type: 'spring', stiffness: 170, damping: 26, mass: 1, delay });

const DEFAULT_STORE ={ name: 'Black Circle', city: 'Marseille', currency: 'EUR' };

/** Adds derived fields the UI needs on every render, computed once. */
const prepare = (records) =>
  records.map((r, index) => ({ ...r, index, spineText: readableOn(r.spineColor) }));

export const useShop = create((set, get) => ({
  status: 'idle', // idle | loading | ready | error
  error: null,
  records: [],
  bySlug: {},
  store: DEFAULT_STORE,
  selectedSlug: null,

  async load(initialSlug) {
    if (get().status === 'loading' || get().status === 'ready') return;
    set({ status: 'loading', error: null });
    try {
      const [records, store] = await Promise.all([api.records(), api.store().catch(() => DEFAULT_STORE)]);
      const prepared = prepare(records);
      const bySlug = Object.fromEntries(prepared.map((r) => [r.slug, r]));
      const selectedSlug = bySlug[initialSlug] ? initialSlug : prepared[0]?.slug ?? null;
      set({ status: 'ready', records: prepared, bySlug, store, selectedSlug });
    } catch (err) {
      set({ status: 'error', error: err.message });
    }
  },

  retry() {
    set({ status: 'idle' });
    return get().load(get().selectedSlug);
  },

  /**
   * @param origin optional DOMRect of the element the record was pulled from;
   *               the Pile uses it to fly the new sleeve out of the stack.
   */
  select(slug, origin = null) {
    if (slug && get().bySlug[slug] && slug !== get().selectedSlug) set({ selectedSlug: slug, pullOrigin: origin });
  },
  pullOrigin: null,

  /**
   * True only while switching views. Shared layoutIds are switched on just for
   * that window: left on permanently, every shelf re-render while scrolling
   * would trigger layout measurement and the spines would fight the scroll.
   */
  morph: false,
  _morphTimer: null,

  /** Turn layoutIds on, let React commit them, then run `change` (the view swap). */
  morphTo(change) {
    clearTimeout(get()._morphTimer);
    set({ morph: true });
    requestAnimationFrame(() => {
      change();
      set({ _morphTimer: setTimeout(() => set({ morph: false }), MORPH_MS) });
    });
  },

  /** Move the selection by `delta` along the shelf, wrapping at both ends. */
  step(delta) {
    const { records, bySlug, selectedSlug } = get();
    if (!records.length) return;
    const i = bySlug[selectedSlug]?.index ?? 0;
    const n = records.length;
    set({ selectedSlug: records[(((i + delta) % n) + n) % n].slug, pullOrigin: null });
  },
}));

export const useSelected = () => useShop((s) => s.bySlug[s.selectedSlug] ?? null);
