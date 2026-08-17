/* =============================================================
   pages/trends.js — Trend Explorer + Trend Detail
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc, round, fmtDateShort, fmtDate, sortBy } from '../core/util.js';
import { trendChart, multiLine, barList, quadrant, chartLegend, sparkline } from '../components/charts.js';
import {
  pageHead, panel, sectionHead, delta, demoTag, lifecyclePill, meter, arrowLink, emptyState, hierarchy, help, note, readMe,
} from '../components/ui.js';
import { trendCard, trendRow, lifecycleRail, attributeTable, trendColor, productMini, diversify } from './shared.js';
import { TREND_TYPES } from '../data/trends.js';
import { LIFECYCLE } from '../data/taxonomy.js';

/* ---------------------------------------------------------------
   Explorer
   --------------------------------------------------------------- */
export function view(params, query = {}) {
  const s = store.get();
  const type = query.type || s.trendType || 'all';
  const lc = query.lifecycle || s.lifecycle || 'all';
  const q = (query.q || '').toLowerCase();

  let list = DB.trends;
  if (type !== 'all') list = list.filter((t) => t.type === type);
  if (lc !== 'all') list = list.filter((t) => t.lifecycle === lc);
  if (q) list = list.filter((t) => t.name.toLowerCase().includes(q));
  list = sortBy(list, (t) => t.score);

  const rising = sortBy(DB.trends, (t) => t.growth).slice(0, 4);

  return `
  ${pageHead({
    eyebrow: 'Trend discovery',
    title: 'Trends',
    desc: 'Everything we track — categories, shapes, colours, fabrics, prints and details. Each one is scored, placed on its lifecycle, and projected forward with a stated confidence level.',
    aside: `${demoTag()}<a class="btn btn--primary" href="#/forecast">Forecast</a>`,
  })}

  ${note('Use the filters to narrow by <b>type</b> (colour, fabric, shape…) or by <b>lifecycle stage</b>. Click any trend to see its full history, forecast and the products carrying it.', { variant: 'info' })}

  <div class="filterbar mt-sm">
    <div class="field field--auto"><label>Type of trend</label>
      <div class="seg">
        <button data-store-btn data-key="trendType" data-val="all" class="${type === 'all' ? 'is-on' : ''}">All</button>
        ${TREND_TYPES.map((t) => `<button data-store-btn data-key="trendType" data-val="${t}" class="${type === t ? 'is-on' : ''}">${t}</button>`).join('')}
      </div></div>
    <div class="filterbar__divider"></div>
    <div class="field field--auto"><label>Lifecycle stage ${help('lifecycle')}</label>
      <div class="seg">
        <button data-store-btn data-key="lifecycle" data-val="all" class="${lc === 'all' ? 'is-on' : ''}">All</button>
        ${LIFECYCLE.map((l) => `<button data-store-btn data-key="lifecycle" data-val="${l}" class="${lc === l ? 'is-on' : ''}">${l}</button>`).join('')}
      </div></div>
    <span class="spacer"></span>
    <div class="field"><label>Matching</label><div class="small strong" style="height:36px;display:flex;align-items:center">${list.length} trends</div></div>
  </div>

  <div class="grid g4">
    ${diversify(list, 8).map(trendCard).join('')}
  </div>

  <section class="sec">
    ${sectionHead('Where each trend sits in its life', 'A score of 70 means something different for an emerging trend than a declining one. This is that context.')}
    ${lifecycleRail(list.length ? list : DB.trends, { describe: true })}
  </section>

  <section class="sec">
    ${sectionHead('Every trend', `All ${list.length} trends matching your filters, strongest first.`,
      `<a class="btn btn--sm" href="#/opportunities">Turn these into opportunities</a>`)}
    ${list.length ? attributeTable(list.slice(0, 40)) : emptyState('Nothing matches', 'Try a different trend type or lifecycle stage.', '<button class="btn btn--primary" data-store-btn data-key="trendType" data-val="all">Show all trends</button>')}
  </section>

  <section class="sec">
    ${sectionHead('Moving fastest', 'The biggest twelve-week gains across everything we track.')}
    <div class="grid g4">${rising.map(trendCard).join('')}</div>
  </section>`;
}

/* ---------------------------------------------------------------
   Detail
   --------------------------------------------------------------- */
export function detail({ id }) {
  const t = DB.trend(id);
  if (!t) return emptyState('Trend not found', 'This trend is not part of the prototype dataset.', '<a class="btn" href="#/trends">Back to trends</a>');

  const color = trendColor(t);
  const points = [
    ...t.history.map((h) => ({ label: fmtDateShort(h.date), value: h.value })),
    ...t.forecastSeries.map((f) => ({ label: fmtDateShort(f.date), value: f.value, lo: f.lo, hi: f.hi, forecast: true })),
  ];
  const products = DB.productsForTrend(t.id, 8);
  const related = (t.related || []).map((rid) => DB.trend(rid)).filter(Boolean);
  const markets = sortBy(DB.markets.filter((m) => m.id !== 'global'), (m) => t.marketGrowth[m.id]);

  return `
  <div class="row gap-xs" style="margin-bottom:16px">
    <a class="small muted" href="#/trends">← All trends</a>
    <span class="muted-2">/</span><span class="small">${esc(t.type)}</span>
    <span class="spacer"></span>${demoTag()}
  </div>

  ${pageHead({
    eyebrow: `${t.type} trend · first seen ${fmtDate(t.firstSeen)}`,
    title: `${t.hex ? `<span class="swatchdot" style="background:${t.hex};width:22px;height:22px;display:inline-block;vertical-align:-2px;margin-right:12px"></span>` : ''}${esc(t.name)}`,
    desc: esc(t.summary),
    aside: `${lifecyclePill(t.lifecycle)}<a class="btn" href="#/forecast">Forecast view</a><button class="btn btn--primary" data-export="trend">Export</button>`,
  })}

  <div class="grid g5">
    <div class="card"><div class="stat"><span class="stat__label">Trend score ${help('trendScore')}</span><span class="stat__value">${t.score}</span><span class="stat__sub">out of 100</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Growth ${help('growth')}</span><span class="stat__value">${t.growth > 0 ? '+' : ''}${t.growth}<small>%</small></span><span class="stat__sub">over 12 weeks</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Momentum ${help('momentum')}</span><span class="stat__value" style="font-size:27px">${esc(t.momentum)}</span><span class="stat__sub">pace of change</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Forecast ${help('forecast')}</span><span class="stat__value" style="font-size:27px">${esc(t.forecast)}</span><span class="stat__sub">${esc(t.peakLabel)}</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Confidence ${help('confidence')}</span><span class="stat__value">${t.confidence}<small>%</small></span><span class="stat__sub">over ${t.horizonWeeks} weeks</span></div></div>
  </div>

  <div class="grid mt-md" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);align-items:start">
    ${panel({
      title: 'Where it has been, and where it is going',
      sub: `${t.history.length} weeks of observation, then a ${t.forecastSeries.length}-week projection.`,
      helpKey: 'forecastBand',
      actions: `<span class="chip">${t.observationRows.toLocaleString('en-GB')} observations</span>`,
      body: `${trendChart(points, { h: 300, color, bandColor: t.hex ? `${t.hex}26` : 'rgba(162,118,26,.12)' })}
        <div class="between mt-sm">
          ${chartLegend([{ label: 'Observed', color }, { label: 'Forecast', color, dashed: true }])}
          <span class="xsmall muted-2">${esc(t.peakLabel)}</span>
        </div>
        ${readMe(['<b>Reading it:</b> the solid line is what we measured. The dashed line and shaded band are where it is likely to go — the band widens because further out is less certain.'])}`,
    })}
    ${panel({
      title: 'What this means',
      sub: 'The same six questions, answered for this trend.',
      body: hierarchy([
        ['What', `${t.observationRows.toLocaleString('en-GB')} product observations from ${t.sources} sources.`],
        ['How strong', `Scores <b>${t.score}</b> out of 100. Found in ${t.penetration}% of the assortments we track.`],
        ['Why', esc(t.drivers[0])],
        ['What next', `${esc(t.forecast)} — ${t.forecastGrowth > 0 ? '+' : ''}${t.forecastGrowth}% over ${t.horizonWeeks} weeks, at ${t.confidence}% confidence.`],
        ['Worth it?', `Demand ${t.demand} against saturation ${t.saturation} — ${t.demand - t.saturation > 15 ? 'there is room here' : t.demand - t.saturation > -10 ? 'balanced' : 'already crowded'}.`],
        ['Do what', `${products.length} products already carry this. Check their Recommended Scores.`],
      ]) + `<div class="mt-md">${note(`<b>Watch out:</b> ${esc(t.risk)}`, { variant: 'tip', icon: 'i' })}</div>`,
    })}
  </div>

  <div class="grid g3 mt-md">
    ${panel({
      title: 'What is driving it', sub: 'Evidence extracted from the observation set',
      body: `<ul class="evidence">${t.drivers.map((d) => `<li><i>▹</i><span>${esc(d)}</span></li>`).join('')}</ul>`,
    })}
    ${panel({
      title: 'Market growth', sub: 'Trend growth by market',
      body: barList(markets.map((m) => ({ label: `${m.code} ${m.name}`, value: t.marketGrowth[m.id], color: t.marketGrowth[m.id] >= 0 ? 'var(--up)' : 'var(--down)' })),
        { max: Math.max(...markets.map((m) => Math.abs(t.marketGrowth[m.id]))), valueFmt: (v) => `${v > 0 ? '+' : ''}${v}%` }),
    })}
    ${panel({
      title: 'Brand adoption', sub: 'Share of tracked assortment carrying this attribute',
      body: barList(t.brandAdoption.slice(0, 6).map((b) => ({ label: b.name, value: b.adoption })), { max: 100, valueFmt: (v) => `${v}%`, variant: 'meter--bs' }),
    })}
  </div>

  <section class="sec">
    ${sectionHead('Trend → products → scores', 'The products carrying this attribute, and how the market signal shows up in their two scores.',
      `<a class="btn btn--sm" href="#/products">All product scores</a>`)}
    <div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start">
      ${panel({ title: 'Products carrying this trend', sub: `${products.length} matched products, ranked by Recommended Score`,
        body: `<div class="movers">${products.map((p, i) => productMini(p, { rank: i + 1 })).join('')}</div>` })}
      ${panel({ title: 'Demand vs saturation', sub: 'This trend plotted against related attribute trends',
        body: quadrant([
          { label: t.name, x: t.saturation, y: t.demand, color, extra: `Score ${t.score}`, href: `#/trends/${t.id}` },
          ...related.map((r) => ({ label: r.name, x: r.saturation, y: r.demand, color: trendColor(r), href: `#/trends/${r.id}`, extra: `Score ${r.score}` })),
          ...DB.trendsByType(t.type).filter((x) => x.id !== t.id).slice(0, 12).map((r) => ({ label: r.name, x: r.saturation, y: r.demand, color: 'var(--ink-5)', href: `#/trends/${r.id}`, extra: `Score ${r.score}` })),
        ]) })}
    </div>
  </section>

  ${related.length ? `<section class="sec">
    ${sectionHead('Related trends', 'Attributes that move with this trend.')}
    <div class="grid g3">${related.map(trendCard).join('')}</div>
  </section>` : ''}`;
}

export default { view, detail };
