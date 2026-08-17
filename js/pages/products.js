/* =============================================================
   pages/products.js — Product Scores listing (ranking table)
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc, sortBy } from '../core/util.js';
import { pageHead, panel, delta, productCard, demoTag, emptyState, meter, help, note } from '../components/ui.js';
import { CATEGORIES, SEGMENTS, SEASONS, MARKETS, SILHOUETTES, COLORS, PATTERNS, DETAILS } from '../data/taxonomy.js';
import { rng, randInt } from '../core/util.js';

const SORTS = [
  ['bestseller', 'Bestseller Score'],
  ['recommended', 'Recommended Score'],
  ['opportunity', 'Opportunity Score'],
  ['movement', 'Biggest movers'],
  ['price', 'Price'],
  ['name', 'Name'],
];

const PRICE_BANDS = [
  ['all', 'Price'], ['u50', 'Under £50'], ['50-100', '£50 – £100'], ['100-150', '£100 – £150'], ['150+', '£150 +'],
];
const STATUS_OPTS = [
  ['all', 'Product Status'], ['bestseller', 'Bestsellers'], ['recommended', 'Recommended'], ['new', 'New in'], ['restocked', 'Restocked'],
];
const WINDOWS = ['7d', '15d', '30d', 'Custom'];

/* a flat dropdown pill; shows the filter name until a value is picked */
function ddSelect(key, options, cur, defVal = 'all', swatch = '') {
  const active = cur !== defVal;
  return `<label class="ff ${active ? 'ff--active' : ''} ${swatch ? 'ff--swatch' : ''}">
    ${swatch ? `<span class="ff__dot" style="background:${swatch}"></span>` : ''}
    <select class="ff__sel" data-store="${key}">
      ${options.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    </select>
    <svg class="ff__chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 9l6 6 6-6"/></svg>
  </label>`;
}

/* option values available for each multi-select attribute filter */
const MULTI_VALUES = {
    silhouette: () => SILHOUETTES.slice(),
    color: () => COLORS.map((c) => c.name),
    graphic: () => PATTERNS.slice(),
    detail: () => DETAILS.slice(),
};

function multiCount(key, pool, value) {
    if (key === 'color') return pool.filter((p) => p.colors.some((c) => c.name === value)).length;
    const field = key === 'graphic' ? 'pattern' : key;
    return pool.filter((p) => p[field] === value).length;
}

/* searchable multi-select dropdown (Silhouette / Color / Graphic / Details) */
function multiSelect(key, label, pool) {
    const s = store.get();
    const sel = Array.isArray(s[key]) ? s[key] : [];
    const open = s.openFilter === key;
    const q = open ? (s.filterSearch || '').toLowerCase() : '';

    let opts = MULTI_VALUES[key]().map((value) => ({
      value,
      count: multiCount(key, pool, value),
      delta: randInt(rng(`attr|${key}|${value}`), -18, 34),
      on: sel.includes(value),
    }));
    opts = sortBy(opts, (o) => o.count);
    const shown = opts.filter((o) => !q || o.value.toLowerCase().includes(q));

    return `<div class="msel ${open ? 'is-open' : ''} ${sel.length ? 'is-active' : ''}" data-msel="${key}">
      <button type="button" class="msel__btn" data-msel-toggle="${key}">
        <span class="msel__label">${esc(label)}${sel.length ? ` (${sel.length})` : ''}</span>
        <svg class="msel__chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      ${open ? `<div class="msel__panel">
        <div class="msel__search">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>
          <input class="msel__input" type="text" placeholder="Search Here..." value="${esc(s.filterSearch || '')}" data-store="filterSearch" data-live autocomplete="off" spellcheck="false">
        </div>
        <div class="msel__list">
          ${shown.length ? shown.map((o) => {
            const hex = key === 'color' ? (COLORS.find((c) => c.name === o.value)?.hex || '#ccc') : null;
            const mark = hex
              ? `<span class="msel__swatch" style="background:${hex}"></span>`
              : '<span class="msel__swatch msel__swatch--icon"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></svg></span>';
            return `<button type="button" class="msel__opt ${o.on ? 'is-on' : ''}" data-multi-toggle="${key}|${esc(o.value)}">
              ${mark}
              <span class="msel__name">${esc(o.value)}</span>
              <span class="msel__count">${o.count}</span>
              ${delta(o.delta)}
              <svg class="msel__check" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l5 5L19 7"/></svg>
            </button>`;
          }).join('') : '<div class="msel__empty">No matches</div>'}
        </div>
        <button type="button" class="msel__clear" data-multi-clear="${key}">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 7h14M10 7V5h4v2M6 7l1 13h10l1-13"/></svg>
          Clear all
        </button>
      </div>` : ''}
    </div>`;
}

function filterBar() {
  const s = store.get();
  const cats = CATEGORIES.filter((c) => c.segments.includes(s.segmentId));
  const brandOpts = [['all', 'All Brands'], ...DB.brands.map((b) => [b.id, b.name])];
  const deptOpts = SEGMENTS.map((x) => [x.id, x.name]);
  const seasonOpts = [['all', 'Season'], ...SEASONS.map((x) => [x, x])];
  const regionOpts = MARKETS.map((m) => [m.id, m.id === 'global' ? 'Region' : m.name]);
  const catOpts = [['all', `Category (${cats.length})`], ...cats.map((c) => [c.id, c.name])];
  const quickCats = cats.slice(0, 3);
  const attrPool = DB.filterProducts({ segmentId: s.segmentId, brandId: s.brandId });

  return `<div class="feedfilters">
    <div class="feedfilters__row">
      ${ddSelect('brandId', brandOpts, s.brandId)}
      ${ddSelect('productStatus', STATUS_OPTS, s.productStatus)}
      ${ddSelect('segmentId', deptOpts, s.segmentId, '__never__')}
      ${ddSelect('priceBand', PRICE_BANDS, s.priceBand)}
      ${ddSelect('season', seasonOpts, s.season)}
      ${multiSelect('silhouette', 'Silhouette', attrPool)}
      ${multiSelect('color', 'Color', attrPool)}
      ${multiSelect('graphic', 'Graphic', attrPool)}
      ${multiSelect('detail', 'Details', attrPool)}
    </div>
    <div class="feedfilters__row feedfilters__row--2">
      ${ddSelect('categoryId', catOpts, s.categoryId)}
      <div class="seg">
        <button data-store-btn data-key="categoryId" data-val="all" class="${s.categoryId === 'all' ? 'is-on' : ''}">All (${cats.length})</button>
        ${quickCats.map((c) => `<button data-store-btn data-key="categoryId" data-val="${c.id}" class="${s.categoryId === c.id ? 'is-on' : ''}">${esc(c.name)}</button>`).join('')}
      </div>
      <span class="feedfilters__spacer"></span>
      <div class="seg seg--window">
        ${WINDOWS.map((w) => (w === 'Custom'
          ? `<button data-custom-range class="${s.window === 'Custom' ? 'is-on' : ''}">${s.window === 'Custom' && s.customFrom ? 'Custom ✎' : 'Custom'}</button>`
          : `<button data-store-btn data-key="window" data-val="${w}" class="${s.window === w ? 'is-on' : ''}">${w}</button>`)).join('')}
      </div>
      ${ddSelect('marketId', regionOpts, s.marketId, 'global')}
      <button class="btn btn--sm" data-reset-filters>Clear</button>
    </div>
  </div>`;
}

/* Top attributes trending across the current department/brand pool. */
function topAttributes(pool) {
  const dims = [
    { key: 'silhouette', get: (p) => [p.silhouette] },
    { key: 'color', get: (p) => p.colors.map((c) => c.name) },
    { key: 'graphic', get: (p) => [p.pattern] },
    { key: 'detail', get: (p) => [p.detail] },
  ];
  const map = new Map();
  dims.forEach((d) => pool.forEach((p) => d.get(p).forEach((v) => {
    const k = `${d.key}|${v}`;
    const e = map.get(k) || { key: d.key, value: v, count: 0 };
    e.count += 1; map.set(k, e);
  })));
  let items = [...map.values()];
  items.forEach((it) => { it.delta = randInt(rng(`attr|${it.key}|${it.value}`), -18, 34); });
  const trending = items.filter((it) => it.delta > 0).length;
  items = sortBy(items, (x) => x.count).slice(0, 8);
  const s = store.get();
  const isOn = (key, value) => Array.isArray(s[key]) && s[key].includes(value);
  const anyOn = ['silhouette', 'color', 'graphic', 'detail'].some((k) => Array.isArray(s[k]) && s[k].length);

  return `<div class="topattrs">
    <div class="topattrs__head">
      <span class="topattrs__title">Top attributes</span>
      <span class="topattrs__count">${trending} trending</span>
    </div>
    <div class="topattrs__row">
      <button class="attrpill attrpill--all ${anyOn ? '' : 'is-on'}" data-clear-attrs>All</button>
      ${items.map((it) => {
        const on = isOn(it.key, it.value);
        const hex = it.key === 'color' ? (COLORS.find((c) => c.name === it.value)?.hex || '#ccc') : null;
        const mark = hex
          ? `<span class="attrpill__swatch" style="background:${hex}"></span>`
          : '<svg class="attrpill__icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></svg>';
        return `<button class="attrpill ${on ? 'is-on' : ''}" data-multi-toggle="${it.key}|${esc(it.value)}">
          ${mark}
          <span class="attrpill__name">${esc(it.value)}</span>
          <span class="attrpill__div"></span>
          <span class="attrpill__count">${it.count}</span>
          ${delta(it.delta)}
        </button>`;
      }).join('')}
    </div>
  </div>`;
}

function brandRail() {
  const s = store.get();
  const counts = DB.products.filter((p) => p.segmentId === s.segmentId);
  const all = counts.length;
  return `<div class="brandrail">
    <button class="brandpill ${s.brandId === 'all' ? 'is-on' : ''}" data-store-btn data-key="brandId" data-val="all">
      <b>All</b><small>${all} products</small></button>
    ${DB.brands.map((b) => `<button class="brandpill ${s.brandId === b.id ? 'is-on' : ''}" data-store-btn data-key="brandId" data-val="${b.id}">
      <b>${esc(b.name)}</b><small>${counts.filter((p) => p.brandId === b.id).length} · adoption ${b.trendAdoption}</small></button>`).join('')}
  </div>`;
}

function activeChips() {
  const chips = store.activeFilterChips();
  if (!chips.length) return '';
  return `<div class="activefilters">
    <span class="activefilters__label">Filtered by</span>
    ${chips.map((c) => (c.multi
      ? `<span class="chip chip--btn" data-multi-toggle="${c.k}|${esc(String(c.value))}">${esc(c.label)}: ${esc(String(c.value))} <span class="chip__x">✕</span></span>`
      : `<span class="chip chip--btn" data-clear-filter="${c.k}" data-reset="${c.reset}">${esc(c.label)}: ${esc(String(c.value))} <span class="chip__x">✕</span></span>`)).join('')}
    <span class="chip chip--btn chip--ghost" data-reset-filters>Clear all</span>
  </div>`;
}

function gridView(list) {
  return `<div class="pgrid">${list.map((p, i) => productCard(p, i + 1, 'feed')).join('')}</div>`;
}

export function view() {
  const s = store.get();
  const filters = store.productFilters();
  filters.sort = s.sort === 'bestseller' && s.scoreMode === 'recommended' ? 'recommended' : s.sort;
  const list = DB.filterProducts(filters).slice(0, 76);
  const sel = s.selected.filter((id) => list.some((p) => p.id === id));

  return `
  ${pageHead({
    title: 'Product Feed',
    cls: 'pagehead--feed',
    aside: `${demoTag()}
      <button class="btn" data-save-view>Save this view</button>`,
  })}

  ${filterBar()}
  ${topAttributes(DB.filterProducts({ segmentId: s.segmentId, brandId: s.brandId }))}
  ${activeChips()}

  ${sel.length ? `<div class="bulkbar">
    <strong>${sel.length} selected</strong>
    <span class="muted small">Compare their scores side by side, or export the selection.</span>
    <span class="spacer"></span>
    <button class="btn btn--sm" data-compare>Compare scores</button>
    <button class="btn btn--sm" data-export="selection">Export</button>
    <button class="btn btn--sm btn--ghost" data-clear-selection>Clear</button>
  </div>` : ''}

  <div class="listtoolbar">
    <div class="row gap-xs">
      <span class="small muted">Showing <b class="strong">${list.length}</b> products, highest <b class="strong">${esc((SORTS.find((x) => x[0] === filters.sort) || SORTS[0])[1])}</b> first</span>
      <button class="chip chip--btn" data-toggle-dir>${s.dir === 'desc' ? 'Highest first' : 'Lowest first'}</button>
    </div>
    <div class="row gap-xs">
      <div class="searchbox searchbox--sm">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>
        <input class="input" type="search" placeholder="Search name, ID, fabric…" value="${esc(s.q)}" data-store="q" data-live>
      </div>
      <select class="select select--sm" data-store="sort">
        ${SORTS.map(([v, l]) => `<option value="${v}" ${s.sort === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
    </div>
  </div>

  ${list.length === 0
    ? emptyState('Nothing matches these filters', 'Try lowering the score thresholds, choosing All brands, or clearing your search.', '<button class="btn btn--primary" data-reset-filters>Clear all filters</button>')
    : gridView(list)}

  ${list.length ? `<div class="mt-md small muted-2">
    Rank #1 is the highest ${s.scoreMode === 'recommended' ? 'Recommended' : 'Bestseller'} Score <b>within your current filters</b> — not a global ranking.
  </div>` : ''}`;
}

export default { view };
