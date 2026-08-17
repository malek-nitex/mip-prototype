/* =============================================================
   pages/markets.js — market / country analysis
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc, round, sortBy, fmtDateShort } from '../core/util.js';
import { trendChart, barList, chartLegend, sparkline } from '../components/charts.js';
import { pageHead, panel, sectionHead, delta, demoTag, meter, arrowLink, emptyState, lifecyclePill, help, note } from '../components/ui.js';
import { trendRow, productMini, trendColor } from './shared.js';

export function view() {
  const markets = DB.markets;
  const global = DB.market('global');

  return `
  ${pageHead({
    eyebrow: 'Market analysis',
    title: 'Markets',
    desc: 'How each country is moving, what is leading there, and where the opportunities sit. Pick any market to drill in.',
    aside: `${demoTag()}<a class="btn" href="#/forecast">Forecast</a><button class="btn btn--primary" data-export="markets">Export</button>`,
  })}

  <div class="grid" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);align-items:start">
    ${panel({
      title: 'The market overall', sub: 'Every tracked country combined into one signal.',
      helpKey: 'forecastBand',
      body: `${trendChart([
        ...global.history.map((h) => ({ label: fmtDateShort(h.date), value: h.value })),
        ...global.forecastSeries.map((f) => ({ label: fmtDateShort(f.date), value: f.value, lo: f.lo, hi: f.hi, forecast: true })),
      ], { h: 250, color: 'var(--bs)', bandColor: 'rgba(162,118,26,.1)' })}
      <div class="between mt-sm">${chartLegend([{ label: 'Measured', color: 'var(--bs)' }, { label: 'Projected', color: 'var(--bs)', dashed: true }])}
      <span class="xsmall muted-2">${global.confidence}% confidence</span></div>`,
    })}
    ${panel({
      title: 'Which markets are moving fastest', sub: 'Growth over the last twelve weeks.',
      body: barList(sortBy(markets.filter((m) => m.id !== 'global'), (m) => m.growth)
        .map((m) => ({ label: `${m.code} ${m.name}`, value: m.growth, color: m.growth >= 0 ? 'var(--up)' : 'var(--down)' })),
        { max: Math.max(...markets.map((m) => Math.abs(m.growth))), valueFmt: (v) => `${v > 0 ? '+' : ''}${v}%`, labelWidth: 132 }),
    })}
  </div>

  <section class="sec">
    ${sectionHead('Every market', 'Score, growth, the colours moving there, and how many opportunities are open.')}
    <div class="mapgrid">
      ${markets.map((m) => `<a class="marketcard" href="#/markets/${m.id}">
        <div class="between">
          <div class="row" style="gap:10px"><span class="marketcard__flag">${m.code}</span>
            <div><strong class="small">${esc(m.name)}</strong><div class="xsmall muted-2">${esc(m.region)}</div></div></div>
          <div style="text-align:right"><div class="display" style="font-size:23px">${m.trendScore}</div><div class="xsmall muted-2">trend score</div></div>
        </div>
        <div class="row gap-xs mt-sm">${delta(m.growth)}<span class="chip">${m.opportunityCount} opportunities</span></div>
        <div class="marketcard__bars">
          ${m.topColors.slice(0, 4).map((c) => `<div class="barrow" style="grid-template-columns:78px 1fr 46px">
            <span class="barrow__label">${esc(c.name)}</span>
            <span class="meter"><i style="width:${Math.max(6, Math.min(100, Math.abs(c.growth) * 2.4))}%;background:${c.hex};opacity:${c.growth < 0 ? '.4' : '1'}"></i></span>
            <span class="barrow__val ${c.growth > 0 ? 'up' : c.growth < 0 ? 'down' : ''}">${c.growth > 0 ? '+' : ''}${c.growth}%</span></div>`).join('')}
        </div>
      </a>`).join('')}
    </div>
  </section>`;
}

export function detail({ id }) {
  const m = DB.market(id);
  if (!m) return emptyState('Market not found', 'This market is not in the prototype dataset.', '<a class="btn" href="#/markets">Back to markets</a>');
  const trends = m.topTrends.map((t) => DB.trend(t)).filter(Boolean);
  const products = sortBy(DB.products.filter((p) => m.id === 'global' || p.market === m.id), (p) => p.recommended).slice(0, 6);
  const opps = DB.opportunities.filter((o) => o.marketId === m.id || m.id === 'global').slice(0, 3);

  return `
  <div class="row gap-xs" style="margin-bottom:16px">
    <a class="small muted" href="#/markets">← All markets</a><span class="spacer"></span>${demoTag()}
  </div>
  ${pageHead({
    eyebrow: `${m.region} market`,
    title: `<span class="marketcard__flag">${m.code}</span> ${esc(m.name)}`,
    desc: `Trend score ${m.trendScore} with ${m.growth > 0 ? '+' : ''}${m.growth}% growth over 12 weeks. ${m.products} tracked products and ${m.opportunityCount} live opportunities.`,
    aside: `<button class="btn" data-store-btn data-key="marketId" data-val="${m.id}">Set as active market</button><a class="btn btn--primary" href="#/opportunities">Opportunities</a>`,
  })}

  <div class="grid g5">
    <div class="card"><div class="stat"><span class="stat__label">Trend score</span><span class="stat__value">${m.trendScore}</span><span class="stat__sub">${delta(m.growth)}</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Confidence</span><span class="stat__value">${m.confidence}<small>%</small></span><span class="stat__sub">forecast reliability</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Products tracked</span><span class="stat__value">${m.products}</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Price index</span><span class="stat__value">${Math.round(m.priceIndex * 100)}</span><span class="stat__sub">market = 100</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Discount level</span><span class="stat__value">${m.discountLevel}<small>%</small></span></div></div>
  </div>

  <div class="grid mt-md" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);align-items:start">
    ${panel({
      title: 'Market trajectory & forecast',
      body: `${trendChart([
        ...m.history.map((h) => ({ label: fmtDateShort(h.date), value: h.value })),
        ...m.forecastSeries.map((f) => ({ label: fmtDateShort(f.date), value: f.value, lo: f.lo, hi: f.hi, forecast: true })),
      ], { h: 270, color: 'var(--ice)', bandColor: 'rgba(127,178,217,.13)' })}
      <div class="mt-sm">${chartLegend([{ label: 'Observed', color: 'var(--ice)' }, { label: 'Forecast', color: 'var(--ice)', dashed: true }])}</div>`,
    })}
    ${panel({ title: 'Top trends in market', sub: 'Ranked by local growth',
      body: `<div class="movers">${trends.map((t) => trendRow(t)).join('')}</div>` })}
  </div>

  <div class="grid g3 mt-md">
    ${panel({ title: 'Top categories', body: barList(m.topCategories.map((c) => ({ label: c.name, value: c.growth, color: c.growth >= 0 ? 'var(--up)' : 'var(--down)' })), { max: 40, valueFmt: (v) => `${v > 0 ? '+' : ''}${v}%` }) })}
    ${panel({ title: 'Top colours', body: `<div class="row row--wrap gap-xs">${m.topColors.map((c) => `
      <span class="colorchip"><span class="swatchdot" style="background:${c.hex}"></span>${esc(c.name)} <span class="xsmall ${c.growth >= 0 ? 'up' : 'down'}">${c.growth > 0 ? '+' : ''}${c.growth}%</span></span>`).join('')}</div>` })}
    ${panel({ title: 'Top silhouettes', body: barList(m.topSilhouettes.map((s) => ({ label: s.name, value: s.growth, color: s.growth >= 0 ? 'var(--up)' : 'var(--down)' })), { max: 40, valueFmt: (v) => `${v > 0 ? '+' : ''}${v}%` }) })}
  </div>

  <section class="sec">
    ${sectionHead('Products & opportunities in this market', 'From market signal down to scored products.')}
    <div class="grid g2">
      ${panel({ title: 'Leading products', sub: 'Highest Recommended Scores in market',
        body: `<div class="movers">${products.map((p, i) => productMini(p, { rank: i + 1 })).join('')}</div>` })}
      ${panel({ title: 'Opportunities', sub: 'Ranked by opportunity score',
        body: opps.length ? `<div class="col gap-sm">${opps.map((o) => `
          <a class="card card--link" href="#/opportunities/${o.id}">
            <div class="between"><strong class="small">${esc(o.title)}</strong><span class="chip chip--opp">${o.score}/100</span></div>
            <div class="small muted mt-xs">${o.attrs.map(esc).join(' + ')} · ${esc(o.competition)} competition · ${o.confidence}% confidence</div>
          </a>`).join('')}</div>` : '<p class="small muted">No opportunities recorded for this market yet.</p>' })}
    </div>
  </section>`;
}

export default { view, detail };
