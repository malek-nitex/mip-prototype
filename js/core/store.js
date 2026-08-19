/* =============================================================
   core/store.js — app state + persistence
   ============================================================= */
const KEY = 'mip.state.v1';

const DEFAULTS = {
  marketId: 'global',
  segmentId: 'menswear',
  brandIds: [],                    // [] = all brands, else array of brandIds
  category: [],
  categoryView: 'all',
  productStatus: 'all',         // all | bestseller | recommended | new | restocked
  minPrice: 0,
  silhouette: [],
  material: [],
  patternType: [],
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
  feedPage: 1,
  feedDesign: 'classic',
  minBs: 0,
  minRec: 0,
  maxPrice: 0,
  /* Best Sellers page filters (kept separate from the product feed filters) */
  bsBrand: [],                  // [] = all brands, else array of brandIds
  bsSegment: 'all',             // all | menswear | womenswear | kidswear
  bsScore: 'bestseller',        // bestseller | recommended
  bsLimit: 20,                  // global top 20 | 50
  bsPage: 1,
  bsMinBs: 0,                   // show products at/above this Bestseller Score
  bsMinRec: 0,                  // show products at/above this Recommended Score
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
  let saved;
  try {
    const raw = localStorage.getItem(KEY);
    saved = raw ? JSON.parse(raw) : null;
    s = saved ? { ...DEFAULTS, ...saved } : { ...DEFAULTS };
  } catch { s = { ...DEFAULTS }; }
  if (!Array.isArray(s.collections)) s.collections = [];
  // migrate legacy single-value attribute filters into multi-select arrays
  ['category', 'silhouette', 'material', 'patternType', 'color', 'graphic', 'detail'].forEach((k) => {
    if (!Array.isArray(s[k])) s[k] = (!s[k] || s[k] === 'all') ? [] : [s[k]];
  });
  // Brand filters are multi-select. Migrate the Product Feed's legacy single value.
  if (!saved || !Array.isArray(saved.brandIds)) s.brandIds = (!s.brandId || s.brandId === 'all') ? [] : [s.brandId];
  delete s.brandId;
  // Best Sellers brand filter is now multi-select
  if (!Array.isArray(s.bsBrand)) s.bsBrand = (!s.bsBrand || s.bsBrand === 'all') ? [] : [s.bsBrand];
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
  /* multi-select attribute filters (silhouette / material / pattern type / color / graphic / detail) */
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
      segmentId: state.segmentId, brandIds: state.brandIds, category: state.category, categoryView: state.categoryView,
      marketId: state.marketId, season: state.season, core: state.core, q: state.q,
      sort: state.sort, dir: state.dir, minBs: state.minBs, minRec: state.minRec,
      minPrice: state.minPrice, maxPrice: state.maxPrice, productStatus: state.productStatus,
      silhouette: state.silhouette, material: state.material, patternType: state.patternType, color: state.color, graphic: state.graphic, detail: state.detail,
    };
  },
  activeFilterChips() {
    const out = [];
    (Array.isArray(state.brandIds) ? state.brandIds : []).forEach((brandId) => {
      out.push({ k: 'brandIds', label: 'Brand', value: brandId, multi: true });
    });
    if (state.productStatus !== 'all') out.push({ k: 'productStatus', label: 'Status', value: state.productStatus, reset: 'all' });
    if (state.minPrice || state.maxPrice) {
      const range = `${state.minPrice ? `£${state.minPrice}` : 'Any'} – ${state.maxPrice ? `£${state.maxPrice}` : 'Any'}`;
      out.push({ k: 'priceRange', label: 'Price', value: range, reset: '' });
    }
    if (state.season !== 'all') out.push({ k: 'season', label: 'Season', value: state.season, reset: 'all' });
    const multi = [['category', 'Category'], ['silhouette', 'Silhouette'], ['material', 'Material'], ['patternType', 'Pattern Type'], ['color', 'Colour'], ['graphic', 'Graphic'], ['detail', 'Details']];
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
