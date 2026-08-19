/* =============================================================
   pages/products.js — Product Scores listing (ranking table)
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc, sortBy } from '../core/util.js';
import { pageHead, panel, delta, productCard, demoTag, emptyState, meter, help, note } from '../components/ui.js';
import { CATEGORIES, SEGMENTS, SEASONS, MARKETS, SILHOUETTES, MATERIALS, COLORS, PATTERNS, DETAILS } from '../data/taxonomy.js';
import { rng, randInt } from '../core/util.js';

const SORTS = [
  ['recommended', 'Recommended Score'],
  ['bestseller', 'Bestseller Score'],
  ['opportunity', 'Opportunity Score'],
  ['movement', 'Biggest movers'],
  ['price', 'Price'],
  ['name', 'Name'],
];

const STATUS_OPTS = [
  ['all', 'Product Status'], ['recommended', 'Recommended'], ['bestseller', 'Bestsellers'], ['new', 'New in'], ['restocked', 'Restocked'],
];
const WINDOWS = ['7d', '15d', '30d', 'Custom'];
const PRODUCTS_PER_PAGE = 60;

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
    brandIds: () => DB.brands.map((b) => b.id),
    silhouette: () => SILHOUETTES.slice(),
    material: () => MATERIALS.slice(),
    patternType: () => PATTERNS.slice(),
    color: () => COLORS.map((c) => c.name),
    graphic: () => PATTERNS.slice(),
    detail: () => DETAILS.slice(),
};

function multiCount(key, pool, value) {
    if (key === 'brandIds') return pool.filter((p) => p.brandId === value).length;
    if (key === 'category') return pool.filter((p) => p.category === value).length;
    if (key === 'color') return pool.filter((p) => p.colors.some((c) => c.name === value)).length;
    const field = key === 'graphic' || key === 'patternType' ? 'pattern' : key;
    return pool.filter((p) => p[field] === value).length;
}

function multiLabel(key, value) {
    return key === 'brandIds' ? (DB.brand(value)?.name || value) : value;
}

/* searchable multi-select dropdown */
function multiSelect(key, label, pool, values = MULTI_VALUES[key]()) {
    const s = store.get();
    const sel = Array.isArray(s[key]) ? s[key] : [];
    const open = s.openFilter === key;
    const q = open ? (s.filterSearch || '').toLowerCase() : '';

    let opts = values.map((value) => ({
      value,
      label: multiLabel(key, value),
      count: multiCount(key, pool, value),
      delta: randInt(rng(`attr|${key}|${value}`), -18, 34),
      on: sel.includes(value),
    }));
    opts = sortBy(opts, (o) => o.count);
    const shown = opts.filter((o) => !q || o.label.toLowerCase().includes(q));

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
              <span class="msel__name">${esc(o.label)}</span>
              ${key === 'brandIds' ? '' : `<span class="msel__count">${o.count}</span>${delta(o.delta)}`}
              <svg class="msel__check" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l5 5L19 7"/></svg>
            </button>`;
          }).join('') : '<div class="msel__empty">No matches</div>'}
        </div>
        <div class="msel__actions">
          ${key === 'category' ? '<button type="button" class="msel__clear" data-category-select-all>Select all</button>' : ''}
          <button type="button" class="msel__clear" data-multi-clear="${key}">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 7h14M10 7V5h4v2M6 7l1 13h10l1-13"/></svg>
            Clear all
          </button>
        </div>
      </div>` : ''}
    </div>`;
}

function priceRangeFilter() {
  const s = store.get();
  const open = s.openFilter === 'price';
  const active = s.minPrice || s.maxPrice;
  return `<div class="pricefilter ${open ? 'is-open' : ''} ${active ? 'is-active' : ''}">
    <button type="button" class="pricefilter__btn" data-price-toggle aria-expanded="${open}">
      <span>Price</span>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 15l6-6 6 6"/></svg>
    </button>
    ${open ? `<div class="pricefilter__panel">
      <div class="pricefilter__title">Price Range</div>
      <div class="pricefilter__fields">
        <label><span>Min</span><div><b>£</b><input id="priceMin" type="number" min="0" step="1" value="${s.minPrice || ''}" inputmode="decimal" aria-label="Minimum price"></div></label>
        <label><span>Max</span><div><b>£</b><input id="priceMax" type="number" min="0" step="1" value="${s.maxPrice || ''}" inputmode="decimal" aria-label="Maximum price"></div></label>
      </div>
      <div class="pricefilter__actions">
        <button type="button" data-price-reset>Reset</button>
        <button type="button" data-price-apply>Apply</button>
      </div>
    </div>` : ''}
  </div>`;
}

function filterBar() {
  const s = store.get();
  const cats = CATEGORIES.filter((c) => c.segments.includes(s.segmentId));
  const deptOpts = SEGMENTS.map((x) => [x.id, x.name]);
  const seasonOpts = [['all', 'Season'], ...SEASONS.map((x) => [x, x])];
  const regionOpts = MARKETS.map((m) => [m.id, m.id === 'global' ? 'Region' : m.name]);
  const selectedCats = s.category.filter((name) => cats.some((c) => c.name === name));
  const brandPool = DB.filterProducts({ segmentId: s.segmentId });
  const attrPool = DB.filterProducts({ segmentId: s.segmentId, brandIds: s.brandIds });

  return `<div class="feedfilters">
    <div class="feedfilters__row">
      ${multiSelect('brandIds', 'Brands', brandPool)}
      ${ddSelect('productStatus', STATUS_OPTS, s.productStatus)}
      ${ddSelect('segmentId', deptOpts, s.segmentId, '__never__')}
      ${priceRangeFilter()}
      ${ddSelect('season', seasonOpts, s.season)}
      ${multiSelect('silhouette', 'Silhouette', attrPool)}
      ${multiSelect('material', 'Material', attrPool)}
      ${multiSelect('patternType', 'Pattern Type', attrPool)}
      ${multiSelect('color', 'Color', attrPool)}
      ${multiSelect('graphic', 'Graphic', attrPool)}
      ${multiSelect('detail', 'Details', attrPool)}
    </div>
    <div class="feedfilters__row feedfilters__row--2">
      ${multiSelect('category', 'Category', attrPool, cats.map((c) => c.name))}
      <div class="seg">
        <button data-category-view="all" class="${s.categoryView === 'all' ? 'is-on' : ''}">All (${selectedCats.length || cats.length})</button>
        ${selectedCats.map((name) => `<button data-category-view="${esc(name)}" class="${s.categoryView === name ? 'is-on' : ''}">${esc(name)}</button>`).join('')}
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

/* Top attributes trending across the current department and selected-brand pool. */
function topAttributes(pool) {
  const dims = [
    { key: 'silhouette', get: (p) => [p.silhouette] },
    { key: 'material', get: (p) => [p.material] },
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
  const anyOn = ['silhouette', 'material', 'color', 'graphic', 'detail'].some((k) => Array.isArray(s[k]) && s[k].length);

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
    <button class="brandpill ${s.brandIds.length === 0 ? 'is-on' : ''}" data-multi-clear="brandIds">
      <b>All</b><small>${all} products</small></button>
    ${DB.brands.map((b) => `<button class="brandpill ${s.brandIds.includes(b.id) ? 'is-on' : ''}" data-multi-toggle="brandIds|${b.id}">
      <b>${esc(b.name)}</b><small>${counts.filter((p) => p.brandId === b.id).length} · adoption ${b.trendAdoption}</small></button>`).join('')}
  </div>`;
}

function activeChips() {
  const chips = store.activeFilterChips();
  if (!chips.length) return '';
  return `<div class="activefilters">
    <span class="activefilters__label">Filtered by</span>
    ${chips.map((c) => {
      const value = c.k === 'brandIds' ? (DB.brand(c.value)?.name || c.value) : c.value;
      return c.multi
        ? `<span class="chip chip--btn" data-multi-toggle="${c.k}|${esc(String(c.value))}">${esc(c.label)}: ${esc(String(value))} <span class="chip__x">✕</span></span>`
        : `<span class="chip chip--btn" data-clear-filter="${c.k}" data-reset="${c.reset}">${esc(c.label)}: ${esc(String(value))} <span class="chip__x">✕</span></span>`;
    }).join('')}
    <span class="chip chip--btn chip--ghost" data-reset-filters>Clear all</span>
  </div>`;
}

function gridView(list, firstRank, alternate = false) {
  return `<div class="pgrid">${list.map((p, i) => productCard(p, firstRank + i, 'feed', { scores: true, alt: alternate, rankTile: true })).join('')}</div>`;
}

function feedPager(page, pages) {
  if (pages <= 1) return '';
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  return `<nav class="product-pager" aria-label="Product feed pages">
    <button class="btn btn--sm" type="button" data-feed-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>Previous</button>
    ${Array.from({ length: end - start + 1 }, (_, i) => start + i).map((n) =>
      `<button class="btn btn--sm ${n === page ? 'btn--primary' : ''}" type="button" data-feed-page="${n}" aria-current="${n === page ? 'page' : 'false'}">${n}</button>`).join('')}
    <button class="btn btn--sm" type="button" data-feed-page="${page + 1}" ${page === pages ? 'disabled' : ''}>Next</button>
  </nav>`;
}

/* Filters region — filter bar, top attributes and active chips. Kept
   separate so filter interactions can re-render just this block instead of
   the whole page (which would rebuild the product grid and its images). */
function filtersRegion() {
  const s = store.get();
  return `${filterBar()}
  ${topAttributes(DB.filterProducts({ segmentId: s.segmentId, brandIds: s.brandIds }))}
  ${activeChips()}`;
}

/* Results region — bulk bar, list toolbar and the product grid. */
function resultsRegion() {
  const s = store.get();
  const filters = store.productFilters();
  filters.sort = s.sort === 'bestseller' && s.scoreMode === 'recommended' ? 'recommended' : s.sort;
  const list = DB.filterProducts(filters);
  const pages = Math.max(1, Math.ceil(list.length / PRODUCTS_PER_PAGE));
  const page = Math.min(Math.max(1, Number(s.feedPage) || 1), pages);
  const first = (page - 1) * PRODUCTS_PER_PAGE;
  const shown = list.slice(first, first + PRODUCTS_PER_PAGE);
  const sel = s.selected.filter((id) => list.some((p) => p.id === id));

  return `${sel.length ? `<div class="bulkbar">
    <strong>${sel.length} selected</strong>
    <span class="muted small">Compare their scores side by side, or export the selection.</span>
    <span class="spacer"></span>
    <button class="btn btn--sm" data-compare>Compare scores</button>
    <button class="btn btn--sm" data-export="selection">Export</button>
    <button class="btn btn--sm btn--ghost" data-clear-selection>Clear</button>
  </div>` : ''}

  <div class="listtoolbar">
    <div class="row gap-xs">
      <span class="small muted">Showing <b class="strong">${list.length ? `${first + 1}–${first + shown.length}` : 0}</b> of <b class="strong">${list.length}</b> products, highest <b class="strong">${esc((SORTS.find((x) => x[0] === filters.sort) || SORTS[0])[1])}</b> first</span>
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
    : gridView(shown, first + 1, s.feedDesign === 'alternate')}

  ${list.length ? feedPager(page, pages) : ''}

  ${list.length ? `<div class="mt-md small muted-2">
    Rank #1 is the highest ${s.scoreMode === 'recommended' ? 'Recommended' : 'Bestseller'} Score <b>within your current filters</b> — not a global ranking.
  </div>` : ''}`;
}

export function view() {
  const alternate = store.get('feedDesign') === 'alternate';
  return `
  ${pageHead({
    title: 'Product Feed',
    cls: 'pagehead--feed',
    aside: `${demoTag()}
      <button class="btn" data-feed-design>${alternate ? 'Classic layout' : 'New layout'}</button>
      <button class="btn" data-save-view>Save this view</button>`,
  })}

  ${alternate ? `<div class="feed-alt">
    <aside class="feed-alt__filters">
      <div class="feed-alt__filter-title">Filters</div>
      <div id="feedFilters">${filtersRegion()}</div>
    </aside>
    <section class="feed-alt__results" id="feedResults">${resultsRegion()}</section>
  </div>` : `<div id="feedFilters">${filtersRegion()}</div>
  <div id="feedResults">${resultsRegion()}</div>`}`;
}

/* In-place update of the product feed without replacing the whole #view.
   scope: 'filters' (dropdowns/search), 'results', or 'all' (a selection that
   changes the result set). Returns false when not on the feed page so callers
   can fall back to a full render(). */
export function renderFeed(scope = 'all') {
  const top = document.getElementById('feedFilters');
  if (!top) return false;
  if (scope === 'all' && store.get('feedPage') !== 1) store.set({ feedPage: 1 }, { silent: true });
  if (scope === 'all' || scope === 'filters') top.innerHTML = filtersRegion();
  if (scope === 'all' || scope === 'results') {
    const res = document.getElementById('feedResults');
    if (res) res.innerHTML = resultsRegion();
  }
  return true;
}

export default { view };
