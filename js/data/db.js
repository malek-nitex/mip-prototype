/* =============================================================
   data/db.js — assembles the full demo dataset and exposes
   query helpers used by every page.
   ============================================================= */
import { rng, rand, randInt, pick, pickN, clamp, round, slug, addDays, iso, TODAY, sortBy, avg, uniq } from '../core/util.js';
import { BRANDS, CATEGORIES, SEGMENTS, MARKETS, COLORS, SILHOUETTES, MATERIALS, LIFECYCLE } from './taxonomy.js';
import { buildTrends, TREND_TYPES } from './trends.js';
import { buildProducts } from './products.js';
import { trendImage } from './images.js';

const trends = buildTrends();
const products = buildProducts(trends);

const trendById = Object.fromEntries(trends.map((t) => [t.id, t]));
const productById = Object.fromEntries(products.map((p) => [p.id, p]));
const trendByName = Object.fromEntries(trends.map((t) => [t.name.toLowerCase(), t]));

/* ---------------- brand aggregates ---------------- */
const brands = BRANDS.map((b) => {
  const r = rng(`brand|${b.id}`);
  const ps = products.filter((p) => p.brandId === b.id);
  const colorAdoption = sortBy(
    COLORS.map((c) => ({
      name: c.name, hex: c.hex,
      share: round(clamp(ps.filter((p) => p.colors.some((x) => x.name === c.name)).length / Math.max(ps.length, 1) * 100 * rand(r, 0.8, 1.3), 0, 100), 0),
    })), (x) => x.share).slice(0, 8);
  const attrAdoption = sortBy(
    SILHOUETTES.map((s) => ({
      name: s,
      share: round(ps.filter((p) => p.silhouette === s).length / Math.max(ps.length, 1) * 100, 0),
      delta: randInt(r, -14, 28),
    })), (x) => x.share).slice(0, 6);
  const catPerf = CATEGORIES.map((c) => {
    const cps = ps.filter((p) => p.categoryId === c.id);
    return {
      id: c.id, name: c.name, count: cps.length,
      bs: round(avg(cps, (p) => p.bestseller), 1) || 0,
      rec: round(avg(cps, (p) => p.recommended), 1) || 0,
      growth: randInt(r, -18, 34),
    };
  }).filter((c) => c.count);
  return {
    ...b,
    products: ps.length,
    avgBs: round(avg(ps, (p) => p.bestseller), 1),
    avgRec: round(avg(ps, (p) => p.recommended), 1),
    trendAdoption: round(clamp(avg(ps, (p) => p.alignment) * rand(r, 0.9, 1.12), 0, 100), 0),
    newness: randInt(r, 12, 62),
    discountDepth: randInt(r, 4, 38),
    priceIndex: round(rand(r, 0.6, 1.9), 2),
    replenishRate: randInt(r, 22, 78),
    colorAdoption, attrAdoption, catPerf,
    topProducts: sortBy(ps, (p) => p.bestseller).slice(0, 5).map((p) => p.id),
    growth: randInt(r, -12, 32),
  };
});
const brandById = Object.fromEntries(brands.map((b) => [b.id, b]));

/* ---------------- market aggregates ---------------- */
const markets = MARKETS.map((m) => {
  const r = rng(`market|${m.id}`);
  const topTrends = sortBy(trends.filter((t) => (t.marketGrowth[m.id] ?? 0) > 0), (t) => t.marketGrowth[m.id]).slice(0, 6);
  // one slope per market keeps the observed series readable instead of jagged
  const slope = rand(r, 0.25, 1.35);
  const hist = Array.from({ length: 18 }, (_, i) => ({
    date: iso(addDays(TODAY, -(17 - i) * 7)),
    value: round(clamp(46 + i * slope + (r() - 0.5) * 3.4, 10, 98), 1),
  }));
  const last = hist[hist.length - 1].value;
  const fSlope = slope * rand(r, 0.35, 1.15) * (r() > 0.82 ? -0.8 : 1);
  const fc = Array.from({ length: 8 }, (_, i) => {
    const base = clamp(last + fSlope * (i + 1) + (r() - 0.5) * 1.2, 10, 99);
    const spread = 1.8 + i * 0.85;
    return {
      date: iso(addDays(TODAY, (i + 1) * 7)),
      value: round(base, 1),
      lo: round(clamp(base - spread, 0, 100), 1),
      hi: round(clamp(base + spread, 0, 100), 1),
    };
  });
  return {
    ...m,
    trendScore: Math.round(hist[hist.length - 1].value),
    growth: randInt(r, -8, 34),
    history: hist, forecastSeries: fc,
    confidence: randInt(r, 74, 93),
    topTrends: topTrends.map((t) => t.id),
    topCategories: pickN(r, CATEGORIES, 4).map((c) => ({ name: c.name, growth: randInt(r, -12, 38) })),
    topColors: pickN(r, COLORS, 5).map((c) => ({ ...c, growth: randInt(r, -10, 42) })),
    topSilhouettes: pickN(r, SILHOUETTES, 4).map((s) => ({ name: s, growth: randInt(r, -14, 36) })),
    products: products.filter((p) => m.id === 'global' || p.market === m.id).length,
    opportunityCount: randInt(r, 4, 18),
    priceIndex: round(rand(r, 0.7, 1.6), 2),
    discountLevel: randInt(r, 8, 42),
  };
});
const marketById = Object.fromEntries(markets.map((m) => [m.id, m]));

/* ---------------- opportunities ---------------- */
const OPP_TEMPLATES = [
  { title: "Women's Oversized Linen Shirt", seg: 'womenswear', cat: 'shirts', attrs: ['Oversized', 'Linen'], market: 'de' },
  { title: "Men's Barrel Leg Denim", seg: 'menswear', cat: 'denim', attrs: ['Wide Leg', 'Denim 12oz'], market: 'uk' },
  { title: 'Merino Knitted Co-ord Set', seg: 'womenswear', cat: 'sets', attrs: ['Relaxed', 'Merino Wool'], market: 'kr' },
  { title: 'Plum Tailoring Capsule', seg: 'womenswear', cat: 'tailoring', attrs: ['Oversized', 'Wool Blend'], market: 'fr' },
  { title: 'Utility Overshirt in Recycled Twill', seg: 'menswear', cat: 'shirts', attrs: ['Utility', 'Recycled Polyester'], market: 'us' },
  { title: 'Butter Column Slip Dress', seg: 'womenswear', cat: 'dresses', attrs: ['Column', 'Viscose Crepe'], market: 'jp' },
  { title: 'Heavyweight Boxy Jersey Tee', seg: 'menswear', cat: 'tshirts', attrs: ['Boxy', 'Cotton Jersey'], market: 'global' },
  { title: 'Seersucker Cropped Trouser', seg: 'womenswear', cat: 'trousers', attrs: ['Cropped', 'Seersucker'], market: 'es' },
  { title: 'Kids Utility Field Jacket', seg: 'kidswear', cat: 'outerwear', attrs: ['Utility', 'Organic Cotton'], market: 'uk' },
  { title: 'Sage Overshirt Layering', seg: 'menswear', cat: 'shirts', attrs: ['Relaxed', 'Corduroy'], market: 'de' },
];

const opportunities = OPP_TEMPLATES.map((o, i) => {
  const r = rng(`opp|${o.title}`);
  const linked = o.attrs.map((a) => trendByName[a.toLowerCase()]).filter(Boolean);
  const demand = Math.round(clamp(avg(linked, (t) => t.demand) || rand(r, 55, 92), 0, 100));
  const saturation = Math.round(clamp(avg(linked, (t) => t.saturation) || rand(r, 20, 80), 0, 100));
  const growth = Math.round(avg(linked, (t) => t.growth) || randInt(r, 8, 38));
  const confidence = Math.round(avg(linked, (t) => t.confidence) || randInt(r, 74, 92));
  const competition = saturation > 66 ? 'High' : saturation > 38 ? 'Moderate' : 'Low';
  const matched = products.filter((p) =>
    p.segmentId === o.seg && p.categoryId === o.cat &&
    (o.attrs.includes(p.silhouette) || o.attrs.includes(p.material)));
  const evidenceProducts = sortBy(matched.length ? matched : products.filter((p) => p.categoryId === o.cat), (p) => p.recommended).slice(0, 4);
  const score = Math.round(clamp(demand * 0.34 + (100 - saturation) * 0.24 + growth * 0.9 + confidence * 0.18, 20, 99));
  return {
    id: `opp-${slug(o.title)}`,
    title: o.title,
    segmentId: o.seg, categoryId: o.cat, attrs: o.attrs, marketId: o.market,
    score, demand, saturation, growth, confidence, competition,
    forecast: growth > 22 ? 'Strong' : growth > 10 ? 'Positive' : 'Neutral',
    priceBand: (() => { const cur = pick(r, ['€', '£']); return `${cur}${randInt(r, 25, 55)} – ${cur}${randInt(r, 60, 145)}`; })(),
    horizon: `${randInt(r, 6, 16)} weeks`,
    trendIds: linked.map((t) => t.id),
    productIds: evidenceProducts.map((p) => p.id),
    cover: trendImage(o.title, [pick(r, COLORS).hex, pick(r, COLORS).hex]),
    evidence: [
      `Demand growth of ${growth > 0 ? '+' : ''}${growth}% across the linked ${linked.length || 2} attribute trends`,
      `${competition} competition — market saturation measured at ${saturation}/100`,
      `${evidenceProducts.length} products in the segment already show supporting Bestseller evidence (avg ${round(avg(evidenceProducts, (p) => p.bestseller), 0)}%)`,
      `Recommended Score across matched products averages ${round(avg(evidenceProducts, (p) => p.recommended), 0)}% — driven by attribute alignment`,
      `Forecast confidence ${confidence}% over a ${randInt(r, 8, 14)} week horizon`,
    ],
    action: pick(r, [
      'Consider a focused capsule of 3–5 options ahead of the forecast peak.',
      'Test with two colourways in the leading market before wider rollout.',
      'Re-tier price architecture to enter the converting band.',
      'Brief design on the attribute combination for the next drop window.',
    ]),
  };
}).sort((a, b) => b.score - a.score);

/* ---------------- AI insights ---------------- */
function buildInsights() {
  const r = rng('insights');
  // meaningful movers only: a trend must have real presence, not a tiny base
  const rising = sortBy(trends.filter((t) => (t.lifecycle === 'Growing' || t.lifecycle === 'Emerging') && t.score >= 48), (t) => t.growth).slice(0, 3);
  const falling = sortBy(trends.filter((t) => t.lifecycle === 'Declining'), (t) => -t.growth).slice(0, 2);
  const heroProduct = products.find((p) => p.isHero) || products[0];
  const risingCards = [], fallingCards = [], oppCards = [];
  rising.forEach((t) => risingCards.push({
    kind: 'rising', title: `${t.name} is gaining momentum.`,
    body: `${t.type} trend score ${t.score} with ${t.growth > 0 ? '+' : ''}${t.growth}% growth over 12 weeks. Forecast ${t.forecast.toLowerCase()} at ${t.confidence}% confidence.`,
    links: [{ label: t.name, href: `#/trends/${t.id}` }],
    trendId: t.id,
  }));
  falling.forEach((t) => fallingCards.push({
    kind: 'warning', title: `${t.name} is losing momentum.`,
    body: `Score has moved to ${t.score} (${t.growth}% over 12 weeks) and the forecast remains ${t.forecast.toLowerCase()}. Exposure in current assortments should be reviewed.`,
    links: [{ label: t.name, href: `#/trends/${t.id}` }],
    trendId: t.id,
  }));
  opportunities.slice(0, 2).forEach((o) => oppCards.push({
    kind: 'opportunity', title: `${o.attrs.join(' + ')} shows strong combined growth.`,
    body: `${o.title} scores ${o.score}/100 with ${o.competition.toLowerCase()} competition and ${o.confidence}% forecast confidence.`,
    links: [{ label: o.title, href: `#/opportunities/${o.id}` }],
  }));
  const productCard = {
    kind: 'product',
    title: 'Strong replenishment and colour renewal support the product scores.',
    body: `${heroProduct.name} (${heroProduct.brand}) has a Recommended Score of ${Math.round(heroProduct.recommended)}% and a Bestseller Score of ${Math.round(heroProduct.bestseller)}% — the gap is driven by a Competition Gap score of ${heroProduct.values.competitionGap}/100.`,
    links: [{ label: 'Open product', href: `#/products/${heroProduct.id}` }],
    productId: heroProduct.id,
  };
  const topMarket = sortBy(markets.filter((m) => m.id !== 'global'), (m) => m.growth)[0];
  const marketCard = {
    kind: 'market',
    title: `${topMarket.name} is the fastest moving market this window.`,
    body: `Market trend score ${topMarket.trendScore} with ${topMarket.growth > 0 ? '+' : ''}${topMarket.growth}% growth. ${topMarket.topCategories[0].name} and ${topMarket.topColors[0].name} lead the movement.`,
    links: [{ label: topMarket.name, href: `#/markets/${topMarket.id}` }],
  };
  // interleave so the panel never shows four of the same kind in a row
  const out = [
    risingCards[0], oppCards[0], fallingCards[0], productCard,
    risingCards[1], marketCard, fallingCards[1], oppCards[1], risingCards[2],
  ].filter(Boolean);
  return out.map((x, i) => ({ id: `ai-${i}`, ...x, generated: iso(addDays(TODAY, -randInt(r, 0, 2))) }));
}
const insights = buildInsights();

/* ---------------- alerts ---------------- */
const alerts = (() => {
  const r = rng('alerts');
  const out = [];
  sortBy(trends, (t) => t.growth).slice(0, 4).forEach((t, i) => out.push({
    id: `al-t${i}`, kind: 'trend', severity: 'info', unread: i < 2,
    title: `${t.name} crossed a trend score of ${t.score}`,
    meta: `${t.type} · ${t.lifecycle} · ${t.growth > 0 ? '+' : ''}${t.growth}% 12w`,
    href: `#/trends/${t.id}`, date: iso(addDays(TODAY, -i)),
  }));
  sortBy(products, (p) => p.deltaBs).slice(0, 3).forEach((p, i) => out.push({
    id: `al-p${i}`, kind: 'product', severity: 'positive', unread: i === 0,
    title: `${p.name} Bestseller Score up ${p.deltaBs} pts`,
    meta: `${p.brand} · ${p.category} · BS ${Math.round(p.bestseller)}% / REC ${Math.round(p.recommended)}%`,
    href: `#/products/${p.id}`, date: iso(addDays(TODAY, -randInt(r, 0, 4))),
  }));
  sortBy(products, (p) => -p.deltaRec).slice(0, 2).forEach((p, i) => out.push({
    id: `al-n${i}`, kind: 'product', severity: 'negative', unread: false,
    title: `${p.name} Recommended Score fell ${Math.abs(p.deltaRec)} pts`,
    meta: `${p.brand} · Stockout pressure ${p.values.stockoutPressure}/100`,
    href: `#/products/${p.id}`, date: iso(addDays(TODAY, -randInt(r, 1, 6))),
  }));
  opportunities.slice(0, 2).forEach((o, i) => out.push({
    id: `al-o${i}`, kind: 'opportunity', severity: 'positive', unread: i === 0,
    title: `New opportunity: ${o.title} (${o.score}/100)`,
    meta: `${o.competition} competition · ${o.confidence}% confidence`,
    href: `#/opportunities/${o.id}`, date: iso(addDays(TODAY, -randInt(r, 0, 3))),
  }));
  return sortBy(out, (a) => new Date(a.date).getTime());
})();

/* ---------------- reports ---------------- */
const reports = [
  { id: 'rp-trend-aw26', type: 'Trend', title: 'AW26 Trend Radar — Womenswear', desc: 'Lifecycle placement, forecast horizon and confidence for the 24 fastest-moving womenswear trends.', owner: 'Trend Team', updated: iso(addDays(TODAY, -2)), pages: 18 },
  { id: 'rp-score-week', type: 'Product Score', title: 'Weekly Product Score Digest', desc: 'Recommended and Bestseller Score movements, with contribution deltas per signal.', owner: 'Merch Intelligence', updated: iso(addDays(TODAY, -1)), pages: 12 },
  { id: 'rp-brand-vs', type: 'Brand', title: 'Brand vs Market — Premium Tier', desc: 'Trend adoption, colour adoption and price index versus the market baseline.', owner: 'Competitive Intel', updated: iso(addDays(TODAY, -5)), pages: 22 },
  { id: 'rp-market-eu', type: 'Market', title: 'Europe Market Signals', desc: 'Category, colour and silhouette movement across UK, DE, FR and ES.', owner: 'Market Team', updated: iso(addDays(TODAY, -3)), pages: 26 },
  { id: 'rp-forecast-12', type: 'Forecast', title: '12-Week Forecast Pack', desc: 'Forecast trajectories with confidence bands for all Growing and Peak trends.', owner: 'Data Science', updated: iso(addDays(TODAY, -4)), pages: 31 },
  { id: 'rp-opp-q4', type: 'Opportunity', title: 'Q4 Opportunity Shortlist', desc: 'Ranked opportunities with demand, saturation, competition and product evidence.', owner: 'Buying', updated: iso(TODAY), pages: 9 },
].map((rp) => ({ ...rp, cover: trendImage(rp.id, [pick(rng(rp.id), COLORS).hex, pick(rng(rp.id + 'b'), COLORS).hex]) }));

/* ---------------- saved views / segment info ---------------- */
const savedViews = [
  { id: 'sv-1', name: 'Menswear · Bestseller · Core', desc: 'Menswear, core products only, sorted by Bestseller Score' },
  { id: 'sv-2', name: 'Womenswear · Rising attributes', desc: 'Recommended ≥ 60 with rising silhouette alignment' },
  { id: 'sv-3', name: 'Marketplace sub-brands', desc: 'Zalando sub-brands across all segments' },
];

/* ---------------- query helpers ---------------- */
export const DB = {
  trends, products, brands, markets, opportunities, insights, alerts, reports, savedViews,
  taxonomy: { BRANDS, CATEGORIES, SEGMENTS, MARKETS, COLORS, SILHOUETTES, MATERIALS, LIFECYCLE, TREND_TYPES },

  trend: (id) => trendById[id],
  product: (id) => productById[id],
  brand: (id) => brandById[id],
  market: (id) => marketById[id],
  opportunity: (id) => opportunities.find((o) => o.id === id),
  report: (id) => reports.find((r) => r.id === id),

  trendsByType: (type) => trends.filter((t) => t.type === type),
  trendByName: (n) => trendByName[String(n).toLowerCase()],

  productsForTrend(trendId, limit = 12) {
    const t = trendById[trendId];
    if (!t) return [];
    const matched = products.filter((p) =>
      p.trendIds.includes(trendId) ||
      p.silhouette === t.attrValue || p.material === t.attrValue ||
      p.categoryId === t.attrValue || p.colors.some((c) => c.name === t.attrValue) ||
      (t.relatedAttrs || []).some((a) => [p.silhouette, p.material, p.category].includes(a)));
    return sortBy(matched, (p) => p.recommended).slice(0, limit);
  },

  topMovers(metric = 'bs', dir = 'up', limit = 6) {
    const key = metric === 'bs' ? 'deltaBs' : 'deltaRec';
    const sorted = sortBy(products, (p) => p[key], dir === 'up' ? 'desc' : 'asc');
    return sorted.slice(0, limit);
  },

  filterProducts(f = {}) {
    let out = products.slice();
    if (f.segmentId) out = out.filter((p) => p.segmentId === f.segmentId);
    if (Array.isArray(f.brandIds) && f.brandIds.length) out = out.filter((p) => f.brandIds.includes(p.brandId));
    else if (f.brandId && f.brandId !== 'all') out = out.filter((p) => p.brandId === f.brandId);
    if (Array.isArray(f.category) && f.category.length) out = out.filter((p) => f.category.includes(p.category));
    if (f.categoryView && f.categoryView !== 'all') out = out.filter((p) => p.category === f.categoryView);
    if (f.categoryId && f.categoryId !== 'all') out = out.filter((p) => p.categoryId === f.categoryId);
    if (f.marketId && f.marketId !== 'global') out = out.filter((p) => p.market === f.marketId);
    if (f.season && f.season !== 'all') out = out.filter((p) => p.season === f.season);
    const multiHas = (f2, val) => Array.isArray(f2) ? f2.includes(val) : (f2 && f2 !== 'all' && f2 === val);
    const multiOn = (f2) => Array.isArray(f2) ? f2.length > 0 : (f2 && f2 !== 'all');
    if (multiOn(f.silhouette)) out = out.filter((p) => multiHas(f.silhouette, p.silhouette));
    if (multiOn(f.material)) out = out.filter((p) => multiHas(f.material, p.material));
    if (multiOn(f.patternType)) out = out.filter((p) => multiHas(f.patternType, p.pattern));
    if (multiOn(f.color)) out = out.filter((p) => p.colors.some((c) => multiHas(f.color, c.name)));
    if (multiOn(f.graphic)) out = out.filter((p) => multiHas(f.graphic, p.pattern));
    if (multiOn(f.detail)) out = out.filter((p) => multiHas(f.detail, p.detail));
    if (f.productStatus && f.productStatus !== 'all') {
      const st = f.productStatus;
      out = out.filter((p) => (
        st === 'bestseller' ? p.bestseller >= 70
          : st === 'recommended' ? p.recommended >= 65
            : st === 'new' ? !p.core
              : st === 'restocked' ? (p.values?.replenishment || 0) >= 70
                : true));
    }
    if (f.core === 'with') out = out.filter((p) => p.core);
    if (f.core === 'without') out = out.filter((p) => !p.core);
    if (f.minBs) out = out.filter((p) => p.bestseller >= f.minBs);
    if (f.minRec) out = out.filter((p) => p.recommended >= f.minRec);
    if (f.minPrice) out = out.filter((p) => p.price >= f.minPrice);
    if (f.maxPrice) out = out.filter((p) => p.price <= f.maxPrice);
    if (f.q) {
      const q = f.q.toLowerCase();
      out = out.filter((p) => [p.name, p.id, p.brand, p.subBrand, p.category, p.silhouette, p.material, p.pattern]
        .join(' ').toLowerCase().includes(q));
    }
    const sortKey = f.sort || 'bestseller';
    const dir = f.dir || 'desc';
    const keyFn = {
      bestseller: (p) => p.bestseller,
      recommended: (p) => p.recommended,
      opportunity: (p) => p.opportunityScore,
      price: (p) => p.price,
      name: (p) => p.name,
      movement: (p) => p.deltaBs,
    }[sortKey] || ((p) => p.bestseller);
    return sortBy(out, keyFn, dir);
  },

  /** Simulated natural-language + entity search */
  search(q, limit = 8) {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const words = s.split(/\s+/).filter((w) => w.length > 2);
    const score = (text) => {
      const t = text.toLowerCase();
      if (t.includes(s)) return 3;
      return words.reduce((acc, w) => acc + (t.includes(w) ? 1 : 0), 0);
    };
    const res = [];
    trends.forEach((t) => { const sc = score(`${t.name} ${t.type} ${t.lifecycle} ${t.forecast}`); if (sc) res.push({ type: 'Trend', id: t.id, title: t.name, sub: `${t.type} · ${t.lifecycle} · score ${t.score}`, href: `#/trends/${t.id}`, sc: sc + t.score / 100 }); });
    products.forEach((p) => { const sc = score(`${p.name} ${p.brand} ${p.category} ${p.silhouette} ${p.material} ${p.id}`); if (sc) res.push({ type: 'Product', id: p.id, title: p.name, sub: `${p.brand} · REC ${Math.round(p.recommended)}% · BS ${Math.round(p.bestseller)}%`, href: `#/products/${p.id}`, thumb: p.thumb, sc: sc + p.bestseller / 100 }); });
    brands.forEach((b) => { const sc = score(`${b.name} ${b.subBrands.join(' ')} brand`); if (sc) res.push({ type: 'Brand', id: b.id, title: b.name, sub: `${b.products} products · adoption ${b.trendAdoption}`, href: `#/brand-compare?target=${b.id}`, sc }); });
    markets.forEach((m) => { const sc = score(`${m.name} ${m.region} market country`); if (sc) res.push({ type: 'Market', id: m.id, title: m.name, sub: `Trend score ${m.trendScore} · ${m.growth > 0 ? '+' : ''}${m.growth}%`, href: `#/markets/${m.id}`, sc }); });
    opportunities.forEach((o) => { const sc = score(`${o.title} opportunity ${o.attrs.join(' ')}`); if (sc) res.push({ type: 'Opportunity', id: o.id, title: o.title, sub: `Score ${o.score}/100 · ${o.competition} competition`, href: `#/opportunities/${o.id}`, sc }); });
    return sortBy(res, (x) => x.sc).slice(0, limit);
  },

  marketSignalScore() {
    return Math.round(avg(trends, (t) => t.score));
  },

  /** Population-average score trajectory across stored snapshots. */
  scoreTrajectory() {
    const n = products[0].history.length;
    const bs = [], rec = [];
    for (let i = 0; i < n; i++) {
      bs.push(round(avg(products, (p) => p.history[i].bs), 1));
      rec.push(round(avg(products, (p) => p.history[i].rec), 1));
    }
    return { bs, rec };
  },
};

window.MIP_DB = DB; // handy for prototype inspection
export default DB;
