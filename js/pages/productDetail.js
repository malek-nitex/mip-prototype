/* =============================================================
   pages/productDetail.js — premium product intelligence page
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc, round, fmtNum, fmtDate, fmtDateShort, sortBy, daysBetween, clamp } from '../core/util.js';
import { multiLine, sparkline, availabilityStrip, contributionBar, barList } from '../components/charts.js';
import {
  pageHead, panel, sectionHead, delta, scorePair, signalGroup, trustStrip, demoTag,
  arrowLink, meter, lifecyclePill, scoreHistoryChart, emptyState, help, note, readMe,
} from '../components/ui.js';
import { trendColor } from './shared.js';

const SIZE_LABEL = { existing: 'In stock', new: 'New', replenished: 'Restocked', 'sold-out': 'Sold out', removed: 'Removed' };
const COLOR_STATE_CLS = { new: 'colorchip--new', removed: 'colorchip--removed', renewed: 'colorchip--renewed', existing: '' };

function gallery(p) {
  const ranks = scoreRanks(p);
  return `<div class="gallery">
    <div class="gallery__main">
      <img id="galleryMain" src="${p.images[0]}" alt="${esc(p.name)}">
      <div class="gallery__badge">
        ${p.core ? '<span class="chip chip--bs">Core</span>' : ''}
        <span class="chip">${esc(p.season)}</span>
        <span class="tag tag--demo">Demo imagery</span>
      </div>
      <div class="gallery__rank-stickers" aria-label="Score ranks within ${esc(p.brand)}">
        <span class="pcard__rank-sticker pcard__rank-sticker--rec">Rec #${ranks.recommended}</span>
        <span class="pcard__rank-sticker pcard__rank-sticker--bs">Best #${ranks.bestseller}</span>
      </div>
    </div>
    <div class="gallery__thumbs">
      ${p.images.map((src, i) => `<button class="gthumb ${i === 0 ? 'is-on' : ''}" data-gthumb="${i}" data-src="${src}"><img src="${src}" alt="View ${i + 1}"></button>`).join('')}
    </div>
  </div>`;
}

function forecastStatus(p) {
  const trends = p.trendIds.map((id) => DB.trend(id)).filter(Boolean);
  if (!trends.length) return '';
  const lead = sortBy(trends, (t) => t.score)[0];
  return `<div class="card mt-sm" style="padding:14px 16px">
    <div class="between">
      <div>
        <div class="eyebrow">Forecast status</div>
        <div class="small mt-xs">Leading attribute trend: <a href="#/trends/${lead.id}"><b>${esc(lead.name)}</b></a></div>
      </div>
      ${lifecyclePill(lead.lifecycle)}
    </div>
    <div class="row gap-sm mt-sm" style="flex-wrap:wrap">
      <span class="chip">Trend score ${lead.score}</span>
      <span class="chip">${lead.forecast}</span>
      <span class="chip">Confidence ${lead.confidence}%</span>
      <span class="chip">${esc(lead.peakLabel)}</span>
    </div>
    ${trends.length > 1 ? `<div class="row row--wrap gap-xs mt-sm">
      <span class="xsmall muted-2" style="margin-right:2px">Linked attribute trends</span>
      ${trends.map((t) => `<a class="chip chip--btn" href="#/trends/${t.id}" data-tip="${esc(`${t.name}|${t.type} · ${t.lifecycle}|Score ${t.score} · ${t.growth > 0 ? '+' : ''}${t.growth}%`)}">
        ${esc(t.name)} <span class="${t.growth >= 0 ? 'up' : 'down'}">${t.growth > 0 ? '+' : ''}${t.growth}%</span></a>`).join('')}
    </div>` : ''}
  </div>`;
}

function sizeSection(p) {
  const states = ['new', 'replenished', 'existing', 'sold-out', 'removed'];
  const counts = Object.fromEntries(states.map((s) => [s, p.sizes.filter((x) => x.state === s).length]));
  return panel({
    title: 'Sizes',
    sub: 'We cannot see sales, but we can see what runs out. Which sizes disappear — and come back — is the closest read on real demand.',
    helpKey: 'stockoutPressure',
    actions: `<span class="chip">${p.sizes.length} sizes watched</span>`,
    body: `
      <div class="sizerow">
        ${p.sizes.map((s) => `<div class="sizebox" data-state="${s.state}" data-tip="${esc(`Size ${s.label}|${SIZE_LABEL[s.state]}${s.core ? '|A core size' : ''}`)}">
          <b>${esc(s.label)}</b><em>${SIZE_LABEL[s.state]}</em></div>`).join('')}
      </div>
      ${readMe([
        `<b>${p.sizes.filter((s) => s.state !== 'sold-out' && s.state !== 'removed').length} of ${p.sizes.length}</b> sizes are available right now.`,
      ])}
      <div class="mt-md">
        <div class="stat__label">Availability over time</div>
        <div class="mt-xs">${availabilityStrip(p.history)}</div>
        <div class="between mt-xs xsmall muted-2"><span>${fmtDateShort(p.history[0].date)}</span><span>Taller bar = more sizes in stock</span><span>${fmtDateShort(p.history[p.history.length - 1].date)}</span></div>
      </div>
      <div class="grid g4 gap-sm mt-md">
        ${states.filter((s) => counts[s]).map((s) => `<div class="card" style="padding:11px 13px">
          <div class="stat__label">${SIZE_LABEL[s]}</div><div class="strong" style="font-size:18px">${counts[s]}</div></div>`).join('')}
      </div>
      <div class="mt-sm">${note(`Sizes selling out feeds <b>Stockout Pressure</b> (${p.values.stockoutPressure}/100) in the Recommended Score. Sizes coming back feeds <b>Replenishment</b> (${p.values.replenishment}/100) in the Bestseller Score.`)}</div>`,
  });
}

function colorSection(p) {
  const newC = p.colors.filter((c) => c.state === 'new');
  const removed = p.colors.filter((c) => c.state === 'removed');
  const renewed = p.colors.filter((c) => c.state === 'renewed');
  return panel({
    title: 'Colours',
    sub: 'Brands add colours to styles that work and drop colours that do not. Colour movement is an early, honest signal.',
    helpKey: 'colorRenewal',
    body: `
      <div class="row row--wrap gap-xs">
        ${p.colors.map((c) => {
          const t = DB.trendByName(c.name);
          return `<span class="colorchip ${COLOR_STATE_CLS[c.state]}" data-tip="${esc(`${c.name}|${c.code}${t ? `|Trend score ${t.score} · ${t.lifecycle}` : ''}`)}">
            <span class="swatchdot" style="background:${c.hex}"></span>
            <span class="nm">${esc(c.name)}</span>
            ${c.state === 'new' ? '<span class="tag tag--new">New</span>' : ''}
            ${c.state === 'removed' ? '<span class="tag tag--removed">Dropped</span>' : ''}
            ${c.state === 'renewed' ? '<span class="tag">Back again</span>' : ''}
            ${c.isBestSelling ? '<span class="tag tag--bs">Top</span>' : ''}
          </span>`;
        }).join('')}
      </div>
      <div class="grid g3 gap-sm mt-md">
        <div class="card" style="padding:12px 14px"><div class="stat__label">Colours added</div><div class="strong" style="font-size:18px">${newC.length ? `+${newC.length}` : '0'}</div><div class="xsmall muted-2">a good sign</div></div>
        <div class="card" style="padding:12px 14px"><div class="stat__label">Colours dropped</div><div class="strong" style="font-size:18px">${removed.length ? `−${removed.length}` : '0'}</div><div class="xsmall muted-2">${removed.length ? 'worth watching' : 'none'}</div></div>
        <div class="card" style="padding:12px 14px"><div class="stat__label">Brought back</div><div class="strong" style="font-size:18px">${renewed.length}</div><div class="xsmall muted-2">re-issued colours</div></div>
      </div>
      <div class="mt-md">
        <div class="stat__label">Number of colours over time</div>
        <div class="mt-xs">${sparkline(p.history.map((h) => h.colors), { h: 40, color: 'var(--bs)' })}</div>
      </div>
      <div class="mt-sm">${note(`Colour Renewal scores <b>${p.values.colorRenewal}/100</b> here — and it is the one signal that counts toward <span class="bsc">both</span> scores.`)}</div>`,
  });
}

function colorVariants(p) {
  const selected = p.colors[0];
  return `<div class="pd-colors">
    <div class="pd-colors__label"><b>Color:</b> ${esc(selected?.name || '—')}</div>
    <div class="pd-colors__list" aria-label="Available colors">
      ${p.colors.map((color, index) => `<span class="pd-color ${index === 0 ? 'is-selected' : ''}" title="${esc(color.name)}" aria-label="${esc(`${color.name}${color.isBestSelling ? ', top color' : ''}`)}">
        ${color.isBestSelling ? '<span class="pd-color__best">Top</span>' : ''}
        <span class="pd-color__swatch" style="background:${color.hex}"></span>
      </span>`).join('')}
    </div>
  </div>`;
}

function productTitleLink(p) {
  return `<h1 class="pdc__name"><a href="${p.url}" target="_blank" rel="noopener" title="Open product on brand page">
    ${esc(p.name)}
    <svg class="pdc__title-link" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M14 4h6v6M20 4l-8 8M10 6H5v13h13v-5"/></svg>
  </a></h1>`;
}

function scoreTrendCard(p) {
  return `<div class="card pdc-card pdc-score-history">
    <div class="between">
      <div class="eyebrow">Score history</div>
      <div class="chartlegend">
        <span style="color:var(--rec)"><i style="background:var(--rec)"></i><span class="muted">Recommended Score</span></span>
        <span style="color:var(--bs)"><i style="background:var(--bs)"></i><span class="muted">Bestseller Score</span></span>
      </div>
    </div>
    <div class="mt-sm">${scoreHistoryChart(p, { h: 180 })}</div>
  </div>`;
}

function historySection(p) {
  const rows = p.history.slice().reverse();
  return panel({
    title: 'How the scores changed',
    sub: `We have ${p.history.length} saved snapshots covering ${daysBetween(p.history[0].date, p.history[p.history.length - 1].date)} days. Each one recalculates both scores from scratch.`,
    actions: `<button class="btn btn--sm" data-validate="${p.id}" data-kind="bs">See the evidence</button>`,
    body: `
      ${scoreHistoryChart(p, { h: 240 })}
      <div class="between mt-xs">
        <div class="chartlegend">
          <span style="color:var(--rec)"><i style="background:var(--rec)"></i><span class="muted">Recommended — what to back</span></span>
          <span style="color:var(--bs)"><i style="background:var(--bs)"></i><span class="muted">Bestseller — what is selling</span></span>
        </div>
        <span class="xsmall muted-2">Latest: ${fmtDate(p.scoreDate)}</span>
      </div>
      <div class="mt-md">
        ${rows.map((s) => `<div class="snap">
          <div class="snap__date">${fmtDate(s.date)}<small>${s.rows} observation${s.rows > 1 ? 's' : ''}</small></div>
          <div class="row gap-xs">
            <span class="chip chip--rec">Rec ${round(s.rec, 0)}</span>
            <span class="chip chip--bs">Best ${round(s.bs, 0)}</span>
          </div>
          <div class="snap__metrics">
            <div class="snapmetric"><span>Restocking</span><b>${s.replenishment}</b></div>
            <div class="snapmetric"><span>Selling out</span><b>${s.stockoutPressure}</b></div>
            <div class="snapmetric"><span>New colours</span><b>${s.colorRenewal}</b></div>
            <div class="snapmetric"><span>Price fit</span><b>${s.priceBandFit}</b></div>
            <div class="snapmetric"><span>Colours</span><b>${s.colors}</b></div>
            <div class="snapmetric"><span>Sizes in</span><b>${s.sizesIn}/${s.sizesTotal}</b></div>
            <div class="snapmetric"><span>Available</span><b>${s.availability}%</b></div>
            <div class="snapmetric"><span>Price</span><b>${p.currency}${fmtNum(s.price, 2)}</b></div>
            <div class="snapmetric"><span>Discount</span><b>${s.discount}%</b></div>
          </div>
        </div>`).join('')}
      </div>`,
  });
}

function timelineSection(p) {
  return panel({
    title: 'What actually happened',
    sub: 'Every change we recorded, newest first. This is the story behind the scores.',
    body: `<div class="timeline">
      ${p.timeline.map((t) => `<div class="tl-item" data-kind="${t.kind}">
        <div class="tl-date">${fmtDate(t.date)}</div>
        <div class="tl-body">
          ${t.events.map((e) => `<div class="tl-ev ${e.tone}"><i>${esc(e.icon)}</i><span>${esc(e.text)}</span></div>`).join('')}
        </div>
        <div class="tl-scores">
          <span class="chip chip--rec">Rec ${round(t.rec, 0)}</span>
          <span class="chip chip--bs">Best ${round(t.bs, 0)}</span>
        </div>
      </div>`).join('')}
    </div>`,
  });
}

function chainSection(p) {
  const trends = p.trendIds.map((id) => DB.trend(id)).filter(Boolean);
  const lead = sortBy(trends, (t) => t.score)[0];
  if (!lead) return '';
  const peers = DB.productsForTrend(lead.id, 4).filter((x) => x.id !== p.id).slice(0, 3);
  return `<section class="sec">
    ${sectionHead('Market → product', 'Every score traces back to a market trend and a fashion attribute. This is the relationship the platform is built on.')}
    <div class="chain">
      <div class="chain__node">
        <div class="chain__kind">Market trend</div>
        <div class="chain__title"><a href="#/trends/${lead.id}">${esc(lead.name)}</a></div>
        <div class="chain__meta">${delta(lead.growth)} · ${esc(lead.lifecycle)}</div>
      </div>
      <div class="chain__arrow">→</div>
      <div class="chain__node">
        <div class="chain__kind">Fashion attribute</div>
        <div class="chain__title">${esc(lead.attrValue || lead.name)}</div>
        <div class="chain__meta">Penetration ${lead.penetration}%</div>
      </div>
      <div class="chain__arrow">→</div>
      <div class="chain__node">
        <div class="chain__kind">Products</div>
        <div class="chain__title">${esc(p.name)}</div>
        <div class="chain__meta">${peers.length} comparable products in segment</div>
      </div>
      <div class="chain__arrow">→</div>
      <div class="chain__node" style="border-color:var(--rec-line)">
        <div class="chain__kind" style="color:var(--rec)">Recommended score</div>
        <div class="chain__title">${round(p.recommended, 1)}%</div>
        <div class="chain__meta">${delta(p.deltaRec, { unit: ' pts' })}</div>
      </div>
      <div class="chain__arrow">+</div>
      <div class="chain__node" style="border-color:var(--bs-line)">
        <div class="chain__kind" style="color:var(--bs)">Bestseller score</div>
        <div class="chain__title">${round(p.bestseller, 1)}%</div>
        <div class="chain__meta">${delta(p.deltaBs, { unit: ' pts' })}</div>
      </div>
    </div>
    ${peers.length ? `<div class="grid g3 mt-md">${peers.map((x) => `
      <a class="card card--link" href="#/products/${x.id}">
        <div class="row" style="gap:12px">
          <img src="${x.thumb}" alt="" style="width:52px;border-radius:6px;border:1px solid var(--line)">
          <div style="min-width:0">
            <div class="eyebrow">${esc(x.brand)}</div>
            <div class="small truncate">${esc(x.name)}</div>
            <div class="row gap-xs mt-xs"><span class="chip chip--rec">${round(x.recommended, 0)}%</span><span class="chip chip--bs">${round(x.bestseller, 0)}%</span></div>
          </div>
        </div>
      </a>`).join('')}</div>` : ''}
  </section>`;
}

function opportunitySection(p) {
  const strength = (v) => (v >= 70 ? 'Strong' : v >= 45 ? 'Moderate' : v > 0 ? 'Weak' : 'None');
  const rows = [
    ['Replenishment', p.values.replenishment],
    ['Colour Renewal', p.values.colorRenewal],
    ['Price Band Fit', p.values.priceBandFit],
    ['Competition Gap', p.values.competitionGap],
    ['Attribute Alignment', p.values.attributeAlignment],
    ['Stockout Pressure', p.values.stockoutPressure],
  ];
  return panel({
    title: 'Product-level opportunity',
    sub: 'The recommendation engine expressed as an opportunity view.',
    actions: `<a class="btn btn--sm" href="#/opportunities">Opportunity engine</a>`,
    body: `
      <div class="scorepair" style="grid-template-columns:repeat(3,1fr)">
        <div class="scorebox scorebox--rec"><div class="scorebox__label">Recommended</div><div class="scorebox__value">${round(p.recommended, 0)}<span>%</span></div></div>
        <div class="scorebox scorebox--bs"><div class="scorebox__label">Bestseller</div><div class="scorebox__value">${round(p.bestseller, 0)}<span>%</span></div></div>
        <div class="scorebox scorebox--opp"><div class="scorebox__label">Opportunity</div><div class="scorebox__value">${p.opportunityScore}<span> / 100</span></div></div>
      </div>
      <div class="mt-md">
        ${rows.map(([label, v]) => `<div class="barrow" style="grid-template-columns:150px 1fr 76px">
          <span class="barrow__label">${label}</span>${meter(v, v >= 45 ? 'meter--opp' : '')}
          <span class="barrow__val">${strength(v)}</span></div>`).join('')}
      </div>
      <p class="small muted mt-sm">Opportunity score blends the Recommended Score (0.42), Bestseller Score (0.26), inverse market saturation (0.18) and attribute alignment (0.14).</p>`,
  });
}

/* ---------------------------------------------------------------
   Compact view — shown when opened from the Product Feed.
   Key info only, then a grid of similar products.
   --------------------------------------------------------------- */
/* How strongly the two products share attributes, 0–100. Drives the strength
   meter shown under the matched "signal" badge on each similar-product card. */
function similarStrength(p, x) {
  let s = 0;
  if (x.silhouette === p.silhouette) s += 32;
  if (x.category === p.category) s += 22;
  if (x.pattern === p.pattern) s += 16;
  if (x.material === p.material) s += 10;
  const shared = x.colors.filter((c) => p.colors.some((pc) => pc.name === c.name)).length;
  s += Math.min(shared / Math.max(p.colors.length, 1), 1) * 20;
  return Math.round(clamp(s, 8, 100));
}

function similarOf(p) {
  const out = [];
  DB.products.forEach((x) => {
    if (x.id === p.id) return;
    if (x.brandId === p.brandId) return; // only surface similar products from other brands
    let badge = null;
    if (x.silhouette === p.silhouette) badge = 'Similar Silhouette';
    else if (x.colors.some((c) => p.colors.some((pc) => pc.name === c.name))) badge = 'Similar Color';
    else if (x.pattern === p.pattern) badge = 'Similar Graphic';
    if (badge) out.push({ p: x, badge, strength: similarStrength(p, x) });
  });
  return out;
}

function priceSummary(p, discount) {
  return `<div class="pdc__price">
    <span><em>Current price</em><strong>${p.currency}${fmtNum(p.price, 2)}</strong></span>
    <span><em>Launch price</em><b>${p.currency}${fmtNum(p.listPrice, 2)}</b></span>
    <span><em>Discount</em><b>${discount ? `${discount}%` : '—'}</b></span>
  </div>`;
}

function commercialSummary(p, discount) {
  return `<div class="pdc__commerce">
    ${priceSummary(p, discount)}
    <div class="pdc__tracking">
      <div class="pdc-info"><span class="pdc-info__k">Launched date</span><span class="pdc-info__v">${fmtDate(p.seenFrom)}</span></div>
      <div class="pdc-info"><span class="pdc-info__k">Last scrape date</span><span class="pdc-info__v">${fmtDate(p.scoreDate)}</span></div>
      <div class="pdc-info"><span class="pdc-info__k">Market</span><span class="pdc-info__v">${esc(DB.market(p.market)?.name || '—')}</span></div>
    </div>
  </div>`;
}

function productSignals(p) {
  const events = p.timeline.flatMap((entry) => entry.events);
  const countEvents = (pattern) => events
    .filter((event) => pattern.test(event.text))
    .reduce((total, event) => total + (Number(event.text.match(/^(\d+)/)?.[1]) || 1), 0);
  const replenishments = countEvents(/restocked or newly available/i);
  const recolours = countEvents(/new colourway/i);
  return `<div class="pdc-signals">
    <div class="pdc-signals__head">
      <span>Product signals</span>
      <time>${fmtDateShort(p.seenFrom)} – ${fmtDate(p.scoreDate)}</time>
    </div>
    <div class="pdc-signals__list">
      <span>${replenishments}x Replenishment</span>
      <span>${recolours}x Recolour</span>
      <span>${p.values.discountResistance}% Discount resistance</span>
    </div>
  </div>`;
}

function scoreRanks(p) {
  const brandProducts = DB.products.filter((product) => product.brandId === p.brandId);
  const rankFor = (score) => sortBy(brandProducts, (product) => product[score])
    .findIndex((product) => product.id === p.id) + 1;
  return { recommended: rankFor('recommended'), bestseller: rankFor('bestseller') };
}

function scoreOverview(p) {
  const ranks = scoreRanks(p);
  return `<div class="pdscore-overview pdc-summary__scores">
    <article class="pdscore-total pdscore-total--rec">
      <div class="pdscore-total__head">
        <span>Recommended Score</span>
        <span class="pdscore-rank" title="Recommended Score rank within ${esc(p.brand)}">Rank #${ranks.recommended}</span>
      </div>
      <strong>${round(p.recommended, 1)}%</strong>
      <div class="pdscore-bar"><i style="width:${p.recommended}%"></i></div>
    </article>
    <article class="pdscore-total pdscore-total--bs">
      <div class="pdscore-total__head">
        <span>Bestseller Score</span>
        <span class="pdscore-rank" title="Bestseller Score rank within ${esc(p.brand)}">Rank #${ranks.bestseller}</span>
      </div>
      <strong>${round(p.bestseller, 1)}%</strong>
      <div class="pdscore-bar"><i style="width:${p.bestseller}%"></i></div>
    </article>
  </div>`;
}

/* context for the similar-products links: 'feed' opens the compact view (as
   from the Product Feed), '' opens the full view (as from Best Sellers). Set at
   the start of each view() so the similar cards inherit the current context. */
let SIM_FROM = '';

function similarCard(x, badge, strength = 0) {
  const saved = store.isSaved(x.id);
  const href = `#/products/${x.id}${SIM_FROM ? `?from=${SIM_FROM}` : ''}`;
  const ranks = scoreRanks(x);
  const restocks = (x.timeline || []).reduce(
    (n, t) => n + (t.events || []).filter((e) => /restock/i.test(e.text)).length, 0);
  const colorSignal = x.values ? Math.round(x.values.colorRenewal) : null;
  const swatch = (x.colors && x.colors[0] && x.colors[0].hex) || '#999';
  return `<article class="pcard pcard--sim">
    <a class="pcard__img" href="${href}">
      <img loading="lazy" src="${x.thumb}" alt="${esc(x.name)}">
      <span class="pcard__rank-stickers" aria-label="Score ranks within ${esc(x.brand)}">
        <span class="pcard__rank-sticker pcard__rank-sticker--rec">Rec #${ranks.recommended}</span>
        <span class="pcard__rank-sticker pcard__rank-sticker--bs">Best #${ranks.bestseller}</span>
      </span>
    </a>
    <button class="pcard__save ${saved ? 'is-saved' : ''}" data-save="${x.id}" aria-pressed="${saved}" aria-label="Save to My Collections" title="Save to My Collections">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 20.3l-1.4-1.3C5.4 14.3 2 11.2 2 7.5 2 5 4 3 6.5 3 8 3 9.4 3.7 12 6c2.6-2.3 4-3 5.5-3C20 3 22 5 22 7.5c0 3.7-3.4 6.8-8.6 11.5z"/></svg>
    </button>
    <div class="pcard__body">
      <div class="pcard__brand">${esc(x.brand)}</div>
      <a class="pcard__name" href="${href}">${esc(x.name)}</a>
      <div class="pcard__price">${x.currency}${fmtNum(x.price, 2)}</div>
      <div class="pcard__scores">
        <div class="pcard__score pcard__score--rec"><span>Recommended</span><b>${round(x.recommended, 1)}%</b></div>
        <div class="pcard__score pcard__score--bs"><span>Bestseller</span><b>${round(x.bestseller, 1)}%</b></div>
      </div>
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

function viewCompact(p, query) {
  SIM_FROM = 'feed';
  const watched = store.isSaved(p.id);
  const discount = p.listPrice > p.price ? Math.round((1 - p.price / p.listPrice) * 100) : 0;
  const trends = p.trendIds.map((id) => DB.trend(id)).filter(Boolean);
  const theme = trends.length ? sortBy(trends, (t) => t.score)[0].name : `${p.silhouette} ${p.material}`;
  // similar products with sort + pagination via URL
  let sims = similarOf(p);
  const sort = query.psort || 'default';
  if (sort === 'asc') sims = sortBy(sims, (s) => s.p.price, 'asc');
  else if (sort === 'desc') sims = sortBy(sims, (s) => s.p.price, 'desc');
  const brandsCount = new Set(sims.map((s) => s.p.brandId)).size;
  const perPage = 8;
  const page = Math.max(1, Number(query.ppage) || 1);
  const pages = Math.max(1, Math.ceil(sims.length / perPage));
  const cur = Math.min(page, pages);
  const shown = sims.slice((cur - 1) * perPage, cur * perPage);
  const qs = (extra) => `#/products/${p.id}?from=feed&psort=${sort}&${extra}`;

  return `
  <div class="row gap-xs pdc-back">
    <a class="arrowlink" href="#/products" style="transform:scaleX(-1)"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h13M13 6l6 6-6 6"/></svg></a>
    <a class="small muted" href="#/products">Product details</a>
  </div>

  <div class="pdc">
    ${gallery(p)}

    <div class="pdc__cards">
      <div class="card pdc-card">
        <div class="between">
          <div>
            <div class="pdc__brand">${esc(p.brand)}</div>
            ${productTitleLink(p)}
            ${commercialSummary(p, discount)}
            ${colorVariants(p)}
          </div>
          <div class="row gap-xs">
            <button class="pcard__save ${watched ? 'is-saved' : ''}" data-save="${p.id}" aria-pressed="${watched}" aria-label="Save to My Collections" title="Save to My Collections">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 20.3l-1.4-1.3C5.4 14.3 2 11.2 2 7.5 2 5 4 3 6.5 3 8 3 9.4 3.7 12 6c2.6-2.3 4-3 5.5-3C20 3 22 5 22 7.5c0 3.7-3.4 6.8-8.6 11.5z"/></svg>
            </button>
          </div>
        </div>
        ${scoreOverview(p)}
      </div>

      <div class="card pdc-card">
        <div class="eyebrow">Theme</div>
        <div class="pdc-theme">${esc(theme)}</div>
      </div>

      <div class="card pdc-card">${productSignals(p)}</div>
      ${scoreTrendCard(p)}

    </div>
  </div>

  <section class="sec">
    <div class="between pdc-simhead">
      <div class="row gap-xs">
        <span class="eyebrow">All similar products</span>
        <span class="xsmall muted-2">${brandsCount} brands · ${sims.length} products</span>
      </div>
      <div class="row gap-xs">
        <span class="xsmall muted-2">Sort by price</span>
        <select class="select select--sm" data-nav-select="${qs('ppage=1').replace(`psort=${sort}`, 'psort=%s')}">
          <option value="default" ${sort === 'default' ? 'selected' : ''}>Default</option>
          <option value="asc" ${sort === 'asc' ? 'selected' : ''}>Low → High</option>
          <option value="desc" ${sort === 'desc' ? 'selected' : ''}>High → Low</option>
        </select>
      </div>
    </div>
    <div class="pgrid">${shown.map((s) => similarCard(s.p, s.badge, s.strength)).join('')}</div>
    ${pages > 1 ? `<div class="pdc-pager">
      ${cur > 1 ? `<a class="btn btn--sm" href="${qs(`ppage=${cur - 1}`)}">Previous</a>` : '<span class="btn btn--sm" style="opacity:.4;pointer-events:none">Previous</span>'}
      ${Array.from({ length: pages }, (_, i) => i + 1).slice(Math.max(0, cur - 3), Math.max(0, cur - 3) + 5).map((n) => `<a class="btn btn--sm ${n === cur ? 'btn--primary' : ''}" href="${qs(`ppage=${n}`)}">${n}</a>`).join('')}
      ${cur < pages ? `<a class="btn btn--sm" href="${qs(`ppage=${cur + 1}`)}">Next</a>` : '<span class="btn btn--sm" style="opacity:.4;pointer-events:none">Next</span>'}
    </div>` : ''}
  </section>`;
}

export function view({ id }, query = {}) {
  const p = DB.product(id);
  if (!p) return emptyState('Product not found', 'The product ID does not exist in this prototype dataset.', '<a class="btn" href="#/products">Back to product scores</a>');
  if (query.from === 'feed') return viewCompact(p, query);
  return viewFull(p, query);
}

function viewFull(p, query = {}) {
  SIM_FROM = '';
  const watched = store.isSaved(p.id);
  const discount = p.listPrice > p.price ? Math.round((1 - p.price / p.listPrice) * 100) : 0;
  const brandPool = sortBy(DB.products.filter((x) => x.brandId === p.brandId), (x) => x.bestseller);
  const rank = brandPool.findIndex((x) => x.id === p.id) + 1;
  // rank movement vs the previous scoring round (previous history snapshot)
  const prevPool = sortBy(DB.products.filter((x) => x.brandId === p.brandId),
    (x) => (x.history && x.history.length > 1 ? x.history[x.history.length - 2].bs : x.bestseller));
  const prevRank = prevPool.findIndex((x) => x.id === p.id) + 1;
  const rankMove = prevRank - rank; // positive → climbed positions this round

  // similar products with sort + pagination via URL
  let sims = similarOf(p);
  const sort = query.psort || 'default';
  if (sort === 'asc') sims = sortBy(sims, (s) => s.p.price, 'asc');
  else if (sort === 'desc') sims = sortBy(sims, (s) => s.p.price, 'desc');
  const brandsCount = new Set(sims.map((s) => s.p.brandId)).size;
  const perPage = 8;
  const page = Math.max(1, Number(query.ppage) || 1);
  const pages = Math.max(1, Math.ceil(sims.length / perPage));
  const cur = Math.min(page, pages);
  const shown = sims.slice((cur - 1) * perPage, cur * perPage);
  const qs = (extra) => `#/products/${p.id}?psort=${sort}&${extra}`;

  return `
  <div class="row gap-xs pdc-back">
    <a class="arrowlink" href="#/best-sellers" style="transform:scaleX(-1)"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h13M13 6l6 6-6 6"/></svg></a>
    <a class="small muted" href="#/best-sellers">Back to Best Sellers</a>
  </div>

  <div class="pdc pdc--attached">
    ${gallery(p)}

    <div class="pdc__cards">
      <div class="card pdc-card">
        <div class="between">
          <div>
            <div class="pdc__brand">${esc(p.brand)}${p.subBrand ? ` · ${esc(p.subBrand)}` : ''}</div>
            ${productTitleLink(p)}
            ${p.core ? `<div class="pdc__rank small">
              #${rank} <span class="muted-2">in ${esc(p.brand)}</span>
              ${p.core && rankMove !== 0 ? delta(rankMove, { unit: rankMove === 1 || rankMove === -1 ? ' place' : ' places' }) : ''}
            </div>` : ''}
            ${commercialSummary(p, discount)}
            ${colorVariants(p)}
          </div>
          <div class="row gap-xs">
            <button class="pcard__save ${watched ? 'is-saved' : ''}" data-save="${p.id}" aria-pressed="${watched}" aria-label="Save to My Collections" title="Save to My Collections">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 20.3l-1.4-1.3C5.4 14.3 2 11.2 2 7.5 2 5 4 3 6.5 3 8 3 9.4 3.7 12 6c2.6-2.3 4-3 5.5-3C20 3 22 5 22 7.5c0 3.7-3.4 6.8-8.6 11.5z"/></svg>
            </button>
          </div>
        </div>
        <div class="pdc-summary__score-row">
          ${scoreOverview(p)}
          <button class="btn btn--primary" data-validate="${p.id}" data-kind="bs">See the evidence</button>
        </div>
      </div>

      <div class="card pdc-card">${productSignals(p)}</div>
      ${scoreTrendCard(p)}

    </div>
  </div>

  <section class="sec">
    <div class="between pdc-simhead">
      <div class="row gap-xs">
        <span class="eyebrow">All similar products</span>
        <span class="xsmall muted-2">${brandsCount} brands · ${sims.length} products</span>
      </div>
      <div class="row gap-xs">
        <span class="xsmall muted-2">Sort by price</span>
        <select class="select select--sm" data-nav-select="${qs('ppage=1').replace(`psort=${sort}`, 'psort=%s')}">
          <option value="default" ${sort === 'default' ? 'selected' : ''}>Default</option>
          <option value="asc" ${sort === 'asc' ? 'selected' : ''}>Low → High</option>
          <option value="desc" ${sort === 'desc' ? 'selected' : ''}>High → Low</option>
        </select>
      </div>
    </div>
    <div class="pgrid">${shown.map((s) => similarCard(s.p, s.badge, s.strength)).join('')}</div>
    ${pages > 1 ? `<div class="pdc-pager">
      ${cur > 1 ? `<a class="btn btn--sm" href="${qs(`ppage=${cur - 1}`)}">Previous</a>` : '<span class="btn btn--sm" style="opacity:.4;pointer-events:none">Previous</span>'}
      ${Array.from({ length: pages }, (_, i) => i + 1).slice(Math.max(0, cur - 3), Math.max(0, cur - 3) + 5).map((n) => `<a class="btn btn--sm ${n === cur ? 'btn--primary' : ''}" href="${qs(`ppage=${n}`)}">${n}</a>`).join('')}
      ${cur < pages ? `<a class="btn btn--sm" href="${qs(`ppage=${cur + 1}`)}">Next</a>` : '<span class="btn btn--sm" style="opacity:.4;pointer-events:none">Next</span>'}
    </div>` : ''}
  </section>`;
}

export default { view };
