/* =============================================================
   pages/opportunities.js — opportunity engine
   ============================================================= */
import DB from '../data/db.js';
import { esc, round, sortBy, fmtDateShort } from '../core/util.js';
import { quadrant, barList, trendChart, chartLegend } from '../components/charts.js';
import { pageHead, panel, sectionHead, delta, demoTag, meter, arrowLink, emptyState, hierarchy, lifecyclePill, help, note, readMe } from '../components/ui.js';
import { oppCard, productMini, trendColor, trendCard } from './shared.js';

export function view(params, query = {}) {
  const filter = query.q || 'all';
  let list = DB.opportunities;
  if (filter === 'white') list = list.filter((o) => o.saturation < 50);
  if (filter === 'strong') list = list.filter((o) => o.forecast === 'Strong');

  const quadItems = DB.opportunities.map((o) => ({
    label: o.title, x: o.saturation, y: o.demand, color: 'var(--opp)',
    href: `#/opportunities/${o.id}`, extra: `Score ${o.score} · ${o.competition} competition`,
  }));

  return `
  ${pageHead({
    eyebrow: 'Decision support',
    title: 'Opportunities',
    desc: 'Gaps in the market where demand is rising but few competitors have arrived. Each one carries the evidence that produced it, so you can judge it yourself.',
    aside: `${demoTag()}
      <div class="seg seg--sm">
        <button class="${filter === 'all' ? 'is-on' : ''}" data-href="#/opportunities">All</button>
        <button class="${filter === 'white' ? 'is-on' : ''}" data-href="#/opportunities?q=white">Least crowded</button>
        <button class="${filter === 'strong' ? 'is-on' : ''}" data-href="#/opportunities?q=strong">Strongest outlook</button>
      </div>
      <button class="btn btn--primary" data-export="opportunities">Export shortlist</button>`,
  })}

  ${note('An opportunity scores high when <b>demand is growing</b>, <b>few competitors</b> cover it, and we have <b>enough evidence</b> to be confident. Open any card to see the full reasoning.', { variant: 'info' })}

  <div class="grid g4 mt-sm">
    <div class="card"><div class="stat"><span class="stat__label">Open opportunities</span><span class="stat__value">${DB.opportunities.length}</span><span class="stat__sub">refreshed every week</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Average score ${help('opportunity')}</span><span class="stat__value">${Math.round(DB.opportunities.reduce((s, o) => s + o.score, 0) / DB.opportunities.length)}</span><span class="stat__sub">out of 100</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Uncrowded gaps</span><span class="stat__value">${DB.opportunities.filter((o) => o.saturation < 50).length}</span><span class="stat__sub">wanted, few competitors</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Average confidence ${help('confidence')}</span><span class="stat__value">${Math.round(DB.opportunities.reduce((s, o) => s + o.confidence, 0) / DB.opportunities.length)}<small>%</small></span><span class="stat__sub">how sure we are</span></div></div>
  </div>

  <section class="sec">
    ${sectionHead('Demand against competition', 'Which corner an opportunity sits in tells you what to do about it.')}
    <div class="grid" style="grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);align-items:start">
      ${panel({ helpKey: 'demandSaturation', body: quadrant(quadItems, {
        corners: ['Wanted · not crowded', 'Wanted · but crowded', 'Quiet on both counts', 'Crowded and cooling'],
      }) + readMe(['<b>Reading it:</b> higher up = more wanted. Further right = more competitors. Top-left is where you want to be.']) })}
      ${panel({
        title: 'What each corner means',
        body: hierarchy([
          ['Top left', '<b>Wanted, not crowded.</b> The best position. Move before competitors arrive.'],
          ['Top right', '<b>Wanted, but crowded.</b> Demand is proven — you need a reason to be chosen: price, fabric or detail.'],
          ['Bottom left', '<b>Quiet on both counts.</b> Early or niche. Wait for the trend to confirm before committing.'],
          ['Bottom right', '<b>Crowded and cooling.</b> Reduce what you already carry here.'],
        ]) + `<div class="mt-md">${note('The score blends demand, how uncrowded it is, growth rate and confidence into one number out of 100.')}</div>`,
      })}
    </div>
  </section>

  <section class="sec">
    ${sectionHead('Ranked opportunities', `${list.length} matching this view, strongest first.`)}
    ${list.length ? `<div class="grid g2">${list.map((o) => oppCard(o, DB)).join('')}</div>`
      : emptyState('Nothing in this view', 'Try switching back to All to see every open opportunity.', '<a class="btn btn--primary" href="#/opportunities">Show all</a>')}
  </section>`;
}

export function detail({ id }) {
  const o = DB.opportunity(id);
  if (!o) return emptyState('Opportunity not found', 'This opportunity is not part of the prototype dataset.', '<a class="btn" href="#/opportunities">Back to opportunities</a>');
  const trends = o.trendIds.map((t) => DB.trend(t)).filter(Boolean);
  const products = o.productIds.map((p) => DB.product(p)).filter(Boolean);
  const lead = trends[0];

  return `
  <div class="row gap-xs" style="margin-bottom:16px">
    <a class="small muted" href="#/opportunities">← All opportunities</a><span class="spacer"></span>${demoTag()}
  </div>

  ${pageHead({
    eyebrow: `Opportunity · ${esc(DB.market(o.marketId)?.name || 'Global')} · horizon ${esc(o.horizon)}`,
    title: esc(o.title),
    desc: `${o.attrs.map(esc).join(' + ')} in ${esc(o.categoryId)} — ${o.competition.toLowerCase()} competition, ${o.forecast.toLowerCase()} forecast at ${o.confidence}% confidence.`,
    aside: `<button class="btn" data-export="opportunity">Export</button><button class="btn btn--primary" data-shortlist="${o.id}">Add to shortlist</button>`,
  })}

  <div class="grid g5">
    <div class="card"><div class="stat"><span class="stat__label">Opportunity score ${help('opportunity')}</span><span class="stat__value oppc">${o.score}<small>/100</small></span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Demand growth</span><span class="stat__value">${o.growth > 0 ? '+' : ''}${o.growth}<small>%</small></span><span class="stat__sub">and rising</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Competition ${help('saturation')}</span><span class="stat__value" style="font-size:27px">${esc(o.competition)}</span><span class="stat__sub">${o.saturation}/100 covered</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Outlook ${help('forecast')}</span><span class="stat__value" style="font-size:27px">${esc(o.forecast)}</span><span class="stat__sub">over ${esc(o.horizon)}</span></div></div>
    <div class="card"><div class="stat"><span class="stat__label">Confidence ${help('confidence')}</span><span class="stat__value">${o.confidence}<small>%</small></span><span class="stat__sub">how sure we are</span></div></div>
  </div>

  <div class="grid mt-md" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);align-items:start">
    ${panel({
      title: 'Why this is an opportunity', sub: 'The evidence, in the order we checked it.',
      body: `<ul class="evidence">${o.evidence.map((e) => `<li><i>▹</i><span>${esc(e)}</span></li>`).join('')}</ul>
        <div class="mt-md">${note(`<b>Suggested next step:</b> ${esc(o.action)}`, { variant: 'tip', icon: 'tip' })}</div>`,
    })}
    ${panel({
      title: 'What builds the score', sub: 'Each part, out of 100.',
      body: barList([
        { label: 'Demand', value: o.demand, color: 'var(--opp)' },
        { label: 'Room in market', value: 100 - o.saturation, color: 'var(--opp)' },
        { label: 'Growth rate', value: Math.max(0, o.growth * 2), color: 'var(--up)' },
        { label: 'Confidence', value: o.confidence, color: 'var(--ice)' },
        { label: 'Already selling', value: Math.round(products.reduce((s, p) => s + p.bestseller, 0) / Math.max(products.length, 1)), color: 'var(--bs)' },
        { label: 'Worth backing', value: Math.round(products.reduce((s, p) => s + p.recommended, 0) / Math.max(products.length, 1)), color: 'var(--rec)' },
      ], { max: 100, valueFmt: (v) => `${v}`, labelWidth: 150 }) + `
      <div class="mt-md"><div class="stat__label">Where the price should sit</div><p class="small mt-xs"><b>${esc(o.priceBand)}</b> — the range where similar products sell best.</p></div>`,
    })}
  </div>

  ${lead ? `<section class="sec">
    ${sectionHead('Market trend behind the opportunity', 'Trend → attribute → products → scores.')}
    <div class="chain">
      <div class="chain__node"><div class="chain__kind">Market trend</div><div class="chain__title"><a href="#/trends/${lead.id}">${esc(lead.name)}</a></div><div class="chain__meta">${delta(lead.growth)} · ${esc(lead.lifecycle)}</div></div>
      <div class="chain__arrow">→</div>
      <div class="chain__node"><div class="chain__kind">Attributes</div><div class="chain__title">${o.attrs.map(esc).join(' + ')}</div><div class="chain__meta">Penetration ${lead.penetration}%</div></div>
      <div class="chain__arrow">→</div>
      <div class="chain__node"><div class="chain__kind">Products</div><div class="chain__title">${products.length} matched</div><div class="chain__meta">${esc(o.categoryId)} · ${esc(o.segmentId)}</div></div>
      <div class="chain__arrow">→</div>
      <div class="chain__node" style="border-color:var(--opp)"><div class="chain__kind" style="color:var(--opp)">Opportunity</div><div class="chain__title">${o.score}/100</div><div class="chain__meta">${esc(o.competition)} competition</div></div>
    </div>
    <div class="grid g3 mt-md">${trends.map(trendCard).join('')}</div>
  </section>` : ''}

  <section class="sec">
    ${sectionHead('Product evidence', 'Existing products supporting this opportunity, with both scores intact.',
      `<a class="btn btn--sm" href="#/products">All product scores</a>`)}
    ${panel({ body: `<div class="movers">${products.map((p, i) => productMini(p, { rank: i + 1 })).join('')}</div>` })}
  </section>`;
}

export default { view, detail };
