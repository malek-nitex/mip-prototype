/* =============================================================
   components/ui.js — shared UI builders + overlay controllers
   ============================================================= */
import { esc, round, fmtDate, fmtDateShort, fmtNum, daysBetween, clamp, $, $$ } from '../core/util.js';
import { sparkline, contributionBar, multiLine } from './charts.js';
import { GLOSSARY } from './glossary.js';
import store from '../core/store.js';

/* ---------------- self-descriptive helpers ---------------- */

/** A "?" that opens a plain-language explanation of any metric. */
export function help(key) {
  return GLOSSARY[key] ? `<span class="help" data-help="${key}" role="button" tabindex="0" aria-label="What is ${esc(GLOSSARY[key].title)}?">?</span>` : '';
}

/** Inline explanatory note. Variant: '' | 'info' | 'tip'. */
export function note(text, { variant = '', icon = 'i' } = {}) {
  const glyphs = {
    i: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>',
    tip: '<path d="M12 3l1.9 4.9L19 9.5l-4.6 3.2.6 5.3-3-2.6-3 2.6.6-5.3L5 9.5l5.1-1.6z"/>',
    eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.6"/>',
  };
  return `<div class="note ${variant ? `note--${variant}` : ''}">
    <span class="note__icon"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${glyphs[icon] || glyphs.i}</svg></span>
    <span>${text}</span>
  </div>`;
}

/** Numbered "how this works" sequence. */
export function steps(items) {
  return `<div class="steps">${items.map((t, i) => `
    <div class="step"><span class="step__n">${i + 1}</span><span class="step__t">${t}</span></div>`).join('')}</div>`;
}

/** A short line under a chart explaining what the marks mean. */
export function readMe(bits) {
  return `<div class="readme-strip">${bits.map((b) => `<span>${b}</span>`).join('')}</div>`;
}

/* ---------------- small atoms ---------------- */
export const delta = (v, { unit = '%', invert = false } = {}) => {
  const good = invert ? v < 0 : v > 0;
  const cls = v === 0 ? 'muted' : good ? 'up' : 'down';
  const arrow = v === 0 ? '→' : v > 0 ? '↑' : '↓';
  return `<span class="delta ${cls}">${arrow} ${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(round(v, 1))}${unit}</span>`;
};

export const chip = (label, variant = '', attrs = '') =>
  `<span class="chip ${variant}" ${attrs}>${label}</span>`;

export const lifecyclePill = (lc) => `<span class="lc" data-lc="${esc(lc)}">${esc(lc)}</span>`;

export const demoTag = (text = 'Demo data') =>
  `<span class="tag tag--demo" data-help="demoData" role="button" tabindex="0">${esc(text)}</span>`;

export const arrowLink = (label, href) =>
  `<a class="arrowlink" href="${href}">${esc(label)}<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h13M13 6l6 6-6 6"/></svg></a>`;

export const meter = (v, variant = '') => `<span class="meter ${variant}"><i style="width:${clamp(v, 0, 100)}%"></i></span>`;

/* ---------------- page scaffolding ---------------- */
export function pageHead({ eyebrow, title, desc, aside = '', cls = '' }) {
  return `<header class="pagehead ${cls}">
    <div class="pagehead__main">
      ${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}
      <h1>${title}</h1>
      ${desc ? `<p>${desc}</p>` : ''}
    </div>
    ${aside ? `<div class="pagehead__aside">${aside}</div>` : ''}
  </header>`;
}

export function panel({ title, sub, actions = '', body, foot = '', cls = '', helpKey = '' }) {
  return `<section class="panel ${cls}">
    ${title ? `<div class="panel__head">
      <div><h3>${title}${helpKey ? help(helpKey) : ''}</h3>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
      ${actions ? `<div class="row gap-xs">${actions}</div>` : ''}
    </div>` : ''}
    <div class="panel__body">${body}</div>
    ${foot ? `<div class="panel__foot">${foot}</div>` : ''}
  </section>`;
}

export function sectionHead(title, desc, aside = '') {
  return `<div class="sec__head"><div><h2>${title}</h2>${desc ? `<p>${desc}</p>` : ''}</div>${aside ? `<div class="row gap-xs">${aside}</div>` : ''}</div>`;
}

/* ---------------- scores ---------------- */
const SCORE_SAYS = (kind, v) => {
  if (kind === 'bs') {
    return v >= 75 ? 'Behaving strongly like a bestseller right now.'
      : v >= 50 ? 'Showing some bestseller behaviour.'
        : 'Not yet behaving like a bestseller.';
  }
  if (kind === 'rec') {
    return v >= 75 ? 'Strongly worth backing next.'
      : v >= 50 ? 'Moderately worth backing.'
        : 'Weak case for backing this one.';
  }
  return v >= 80 ? 'A strong opportunity.' : v >= 55 ? 'A moderate opportunity.' : 'A weak opportunity.';
};

export function scoreBox(kind, value, { meta = '', decimals = 0, says = false } = {}) {
  const label = kind === 'bs' ? 'Bestseller Score' : kind === 'rec' ? 'Recommended Score' : 'Opportunity Score';
  const cls = kind === 'bs' ? 'scorebox--bs' : kind === 'rec' ? 'scorebox--rec' : 'scorebox--opp';
  const hk = kind === 'bs' ? 'bestseller' : kind === 'rec' ? 'recommended' : 'opportunity';
  const suffix = kind === 'opp' ? '<span> / 100</span>' : '<span>%</span>';
  return `<div class="scorebox ${cls}">
    <div class="scorebox__label">${label}${help(hk)}</div>
    <div class="scorebox__value">${round(value, decimals)}${suffix}</div>
    ${meta ? `<div class="scorebox__meta">${meta}</div>` : ''}
    ${says ? `<div class="scorebox__says">${SCORE_SAYS(kind, value)}</div>` : ''}
  </div>`;
}

/** The two scores, always side by side and never merged. */
export function scorePair(product, { decimals = 0, meta = true, says = true } = {}) {
  return `<div class="scorepair">
    ${scoreBox('bs', product.bestseller, { decimals, says, meta: meta ? `${delta(product.deltaBs, { unit: ' pts' })}<span class="muted-2">since ${fmtDateShort(product.history[0].date)}</span>` : '' })}
    ${scoreBox('rec', product.recommended, { decimals, says, meta: meta ? `${delta(product.deltaRec, { unit: ' pts' })}<span class="muted-2">since ${fmtDateShort(product.history[0].date)}</span>` : '' })}
  </div>`;
}

/** compact dual score for tables */
export function dualScore(p) {
  return `<div class="dual">
    <div class="dual__row dual__row--bs">
      <span class="dual__key">Best</span>${meter(p.bestseller, 'meter--bs')}<span class="dual__num">${round(p.bestseller, 1)}%</span>
    </div>
    <div class="dual__row dual__row--rec">
      <span class="dual__key">Rec</span>${meter(p.recommended, 'meter--rec')}<span class="dual__num">${round(p.recommended, 1)}%</span>
    </div>
  </div>`;
}

const TREND_ICON = { up: '↑', down: '↓', flat: '→' };

export function signalRow(s, kind) {
  const variant = kind === 'bs' ? 'meter--bs' : 'meter--rec';
  const weak = s.score < 35;
  return `<div class="signal ${weak ? 'signal--weak' : ''}">
    <div class="signal__top">
      <div class="signal__name">${esc(s.label)}${help(s.key)}
        ${s.trend ? `<span class="xsmall ${s.trend === 'up' ? 'up' : s.trend === 'down' ? 'down' : 'muted-2'}">${TREND_ICON[s.trend]} ${s.delta > 0 ? '+' : ''}${s.delta}</span>` : ''}
      </div>
      <div class="signal__score"><b>${s.score}</b> / 100</div>
    </div>
    <div class="signal__bar">${meter(s.score, variant)}</div>
    <div class="signal__foot">
      <p class="signal__note">${esc(s.note)}</p>
      <span class="signal__weight">${s.share}% of this score</span>
    </div>
  </div>`;
}

export function signalGroup(product, kind) {
  const list = kind === 'bs' ? product.signals.bestseller : product.signals.recommended;
  const score = kind === 'bs' ? product.bestseller : product.recommended;
  const color = kind === 'bs' ? 'var(--bs)' : 'var(--rec)';
  const title = kind === 'bs' ? 'Bestseller Signals' : 'Recommendation Signals';
  const hk = kind === 'bs' ? 'bestseller' : 'recommended';
  const desc = kind === 'bs'
    ? 'What tells us this product is already selling.'
    : 'What tells us this product is worth backing next.';
  return `<section class="panel">
    <div class="panel__head">
      <div>
        <h3 style="color:${color}">${title}${help(hk)}</h3>
        <div class="sub">${desc}</div>
      </div>
      <div style="text-align:right">
        <div class="display" style="font-size:25px;color:${color}">${round(score, 1)}<span style="font-size:13px;color:var(--ink-4)">%</span></div>
        <div class="xsmall muted-2">${list.length} signals</div>
      </div>
    </div>
    <div class="panel__body">
      ${contributionBar(list, { color })}
      ${readMe([`<b>How this adds up:</b> each signal is scored out of 100, then counted by its weight. Hover a block to see its share.`])}
      <div class="mt-sm">${list.map((s) => signalRow(s, kind)).join('')}</div>
    </div>
    <div class="panel__foot">
      <span class="xsmall muted-2">Calculated ${fmtDate(product.scoreDate)} from ${product.rows} observations</span>
      <button class="btn btn--sm" data-validate="${product.id}" data-kind="${kind}">See the evidence</button>
    </div>
  </section>`;
}

/* ---------------- product cells ---------------- */
export function productCell(p, from = '') {
  const href = `#/products/${p.id}${from ? `?from=${from}` : ''}`;
  return `<div class="prodcell">
    <a class="prodcell__img" href="${href}"><img loading="lazy" src="${p.thumb}" alt="${esc(p.name)}"></a>
    <div class="prodcell__body">
      <a class="prodcell__name" href="${href}">${esc(p.name)}</a>
      <div class="prodcell__meta">
        <span class="mono">${p.id}</span><i>·</i><span>${esc(p.category)}</span><i>·</i>
        <span>${p.currency}${fmtNum(p.price, 2)}</span>${p.core ? '<i>·</i><span class="bsc">Core</span>' : ''}
      </div>
      <div class="prodcell__attrs">
        <span class="chip">${esc(p.silhouette)}</span>
        <span class="chip">${esc(p.pattern)}</span>
        <span class="chip">${esc(p.material)}</span>
      </div>
    </div>
  </div>`;
}

export function productCard(p, rank, from = '', opts = {}) {
  const saved = store.isSaved(p.id);
  const href = `#/products/${p.id}${from ? `?from=${from}` : ''}`;
  const restocks = (p.timeline || []).reduce(
    (n, t) => n + (t.events || []).filter((e) => /restock/i.test(e.text)).length, 0);
  const colorSignal = p.values ? Math.round(p.values.colorRenewal) : null;
  const swatch = (p.colors && p.colors[0] && p.colors[0].hex) || '#999';
  return `<article class="pcard">
    <a class="pcard__img" href="${href}">
      <img loading="lazy" src="${p.thumb}" alt="${esc(p.name)}">
      ${rank ? `<span class="pcard__rank">#${rank}</span>` : ''}
    </a>
    <button class="pcard__save ${saved ? 'is-saved' : ''}" data-save="${p.id}" aria-pressed="${saved}" aria-label="Save to My Collections" title="Save to My Collections">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 20.3l-1.4-1.3C5.4 14.3 2 11.2 2 7.5 2 5 4 3 6.5 3 8 3 9.4 3.7 12 6c2.6-2.3 4-3 5.5-3C20 3 22 5 22 7.5c0 3.7-3.4 6.8-8.6 11.5z"/></svg>
    </button>
    <div class="pcard__body">
      <div class="pcard__brand">${esc(p.brand)}</div>
      <a class="pcard__name" href="${href}">${esc(p.name)}</a>
      <div class="pcard__price">${p.currency}${fmtNum(p.price, 2)}</div>
      ${opts.scores ? `<div class="pcard__scores">
        <div class="pcard__score pcard__score--bs"><span>Bestseller</span><b>${round(p.bestseller, 1)}%</b></div>
        <div class="pcard__score pcard__score--rec"><span>Recommended</span><b>${round(p.recommended, 1)}%</b></div>
      </div>` : ''}
      <div class="pcard__tags">
        <span class="ptag ptag--signal" title="Restock events seen in the observation window">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12a8 8 0 0114-5m2 0V3m0 4h-4M20 12a8 8 0 01-14 5m-2 0v4m0-4h4"/></svg>
          ${restocks} restock${restocks === 1 ? '' : 's'}
        </span>
        ${colorSignal !== null ? `<span class="ptag ptag--signal" title="Colour renewal signal — how actively the colourway offer is refreshed">
          <span class="ptag__dot" style="background:${swatch}"></span>
          Colour ${colorSignal}
        </span>` : ''}
      </div>
    </div>
  </article>`;
}

/* ---------------- trust / provenance ---------------- */
export function trustStrip(p) {
  return `<div class="trust">
    <div class="trust__item"><span>Score date ${help('scoreDate')}</span><b>${fmtDate(p.scoreDate)}</b></div>
    <div class="trust__item"><span>Watched since</span><b>${fmtDate(p.seenFrom)}</b></div>
    <div class="trust__item"><span>Window ${help('observationWindow')}</span><b>${daysBetween(p.seenFrom, p.seenTo)} days</b></div>
    <div class="trust__item"><span>Observations ${help('rawRows')}</span><b>${p.rows}</b></div>
    <div class="trust__item"><span>Sources</span><b>${p.sources}</b></div>
    <div class="trust__item"><span>Snapshots</span><b>${p.history.length}</b></div>
  </div>`;
}

export function whyIncluded(p) {
  const w = p.whyIncluded;
  return `<div class="why">
    <b>${esc(w.brandMatch)}</b>
    <small>${esc(w.brandNote)}</small>
    <small>${esc(w.categoryMatch)}</small>
    <small>${esc(w.attributeMatch)}</small>
    <span class="chip ${w.exact ? 'chip--info' : ''}" style="margin-top:7px">${w.exact ? 'Exact match' : 'Close match'}</span>
  </div>`;
}

export function historyCell(p) {
  return `<div class="histcell">
    <div>Scored <b>${fmtDate(p.scoreDate)}</b></div>
    <div>Watched <b>${daysBetween(p.seenFrom, p.seenTo)} days</b></div>
    <div><b>${p.rows}</b> observations · <b>${p.history.length}</b> snapshots</div>
    <div style="margin-top:6px;width:110px" data-tip="Bestseller Score over the last ${p.history.length} snapshots">${sparkline(p.history.map((h) => h.bs), { h: 24, color: 'var(--bs)' })}</div>
  </div>`;
}

/* ---------------- info hierarchy block ---------------- */
export function hierarchy(rows) {
  return `<div class="hier">${rows.map((r) => `
    <div class="hier__row"><span class="hier__k">${esc(r[0])}</span><span class="hier__v">${r[1]}</span></div>`).join('')}</div>`;
}

/* ---------------- overlays ---------------- */
const scrim = () => $('#scrim');

export function openDrawer(contentHtml) {
  const d = $('#drawer');
  $('#drawerInner').innerHTML = contentHtml;
  d.classList.add('is-open');
  d.setAttribute('aria-hidden', 'false');
  scrim().hidden = false;
  document.body.style.overflow = 'hidden';
  $('#drawerInner').scrollTop = 0;
}

export function openModal(contentHtml) {
  const m = $('#modal');
  $('#modalPanel').innerHTML = contentHtml;
  m.classList.add('is-open');
  m.setAttribute('aria-hidden', 'false');
  scrim().hidden = false;
  document.body.style.overflow = 'hidden';
}

export function closeOverlays() {
  $('#drawer').classList.remove('is-open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  $('#modal').classList.remove('is-open');
  $('#modal').setAttribute('aria-hidden', 'true');
  $('#palette').classList.remove('is-open');
  $('#palette').setAttribute('aria-hidden', 'true');
  scrim().hidden = true;
  document.body.style.overflow = '';
}

export function toast(title, sub = '', kind = 'info') {
  const wrap = $('#toasts');
  const el = document.createElement('div');
  const color = kind === 'success' ? 'var(--up)' : kind === 'warn' ? 'var(--warn)' : 'var(--ice)';
  el.className = 'toast';
  el.innerHTML = `<span class="dot" style="background:${color};margin-top:6px"></span>
    <div><strong>${esc(title)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(6px)'; }, 3200);
  setTimeout(() => el.remove(), 3600);
}

export function drawerHead(title, sub, actions = '') {
  return `<div class="drawer__head">
    <div>
      <div class="eyebrow">${esc(sub || '')}</div>
      <div class="drawer__title">${title}</div>
    </div>
    <div class="row gap-xs">${actions}
      <button class="icon-btn" data-close-overlay aria-label="Close">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>
  </div>`;
}

/* ---------------- score history helpers ---------------- */
export function scoreHistoryChart(p, { h = 230 } = {}) {
  return multiLine([
    { name: 'Bestseller', color: 'var(--bs)', points: p.history.map((s) => ({ label: fmtDateShort(s.date), value: s.bs })) },
    { name: 'Recommended', color: 'var(--rec)', points: p.history.map((s) => ({ label: fmtDateShort(s.date), value: s.rec })) },
  ], { h, unit: '%' });
}

export function emptyState(title, msg, action = '') {
  return `<div class="empty"><h4>${esc(title)}</h4><p>${esc(msg)}</p>${action ? `<div class="mt-sm">${action}</div>` : ''}</div>`;
}
