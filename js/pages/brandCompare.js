/* =============================================================
   pages/brandCompare.js — Brand Comparison
   Target brand vs. a set of comparison brands, across assortment
   structure, price, trend relevance and creative distributions.
   ============================================================= */
import DB from '../data/db.js';
import { esc, round, sortBy, initials, clamp, avg, rng, randInt } from '../core/util.js';
import { groupedBars, hStackBar, donut } from '../components/charts.js';
import { pageHead, panel, sectionHead, delta, demoTag, help } from '../components/ui.js';
import { CATEGORIES, COLORS } from '../data/taxonomy.js';

/* distinct series colour per brand slot — target always first */
const SERIES = ['#E4572E', '#2E86AB', '#8E44AD', '#3F7D54', '#B4674B'];

const median = (arr) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/* Rank a categorical field into [{name,count,share,growth}] */
function dist(ps, keyFn, brandId, topN = 6) {
  const map = new Map();
  ps.forEach((p) => {
    const v = keyFn(p);
    (Array.isArray(v) ? v : [v]).forEach((k) => {
      if (k == null) return;
      map.set(k, (map.get(k) || 0) + 1);
    });
  });
  const total = ps.length || 1;
  return sortBy([...map.entries()].map(([name, count]) => {
    const r = rng(`bc|${brandId}|${name}`);
    return { name, count, share: round((count / total) * 100, 0), growth: randInt(r, -18, 32) };
  }), (x) => x.count).slice(0, topN);
}

/* per-brand aggregate used across every panel */
function brandStats(brand, catId) {
  let ps = DB.products.filter((p) => p.brandId === brand.id);
  if (catId && catId !== 'all') ps = ps.filter((p) => p.categoryId === catId);
  const prices = ps.map((p) => p.price);
  const r = rng(`bc-rel|${brand.id}|${catId || 'all'}`);
  const base = avg(ps, (p) => p.alignment);
  const relevance = {
    'Top Themes': clamp(Math.round(base + randInt(r, -6, 8)), 25, 98),
    'Top Colours': clamp(Math.round(base + randInt(r, -10, 12)), 25, 98),
    'Top Graphics': clamp(Math.round(base + randInt(r, -14, 6)), 20, 95),
    'Top Silhouettes': clamp(Math.round(base + randInt(r, -8, 12)), 25, 98),
    'Top Details': clamp(Math.round(base + randInt(r, -12, 8)), 20, 95),
  };
  return {
    brand,
    products: ps.length,
    newness: brand.newness,
    growth: brand.growth,
    avgPrice: round(avg(prices), 0),
    medianPrice: round(median(prices), 0),
    byCategory: CATEGORIES.map((c) => ({ id: c.id, name: c.name, count: ps.filter((p) => p.categoryId === c.id).length })),
    colors: dist(ps, (p) => p.colors.map((c) => c.name), brand.id, 6),
    graphics: dist(ps, (p) => p.pattern, brand.id, 6),
    details: dist(ps, (p) => p.detail, brand.id, 6),
    silhouettes: dist(ps, (p) => p.silhouette, brand.id, 6),
    relevance,
  };
}

const colorHex = (name) => COLORS.find((c) => c.name === name)?.hex || 'var(--ink-4)';

/* legend for common-vs-unique used by every distribution panel */
function cuLegend() {
  return `<div class="cu-legend">
    <span><i class="cu-dot cu-dot--common"></i>Also in target</span>
    <span><i class="cu-dot cu-dot--unique"></i>Only this brand</span>
  </div>`;
}

/* one distribution column (colours / graphics / details / silhouettes) */
function distColumn(stat, isTarget, targetKeys, { dot = 'bar', swatch = false } = {}) {
  const rows = (swatch ? stat.colors : stat[stat.__field]);
  return `<div class="bc-col">
    <div class="bc-col__head">
      <span class="brandlogo brandlogo--sm">${initials(stat.brand.name)}</span>
      <div class="bc-col__id">
        <b>${esc(stat.brand.name)}</b>
        <small>${stat.products} products · ${rows.length} types</small>
      </div>
      ${isTarget ? '<span class="bc-target">TARGET</span>' : ''}
    </div>
    <div class="bc-col__rows">
      ${rows.map((it) => {
        const common = isTarget ? true : targetKeys.has(it.name);
        return `<div class="bc-item ${isTarget ? '' : common ? 'is-common' : 'is-unique'}">
          <span class="bc-item__mark" style="background:${swatch ? colorHex(it.name) : (isTarget ? 'var(--ink-3)' : common ? 'var(--up)' : 'var(--down)')}"></span>
          <div class="bc-item__name"><b>${esc(it.name)}</b><small>${it.count} products</small></div>
          <span class="bc-item__share">${it.share}%</span>
          ${delta(it.growth)}
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function distSection(title, sub, field, stats, targetStat, helpKey) {
  const targetKeys = new Set(targetStat[field].map((x) => x.name));
  return `<section class="sec">
    ${sectionHead(title, sub, cuLegend())}
    <div class="grid g3 bc-dist">
      ${stats.map((s) => { s.__field = field; return distColumn(s, s.brand.id === targetStat.brand.id, targetKeys); }).join('')}
    </div>
  </section>`;
}

export function view(params, query = {}) {
  const all = DB.brands;
  const targetId = query.target && DB.brand(query.target) ? query.target : 'uniqlo';
  const target = DB.brand(targetId) || all[0];
  const withIds = (query.with ? query.with.split(',') : ['mands', 'cos'])
    .filter((id) => id !== targetId && DB.brand(id));
  const compareIds = withIds.length ? withIds.slice(0, 4) : all.filter((b) => b.id !== targetId).slice(0, 2).map((b) => b.id);
  const catId = query.cat || 'all';

  const chosen = [target, ...compareIds.map((id) => DB.brand(id))];
  const stats = chosen.map((b) => brandStats(b, catId));
  const targetStat = stats[0];
  const colorOf = (i) => SERIES[i % SERIES.length];

  /* controls: comparison-brand toggle + category filter */
  const available = all.filter((b) => b.id !== targetId);
  const currentHref = (t, w, c) => `#/brand-compare?target=${t}&with=${w.join(',')}&cat=${c}`;

  const brandChips = compareIds.map((id, i) => {
    const b = DB.brand(id);
    const rest = compareIds.filter((x) => x !== id);
    return `<a class="bc-chip" style="--sc:${colorOf(i + 1)}" href="${currentHref(targetId, rest, catId)}" title="Remove ${esc(b.name)}">
      <span class="brandlogo brandlogo--sm">${initials(b.name)}</span>${esc(b.name)}<span class="bc-chip__x">✕</span></a>`;
  }).join('');

  const addOptions = available.filter((b) => !compareIds.includes(b.id));

  return `
  ${pageHead({
    title: 'Brand Comparison',
    cls: 'pagehead--feed',
    aside: `${demoTag()}<button class="btn btn--primary" data-export="brand-comparison">Export</button>`,
  })}

  <div class="bc-bar">
    <div class="bc-bar__group">
      <span class="bc-bar__lbl">Target brand ${help('brandCompare')}</span>
      <div class="row gap-xs">
        <select class="select select--sm" data-nav-select="${currentHref('%s', compareIds, catId)}">
          ${all.map((b) => `<option value="${b.id}" ${b.id === targetId ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
        </select>
        <span class="bc-target">TARGET</span>
      </div>
    </div>
    <div class="bc-bar__group bc-bar__group--grow">
      <span class="bc-bar__lbl">Comparing with</span>
      <div class="row gap-xs" style="flex-wrap:wrap">
        ${brandChips || '<span class="muted small">Add a brand to compare →</span>'}
        ${addOptions.length && compareIds.length < 4 ? `<select class="select select--sm bc-add" data-nav-select="${currentHref(targetId, [...compareIds, '%s'], catId)}">
          <option value="">+ Add brand</option>
          ${addOptions.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}
        </select>` : ''}
      </div>
    </div>
    <div class="bc-bar__group">
      <span class="bc-bar__lbl">Category</span>
      <select class="select select--sm" data-nav-select="${currentHref(targetId, compareIds, '%s')}">
        <option value="all" ${catId === 'all' ? 'selected' : ''}>All categories</option>
        ${CATEGORIES.map((c) => `<option value="${c.id}" ${catId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
      </select>
    </div>
  </div>

  <section class="sec">
    ${sectionHead('Brands overview', 'Active products and how fast each brand is introducing newness.')}
    <div class="grid g${Math.min(chosen.length, 4)} bc-overview">
      ${stats.map((s, i) => `<div class="card bc-ocard" style="--sc:${colorOf(i)}">
        <div class="bc-ocard__head">
          <span class="brandlogo" style="background:${colorOf(i)}1a;color:${colorOf(i)}">${initials(s.brand.name)}</span>
          <div>
            <b>${esc(s.brand.name)}</b>
            <div class="xsmall muted-2">${esc(s.brand.tier)} · ${esc(s.brand.country)}</div>
          </div>
          ${i === 0 ? '<span class="bc-target">TARGET</span>' : ''}
        </div>
        <div class="grid g2 gap-xs mt-sm">
          <div><div class="stat__label">Active products</div><div class="strong big">${s.products}</div></div>
          <div><div class="stat__label">New lines</div><div class="strong big">${delta(s.newness)}</div></div>
        </div>
      </div>`).join('')}
    </div>
  </section>

  <div class="grid g1">
    ${panel({
      title: 'Product category distribution', sub: 'Assortment size and where each brand concentrates its range.',
      body: hStackBar(stats.map((s) => ({
        label: s.brand.name,
        sub: `${s.products} products`,
        segments: s.byCategory.filter((c) => c.count).map((c, ci) => ({
          label: c.name, value: c.count,
          color: `hsl(${(ci * 41) % 360} 42% ${58 - (ci % 3) * 6}%)`,
        })),
      }))),
    })}
    ${panel({
      title: 'Price comparison', sub: 'Average and median price position across the selected brands.',
      body: groupedBars(
        stats.map((s) => ({ label: s.brand.name })),
        [
          { name: 'Average price', color: '#B4674B', values: stats.map((s) => s.avgPrice) },
          { name: 'Median price', color: '#D8B49C', values: stats.map((s) => s.medianPrice) },
        ],
        { unit: '', valueFmt: (v) => `£${round(v, 0)}` },
      ),
    })}
  </div>

  <section class="sec">
    ${sectionHead('Trend relevance', 'How closely each brand tracks the market across the key creative dimensions (0–100).')}
    ${panel({
      body: groupedBars(
        ['Top Themes', 'Top Colours', 'Top Graphics', 'Top Silhouettes', 'Top Details'].map((d) => ({ label: d })),
        stats.map((s, i) => ({
          name: s.brand.name, color: colorOf(i),
          values: ['Top Themes', 'Top Colours', 'Top Graphics', 'Top Silhouettes', 'Top Details'].map((d) => s.relevance[d]),
        })),
        { h: 220, max: 100 },
      ),
    })}
  </section>

  <section class="sec">
    ${sectionHead('Colour distribution comparison', 'The palette each brand leans on, and how much of it overlaps with the target.', cuLegend())}
    <div class="grid g3 bc-dist">
      ${stats.map((s, i) => {
        const isTarget = i === 0;
        const targetColors = new Set(targetStat.colors.map((x) => x.name));
        return `<div class="bc-col">
          <div class="bc-col__head">
            <span class="brandlogo brandlogo--sm">${initials(s.brand.name)}</span>
            <div class="bc-col__id"><b>${esc(s.brand.name)}</b><small>${s.products} products</small></div>
            ${isTarget ? '<span class="bc-target">TARGET</span>' : ''}
          </div>
          <div class="bc-col__donut">
            ${donut(s.colors.map((c) => ({ label: c.name, value: c.count, color: colorHex(c.name) })), {
              centerTop: `<b>${s.colors.length}</b>`, centerBottom: 'colours',
            })}
          </div>
          <div class="bc-col__rows">
            ${s.colors.map((c) => {
              const common = isTarget ? true : targetColors.has(c.name);
              return `<div class="bc-item ${isTarget ? '' : common ? 'is-common' : 'is-unique'}">
                <span class="bc-item__mark" style="background:${colorHex(c.name)}"></span>
                <div class="bc-item__name"><b>${esc(c.name)}</b><small>${c.count} products</small></div>
                <span class="bc-item__share">${c.share}%</span>${delta(c.growth)}
              </div>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>
  </section>

  ${distSection('Graphic distribution comparison', 'Prints and patterns each brand uses most.', 'graphics', stats, targetStat)}
  ${distSection('Details distribution comparison', 'Construction and finishing details across the range.', 'details', stats, targetStat)}
  ${distSection('Silhouette distribution comparison', 'The garment shapes each brand builds its range around.', 'silhouettes', stats, targetStat)}
  `;
}

export default { view };
