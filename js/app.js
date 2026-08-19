/* =============================================================
   app.js — shell bootstrap: nav, routes, interactions
   ============================================================= */
import DB from './data/db.js';
import store from './core/store.js';
import { route, start, render, navigate, getMatch, setNotFound } from './core/router.js';
import { onAfterRender } from './core/router.js';
import { $, $$, on, esc, debounce, round, fmtDate, TODAY, iso, addDays } from './core/util.js';
import { openDrawer, openModal, closeOverlays, toast, drawerHead, emptyState, scoreBox } from './components/ui.js';
import { openValidation, validationSteps } from './components/validation.js';
import { openCalendarPopover, close as closeCalendar } from './components/calendar.js';
import { openCollectionPicker, close as closeColPicker } from './components/collectionPicker.js';
import { GLOSSARY } from './components/glossary.js';

import overview from './pages/overview.js';
import products, { renderFeed } from './pages/products.js';
import productDetail from './pages/productDetail.js';
import trends from './pages/trends.js';
import forecast from './pages/forecast.js';
import brandCompare from './pages/brandCompare.js';
import bestSellers, { renderBestSellers } from './pages/bestSellers.js';
import collections from './pages/collections.js';
import workspace from './pages/workspace.js';
import markets from './pages/markets.js';
import opportunities from './pages/opportunities.js';
import misc from './pages/misc.js';

/* ---------------------------------------------------------------
   Icons
   --------------------------------------------------------------- */
const I = {
  overview: '<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 8h6V4h-6z"/>',
  markets: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.6 2.5 12.4 0 16-2.5-3.6-2.5-13.4 0-16z"/>',
  trends: '<path d="M4 17l5.5-5.5 3.5 3.5L20 7"/><path d="M15 7h5v5"/>',
  forecast: '<path d="M4 16c3-6 5 4 8-2s5 2 8-4"/><path d="M4 20h16"/>',
  products: '<path d="M6 7l6-3 6 3v10l-6 3-6-3z"/><path d="M6 7l6 3 6-3M12 10v10"/>',
  scores: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  brands: '<path d="M7 4v12a3 3 0 003 3h3"/><path d="M4.5 6.5L7 4l2.5 2.5"/><path d="M17 20V8a3 3 0 00-3-3h-3"/><path d="M19.5 17.5L17 20l-2.5-2.5"/>',
  bestsellers: '<path d="M7 4h10v4a5 5 0 01-10 0z"/><path d="M7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M9 20h6M12 13v7"/>',
  heart: '<path d="M12 20.3l-1.4-1.3C5.4 14.3 2 11.2 2 7.5 2 5 4 3 6.5 3 8 3 9.4 3.7 12 6c2.6-2.3 4-3 5.5-3C20 3 22 5 22 7.5c0 3.7-3.4 6.8-8.6 11.5z"/>',
  opportunities: '<path d="M12 3l2.4 5.6 6.1.5-4.6 4 1.4 6-5.3-3.2L6.7 19l1.4-6-4.6-4 6.1-.5z"/>',
  validation: '<path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  reports: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  alerts: '<path d="M18 16v-5a6 6 0 10-12 0v5l-1.5 2.5h15z"/><path d="M10 20a2 2 0 004 0"/>',
  insights: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  workspace: '<path d="M3 7h6l2 2h10v10H3z"/>',
  admin: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 11-4 0v-.2A1.6 1.6 0 006 19.4l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.6 1.6 0 003 14.6H3a2 2 0 110-4h.2A1.6 1.6 0 004.6 6l-.1-.1a2 2 0 112.8-2.8l.1.1A1.6 1.6 0 009.4 3V3a2 2 0 114 0v.2a1.6 1.6 0 002.7 1.1l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 001.1 2.7H21a2 2 0 110 4h-.2a1.6 1.6 0 00-1.4 1.2z"/>',
};

const NAV = [
  {
    group: '',
    hint: '',
    items: [
      { href: '#/products', label: 'Product Feed', icon: 'products', count: () => DB.products.length },
      { href: '#/best-sellers', label: 'Best Sellers', icon: 'bestsellers' },
      { href: '#/brand-compare', label: 'Brand Comparison', icon: 'brands' },
      { href: '#/collections', label: 'My Collections', icon: 'bookmark', count: () => (store.get('collections') || []).length || undefined },
      { href: '#/workspace', label: 'My Workspace', icon: 'workspace' },
    ],
  },
];

function buildNav() {
  $('#nav').innerHTML = NAV.map((g) => `
    <div class="nav__group">
      ${g.group ? `<div class="nav__group-title">${g.group}</div>` : ''}
      ${g.hint ? `<div class="nav__hint">${esc(g.hint)}</div>` : ''}
      ${g.items.map((i) => {
        const c = typeof i.count === 'function' ? i.count() : i.count;
        return `<a class="nav__item" href="${i.href}" data-nav="${i.href}" title="${esc(i.label)}">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${I[i.icon]}</svg>
          <span class="nav__label">${esc(i.label)}</span>
          ${c ? `<span class="nav__count">${c}</span>` : ''}
        </a>`;
      }).join('')}
    </div>`).join('');
}

function buildMarketSwitch() {
  const el = $('#marketSwitch');
  if (!el) return;
  const cur = store.get('marketId');
  el.innerHTML = ['global', 'uk', 'de', 'us', 'jp'].map((id) => {
    const m = DB.market(id);
    return `<button data-store-btn data-key="marketId" data-val="${id}" class="${cur === id ? 'is-on' : ''}" title="${esc(m.name)}">${id === 'global' ? 'Global' : m.code}</button>`;
  }).join('');
}

/* ---------------------------------------------------------------
   Routes
   --------------------------------------------------------------- */
route('/overview', () => overview.view(), { title: 'Overview' });
route('/markets', () => markets.view(), { title: 'Markets' });
route('/markets/:id', (p) => markets.detail(p), { title: 'Market', parent: ['Markets', '#/markets'] });
route('/trends', (p, q) => trends.view(p, q), { title: 'Trends' });
route('/trends/:id', (p) => trends.detail(p), { title: 'Trend', parent: ['Trends', '#/trends'] });
route('/forecast', (p, q) => forecast.view(p, q), { title: 'Forecast' });
route('/products', () => products.view(), { title: 'Product Feed' });
route('/products/:id', (p, q) => productDetail.view(p, q), { title: 'Product', parent: ['Product Feed', '#/products'] });
route('/best-sellers', (p, q) => bestSellers.view(p, q), { title: 'Best Sellers' });
route('/workspace', () => workspace.view(), { title: 'My Workspace' });
route('/collections', () => collections.view(), { title: 'My Collections' });
route('/collections/:id', (p) => collections.detail(p), { title: 'Collection', parent: ['My Collections', '#/collections'] });
route('/brand-compare', (p, q) => brandCompare.view(p, q), { title: 'Brand Comparison' });
route('/opportunities', (p, q) => opportunities.view(p, q), { title: 'Opportunities' });
route('/opportunities/:id', (p) => opportunities.detail(p), { title: 'Opportunity', parent: ['Opportunities', '#/opportunities'] });
route('/validation', () => misc.validation.view(), { title: 'Evidence' });
route('/reports', () => misc.reports.view(), { title: 'Reports' });
route('/alerts', () => misc.alerts.view(), { title: 'Alerts' });
route('/insights', () => misc.insights.view(), { title: 'AI Insights' });
route('/admin', () => misc.admin.view(), { title: 'Admin' });
setNotFound(() => emptyState('Page not found', 'That route does not exist in this prototype.', '<a class="btn" href="#/products">Back to Product Feed</a>'));

function applyActiveNav() {
  const m = getMatch();
  const path = m ? `#${m.path}` : '';
  $$('#nav .nav__item').forEach((a) => {
    const href = a.dataset.nav;
    a.classList.toggle('is-active', href === path || (m && path.startsWith(href)));
  });
}

/* ---------------------------------------------------------------
   Chrome updates after each render
   --------------------------------------------------------------- */
function crumbTitle(m) {
  if (!m) return 'Not found';
  const meta = m.route.meta || {};
  if (m.params.id) {
    if (m.path.startsWith('/products/')) return DB.product(m.params.id)?.name || meta.title;
    if (m.path.startsWith('/trends/')) return DB.trend(m.params.id)?.name || meta.title;
    if (m.path.startsWith('/markets/')) return DB.market(m.params.id)?.name || meta.title;
    if (m.path.startsWith('/opportunities/')) return DB.opportunity(m.params.id)?.title || meta.title;
    if (m.path.startsWith('/collections/')) return store.collection(m.params.id)?.name || meta.title;
  }
  return meta.title || 'MIP';
}

onAfterRender((m) => {
  closeCalendar();
  closeColPicker();
  applyActiveNav();
  const meta = (m && m.route.meta) || {};
  const parent = meta.parent;
  const crumbsEl = $('#crumbs');
  if (crumbsEl) crumbsEl.innerHTML = `<a href="#/products">MIP</a><span class="sep">/</span>` +
    (parent ? `<a href="${parent[1]}">${esc(parent[0])}</a><span class="sep">/</span>` : '') +
    `<b>${esc(crumbTitle(m))}</b>`;
  document.title = `${crumbTitle(m)} · MIP`;
  buildMarketSwitch();
});

/* ---------------------------------------------------------------
   Global interactions
   --------------------------------------------------------------- */
function rerender() { buildNav(); render(); }

document.addEventListener('click', (e) => {
  /* --- close an open multi-select dropdown when clicking outside any .msel --- */
  if (store.get('openFilter') && !e.target.closest('.msel, .pricefilter')) {
    store.set({ openFilter: null, filterSearch: '' }, { silent: true });
    if (!renderFeed('filters') && !renderBestSellers('bar')) render();
    return;
  }

  /* --- Best Sellers: open / close the brand multi-select --- */
  const bsBrandToggle = e.target.closest('[data-bs-brandtoggle]');
  if (bsBrandToggle) {
    const cur = store.get('openFilter');
    store.set({ openFilter: cur === 'bsBrand' ? null : 'bsBrand' });
    if (!renderBestSellers('bar')) render();
    return;
  }
  /* --- Best Sellers: toggle a brand (or "All Brands") --- */
  const bsBrandOpt = e.target.closest('[data-bs-brandopt]');
  if (bsBrandOpt) {
    const id = bsBrandOpt.dataset.bsBrandopt;
    if (id === 'all') {
      store.set({ bsBrand: [] });
    } else {
      const cur = store.get('bsBrand');
      const arr = Array.isArray(cur) ? cur : [];
      store.set({ bsBrand: arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id] });
    }
    if (!renderBestSellers('bar')) render();
    return;
  }

  /* --- multi-select dropdown: open / close --- */
  const mselToggle = e.target.closest('[data-msel-toggle]');
  if (mselToggle) {
    const key = mselToggle.dataset.mselToggle;
    const cur = store.get('openFilter');
    store.set({ openFilter: cur === key ? null : key, filterSearch: '' });
    if (!renderFeed('filters')) render();
    return;
  }
  const priceToggle = e.target.closest('[data-price-toggle]');
  if (priceToggle) {
    store.set({ openFilter: store.get('openFilter') === 'price' ? null : 'price', filterSearch: '' });
    if (!renderFeed('filters')) render();
    return;
  }
  if (e.target.closest('[data-price-reset]')) {
    store.set({ minPrice: 0, maxPrice: 0, openFilter: null });
    if (!renderFeed('all')) render();
    return;
  }
  if (e.target.closest('[data-price-apply]')) {
    const min = Number($('#priceMin')?.value || 0);
    const max = Number($('#priceMax')?.value || 0);
    if (min < 0 || max < 0 || (min && max && min > max)) {
      toast('Invalid price range', 'Enter a minimum that is not greater than the maximum.', 'warn');
      return;
    }
    store.set({ minPrice: min, maxPrice: max, openFilter: null });
    if (!renderFeed('all')) render();
    return;
  }
  /* --- multi-select: toggle one value --- */
  const multiTog = e.target.closest('[data-multi-toggle]');
  if (multiTog) {
    const idx = multiTog.dataset.multiToggle.indexOf('|');
    const key = multiTog.dataset.multiToggle.slice(0, idx);
    const value = multiTog.dataset.multiToggle.slice(idx + 1);
    store.toggleMulti(key, value);
    if (key === 'category' && store.get('categoryView') === value) {
      store.set({ categoryView: 'all' }, { silent: true });
    }
    if (!renderFeed('all')) render();
    return;
  }
  if (e.target.closest('[data-category-select-all]')) {
    const categories = DB.taxonomy.CATEGORIES
      .filter((c) => c.segments.includes(store.get('segmentId')))
      .map((c) => c.name);
    store.set({ category: categories, categoryView: 'all' });
    if (!renderFeed('all')) render();
    return;
  }
  /* --- multi-select: clear all values for one key --- */
  const multiClr = e.target.closest('[data-multi-clear]');
  if (multiClr) {
    const key = multiClr.dataset.multiClear;
    store.set({ [key]: [], ...(key === 'category' ? { categoryView: 'all' } : {}) });
    if (!renderFeed('all')) render();
    return;
  }
  const categoryView = e.target.closest('[data-category-view]');
  if (categoryView) {
    store.set({ categoryView: categoryView.dataset.categoryView });
    if (!renderFeed('all')) render();
    return;
  }

  /* --- store-driven buttons (filters, toggles, brand rail) --- */
  const sb = e.target.closest('[data-store-btn]');
  if (sb) {
    const { key, val } = sb.dataset;
    let value = val;
    if (['minBs', 'minRec', 'minPrice', 'maxPrice'].includes(key)) value = Number(val);
    const patch = { [key]: value };
    if (key === 'scoreMode') patch.sort = val;
    if (key === 'segmentId') { patch.category = []; patch.categoryView = 'all'; }
    store.set(patch);
    rerender();
    return;
  }

  const custom = e.target.closest('[data-custom-range]');
  if (custom) {
    const s = store.get();
    openCalendarPopover(custom, {
      from: s.customFrom || iso(addDays(TODAY, -15)),
      to: s.customTo || iso(TODAY),
      onApply: ({ from, to }) => {
        store.set({ window: 'Custom', customFrom: from, customTo: to });
        render();
        toast('Custom range applied', `${from} → ${to}`);
      },
    });
    return;
  }

  if (e.target.closest('[data-feed-design]')) {
    store.set({ feedDesign: store.get('feedDesign') === 'alternate' ? 'classic' : 'alternate' });
    rerender();
    return;
  }

  const hrefBtn = e.target.closest('[data-href]');
  if (hrefBtn) { navigate(hrefBtn.dataset.href.replace(/^#/, '')); return; }

  /* --- filter chips / reset --- */
  const clear = e.target.closest('[data-clear-filter]');
  if (clear) {
    const k = clear.dataset.clearFilter;
    if (k === 'priceRange') {
      store.set({ minPrice: 0, maxPrice: 0 });
      if (!renderFeed('all')) render();
      return;
    }
    let v = clear.dataset.reset;
    if (['minBs', 'minRec', 'minPrice', 'maxPrice'].includes(k)) v = Number(v);
    store.set({ [k]: v });
    if (!renderFeed('all')) render();
    return;
  }
  if (e.target.closest('[data-reset-filters]')) {
    store.reset(['brandIds', 'category', 'categoryView', 'season', 'core', 'q', 'minBs', 'minRec', 'minPrice', 'maxPrice', 'sort', 'dir',
      'productStatus', 'silhouette', 'color', 'graphic', 'detail', 'marketId']);
    if (!renderFeed('all')) render();
    toast('Filters reset', 'Showing the default product feed');
    return;
  }
  if (e.target.closest('[data-clear-attrs]')) {
    store.reset(['silhouette', 'color', 'graphic', 'detail']);
    if (!renderFeed('all')) render();
    return;
  }
  /* --- Best Sellers page: apply the chosen filters to the results --- */
  if (e.target.closest('[data-bs-search]')) {
    store.set({ openFilter: null, bsPage: 1 }, { silent: true });
    if (!renderBestSellers('all')) render();
    return;
  }
  /* --- Best Sellers page: clear all its filters --- */
  if (e.target.closest('[data-bs-clear]')) {
    store.reset(['bsBrand', 'bsSegment', 'bsScore', 'bsLimit', 'bsMinBs', 'bsMinRec', 'bsPage']);
    if (!renderBestSellers('all')) render();
    return;
  }
  const feedPage = e.target.closest('[data-feed-page]');
  if (feedPage && !feedPage.disabled) {
    store.set({ feedPage: Number(feedPage.dataset.feedPage) });
    if (!renderFeed('results')) render();
    return;
  }
  const bsPage = e.target.closest('[data-bs-page]');
  if (bsPage && !bsPage.disabled) {
    store.set({ bsPage: Number(bsPage.dataset.bsPage) });
    if (!renderBestSellers('sections')) render();
    return;
  }
  if (e.target.closest('[data-toggle-dir]')) {
    store.set({ dir: store.get('dir') === 'desc' ? 'asc' : 'desc', feedPage: 1 });
    if (!renderFeed('results')) render();
    return;
  }

  /* --- selection --- */
  const selBtn = e.target.closest('[data-select]');
  if (selBtn) { store.toggleSelect(selBtn.dataset.select); render(); return; }
  if (e.target.closest('[data-select-all]')) {
    const ids = $$('[data-select]').map((x) => x.dataset.select);
    const all = store.get('selected');
    store.set({ selected: ids.every((i) => all.includes(i)) ? [] : ids });
    render();
    return;
  }
  if (e.target.closest('[data-clear-selection]')) { store.clearSelection(); render(); return; }

  /* --- compare modal --- */
  if (e.target.closest('[data-compare]')) {
    const items = store.get('selected').map((id) => DB.product(id)).filter(Boolean);
    if (!items.length) { toast('Nothing selected', 'Select products in the table first', 'warn'); return; }
    openModal(`${drawerHead('Score comparison', `${items.length} products · Recommended and Bestseller kept separate`)}
      <div style="padding:18px 20px">
        <div class="tablescroll"><table class="tbl" style="min-width:560px">
          <thead><tr><th>Product</th><th>Brand</th><th>Recommended</th><th>Bestseller</th><th>Opportunity</th></tr></thead>
          <tbody>${items.map((p) => `<tr>
            <td><a href="#/products/${p.id}">${esc(p.name)}</a></td>
            <td class="muted">${esc(p.brand)}</td>
            <td class="num">${round(p.recommended, 1)}%</td>
            <td class="num">${round(p.bestseller, 1)}%</td>
            <td class="num">${p.opportunityScore}/100</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>`);
    return;
  }

  /* --- validation drawer --- */
  const val = e.target.closest('[data-validate]');
  if (val) {
    const p = DB.product(val.dataset.validate);
    if (p) openValidation(p, val.dataset.kind || 'bs');
    return;
  }
  const vk = e.target.closest('[data-vk]');
  if (vk) {
    const body = $('[data-validation-body]');
    const p = DB.product(body.dataset.pid);
    $$('[data-vkind] button').forEach((b) => b.classList.toggle('is-on', b === vk));
    body.innerHTML = validationSteps(p, vk.dataset.vk);
    return;
  }

  /* --- save to a collection (heart) --- */
  const save = e.target.closest('[data-save]');
  if (save) {
    e.preventDefault();
    const id = save.dataset.save;
    openCollectionPicker(save, id, () => {
      $$('[data-save]').forEach((btn) => {
        const on = store.isSaved(btn.dataset.save);
        btn.classList.toggle('is-saved', on);
        btn.setAttribute('aria-pressed', String(on));
      });
      buildNav();
      applyActiveNav();
    });
    return;
  }

  /* --- create a new collection --- */
  if (e.target.closest('[data-new-collection]')) {
    openModal(`<div class="modalform">
      <h3>New collection</h3>
      <p class="small muted">Group the designs you want to revisit, compare or share.</p>
      <input class="input mt-sm" id="newColName" placeholder="e.g. SS27 Linen shortlist" autocomplete="off" />
      <div class="row gap-xs mt-md"><button class="btn btn--primary" data-create-collection>Create collection</button><button class="btn" data-close-overlay>Cancel</button></div>
    </div>`);
    setTimeout(() => { const i = $('#newColName'); if (i) i.focus(); }, 30);
    return;
  }
  const createCol = e.target.closest('[data-create-collection]');
  if (createCol) {
    const name = ($('#newColName')?.value || '').trim();
    const cid = store.createCollection(name);
    closeOverlays();
    buildNav();
    navigate(`/collections/${cid}`);
    toast('Collection created', name || 'Untitled collection');
    return;
  }

  /* --- rename a collection --- */
  const renameCol = e.target.closest('[data-rename-collection]');
  if (renameCol) {
    const col = store.collection(renameCol.dataset.rename);
    if (!col) return;
    openModal(`<div class="modalform">
      <h3>Rename collection</h3>
      <input class="input mt-sm" id="renameColName" value="${esc(col.name)}" autocomplete="off" />
      <div class="row gap-xs mt-md"><button class="btn btn--primary" data-do-rename="${col.id}">Save</button><button class="btn" data-close-overlay>Cancel</button></div>
    </div>`);
    setTimeout(() => { const i = $('#renameColName'); if (i) { i.focus(); i.select(); } }, 30);
    return;
  }
  const doRename = e.target.closest('[data-do-rename]');
  if (doRename) {
    store.renameCollection(doRename.dataset.doRename, $('#renameColName')?.value || '');
    closeOverlays();
    buildNav();
    render();
    toast('Collection renamed', '');
    return;
  }

  /* --- delete a collection --- */
  const delCol = e.target.closest('[data-del-collection]');
  if (delCol) {
    const col = store.collection(delCol.dataset.delCollection);
    store.deleteCollection(delCol.dataset.delCollection);
    closeOverlays();
    buildNav();
    applyActiveNav();
    if ((getMatch()?.path || '').startsWith('/collections')) navigate('/collections'); else render();
    toast('Collection deleted', col?.name || '');
    return;
  }

  /* --- watchlist --- */
  const watch = e.target.closest('[data-watch]');
  if (watch) {
    const nowOn = store.toggleWatch(watch.dataset.watch);
    watch.classList.toggle('btn--primary', nowOn);
    watch.textContent = nowOn ? 'Watching' : 'Watch';
    toast(nowOn ? 'Added to watchlist' : 'Removed from watchlist', DB.product(watch.dataset.watch)?.name || '');
    return;
  }

  /* --- gallery --- */
  const th = e.target.closest('[data-gthumb]');
  if (th) {
    $('#galleryMain').src = th.dataset.src;
    $$('.gthumb').forEach((x) => x.classList.toggle('is-on', x === th));
    return;
  }

  /* --- product page subnav scroll --- */
  const scrollBtn = e.target.closest('[data-scroll]');
  if (scrollBtn) {
    const target = document.getElementById(scrollBtn.dataset.scroll);
    if (target) {
      $$('#pdpNav button').forEach((b) => b.classList.toggle('is-on', b === scrollBtn));
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' });
    }
    return;
  }

  /* --- overlays --- */
  if (e.target.closest('[data-close-overlay]') || e.target.id === 'scrim') { closeOverlays(); return; }

  /* --- prototype affordances --- */
  const exp = e.target.closest('[data-export]');
  if (exp) { toast('Export queued', `${exp.dataset.export} export prepared as CSV + PDF (demo only)`, 'success'); return; }
  if (e.target.closest('[data-save-view]')) { toast('View saved', 'Saved to your workspace views (demo only)', 'success'); return; }
  if (e.target.closest('[data-shortlist]')) { toast('Added to shortlist', 'Opportunity added to the Q4 shortlist (demo only)', 'success'); return; }
  if (e.target.closest('[data-share]')) { toast('Share link created', 'Copied to clipboard (demo only)', 'success'); return; }
  if (e.target.closest('[data-new-report]')) { toast('Report builder', 'Report builder is not part of this prototype', 'warn'); return; }
  if (e.target.closest('[data-new-alert]')) { toast('Alert rule', 'Alert rule builder is not part of this prototype', 'warn'); return; }
  if (e.target.closest('[data-mark-read]')) { store.set({ readAlerts: DB.alerts.map((a) => a.id) }); render(); toast('Alerts marked read'); return; }
  if (e.target.closest('[data-save-settings]')) { toast('Settings saved', 'Scoring weights are locked in this prototype', 'warn'); return; }
  if (e.target.closest('[data-reset-all]')) { store.reset(); rerender(); toast('Workspace reset', 'Local filters, selections and watchlist cleared'); return; }
  const rep = e.target.closest('[data-report-view]');
  if (rep) {
    const r = DB.report(rep.dataset.reportView);
    openModal(`${drawerHead(esc(r.title), `${r.type} report · ${r.pages} pages`)}
      <div style="padding:0 20px 20px">
        <img src="${r.cover}" alt="" style="width:100%;border-radius:10px;border:1px solid var(--line)">
        <p class="small muted mt-sm">${esc(r.desc)}</p>
        <div class="trust mt-sm">
          <div class="trust__item"><span>Owner</span><b>${esc(r.owner)}</b></div>
          <div class="trust__item"><span>Updated</span><b>${fmtDate(r.updated)}</b></div>
          <div class="trust__item"><span>Score date</span><b>${DB.products[0].scoreDate}</b></div>
          <div class="trust__item"><span>Data</span><b>Demo / synthetic</b></div>
        </div>
        <div class="row gap-xs mt-md"><button class="btn btn--primary" data-export="report">Export</button><button class="btn" data-share="${r.id}">Share</button></div>
      </div>`);
    return;
  }

  /* --- alerts topbar --- */
  if (e.target.closest('#alertsBtn')) { navigate('/alerts'); return; }
  if (e.target.closest('#aiBtn')) { navigate('/insights'); return; }
  if (e.target.closest('#searchBtn')) { openPalette(); return; }
  if (e.target.closest('#menuBtn')) { $('#sidebar').classList.toggle('is-open'); return; }

  /* close mobile sidebar on nav */
  if (e.target.closest('#nav a')) $('#sidebar').classList.remove('is-open');
});

/* --- inputs bound to the store --- */
document.addEventListener('change', (e) => {
  /* Best Sellers filter selects (segment / score type) only stage the choice;
     the grid updates when the user clicks Search. */
  const bs = e.target.closest('[data-bs-filter]');
  if (bs) {
    store.set({ [bs.dataset.bsFilter]: bs.value });
    return;
  }
  const el = e.target.closest('[data-store]');
  if (el && !el.dataset.live) {
    let v = el.value;
    if (el.dataset.num != null) v = Number(v);
    const patch = { [el.dataset.store]: v };
    if (el.dataset.store === 'segmentId') { patch.category = []; patch.categoryView = 'all'; }
    store.set(patch);
    /* Feed filter selects update the feed in place; other selects fall back. */
    if (!renderFeed('all')) render();
    return;
  }
  const nav = e.target.closest('[data-navSelect], [data-nav-select]');
  if (nav) navigate((nav.dataset.navSelect || nav.getAttribute('data-nav-select')).replace('%s', nav.value).replace(/^#/, ''));
});

/* Best Sellers score thresholds — clamp to 0–100 and stage the value
   synchronously (no re-render), so Search always reads the latest input. */
const bsThreshold = (el) => {
  let v = Math.round(Number(el.value));
  if (!Number.isFinite(v) || v < 0) v = 0;
  if (v > 100) v = 100;
  store.set({ [el.dataset.bsNum]: v });
};

const liveInput = debounce((el) => {
  const key = el.dataset.store;
  store.set({ [key]: el.value });
  /* Feed inputs update in place: the dropdown search only touches the filter
     block, the product search also touches the results + active chips. */
  const scope = key === 'filterSearch' ? 'filters' : key === 'q' ? 'all' : null;
  if (!(scope && renderFeed(scope))) render();
  const again = $(`[data-store="${key}"][data-live]`);
  if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
}, 260);
document.addEventListener('input', (e) => {
  const bsNum = e.target.closest('[data-bs-num]');
  if (bsNum) { bsThreshold(bsNum); return; }
  const el = e.target.closest('[data-store][data-live]');
  if (el) { liveInput(el); return; }
  const rng = e.target.closest('input[type="range"][data-store]');
  if (rng) {
    const label = rng.closest('.field')?.querySelector('label span');
    if (label) label.textContent = rng.value;
  }
});

/* ---------------------------------------------------------------
   Tooltips + self-descriptive help popovers
   --------------------------------------------------------------- */
let tipEl = null;
document.addEventListener('mouseover', (e) => {
  const t = e.target.closest('[data-tip]');
  if (!t) return;
  const parts = t.dataset.tip.split('|');
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'charttip'; document.body.appendChild(tipEl); }
  tipEl.innerHTML = `<div class="strong">${esc(parts[0])}</div>` +
    parts.slice(1).map((p) => `<div class="xsmall">${esc(p)}</div>`).join('');
  tipEl.style.display = 'block';
});
document.addEventListener('mousemove', (e) => {
  if (!tipEl || tipEl.style.display === 'none') return;
  tipEl.style.left = `${e.clientX}px`;
  tipEl.style.top = `${e.clientY - 6}px`;
});
document.addEventListener('mouseout', (e) => {
  if (e.target.closest('[data-tip]') && tipEl) tipEl.style.display = 'none';
});

/* "?" popovers — the plain-language explanation layer */
let helpEl = null;
function showHelp(target) {
  const key = target.dataset.help;
  const g = GLOSSARY[key];
  if (!g) return;
  if (!helpEl) { helpEl = document.createElement('div'); helpEl.className = 'helppop'; document.body.appendChild(helpEl); }
  helpEl.innerHTML = `<b>${esc(g.title)}</b><div>${esc(g.what)}</div>
    ${g.how ? `<em>${esc(g.how)}</em>` : ''}${g.read ? `<em>${esc(g.read)}</em>` : ''}`;
  helpEl.style.display = 'block';
  const r = target.getBoundingClientRect();
  const w = helpEl.offsetWidth, h = helpEl.offsetHeight;
  let left = r.left + r.width / 2 - w / 2;
  left = Math.max(12, Math.min(left, window.innerWidth - w - 12));
  let top = r.top - h - 10;
  if (top < 12) top = r.bottom + 10;
  helpEl.style.left = `${left}px`;
  helpEl.style.top = `${top}px`;
}
function hideHelp() { if (helpEl) helpEl.style.display = 'none'; }

document.addEventListener('mouseover', (e) => {
  const t = e.target.closest('[data-help]');
  if (t) showHelp(t);
});
document.addEventListener('mouseout', (e) => { if (e.target.closest('[data-help]')) hideHelp(); });
document.addEventListener('focusin', (e) => {
  const t = e.target.closest('[data-help]');
  if (t) showHelp(t);
});
document.addEventListener('focusout', (e) => { if (e.target.closest('[data-help]')) hideHelp(); });
window.addEventListener('scroll', hideHelp, true);

/* ---------------------------------------------------------------
   Command palette / global search
   --------------------------------------------------------------- */
const EXAMPLES = [
  'show me rising oversized products in Europe',
  'plum colour forecast',
  'declining silhouettes',
  'marks & spencer shirts',
  'linen opportunities',
];

function paletteResults(q) {
  if (!q.trim()) {
    return `<div class="pres-group">Try</div>${EXAMPLES.map((x) => `<div class="pres" data-pq="${esc(x)}">
      <div class="pres__main"><strong>${esc(x)}</strong><small>simulated natural-language query</small></div>
      <span class="pres__meta">↵</span></div>`).join('')}
      <div class="pres-group">Jump to</div>
      ${[['Overview', '#/overview'], ['Product Scores', '#/products'], ['Trends', '#/trends'], ['Opportunities', '#/opportunities'], ['Validation', '#/validation']]
        .map(([l, h]) => `<div class="pres" data-phref="${h}"><div class="pres__main"><strong>${l}</strong></div><span class="pres__meta">page</span></div>`).join('')}`;
  }
  const res = DB.search(q, 10);
  if (!res.length) return `<div class="pres-group">No matches</div><div class="pres"><div class="pres__main"><small>Nothing found for “${esc(q)}”. Try a colour, silhouette, brand or market.</small></div></div>`;
  const interpreted = interpret(q);
  return `${interpreted ? `<div class="pres-group">Interpreted as</div><div class="pres" data-phref="${interpreted.href}">
      <div class="pres__main"><strong>${esc(interpreted.label)}</strong><small>${esc(interpreted.note)}</small></div><span class="pres__meta">↵</span></div>` : ''}
    <div class="pres-group">Results</div>
    ${res.map((r) => `<div class="pres" data-phref="${r.href}">
      ${r.thumb ? `<span class="pres__thumb"><img src="${r.thumb}" alt=""></span>` : ''}
      <div class="pres__main"><strong>${esc(r.title)}</strong><small>${esc(r.sub)}</small></div>
      <span class="pres__meta">${esc(r.type)}</span>
    </div>`).join('')}`;
}

/** Very small intent parser so natural-language queries feel alive. */
function interpret(q) {
  const s = q.toLowerCase();
  const market = DB.markets.find((m) => s.includes(m.name.toLowerCase())) ||
    (s.includes('europe') ? DB.market('de') : null);
  const attr = DB.trends.find((t) => s.includes(t.name.toLowerCase()));
  const rising = /rising|growing|up|trending/.test(s);
  const declining = /declining|falling|down|cooling/.test(s);
  if (attr && /product/.test(s)) {
    return { label: `${attr.name} products${market ? ` in ${market.name}` : ''}`, note: 'Filtered product scores by attribute alignment', href: `#/trends/${attr.id}` };
  }
  if (attr) return { label: `${attr.name} — ${attr.type} trend`, note: `Score ${attr.score} · ${attr.lifecycle} · ${attr.forecast}`, href: `#/trends/${attr.id}` };
  if (rising) return { label: 'Rising trends', note: 'Trend explorer filtered to growing lifecycle stages', href: '#/trends?lifecycle=Growing' };
  if (declining) return { label: 'Declining trends', note: 'Trend explorer filtered to declining lifecycle stages', href: '#/trends?lifecycle=Declining' };
  if (market) return { label: `${market.name} market`, note: `Trend score ${market.trendScore}`, href: `#/markets/${market.id}` };
  return null;
}

function openPalette() {
  const p = $('#palette');
  p.classList.add('is-open');
  p.setAttribute('aria-hidden', 'false');
  $('#scrim').hidden = false;
  $('#paletteResults').innerHTML = paletteResults('');
  const input = $('#paletteInput');
  input.value = '';
  setTimeout(() => input.focus(), 20);
}

$('#paletteInput').addEventListener('input', (e) => {
  $('#paletteResults').innerHTML = paletteResults(e.target.value);
});
$('#palette').addEventListener('click', (e) => {
  const q = e.target.closest('[data-pq]');
  if (q) { $('#paletteInput').value = q.dataset.pq; $('#paletteResults').innerHTML = paletteResults(q.dataset.pq); return; }
  const href = e.target.closest('[data-phref]');
  if (href) { closeOverlays(); navigate(href.dataset.phref.replace(/^#/, '')); return; }
  if (e.target === $('#palette')) closeOverlays();
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
  if (e.key === 'Escape') { closeOverlays(); return; }
  if (e.key === 'Enter' && $('#palette').classList.contains('is-open')) {
    const first = $('#paletteResults [data-phref]');
    if (first) { closeOverlays(); navigate(first.dataset.phref.replace(/^#/, '')); }
  }
  if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openPalette(); }
});

$('#sidebar').addEventListener('click', (e) => {
  if (!e.target.closest('.nav__item')) $('#app').classList.remove('is-collapsed');
});

$('#app').addEventListener('click', (e) => {
  if (window.matchMedia('(min-width: 1025px)').matches && !e.target.closest('#sidebar')) {
    $('#app').classList.add('is-collapsed');
  }
});

/* ---------------------------------------------------------------
   Boot
   --------------------------------------------------------------- */
$('#app').classList.add('is-collapsed');
if (!DB.alerts.some((a) => a.unread)) { const dot = $('#alertsDot'); if (dot) dot.style.display = 'none'; }
buildNav();
buildMarketSwitch();
start();
