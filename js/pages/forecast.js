/* =============================================================
   pages/forecast.js — forecast workspace
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc, round, fmtDateShort, fmtDate, sortBy, addDays, TODAY, avg } from '../core/util.js';
import { trendChart, multiLine, chartLegend, barList } from '../components/charts.js';
import { pageHead, panel, sectionHead, delta, demoTag, lifecyclePill, meter, arrowLink, help, note, readMe } from '../components/ui.js';
import { lifecycleRail, trendColor, trendCard } from './shared.js';

export function view(params, query = {}) {
  const horizon = Number(query.h || 12);
  const market = DB.market(store.get('marketId')) || DB.market('global');
  const focus = sortBy(DB.trends.filter((t) => t.lifecycle !== 'Declining'), (t) => t.forecastGrowth).slice(0, 6);
  const declining = sortBy(DB.trends.filter((t) => t.lifecycle === 'Declining'), (t) => -t.forecastGrowth).slice(0, 4);

  const combined = focus.slice(0, 4).map((t) => ({
    name: t.name, color: trendColor(t),
    points: [...t.history.slice(-10), ...t.forecastSeries].map((p) => ({ label: fmtDateShort(p.date), value: p.value })),
  }));

  const peaks = sortBy(DB.trends.filter((t) => t.lifecycle === 'Growing' || t.lifecycle === 'Emerging'), (t) => t.score)
    .slice(0, 8)
    .map((t) => ({ t, weeks: Number((t.peakLabel.match(/~(\d+)/) || [0, 8])[1]) }));

  const marketPoints = [
    ...market.history.map((h) => ({ label: fmtDateShort(h.date), value: h.value })),
    ...market.forecastSeries.slice(0, Math.max(2, Math.round(horizon / 1.5))).map((f) => ({ label: fmtDateShort(f.date), value: f.value, lo: f.lo, hi: f.hi, forecast: true })),
  ];

  return `
  ${pageHead({
    eyebrow: `Forecast · ${market.name}`,
    title: 'Forecast',
    desc: 'Where things are heading, and how confident we are. Forecast periods are always drawn differently from observed periods, so you never mistake a projection for a fact.',
    aside: `${demoTag()}
      <div class="seg seg--sm">
        <button class="${horizon === 8 ? 'is-on' : ''}" data-href="#/forecast?h=8">8 weeks</button>
        <button class="${horizon === 12 ? 'is-on' : ''}" data-href="#/forecast?h=12">12 weeks</button>
        <button class="${horizon === 16 ? 'is-on' : ''}" data-href="#/forecast?h=16">16 weeks</button>
      </div>
      <button class="btn btn--primary" data-export="forecast">Export pack</button>`,
  })}

  ${note('<b>Solid line</b> = what we measured. <b>Dashed line</b> = where it is heading. The <b>shaded band</b> is the range it could land in — it widens the further ahead you look.', { variant: 'info' })}

  <div class="grid g4 mt-sm">
    <div class="card"><div class="stat"><span class="stat__label">Looking ahead</span><span class="stat__value">${horizon}<small>wks</small></span><span class="stat__sub">refreshed weekly</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Average confidence ${help('confidence')}</span><span class="stat__value">${Math.round(avg(DB.trends, (t) => t.confidence))}<small>%</small></span><span class="stat__sub">across ${DB.trends.length} trends</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Expected to grow</span><span class="stat__value">${DB.trends.filter((t) => t.forecastGrowth > 5).length}</span><span class="stat__sub">trends gaining ground</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Expected to soften</span><span class="stat__value">${DB.trends.filter((t) => t.forecastGrowth < -3).length}</span><span class="stat__sub">review your exposure</span></div></div>
  </div>

  <div class="grid mt-md" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);align-items:start">
    ${panel({
      title: `The market overall — ${esc(market.name)}`,
      sub: 'Measured up to today, then projected forward.',
      helpKey: 'forecastBand',
      body: `${trendChart(marketPoints, { h: 290, color: 'var(--bs)', bandColor: 'rgba(162,118,26,.1)' })}
        <div class="between mt-sm">${chartLegend([{ label: 'Measured', color: 'var(--bs)' }, { label: 'Projected', color: 'var(--bs)', dashed: true }])}
        <span class="xsmall muted-2">${market.confidence}% confidence</span></div>`,
    })}
    ${panel({
      title: 'When each trend should peak',
      sub: 'Growing trends, and how long you have before they top out.',
      body: `<div class="col gap-xs">${peaks.map((p) => `
        <a class="mover" href="#/trends/${p.t.id}">
          <div class="mover__name">${esc(p.t.name)}<small>${p.t.type} · scores ${p.t.score}</small></div>
          <div style="width:120px">${meter(Math.max(6, 100 - p.weeks * 6))}</div>
          <div class="small muted" style="min-width:82px;text-align:right">in ~${p.weeks} weeks</div>
        </a>`).join('')}</div>
        ${readMe(['<b>Reading it:</b> a fuller bar means less time left before the trend peaks.'])}`,
    })}
  </div>

  <section class="sec">
    ${sectionHead('Four leading trends, same scale', 'Useful for judging which is really moving fastest.',
      `<a class="btn btn--sm" href="#/trends">All trends</a>`)}
    ${panel({
      body: `${multiLine(combined, { h: 280 })}
        <div class="mt-sm">${chartLegend(combined.map((c) => ({ label: c.name, color: c.color })))}</div>`,
    })}
  </section>

  <section class="sec">
    ${sectionHead('Expected to grow most', 'Ranked by projected gain over the horizon.')}
    <div class="grid g3">${focus.slice(0, 6).map(trendCard).join('')}</div>
  </section>

  <section class="sec">
    ${sectionHead('Expected to decline', 'Worth checking what you already carry here before the next buying window.')}
    <div class="grid g4">${declining.map(trendCard).join('')}</div>
  </section>

  <section class="sec">
    ${sectionHead('Where each trend sits in its life', 'A forecast only means something in the context of the lifecycle stage.')}
    ${lifecycleRail(DB.trends, { describe: true })}
  </section>

  <section class="sec">
    ${panel({
      title: 'How we produce these forecasts',
      sub: 'So you know what you are trusting.',
      body: `<div class="grid g3 gap-sm">
        <div><div class="stat__label">What goes in</div><p class="small muted mt-xs">Weekly product observations: what is in stock, what gets restocked, colour and size changes, price and discount moves, and how widely an attribute appears.</p></div>
        <div><div class="stat__label">How it works</div><p class="small muted mt-xs">We extend the measured trajectory forward, slowed or steepened by the lifecycle stage, and attach a range that widens the further ahead we look.</p></div>
        <div><div class="stat__label">What it cannot do</div><p class="small muted mt-xs">It describes how brands behave, not what shoppers intend. And in this prototype every figure is synthetic demo data.</p></div>
      </div>`,
    })}
  </section>`;
}

export default { view };
