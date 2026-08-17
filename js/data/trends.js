/* =============================================================
   data/trends.js — trend, forecast & lifecycle generation
   Deterministic synthetic data (prototype only).
   ============================================================= */
import { rng, rand, randInt, pick, pickN, clamp, round, slug, addDays, iso, TODAY } from '../core/util.js';
import { CATEGORIES, SILHOUETTES, COLORS, MATERIALS, PRINTS, DETAILS, MARKETS, BRANDS, LIFECYCLE } from './taxonomy.js';

const HIST_WEEKS = 26;
const FCST_WEEKS = 12;

/* trajectory shapes per lifecycle stage: t in 0..1 across history, then forecast */
const SHAPES = {
  Emerging:  { start: 22, end: 45, curve: (t) => Math.pow(t, 1.6), fcst: 1.5,  conf: [72, 84] },
  Growing:   { start: 38, end: 71, curve: (t) => Math.pow(t, 1.2), fcst: 1.0, conf: [80, 92] },
  Peak:      { start: 54, end: 88, curve: (t) => Math.sin(t * Math.PI * 0.5), fcst: 0.12, conf: [83, 94] },
  Stable:    { start: 62, end: 68, curve: (t) => t, fcst: 0.02, conf: [78, 90] },
  Declining: { start: 78, end: 48, curve: (t) => t, fcst: 0.9, conf: [70, 86] },
};

const MOMENTUM = (g) => (g >= 22 ? 'High' : g >= 9 ? 'Moderate' : g >= 0 ? 'Steady' : 'Cooling');
const FORECAST_LABEL = (lc, g) => {
  if (lc === 'Declining') return 'Declining';
  if (lc === 'Stable') return 'Stable';
  if (lc === 'Peak') return g > 6 ? 'Peaking' : 'Plateauing';
  return g > 24 ? 'Strong rise' : 'Rising';
};

function series(r, lc) {
  const s = SHAPES[lc];
  const noise = () => (r() - 0.5) * 3.6;
  // per-trend variance so trends in the same stage do not all land on one score
  const start = s.start + (r() - 0.5) * 14;
  const end = clamp(s.end + (r() - 0.5) * 16, 12, 94);
  const hist = [];
  for (let i = 0; i < HIST_WEEKS; i++) {
    const t = i / (HIST_WEEKS - 1);
    const v = clamp(start + (end - start) * s.curve(t) + noise(), 4, 99);
    hist.push({ date: iso(addDays(TODAY, -(HIST_WEEKS - 1 - i) * 7)), value: round(v, 1) });
  }
  const last = hist[hist.length - 1].value;
  const slope = (last - hist[Math.max(0, HIST_WEEKS - 9)].value) / 8;
  const fc = [];
  for (let i = 1; i <= FCST_WEEKS; i++) {
    const drift = slope * s.fcst * i * (1 - i / (FCST_WEEKS * 2.6));
    const v = clamp(last + drift + (r() - 0.5) * 1.6, 4, 99);
    const spread = 2.2 + i * 0.92;
    fc.push({
      date: iso(addDays(TODAY, i * 7)),
      value: round(v, 1),
      lo: round(clamp(v - spread, 0, 100), 1),
      hi: round(clamp(v + spread, 0, 100), 1),
    });
  }
  return { hist, fc };
}

const DRIVERS = {
  Silhouette: [
    'Volume is migrating from fitted to relaxed blocks across mid-market assortments',
    'Repeat replenishment on this block in the last 3 observation windows',
    'Sub-brand adoption widening beyond the original launch category',
  ],
  Colour: [
    'Colour is entering assortments as an accent before becoming a core option',
    'New colourway drops recorded across multiple retailers in the window',
    'Strong pairing performance with neutral core palettes',
  ],
  Fabric: [
    'Fabric substitution observed in existing bestselling bodies',
    'Seasonal transition assortments are over-indexing on this fabric',
    'Price architecture supports the fabric at mid-market entry points',
  ],
  Category: [
    'Category depth increasing while option count stays flat — a curation signal',
    'Discount resistance improving versus the same window last season',
    'Cross-brand launch cadence accelerating',
  ],
  Print: ['Print scale is enlarging season over season', 'Placement prints re-entering after two flat windows', 'Print penetration rising in entry price bands'],
  Detail: ['Detail is spreading from premium into mass tiers', 'Construction detail retained through markdown cycles', 'Detail appears in newly launched core bodies'],
  Product: ['Multiple brands converging on the same body and fabric combination', 'Sustained replenishment across the leading options', 'Stockouts concentrated in core sizes'],
};

const RISKS = [
  'Adoption is concentrated in three brands — a pull-back would soften the signal quickly.',
  'Growth is partly driven by option count rather than depth; monitor replenishment.',
  'Confidence narrows after week 8 of the forecast horizon.',
  'Price compression at entry level could shorten the commercial window.',
];

const CONCEPTS = [
  { name: 'Oversized Tailoring', type: 'Product', lc: 'Growing', attrs: ['Oversized', 'Wool Blend', 'Tailoring'] },
  { name: 'Linen Shirting Revival', type: 'Product', lc: 'Peak', attrs: ['Relaxed', 'Linen', 'Shirts'] },
  { name: 'Barrel Leg Denim', type: 'Product', lc: 'Emerging', attrs: ['Wide Leg', 'Denim 12oz', 'Denim'] },
  { name: 'Knitted Co-ord Sets', type: 'Product', lc: 'Growing', attrs: ['Relaxed', 'Merino Wool', 'Sets'] },
  { name: 'Utility Outerwear', type: 'Product', lc: 'Stable', attrs: ['Utility', 'Recycled Polyester', 'Outerwear'] },
  { name: 'Fitted Micro Shirting', type: 'Product', lc: 'Declining', attrs: ['Slim Fit', 'Cotton Poplin', 'Shirts'] },
  { name: 'Column Slip Dressing', type: 'Product', lc: 'Growing', attrs: ['Column', 'Viscose Crepe', 'Dresses'] },
  { name: 'Heavyweight Jersey', type: 'Product', lc: 'Peak', attrs: ['Boxy', 'Cotton Jersey', 'T-Shirts'] },
];

function buildTrend({ id, name, type, attrValue, lc, hex, code, family }, seedSalt = '') {
  const r = rng(`trend|${id}|${seedSalt}`);
  const { hist, fc } = series(r, lc);
  const current = hist[hist.length - 1].value;
  const prior = hist[HIST_WEEKS - 13].value;
  // clamp so low-base emerging trends cannot report implausible growth
  const growth = round(clamp(((current - prior) / Math.max(prior, 1)) * 100, -55, 78), 0);
  const forecastEnd = fc[fc.length - 1].value;
  const fGrowth = round(clamp(((forecastEnd - current) / Math.max(current, 1)) * 100, -40, 45), 0);
  const s = SHAPES[lc];
  const confidence = randInt(r, s.conf[0], s.conf[1]);
  const peakWeek = lc === 'Declining' ? -randInt(r, 3, 10) : randInt(r, 3, 14);

  const marketGrowth = {};
  MARKETS.forEach((m) => {
    marketGrowth[m.id] = round(growth * rand(r, 0.45, 1.55) + (m.id === 'global' ? 0 : rand(r, -6, 6)), 0);
  });
  const brandAdoption = BRANDS.map((b) => ({
    brandId: b.id, name: b.name,
    adoption: round(clamp(current * rand(r, 0.5, 1.35) + rand(r, -8, 8), 3, 99), 0),
    delta: round(rand(r, -12, 26), 0),
  })).sort((a, b) => b.adoption - a.adoption);

  return {
    id, name, type, attrValue: attrValue || name, hex, code, family,
    lifecycle: lc,
    score: Math.round(current),
    growth,
    forecastGrowth: fGrowth,
    momentum: MOMENTUM(growth),
    forecast: FORECAST_LABEL(lc, fGrowth),
    confidence,
    penetration: round(clamp(current * rand(r, 0.45, 0.95), 4, 88), 0),
    horizonWeeks: FCST_WEEKS,
    peakLabel: peakWeek > 0 ? `Expected peak in ~${peakWeek} weeks` : `Peaked ~${Math.abs(peakWeek)} weeks ago`,
    demand: round(clamp(current * rand(r, 0.8, 1.15), 5, 99), 0),
    saturation: round(clamp(rand(r, 12, 92), 5, 99), 0),
    history: hist,
    forecastSeries: fc,
    marketGrowth,
    brandAdoption,
    drivers: pickN(r, DRIVERS[type] || DRIVERS.Category, 3),
    risk: pick(r, RISKS),
    observationRows: randInt(r, 1400, 26000),
    sources: randInt(r, 4, 9),
    firstSeen: iso(addDays(TODAY, -randInt(r, 120, 520))),
    relatedAttrs: [],
    summary: '',
  };
}

function summarise(t) {
  const dir = t.growth >= 0 ? 'up' : 'down';
  return `${t.name} is ${t.lifecycle.toLowerCase()} with a trend score of ${t.score} and 12-week growth ${dir} ${Math.abs(t.growth)}%. ` +
    `Forecast is ${t.forecast.toLowerCase()} over the next ${t.horizonWeeks} weeks at ${t.confidence}% confidence. ${t.peakLabel}.`;
}

export function buildTrends() {
  const r = rng('trend-master');
  const out = [];

  const assignLc = (i, bias) => {
    const order = bias || LIFECYCLE;
    return order[(i + Math.floor(r() * 2)) % order.length];
  };

  CATEGORIES.forEach((c, i) => {
    out.push(buildTrend({
      id: `tr-cat-${c.id}`, name: c.name, type: 'Category', attrValue: c.id,
      lc: assignLc(i, ['Growing', 'Peak', 'Stable', 'Emerging', 'Declining']),
    }));
  });

  SILHOUETTES.forEach((s, i) => {
    const lc = s === 'Oversized' ? 'Growing' : s === 'Slim Fit' ? 'Declining' : s === 'Relaxed' ? 'Peak' : assignLc(i);
    out.push(buildTrend({ id: `tr-sil-${slug(s)}`, name: s, type: 'Silhouette', attrValue: s, lc }));
  });

  COLORS.forEach((c, i) => {
    const lc = c.name === 'Plum' ? 'Growing' : c.name === 'Butter' ? 'Emerging' : c.name === 'Black' ? 'Stable' : assignLc(i);
    out.push(buildTrend({
      id: `tr-col-${slug(c.name)}`, name: c.name, type: 'Colour', attrValue: c.name,
      hex: c.hex, code: c.code, family: c.family, lc,
    }));
  });

  MATERIALS.forEach((m, i) => {
    const lc = m === 'Linen' ? 'Peak' : m === 'Merino Wool' ? 'Growing' : assignLc(i);
    out.push(buildTrend({ id: `tr-fab-${slug(m)}`, name: m, type: 'Fabric', attrValue: m, lc }));
  });

  PRINTS.forEach((p, i) => out.push(buildTrend({ id: `tr-prt-${slug(p)}`, name: p, type: 'Print', attrValue: p, lc: assignLc(i) })));
  DETAILS.forEach((d, i) => out.push(buildTrend({ id: `tr-det-${slug(d)}`, name: d, type: 'Detail', attrValue: d, lc: assignLc(i) })));
  CONCEPTS.forEach((c) => {
    const t = buildTrend({ id: `tr-prd-${slug(c.name)}`, name: c.name, type: 'Product', lc: c.lc });
    t.relatedAttrs = c.attrs;
    out.push(t);
  });

  // cross-link related attribute trends
  const byName = Object.fromEntries(out.map((t) => [t.name.toLowerCase(), t]));
  out.forEach((t) => {
    if (t.type === 'Product') {
      t.related = t.relatedAttrs.map((a) => byName[a.toLowerCase()]?.id).filter(Boolean);
    } else {
      const pool = out.filter((o) => o.id !== t.id && o.type !== t.type);
      t.related = pickN(rng(`rel|${t.id}`), pool, 3).map((o) => o.id);
    }
    t.summary = summarise(t);
  });

  return out;
}

export const TREND_TYPES = ['Category', 'Silhouette', 'Colour', 'Fabric', 'Print', 'Detail', 'Product'];
