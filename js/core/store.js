/* =============================================================
   core/store.js — app state + persistence
   ============================================================= */
const KEY = 'mip.state.v1';

const DEFAULTS = {
  marketId: 'global',
  segmentId: 'menswear',
  brandId: 'all',
  categoryId: 'all',
  productStatus: 'all',         // all | bestseller | recommended | new | restocked
  priceBand: 'all',             // all | u50 | 50-100 | 100-150 | 150+
  silhouette: [],
  color: [],
  graphic: [],               // pattern / print
  detail: [],
  window: '15d',                // 7d | 15d | 30d | custom
  customFrom: null,
  customTo: null,
  scoreMode: 'bestseller',      // bestseller | recommended
  core: 'all',                  // all | with | without
  season: 'all',
  q: '',
  sort: 'bestseller',
  dir: 'desc',
  minBs: 0,
  minRec: 0,
  maxPrice: 0,
  view: 'grid',                 // table | grid
  lifecycle: 'all',
  trendType: 'all',
  sidebarCollapsed: false,
  openFilter: null,             // key of the currently open multi-select dropdown
  filterSearch: '',             // search text inside the open multi-select
  selected: [],
  watchlist: [],
  collections: [],
  readAlerts: [],
};

function load() {
  let s;
  try {
    const raw = localStorage.getItem(KEY);
    s = raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  } catch { s = { ...DEFAULTS }; }
  if (!Array.isArray(s.collections)) s.collections = [];
  // migrate legacy single-value attribute filters into multi-select arrays
  ['silhouette', 'color', 'graphic', 'detail'].forEach((k) => {
    if (!Array.isArray(s[k])) s[k] = (!s[k] || s[k] === 'all') ? [] : [s[k]];
  });
  // transient UI state should never survive a reload
  s.openFilter = null;
  s.filterSearch = '';
  // migrate a legacy flat watchlist into a starter collection
  if (!s.collections.length && Array.isArray(s.watchlist) && s.watchlist.length) {
    s.collections = [{ id: 'col-saved', name: 'Saved designs', items: [...s.watchlist], createdAt: Date.now() }];
  }
  return s;
}

const state = load();
const subs = new Set();

export const store = {
  get: (k) => (k ? state[k] : state),
  set(patch, { silent = false } = {}) {
    Object.assign(state, patch);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
    if (!silent) subs.forEach((fn) => fn(state, patch));
  },
  reset(keys) {
    const patch = {};
    (keys || Object.keys(DEFAULTS)).forEach((k) => { patch[k] = DEFAULTS[k]; });
    this.set(patch);
  },
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  toggleWatch(id) {
    const w = state.watchlist.includes(id)
      ? state.watchlist.filter((x) => x !== id)
      : [...state.watchlist, id];
    this.set({ watchlist: w });
    return w.includes(id);
  },
  toggleSelect(id) {
    const s = state.selected.includes(id)
      ? state.selected.filter((x) => x !== id)
      : [...state.selected, id];
    this.set({ selected: s });
    return s;
  },
  clearSelection() { this.set({ selected: [] }); },
  /* multi-select attribute filters (silhouette / color / graphic / detail) */
  toggleMulti(key, value) {
    const cur = Array.isArray(state[key]) ? state[key] : [];
    const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
    this.set({ [key]: next });
    return next;
  },

  /* ---------------- collections (folders) ---------------- */
  collection(id) { return state.collections.find((c) => c.id === id); },
  createCollection(name) {
    const id = `col-${Math.random().toString(36).slice(2, 8)}`;
    const col = { id, name: (name || '').trim() || 'Untitled collection', items: [], createdAt: Date.now() };
    this.set({ collections: [...state.collections, col] });
    return id;
  },
  renameCollection(id, name) {
    this.set({ collections: state.collections.map((c) => (c.id === id ? { ...c, name: (name || '').trim() || c.name } : c)) });
  },
  deleteCollection(id) {
    this.set({ collections: state.collections.filter((c) => c.id !== id) });
  },
  toggleInCollection(colId, productId) {
    let inNow = false;
    const cols = state.collections.map((c) => {
      if (c.id !== colId) return c;
      const has = c.items.includes(productId);
      inNow = !has;
      return { ...c, items: has ? c.items.filter((x) => x !== productId) : [...c.items, productId] };
    });
    this.set({ collections: cols });
    return inNow;
  },
  isSaved(productId) { return state.collections.some((c) => c.items.includes(productId)); },
  collectionsOf(productId) { return state.collections.filter((c) => c.items.includes(productId)).map((c) => c.id); },
  savedCount() { return new Set(state.collections.flatMap((c) => c.items)).size; },
  productFilters() {
    return {
      segmentId: state.segmentId, brandId: state.brandId, categoryId: state.categoryId,
      marketId: state.marketId, season: state.season, core: state.core, q: state.q,
      sort: state.sort, dir: state.dir, minBs: state.minBs, minRec: state.minRec,
      maxPrice: state.maxPrice, productStatus: state.productStatus, priceBand: state.priceBand,
      silhouette: state.silhouette, color: state.color, graphic: state.graphic, detail: state.detail,
    };
  },
  activeFilterChips() {
    const out = [];
    if (state.brandId !== 'all') out.push({ k: 'brandId', label: 'Brand', value: state.brandId, reset: 'all' });
    if (state.productStatus !== 'all') out.push({ k: 'productStatus', label: 'Status', value: state.productStatus, reset: 'all' });
    if (state.categoryId !== 'all') out.push({ k: 'categoryId', label: 'Category', value: state.categoryId, reset: 'all' });
    if (state.priceBand !== 'all') out.push({ k: 'priceBand', label: 'Price', value: state.priceBand, reset: 'all' });
    if (state.season !== 'all') out.push({ k: 'season', label: 'Season', value: state.season, reset: 'all' });
    const multi = [['silhouette', 'Silhouette'], ['color', 'Colour'], ['graphic', 'Graphic'], ['detail', 'Details']];
    multi.forEach(([k, label]) => {
      (Array.isArray(state[k]) ? state[k] : []).forEach((value) => {
        out.push({ k, label, value, multi: true });
      });
    });
    if (state.marketId !== 'global') out.push({ k: 'marketId', label: 'Region', value: state.marketId, reset: 'global' });
    if (state.core !== 'all') out.push({ k: 'core', label: 'Core', value: state.core === 'with' ? 'With core' : 'Without core', reset: 'all' });
    if (state.minBs > 0) out.push({ k: 'minBs', label: 'Bestseller ≥', value: state.minBs, reset: 0 });
    if (state.minRec > 0) out.push({ k: 'minRec', label: 'Recommended ≥', value: state.minRec, reset: 0 });
    if (state.q) out.push({ k: 'q', label: 'Search', value: state.q, reset: '' });
    return out;
  },
};

export default store;
