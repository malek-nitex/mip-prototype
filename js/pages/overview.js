/* =============================================================
   pages/overview.js — Market Intelligence Dashboard
   What is happening / growing / declining / next / watch
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc, round, fmtNum, fmtDate, fmtDateShort, sortBy, avg, TODAY, iso } from '../core/util.js';
import { trendChart, multiLine, quadrant, barList, chartLegend } from '../components/charts.js';
import { pageHead, panel, sectionHead, delta, hierarchy, arrowLink, demoTag, lifecyclePill, meter, help, note, steps, readMe } from '../components/ui.js';
import { kpi, trendRow, trendCard, productMini, oppCard, lifecycleRail, trendColor } from './shared.js';

const INSIGHT_ICON = {
  rising: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 17l6-6 4 4 6-7"/><path d="M15 8h5v5"/></svg>',
  warning: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5l8 14H4z"/><path d="M12 10v4M12 17v.5"/></svg>',
  opportunity: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="7"/><path d="M12 9v6M9 12h6"/></svg>',
  product: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 7l6-3 6 3v10l-6 3-6-3z"/><path d="M6 7l6 3 6-3M12 10v10"/></svg>',
  market: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.6 2.5 12.4 0 16-2.5-3.6-2.5-13.4 0-16z"/></svg>',
};

export function insightCard(i) {
  return `<article class="insight" data-kind="${i.kind}">
    <div class="insight__icon">${INSIGHT_ICON[i.kind] || INSIGHT_ICON.market}</div>
    <div class="insight__body">
      <div class="insight__kind">${i.kind}</div>
      <div class="insight__text">${esc(i.title)}</div>
      <div class="insight__evidence">${esc(i.body)}</div>
      <div class="insight__links">${(i.links || []).map((l) => arrowLink(l.label, l.href)).join('')}</div>
    </div>
  </article>`;
}

export function view() {
  const market = DB.market(store.get('marketId')) || DB.market('global');
  const trends = DB.trends;
  const rising = sortBy(trends.filter((t) => t.growth > 0), (t) => t.growth).slice(0, 6);
  const declining = sortBy(trends.filter((t) => t.growth < 0), (t) => t.growth, 'asc').slice(0, 5);
  const emerging = sortBy(trends.filter((t) => t.lifecycle === 'Emerging'), (t) => t.score).slice(0, 3);
  const marketScore = DB.marketSignalScore();
  const products = DB.products;
  const avgBs = round(avg(products, (p) => p.bestseller), 1);
  const avgRec = round(avg(products, (p) => p.recommended), 1);
  const moversUp = DB.topMovers('bs', 'up', 5);
  const moversDown = DB.topMovers('rec', 'down', 4);
  const opps = DB.opportunities.slice(0, 2);
  const hero = products.find((p) => p.isHero);
  const traj = DB.scoreTrajectory();

  const mktPoints = [
    ...market.history.map((h) => ({ label: fmtDateShort(h.date), value: h.value })),
    ...market.forecastSeries.map((f) => ({ label: fmtDateShort(f.date), value: f.value, lo: f.lo, hi: f.hi, forecast: true })),
  ];

  const quadItems = trends.filter((t) => ['Silhouette', 'Fabric', 'Colour'].includes(t.type)).slice(0, 26).map((t) => ({
    label: `${t.name} (${t.type})`, x: t.saturation, y: t.demand, href: `#/trends/${t.id}`,
    color: trendColor(t), extra: `Score ${t.score} · ${t.lifecycle}`,
  }));

  return `
  ${pageHead({
    eyebrow: `Market intelligence · ${market.name}`,
    title: 'Overview',
    desc: 'Start here. This page answers five questions in order: what is happening, what is growing, what is declining, what is likely next, and what deserves your attention today.',
    aside: `${demoTag('Demo data · prototype')}<a class="btn" href="#/reports">Reports</a><a class="btn btn--primary" href="#/opportunities">Opportunities</a>`,
  })}

  <section class="hero">
    <div class="hero__grid">
      <div>
        <div class="eyebrow">Market signal · week ending ${fmtDate(TODAY)}</div>
        <h1>The market is moving toward<br>relaxed volume and warm neutrals.</h1>
        <p>MIP watches how brands actually behave — what they restock, recolour, discount and sell out — then turns that into trends, forecasts and two separate scores for every product.</p>
        <div class="hero__stats">
          <div class="stat"><span class="stat__label">Market trend score ${help('trendScore')}</span><span class="stat__value">${marketScore}</span><span class="stat__sub">${delta(market.growth)} vs 12 weeks ago</span></div>
          <div class="stat"><span class="stat__label">Trends tracked</span><span class="stat__value">${trends.length}</span><span class="stat__sub">${trends.filter((t) => t.lifecycle === 'Growing').length} growing · ${trends.filter((t) => t.lifecycle === 'Declining').length} declining</span></div>
          <div class="stat"><span class="stat__label">Products scored</span><span class="stat__value">${fmtNum(products.length)}</span><span class="stat__sub">across ${DB.brands.length} brands · ${DB.markets.length - 1} markets</span></div>
        </div>
        <div class="hero__cta">
          <a class="btn btn--primary" href="#/trends">Explore trends</a>
          <a class="btn" href="#/products">Product scores</a>
        </div>
      </div>
      <div class="hero__panel">
        <div class="eyebrow" style="margin-bottom:6px">How to use MIP</div>
        <p class="small muted" style="margin-bottom:14px">Every screen follows the same path, from market signal down to a decision.</p>
        <div class="flowstrip">
          <span class="n">Market</span><i>→</i><span class="n">Signals</span><i>→</i><span class="n">Trends</span><i>→</i>
          <span class="n">Forecast</span><i>→</i><span class="n">Products</span><i>→</i>
          <span class="n hi2">Recommended</span><span class="n hi">Bestseller</span><i>→</i>
          <span class="n">Evidence</span><i>→</i><span class="n">Opportunity</span><i>→</i><span class="n">Decision</span>
        </div>
        <div class="mt-md">${steps([
          'Find what is <b>moving</b> in Trends, and where it is heading in Forecast.',
          'Open <b>Products</b> to see which items carry those attributes.',
          `Read the two scores: <b class="recc">Recommended ${avgRec}%</b> tells you what to back next, <b class="bsc">Bestseller ${avgBs}%</b> tells you what is selling.`,
          'Click <b>See the evidence</b> on any score to trace it back to raw observations.',
          'Turn the gap into an action in <b>Opportunities</b>.',
        ])}</div>
        <div class="mt-sm">${note('Hover any <b>?</b> in the interface for a plain-language explanation of that number.', { variant: 'tip', icon: 'tip' })}</div>
      </div>
    </div>
  </section>

  <div class="grid g5">
    ${kpi('Market trend score', marketScore, { sub: `${delta(market.growth)} over 12 weeks`, spark: market.history.map((h) => h.value), color: 'var(--bs)', helpKey: 'trendScore' })}
    ${kpi('Trends growing', trends.filter((t) => t.growth > 10).length, { sub: `of ${trends.length} tracked`, spark: rising[0].history.map((h) => h.value), color: 'var(--up)' })}
    ${kpi('Trends declining', trends.filter((t) => t.growth < 0).length, { sub: 'review your exposure', spark: declining[0] ? declining[0].history.map((h) => h.value) : [1, 2], color: 'var(--down)' })}
    ${kpi('Avg Recommended Score', avgRec, { suffix: '%', sub: 'how much is worth backing', spark: traj.rec, color: 'var(--rec)', helpKey: 'recommended' })}
    ${kpi('Avg Bestseller Score', avgBs, { suffix: '%', sub: 'how much is selling now', spark: traj.bs, color: 'var(--bs)', helpKey: 'bestseller' })}
  </div>

  <div class="grid mt-md" style="grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);align-items:start">
    ${panel({
      title: `Market signal & forecast — ${esc(market.name)}`,
      sub: 'The solid line is what we observed. The dashed line is where it is heading.',
      helpKey: 'forecastBand',
      actions: `<a class="btn btn--sm" href="#/forecast">Full forecast</a>`,
      body: `${trendChart(mktPoints, { h: 268, color: 'var(--bs)', bandColor: 'rgba(162,118,26,.1)', unit: '' })}
        <div class="between mt-sm">
          ${chartLegend([{ label: 'Observed', color: 'var(--bs)' }, { label: 'Forecast', color: 'var(--bs)', dashed: true }])}
          <span class="xsmall muted-2">Confidence ${market.confidence}%</span>
        </div>
        ${readMe(['<b>Reading it:</b> the shaded area is the range the forecast could fall within — it widens the further out you look.'])}`,
    })}
    ${panel({
      title: 'What this means',
      sub: 'The signals above, written out in plain language.',
      actions: `<a class="btn btn--sm" href="#/insights">All insights</a>`,
      body: `<div class="col gap-sm">${DB.insights.slice(0, 4).map(insightCard).join('')}</div>`,
    })}
  </div>

  <section class="sec">
    ${sectionHead('What is growing, what is declining', 'Movement over the last twelve observation weeks. Click any trend to see its full trajectory and forecast.', `<a class="btn btn--sm" href="#/trends">All trends</a>`)}
    <div class="grid g3">
      ${panel({ title: 'Gaining ground', sub: 'Trend scores rising fastest', body: `<div class="movers">${rising.map((t) => trendRow(t)).join('')}</div>` })}
      ${panel({ title: 'Losing ground', sub: 'Worth reviewing what you already carry here', body: `<div class="movers">${declining.map((t) => trendRow(t)).join('')}</div>` })}
      ${panel({
        title: 'Just appearing', sub: 'Early signals — less evidence, higher risk and reward',
        body: `<div class="col gap-sm">${emerging.map((t) => `
          <a class="card card--link" href="#/trends/${t.id}" style="padding:14px 15px">
            <div class="between"><strong>${esc(t.name)}</strong>${lifecyclePill(t.lifecycle)}</div>
            <div class="small muted mt-xs">${esc(t.peakLabel)} · ${t.confidence}% confidence</div>
            <div class="row mt-sm" style="gap:10px">${meter(t.score)}<span class="num small">${t.score}</span>${delta(t.growth)}</div>
          </a>`).join('')}</div>`,
      })}
    </div>
  </section>

  <section class="sec">
    ${sectionHead('Where each trend sits in its life', 'A trend score of 70 means something very different when a trend is emerging than when it is declining. This is that context.', `<a class="btn btn--sm" href="#/forecast">Forecast view</a>`)}
    ${lifecycleRail(DB.trends, { limit: 5, describe: true })}
  </section>

  <section class="sec">
    ${sectionHead('Products on the move', 'Two scores, kept separate. Recommended tells you what is worth backing next; Bestseller tells you what is selling now.', `<a class="btn btn--sm" href="#/products">All product scores</a>`)}
    <div class="grid g3">
      ${panel({ title: 'Selling more than last week', sub: 'Biggest Bestseller Score gains', helpKey: 'bestseller', body: `<div class="movers">${moversUp.map((p, i) => productMini(p, { rank: i + 1 })).join('')}</div>` })}
      ${panel({ title: 'Losing their case', sub: 'Biggest Recommended Score falls', helpKey: 'recommended', body: `<div class="movers">${moversDown.map((p, i) => productMini(p, { rank: i + 1 })).join('')}</div>` })}
      ${panel({
        title: 'Worth a closer look',
        sub: 'Lower Recommended, higher Bestseller — and why',
        helpKey: 'whyTwoScores',
        body: hero ? `
          <div class="row" style="gap:14px;align-items:flex-start">
            <a href="#/products/${hero.id}"><img src="${hero.thumb}" alt="" style="width:88px;border-radius:8px;border:1px solid var(--line)"></a>
            <div style="min-width:0">
              <div class="eyebrow">${esc(hero.brand)}</div>
              <a href="#/products/${hero.id}"><strong class="small">${esc(hero.name)}</strong></a>
              <div class="small muted mt-xs">${hero.currency}${fmtNum(hero.price, 2)} · ${esc(hero.silhouette)}</div>
            </div>
          </div>
          <div class="scorepair mt-sm">
            <div class="scorebox scorebox--rec"><div class="scorebox__label">Recommended</div><div class="scorebox__value">${round(hero.recommended, 0)}<span>%</span></div></div>
            <div class="scorebox scorebox--bs"><div class="scorebox__label">Bestseller</div><div class="scorebox__value">${round(hero.bestseller, 0)}<span>%</span></div></div>
          </div>
          <p class="small muted mt-sm">It is selling well — restocked often and its colours keep being refreshed. But the market is already crowded with this combination, which holds the recommendation back.</p>
          <div class="row gap-xs mt-sm"><button class="btn btn--sm" data-validate="${hero.id}" data-kind="bs">See the evidence</button>${arrowLink('Open product', `#/products/${hero.id}`)}</div>` : '',
      })}
    </div>
  </section>

  <section class="sec">
    ${sectionHead('Where the gaps are', 'The best opportunities sit where demand is high but few competitors have arrived yet.', `<a class="btn btn--sm" href="#/opportunities">Opportunity engine</a>`)}
    <div class="grid" style="grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);align-items:start">
      ${panel({
        title: 'Demand vs saturation', sub: 'Each dot is a tracked attribute. Top-left is the best place to be.',
        helpKey: 'demandSaturation',
        body: quadrant(quadItems, {
          corners: ['Wanted · not crowded', 'Wanted · but crowded', 'Quiet on both counts', 'Crowded and cooling'],
        }) + readMe(['<b>Reading it:</b> up = more wanted, right = more crowded. Hover any dot for its name and scores.']),
      })}
      <div class="col gap-sm">${opps.map((o) => oppCard(o, DB)).join('')}</div>
    </div>
  </section>

  <section class="sec">
    ${sectionHead('Needs your attention', 'Thresholds crossed and scores that moved sharply in the last few days.', `<a class="btn btn--sm" href="#/alerts">All alerts</a>`)}
    <div class="panel">
      ${DB.alerts.slice(0, 5).map((a) => `<a class="alertrow" href="${a.href}">
        <span class="alertrow__icon" style="color:${a.severity === 'negative' ? 'var(--down)' : a.severity === 'positive' ? 'var(--up)' : 'var(--ice)'}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 16v.5"/></svg>
        </span>
        <span><span class="alertrow__title">${esc(a.title)}</span><span class="alertrow__meta"><span>${esc(a.meta)}</span><span>${fmtDate(a.date)}</span></span></span>
        <span class="chip">${esc(a.kind)}</span>
      </a>`).join('')}
    </div>
  </section>`;
}

export default { view };
