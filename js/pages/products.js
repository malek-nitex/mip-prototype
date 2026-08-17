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
function ddSelect(key, options, cur, defVal = 'all') {
  const active = cur !== defVal;
  return `<label class="ff ${active ? 'ff--active' : ''}">
    <select class="ff__sel" data-store="${key}">
      ${options.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    </select>
    <svg class="ff__chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 9l6 6 6-6"/></svg>
  </label>`;
}

function filterBar() {
  const s = store.get();
  const cats = CATEGORIES.filter((c) => c.segments.includes(s.segmentId));
  const brandOpts = [['all', 'All Brands'], ...DB.brands.map((b) => [b.id, b.name])];
  const deptOpts = SEGMENTS.map((x) => [x.id, x.name]);
  const seasonOpts = [['all', 'Season'], ...SEASONS.map((x) => [x, x])];
  const silOpts = [['all', 'Silhouette'], ...SILHOUETTES.map((x) => [x, x])];
  const colorOpts = [['all', 'Color'], ...COLORS.map((c) => [c.name, c.name])];
  const graphicOpts = [['all', 'Graphic'], ...PATTERNS.map((x) => [x, x])];
  const detailOpts = [['all', 'Details'], ...DETAILS.map((x) => [x, x])];
  const regionOpts = MARKETS.map((m) => [m.id, m.id === 'global' ? 'Region' : m.name]);
  const catOpts = [['all', `Category (${cats.length})`], ...cats.map((c) => [c.id, c.name])];
  const quickCats = cats.slice(0, 3);

  return `<div class="feedfilters">
    <div class="feedfilters__row">
      ${ddSelect('brandId', brandOpts, s.brandId)}
      ${ddSelect('productStatus', STATUS_OPTS, s.productStatus)}
      ${ddSelect('segmentId', deptOpts, s.segmentId, '__never__')}
      ${ddSelect('priceBand', PRICE_BANDS, s.priceBand)}
      ${ddSelect('season', seasonOpts, s.season)}
      ${ddSelect('silhouette', silOpts, s.silhouette)}
      ${ddSelect('color', colorOpts, s.color)}
      ${ddSelect('graphic', graphicOpts, s.graphic)}
      ${ddSelect('detail', detailOpts, s.detail)}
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
  const anyOn = s.silhouette !== 'all' || s.color !== 'all' || s.graphic !== 'all' || s.detail !== 'all';

  return `<div class="topattrs">
    <div class="topattrs__head">
      <span class="topattrs__title">Top attributes</span>
      <span class="topattrs__count">${trending} trending</span>
    </div>
    <div class="topattrs__row">
      <button class="attrpill attrpill--all ${anyOn ? '' : 'is-on'}" data-clear-attrs>All</button>
      ${items.map((it) => {
        const on = s[it.key] === it.value;
        const hex = it.key === 'color' ? (COLORS.find((c) => c.name === it.value)?.hex || '#ccc') : null;
        const mark = hex
          ? `<span class="attrpill__swatch" style="background:${hex}"></span>`
          : '<svg class="attrpill__icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></svg>';
        return `<button class="attrpill ${on ? 'is-on' : ''}" data-store-btn data-key="${it.key}" data-val="${esc(it.value)}">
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
    ${chips.map((c) => `<span class="chip chip--btn" data-clear-filter="${c.k}" data-reset="${c.reset}">${esc(c.label)}: ${esc(String(c.value))} <span class="chip__x">✕</span></span>`).join('')}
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
