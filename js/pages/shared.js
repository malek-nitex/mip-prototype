/* =============================================================
   pages/shared.js — fragments reused across pages
   ============================================================= */
import { esc, round, fmtNum, fmtDateShort, sortBy } from '../core/util.js';
import { sparkline, trendChart, barList } from '../components/charts.js';
import { delta, lifecyclePill, meter, arrowLink, help } from '../components/ui.js';
import { LIFECYCLE_DESC } from '../components/glossary.js';

export const trendColor = (t) => (t.hex ? t.hex : t.growth >= 12 ? 'var(--up)' : t.growth < 0 ? 'var(--down)' : 'var(--bs)');

/**
 * Pick the strongest trends while keeping the selection readable:
 * signal strength = score + growth momentum, capped per lifecycle stage and type
 * so a lead grid never shows eight of the same thing.
 */
export function diversify(trends, n = 8, { perStage = 2, perType = 2 } = {}) {
  const ranked = sortBy(trends, (t) => t.score * 0.55 + t.growth * 1.3);
  const stage = {}, type = {}, out = [];
  for (const t of ranked) {
    if (out.length >= n) break;
    if ((stage[t.lifecycle] || 0) >= perStage) continue;
    if ((type[t.type] || 0) >= perType) continue;
    stage[t.lifecycle] = (stage[t.lifecycle] || 0) + 1;
    type[t.type] = (type[t.type] || 0) + 1;
    out.push(t);
  }
  for (const t of ranked) { if (out.length >= n) break; if (!out.includes(t)) out.push(t); }
  return out;
}

export function trendSpark(t) {
  return sparkline(t.history.map((h) => h.value), { h: 26, color: trendColor(t) });
}

export function trendRow(t, { showType = true } = {}) {
  return `<a class="mover" href="#/trends/${t.id}">
    <div class="mover__name">
      ${t.hex ? `<span class="swatchdot" style="background:${t.hex};display:inline-block;vertical-align:-2px;margin-right:7px"></span>` : ''}${esc(t.name)}
      <small>${showType ? `${t.type} · ` : ''}${t.lifecycle} · score ${t.score}</small>
    </div>
    <div style="width:88px">${trendSpark(t)}</div>
    <div style="text-align:right;min-width:60px">${delta(t.growth)}</div>
  </a>`;
}

export function trendCard(t) {
  const pts = [
    ...t.history.slice(-14).map((h) => ({ label: fmtDateShort(h.date), value: h.value })),
    ...t.forecastSeries.map((f) => ({ label: fmtDateShort(f.date), value: f.value, lo: f.lo, hi: f.hi, forecast: true })),
  ];
  const color = trendColor(t);
  return `<a class="card trendcard card--link" href="#/trends/${t.id}">
    <div class="trendcard__head">
      <div>
        <div class="trendcard__type">${esc(t.type)}</div>
        <div class="trendcard__name">${t.hex ? `<span class="swatchdot" style="background:${t.hex};display:inline-block;vertical-align:0;margin-right:8px"></span>` : ''}${esc(t.name)}</div>
      </div>
      ${lifecyclePill(t.lifecycle)}
    </div>
    <div style="margin:-4px -6px">${trendChart(pts, { h: 128, color, showAxis: false, bandColor: t.hex ? `${t.hex}26` : 'rgba(26,26,25,.05)' })}</div>
    <div class="trendcard__metrics">
      <div class="tmetric"><span>Trend score</span><b>${t.score}</b></div>
      <div class="tmetric"><span>Growth (12 wks)</span><b>${delta(t.growth)}</b></div>
      <div class="tmetric"><span>Heading</span><b class="small">${esc(t.forecast)}</b></div>
      <div class="tmetric"><span>Confidence</span><b>${t.confidence}%</b></div>
    </div>
  </a>`;
}

export function productMini(p, { rank } = {}) {
  return `<a class="mover" href="#/products/${p.id}">
    <div class="row" style="gap:10px;min-width:0">
      ${rank ? `<span class="rank" style="font-family:var(--f-display);color:var(--ink-4);width:22px">${rank}</span>` : ''}
      <img src="${p.thumb}" alt="" style="width:34px;height:44px;object-fit:cover;border-radius:4px;border:1px solid var(--line)">
      <div class="mover__name truncate">${esc(p.name)}<small>${esc(p.brand)} · ${esc(p.category)}</small></div>
    </div>
    <div style="min-width:96px">
      <div class="dual__row dual__row--bs"><span class="dual__key">Best</span>${meter(p.bestseller, 'meter--bs')}<span class="dual__num">${round(p.bestseller, 0)}</span></div>
      <div class="dual__row dual__row--rec" style="margin-top:4px"><span class="dual__key">Rec</span>${meter(p.recommended, 'meter--rec')}<span class="dual__num">${round(p.recommended, 0)}</span></div>
    </div>
    <div style="text-align:right;min-width:58px">${delta(p.deltaBs, { unit: '' })}</div>
  </a>`;
}

export function oppCard(o, DB) {
  return `<article class="oppcard">
    <div class="oppcard__head">
      <div>
        <div class="oppcard__title"><a href="#/opportunities/${o.id}">${esc(o.title)}</a></div>
        <div class="oppcard__sub">${o.attrs.map(esc).join(' + ')} · ${esc(DB.market(o.marketId)?.name || 'Global')} · horizon ${esc(o.horizon)}</div>
      </div>
      <div class="oppcard__score"><b class="oppc">${o.score}</b><span>Opportunity score</span></div>
    </div>
    <div class="oppcard__metrics">
      <div><div class="stat__label">Demand growth</div><div class="strong">${delta(o.growth)}</div></div>
      <div><div class="stat__label">Competition</div><div class="strong">${esc(o.competition)}</div></div>
      <div><div class="stat__label">Forecast</div><div class="strong">${esc(o.forecast)}</div></div>
      <div><div class="stat__label">Confidence</div><div class="strong">${o.confidence}%</div></div>
    </div>
    <div class="oppcard__body">
      <div class="eyebrow" style="margin-bottom:9px">Why this is an opportunity</div>
      <ul class="evidence">${o.evidence.slice(0, 3).map((e) => `<li><i>▹</i><span>${esc(e)}</span></li>`).join('')}</ul>
      <div class="row gap-xs mt-sm">${arrowLink('Open opportunity', `#/opportunities/${o.id}`)}</div>
    </div>
  </article>`;
}

export function kpi(label, value, { sub = '', spark = null, color = 'var(--ink-3)', suffix = '', helpKey = '' } = {}) {  return `<div class="card kpi">
    <div class="stat">
      <span class="stat__label">${esc(label)}${helpKey ? help(helpKey) : ''}</span>
      <span class="stat__value">${value}${suffix ? `<small>${suffix}</small>` : ''}</span>
      ${sub ? `<span class="stat__sub">${sub}</span>` : ''}
    </div>
    ${spark ? `<div class="kpi__spark">${sparkline(spark, { h: 34, color })}</div>` : ''}
  </div>`;
}

export function lifecycleRail(trends, { limit = 5, describe = false } = {}) {
  const stages = ['Emerging', 'Growing', 'Peak', 'Stable', 'Declining'];
  return `<div class="lifecycle">${stages.map((st) => {
    const items = sortBy(trends.filter((t) => t.lifecycle === st), (t) => t.score).slice(0, limit);
    return `<div class="lcstage" data-lc="${st}">
      <div class="lcstage__head">
        <span class="lcstage__name">${st}</span>
        <span class="xsmall muted-2">${trends.filter((t) => t.lifecycle === st).length}</span>
      </div>
      ${describe ? `<div class="lcstage__desc">${esc(LIFECYCLE_DESC[st])}</div>` : ''}
      <div class="lcstage__items">
        ${items.map((t) => `<a class="lcitem" href="#/trends/${t.id}">
          <span class="truncate">${t.hex ? `<span class="swatchdot" style="background:${t.hex};display:inline-block;vertical-align:-2px;margin-right:6px"></span>` : ''}${esc(t.name)}</span><b>${t.score}</b>
        </a>`).join('') || '<div class="xsmall muted-2">Nothing at this stage</div>'}
      </div>
    </div>`;
  }).join('')}</div>`;
}

export function attributeTable(trends) {  return `<div class="tablewrap"><div class="tablescroll"><table class="tbl trendtable">
    <thead><tr>
      <th>Attribute</th><th>Trend score</th><th>Growth</th><th>Momentum</th>
      <th>Forecast</th><th>Confidence</th><th>Penetration</th><th>Lifecycle</th><th></th>
    </tr></thead>
    <tbody>${trends.map((t) => `<tr>
      <td><div class="tname">${t.hex ? `<span class="swatchdot" style="background:${t.hex};display:inline-block;vertical-align:-2px;margin-right:8px"></span>` : ''}<a href="#/trends/${t.id}">${esc(t.name)}</a><small>${esc(t.type)}${t.code ? ` · ${esc(t.code)}` : ''}</small></div></td>
      <td style="width:130px"><div class="row gap-xs">${meter(t.score)}<span class="num">${t.score}</span></div></td>
      <td>${delta(t.growth)}</td>
      <td class="muted">${esc(t.momentum)}</td>
      <td>${esc(t.forecast)}</td>
      <td class="num">${t.confidence}%</td>
      <td class="num muted">${t.penetration}%</td>
      <td>${lifecyclePill(t.lifecycle)}</td>
      <td style="width:90px">${sparkline(t.history.map((h) => h.value), { h: 24, color: trendColor(t) })}</td>
    </tr>`).join('')}</tbody>
  </table></div></div>`;
}
