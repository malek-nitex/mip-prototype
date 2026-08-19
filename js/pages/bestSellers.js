/* =============================================================
   pages/bestSellers.js — Best Sellers
   Products per brand, filtered by brand, market segment, score type
   and Recommended / Bestseller score thresholds.
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc, sortBy, initials } from '../core/util.js';
import { productCard, pageHead, demoTag, emptyState, help } from '../components/ui.js';
import { SEGMENTS } from '../data/taxonomy.js';

const RANK_BY = [
  ['recommended', 'Recommended Score'],
  ['bestseller', 'Bestseller Score'],
];
const RESULT_LIMITS = [[5, 'Top 5'], [10, 'Top 10'], [20, 'Top 20'], [30, 'Top 30'], [40, 'Top 40'], [50, 'Top 50']];
const PRODUCTS_PER_PAGE = 12;

/* a flat labelled dropdown reused for the brand / segment / score filters */
function ddField(label, key, options, cur) {
  return `<div class="field field--auto">
    <label>${label}</label>
    <select class="select select--sm" data-bs-filter="${key}">
      ${options.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    </select>
  </div>`;
}

/* a 0–100 score threshold input */
function thresholdField(label, key, cur) {
  return `<div class="field field--auto bs-thresh">
    <label>${label}</label>
    <input class="input input--sm" type="number" min="0" max="100" step="1" inputmode="numeric"
      placeholder="0" value="${cur > 0 ? cur : ''}" data-bs-num="${key}">
  </div>`;
}

function filterBar() {
  const s = store.get();
  const segOpts = [['all', 'All Segments'], ...SEGMENTS.map((x) => [x.id, x.name])];
  return `<div class="bs-bar">
    ${brandField(s)}
    ${ddField('Market segment', 'bsSegment', segOpts, s.bsSegment)}
    <div class="field field--auto">
      <label>Score type ${help('whyTwoScores')}</label>
      <select class="select select--sm" data-bs-filter="bsScore">
        ${RANK_BY.map(([k, l]) => `<option value="${k}" ${s.bsScore === k ? 'selected' : ''}>${l.replace(' Score', '')}</option>`).join('')}
      </select>
    </div>
    ${ddField('Show', 'bsLimit', RESULT_LIMITS, s.bsLimit)}
    ${thresholdField('Recommended score ≥', 'bsMinRec', s.bsMinRec)}
    ${thresholdField('Bestseller score ≥', 'bsMinBs', s.bsMinBs)}
    <div class="field field--auto bs-actions">
      <button class="bs-action" type="button" data-bs-search>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>
        <span>Search</span>
      </button>
      <button class="bs-action" type="button" data-bs-clear>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>
        <span>Clear</span>
      </button>
    </div>
  </div>`;
}

/* multi-select brand dropdown (checkbox style, reuses the .msel component) */
function brandField(s) {
  const sel = Array.isArray(s.bsBrand) ? s.bsBrand : [];
  const open = s.openFilter === 'bsBrand';
  const label = sel.length === 0 ? 'All Brands'
    : sel.length === 1 ? (DB.brand(sel[0])?.name || '1 selected')
      : `${sel.length} brands`;
  return `<div class="field field--auto">
    <label>Brand</label>
    <div class="msel ${open ? 'is-open' : ''} ${sel.length ? 'is-active' : ''}" data-bs-brand>
      <button type="button" class="msel__btn" data-bs-brandtoggle>
        <span class="msel__label">${esc(label)}</span>
        <svg class="msel__chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      ${open ? `<div class="msel__panel">
        <div class="msel__list">
          <button type="button" class="msel__opt ${sel.length === 0 ? 'is-on' : ''}" data-bs-brandopt="all">
            <span class="msel__name">All Brands</span>
            <svg class="msel__check" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l5 5L19 7"/></svg>
          </button>
          ${DB.brands.map((b) => `<button type="button" class="msel__opt ${sel.includes(b.id) ? 'is-on' : ''}" data-bs-brandopt="${b.id}">
            <span class="msel__name">${esc(b.name)}</span>
            <svg class="msel__check" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l5 5L19 7"/></svg>
          </button>`).join('')}
        </div>
      </div>` : ''}
    </div>
  </div>`;
}

/* build the per-brand product sections for the current filters */
function sectionsHtml() {
  const s = store.get();
  const by = RANK_BY.some(([k]) => k === s.bsScore) ? s.bsScore : 'bestseller';
  const minBs = Number(s.bsMinBs) || 0;
  const minRec = Number(s.bsMinRec) || 0;
  const limit = RESULT_LIMITS.some(([value]) => value === Number(s.bsLimit)) ? Number(s.bsLimit) : 20;

  const selBrands = Array.isArray(s.bsBrand) ? s.bsBrand : [];
  const ranked = sortBy(DB.products.filter((p) => p.brandId
    && (selBrands.length === 0 || selBrands.includes(p.brandId))
    && (s.bsSegment === 'all' || p.segmentId === s.bsSegment)
    && p.bestseller >= minBs
    && p.recommended >= minRec), (p) => p[by]).slice(0, limit);
  const pages = Math.max(1, Math.ceil(ranked.length / PRODUCTS_PER_PAGE));
  const page = Math.min(Math.max(1, Number(s.bsPage) || 1), pages);
  const shown = ranked.slice((page - 1) * PRODUCTS_PER_PAGE, page * PRODUCTS_PER_PAGE);
  const rankByProduct = new Map(ranked.map((p, index) => [p.id, index + 1]));
  const brands = DB.brands
    .filter((b) => shown.some((p) => p.brandId === b.id))
    .sort((a, b) => Math.min(...shown.filter((p) => p.brandId === a.id).map((p) => rankByProduct.get(p.id)))
      - Math.min(...shown.filter((p) => p.brandId === b.id).map((p) => rankByProduct.get(p.id))));

  const sections = brands.map((b) => {
    const items = shown.filter((p) => p.brandId === b.id);
    if (!items.length) return '';

    const meta = [b.kind, b.country, `${items.length} product${items.length === 1 ? '' : 's'} shown`].join(' · ');
    return `<section class="sec bs-section" id="bs-${b.id}">
      <div class="bs-head">
        <div class="row" style="gap:12px">
          <span class="brandlogo">${initials(b.name)}</span>
          <div>
            <h2 style="margin:0">${esc(b.name)}</h2>
            <div class="xsmall muted-2">${esc(meta)}</div>
          </div>
        </div>
        <div class="row gap-xs">
          <button class="btn bs-viewall" type="button">View all</button>
        </div>
      </div>
      <div class="pgrid">${items.map((p) => productCard(p, rankByProduct.get(p.id), '', { scores: true, rankTile: true })).join('')}</div>
    </section>`;
  }).filter(Boolean).join('');

  if (!sections) {
    return emptyState('No products match these filters',
      'Try lowering the score thresholds, choosing another segment, or selecting All Brands.',
      '<button class="btn btn--primary" type="button" data-bs-clear>Clear filters</button>');
  }
  if (pages <= 1) return sections;

  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  return `${sections}<nav class="product-pager" aria-label="Best Sellers pages">
    <button class="btn btn--sm" type="button" data-bs-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>Previous</button>
    ${Array.from({ length: end - start + 1 }, (_, i) => start + i).map((n) =>
      `<button class="btn btn--sm ${n === page ? 'btn--primary' : ''}" type="button" data-bs-page="${n}" aria-current="${n === page ? 'page' : 'false'}">${n}</button>`).join('')}
    <button class="btn btn--sm" type="button" data-bs-page="${page + 1}" ${page === pages ? 'disabled' : ''}>Next</button>
  </nav>`;
}

export function view() {
  return `
  ${pageHead({
    title: 'Best Sellers',
    cls: 'pagehead--feed',
    aside: `${demoTag()}`,
  })}

  <div id="bsFilters">${filterBar()}</div>
  <div id="bsSections">${sectionsHtml()}</div>
  `;
}

/* In-place update of the Best Sellers page without replacing the whole #view,
   so interactions don't flash the page. Scopes:
   - 'bar'      → rebuild only the filter controls (brand dropdown open/select).
                  Used while the user is choosing filters; results stay put.
   - 'sections' → rebuild only the results grid. This is where filters are
                  actually applied (triggered by the Search button).
   - 'all'      → rebuild both (used by Clear).
   Returns false when not on the page so callers can fall back to render(). */
export function renderBestSellers(scope = 'sections') {
  const sec = document.getElementById('bsSections');
  const bar = document.getElementById('bsFilters');
  if (!sec && !bar) return false;
  if ((scope === 'all' || scope === 'bar') && bar) bar.innerHTML = filterBar();
  if ((scope === 'all' || scope === 'sections') && sec) sec.innerHTML = sectionsHtml();
  return true;
}

export default { view };
