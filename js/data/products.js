/* =============================================================
   data/products.js — product records, scores, signals, history
   Scores are computed from their signal contributions, so the
   UI can always explain a score as Σ(signal × weight).
   ============================================================= */
import {
  rng, rand, randInt, pick, pickN, clamp, round, slug, addDays, iso, TODAY, fmtDateShort,
} from '../core/util.js';
import {
  BRANDS, CATEGORIES, SEGMENTS, SILHOUETTES, MATERIALS, PATTERNS, DETAILS, COLORS,
  SIZE_SETS, PRODUCT_NOUNS, BESTSELLER_SIGNALS, RECOMMENDED_SIGNALS, MARKETS, SEASONS,
  CATEGORY_FIT, FABRIC_IN_NAME,
} from './taxonomy.js';
import { productImage } from './images.js';

const PRICE_BY_TIER = { Value: [9, 34], Mass: [15, 59], Mid: [22, 89], Premium: [39, 189] };

/* Nouns that begin with a fit descriptor drive the silhouette instead of
   fighting with it ("Wide Leg" + "Straight Leg Jeans" reads badly). */
const FIT_PREFIX = /^(Straight Leg|Wide Leg|Barrel Leg|Boxy|Cropped|Column|Relaxed|Oversized|Slim Fit)\s+/;
const FIT_TO_SIL = {
  'Straight Leg': 'Straight', 'Wide Leg': 'Wide Leg', 'Barrel Leg': 'Wide Leg', Boxy: 'Boxy',
  Cropped: 'Cropped', Column: 'Column', Relaxed: 'Relaxed', Oversized: 'Oversized', 'Slim Fit': 'Slim Fit',
};
/* Keep the fabric attribute consistent with a fabric named in the product noun. */
const NOUN_FABRIC = [
  [/seersucker/i, 'Seersucker'], [/linen/i, 'Linen'], [/denim|jeans/i, 'Denim 12oz'],
  [/poplin/i, 'Cotton Poplin'], [/twill/i, 'Tencel Twill'], [/jersey/i, 'Cotton Jersey'],
  [/merino/i, 'Merino Wool'], [/cord/i, 'Corduroy'], [/cable|knit/i, 'Merino Wool'],
  [/wool/i, 'Wool Blend'], [/chino|cotton/i, 'Organic Cotton'],
];
const CUR = { mands: '£', zalando: '€', lefties: '€', pullbear: '€', cos: '€', arket: '€', massimo: '€', uniqlo: '£' };
const SIZE_SET_FOR = (cat, seg) =>
  ['kidswear', 'girls', 'boys', 'baby'].includes(seg) ? SIZE_SETS.kids
    : ['denim', 'trousers'].includes(cat) ? SIZE_SETS.waist
      : ['dresses', 'skirts'].includes(cat) ? SIZE_SETS.numeric : SIZE_SETS.alpha;

const weightedScore = (defs, values) =>
  round(defs.reduce((s, d) => s + (values[d.key] ?? 0) * d.weight, 0), 1);

/* ---------- signal narrative ---------- */
function signalNote(def, score) {
  if (score >= 70) return def.note;
  if (score >= 40) return `${def.note.replace(/\.$/, '')} — though only partly.`;
  return def.low;
}
function trendArrow(delta) {
  return delta > 4 ? 'up' : delta < -4 ? 'down' : 'flat';
}

/* ---------- history walk ---------- */
function buildHistory(r, target, product) {
  const N = 13;
  const HISTORY_DAYS = 90;
  const snaps = [];
  const keys = Object.keys(target);
  let cur = {};
  keys.forEach((k) => { cur[k] = clamp(target[k] - rand(r, 8, 26), 0, 100); });

  let price = round(product.price * rand(r, 1.0, 1.14), 2);
  let discount = randInt(r, 0, 22);
  let colorCount = Math.max(2, product.colors.length - randInt(r, 0, 2));
  let sizesIn = Math.max(2, product.sizes.filter((s) => s.state !== 'sold-out' && s.state !== 'removed').length - randInt(r, 0, 2));

  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const date = iso(addDays(TODAY, -Math.round((N - 1 - i) * HISTORY_DAYS / (N - 1))));
    const vals = {};
    keys.forEach((k) => {
      const base = cur[k] + (target[k] - cur[k]) * Math.pow(t, 1.1);
      vals[k] = Math.round(clamp(base + (i === N - 1 ? 0 : (r() - 0.5) * 6), 0, 100));
    });
    if (i === N - 1) keys.forEach((k) => { vals[k] = Math.round(target[k]); });

    const bs = weightedScore(BESTSELLER_SIGNALS, vals);
    const rec = weightedScore(RECOMMENDED_SIGNALS, vals);

    if (i > 0) {
      if (r() > 0.62) price = round(price * (r() > 0.5 ? 0.94 : 1.0), 2);
      discount = clamp(discount + randInt(r, -6, 4), 0, 45);
      if (r() > 0.68) colorCount = Math.min(product.colors.length, colorCount + 1);
      sizesIn = clamp(sizesIn + randInt(r, -1, 2), 1, product.sizes.length);
    }
    if (i === N - 1) {
      price = product.price;
      colorCount = product.colors.filter((c) => c.state !== 'removed').length;
      sizesIn = product.sizes.filter((s) => s.state === 'existing' || s.state === 'new' || s.state === 'replenished').length;
    }

    snaps.push({
      date, ...vals,
      bs: Math.round(bs * 10) / 10,
      rec: Math.round(rec * 10) / 10,
      price, discount,
      colors: colorCount,
      sizesIn,
      sizesTotal: product.sizes.length,
      availability: Math.round((sizesIn / product.sizes.length) * 100),
      rows: randInt(r, 1, 6),
    });
  }
  return snaps;
}

/* ---------- timeline from history diffs ---------- */
function buildTimeline(history, product) {
  const out = [];
  for (let i = history.length - 1; i >= 1; i--) {
    const cur = history[i], prev = history[i - 1];
    const ev = [];
    if (cur.colors > prev.colors) ev.push({ tone: 'pos', icon: '+', text: `${cur.colors - prev.colors} new colourway${cur.colors - prev.colors > 1 ? 's' : ''} entered the offer` });
    if (cur.colors < prev.colors) ev.push({ tone: 'neg', icon: '−', text: `${prev.colors - cur.colors} colourway removed from the offer` });
    if (cur.sizesIn > prev.sizesIn) ev.push({ tone: 'pos', icon: '↻', text: `${cur.sizesIn - prev.sizesIn} size${cur.sizesIn - prev.sizesIn > 1 ? 's' : ''} restocked or newly available` });
    if (cur.sizesIn < prev.sizesIn) ev.push({ tone: 'neg', icon: '○', text: `${prev.sizesIn - cur.sizesIn} size${prev.sizesIn - cur.sizesIn > 1 ? 's' : ''} sold out` });
    if (cur.price < prev.price) ev.push({ tone: 'neg', icon: '↓', text: `Price moved ${product.currency}${prev.price.toFixed(2)} → ${product.currency}${cur.price.toFixed(2)}` });
    else if (cur.price > prev.price) ev.push({ tone: 'pos', icon: '↑', text: `Price moved ${product.currency}${prev.price.toFixed(2)} → ${product.currency}${cur.price.toFixed(2)}` });
    else ev.push({ tone: '', icon: '=', text: 'Price unchanged' });
    if (cur.discount > prev.discount + 3) ev.push({ tone: 'neg', icon: '%', text: `Discount depth increased to ${cur.discount}%` });
    if (cur.discount < prev.discount - 3) ev.push({ tone: 'pos', icon: '%', text: `Discount depth reduced to ${cur.discount}%` });

    const dBs = round(cur.bs - prev.bs, 1), dRec = round(cur.rec - prev.rec, 1);
    if (Math.abs(dBs) >= 0.5) ev.push({ tone: dBs > 0 ? 'pos' : 'neg', icon: dBs > 0 ? '▲' : '▼', text: `Bestseller Score ${dBs > 0 ? 'increased' : 'decreased'} ${Math.abs(dBs).toFixed(1)} pts` });
    if (Math.abs(dRec) >= 0.5) ev.push({ tone: dRec > 0 ? 'pos' : 'neg', icon: dRec > 0 ? '▲' : '▼', text: `Recommended Score ${dRec > 0 ? 'increased' : 'decreased'} ${Math.abs(dRec).toFixed(1)} pts` });

    out.push({
      date: cur.date,
      kind: dBs + dRec > 0 ? 'up' : dBs + dRec < 0 ? 'down' : 'info',
      bs: cur.bs, rec: cur.rec,
      events: ev,
    });
  }
  return out;
}

/* ---------- raw observation rows ---------- */
function buildRawSignals(r, product, history) {
  const rows = [];
  const srcs = ['brand-site', 'marketplace-feed', 'category-crawl', 'sitemap-diff'];
  history.slice().reverse().forEach((snap, si) => {
    const n = si === 0 ? 3 : randInt(r, 1, 3);
    for (let i = 0; i < n; i++) {
      const type = pick(r, ['availability', 'price', 'colour', 'size', 'position']);
      let field, from, to;
      if (type === 'price') { field = 'price'; from = `${product.currency}${(snap.price * 1.06).toFixed(2)}`; to = `${product.currency}${snap.price.toFixed(2)}`; }
      else if (type === 'colour') { field = 'colour_count'; from = `${Math.max(1, snap.colors - 1)}`; to = `${snap.colors}`; }
      else if (type === 'size') { field = pick(r, product.sizes).label; from = pick(r, ['in_stock', 'out_of_stock']); to = pick(r, ['in_stock', 'out_of_stock', 'restocked']); }
      else if (type === 'position') { field = 'grid_position'; from = `${randInt(r, 12, 90)}`; to = `${randInt(r, 1, 40)}`; }
      else { field = 'availability'; from = `${clamp(snap.availability - randInt(r, 2, 20), 0, 100)}%`; to = `${snap.availability}%`; }
      rows.push({
        ts: `${snap.date}T${String(randInt(r, 2, 22)).padStart(2, '0')}:${String(randInt(r, 0, 59)).padStart(2, '0')}Z`,
        source: pick(r, srcs), type, field, from, to,
        confidence: randInt(r, 82, 99),
      });
    }
  });
  return rows.sort((a, b) => (a.ts < b.ts ? 1 : -1));
}

/* ---------- one product ---------- */
function makeProduct(seedIdx, brand, segment, category, trendIdx) {
  const id = `MIP-${(seedIdx * 7919 % 99991).toString(36).toUpperCase().padStart(4, '0')}`;
  const r = rng(`product|${id}`);
  const fit = CATEGORY_FIT[category.id] || { sil: SILHOUETTES, mat: MATERIALS };
  let silhouette = pick(r, fit.sil);
  let material = pick(r, fit.mat);
  const pattern = pick(r, PATTERNS);
  const detail = pick(r, DETAILS);
  const noun = pick(r, PRODUCT_NOUNS[category.id] || PRODUCT_NOUNS.shirts);
  const subBrand = pick(r, brand.subBrands);
  const isMarketplace = brand.kind === 'Marketplace';
  const palette = pickN(r, COLORS, randInt(r, 3, 6));
  const primary = palette[0];
  const genderTag = ['kidswear', 'girls', 'boys', 'baby'].includes(segment.id)
    ? segment.gender.toUpperCase()
    : segment.id === 'womenswear' ? 'WOMEN' : r() > 0.85 ? 'UNISEX' : 'MEN';

  const fitMatch = noun.match(FIT_PREFIX);
  const nounBase = fitMatch ? noun.slice(fitMatch[0].length) : noun;
  if (fitMatch) silhouette = FIT_TO_SIL[fitMatch[1]] || silhouette;
  const fabricInNoun = NOUN_FABRIC.find(([rx]) => rx.test(noun));
  if (fabricInNoun) material = fabricInNoun[1];

  const fabricWord = FABRIC_IN_NAME.test(noun) ? '' : `${material.replace(/ \d+oz/, '')} `;
  const name = isMarketplace
    ? `${genderTag} - ${noun} - ${primary.name.toLowerCase()}`
    : `${fitMatch ? fitMatch[1] : silhouette} ${fabricWord}${nounBase}`;

  const [pLo, pHi] = PRICE_BY_TIER[brand.tier];
  const price = round(rand(r, pLo, pHi), 0) - 0.01 + (r() > 0.5 ? 0.01 : 0);
  const currency = CUR[brand.id] || '€';

  /* ----- colour states ----- */
  const bestSellingColor = randInt(rng(`color-bestseller|${id}`), 0, palette.length - 1);
  const colors = palette.map((c, i) => {
    const roll = r();
    const state = i === 0 ? 'existing' : roll > 0.86 ? 'new' : roll > 0.79 ? 'renewed' : roll > 0.74 ? 'removed' : 'existing';
    return { ...c, state, isBestSelling: i === bestSellingColor };
  });
  const newColors = colors.filter((c) => c.state === 'new').length;
  const removedColors = colors.filter((c) => c.state === 'removed').length;

  /* ----- size states ----- */
  const sizeSet = SIZE_SET_FOR(category.id, segment.id);
  const sizes = sizeSet.map((label, i) => {
    const roll = r();
    const core = i > 0 && i < sizeSet.length - 1;
    const state = roll > 0.9 ? 'new' : roll > 0.78 ? 'replenished' : roll > (core ? 0.6 : 0.5) ? 'sold-out' : roll > 0.06 ? 'existing' : 'removed';
    return { label, state, core };
  });
  const soldOut = sizes.filter((s) => s.state === 'sold-out').length;
  const replenished = sizes.filter((s) => s.state === 'replenished' || s.state === 'new').length;

  /* ----- trend alignment ----- */
  const silTrend = trendIdx[silhouette.toLowerCase()];
  const fabTrend = trendIdx[material.toLowerCase()];
  const colTrend = trendIdx[primary.name.toLowerCase()];
  const catTrend = trendIdx[category.name.toLowerCase()];
  const alignSrc = [silTrend, fabTrend, colTrend, catTrend].filter(Boolean);
  const alignment = alignSrc.length ? round(alignSrc.reduce((s, t) => s + t.score, 0) / alignSrc.length, 0) : 55;
  const saturation = alignSrc.length ? round(alignSrc.reduce((s, t) => s + t.saturation, 0) / alignSrc.length, 0) : 55;

  /* ----- signal values (0-100) ----- */
  const values = {
    replenishment: Math.round(clamp(replenished * 17 + rand(r, 8, 44), 4, 100)),
    colorRenewal: Math.round(clamp(newColors * 24 + (colors.length - removedColors) * 7 + rand(r, 6, 34), 4, 100)),
    discountResistance: Math.round(clamp(100 - randInt(r, 0, 62), 8, 100)),
    stockoutPressure: Math.round(clamp(soldOut * 19 + rand(r, 6, 34), 4, 100)),
    attributeAlignment: Math.round(clamp(alignment * rand(r, 0.72, 1.18), 6, 100)),
    competitionGap: Math.round(clamp((100 - saturation) * rand(r, 0.35, 1.25) - (r() > 0.85 ? 40 : 0), 0, 100)),
    priceBandFit: Math.round(clamp(100 - Math.abs(price - (pLo + pHi) / 2) / ((pHi - pLo) / 2) * 55 + rand(r, -14, 14), 6, 100)),
  };

  const bestseller = weightedScore(BESTSELLER_SIGNALS, values);
  const recommended = weightedScore(RECOMMENDED_SIGNALS, values);

  const seenFrom = iso(addDays(TODAY, -randInt(r, 90, 110)));
  const product = {
    id,
    sku: `${brand.id.slice(0, 3).toUpperCase()}-${randInt(r, 100000, 999999)}`,
    name,
    brand: brand.name, brandId: brand.id, brandKind: brand.kind, subBrand,
    segment: segment.name, segmentId: segment.id,
    category: category.name, categoryId: category.id,
    silhouette, material, pattern, detail,
    price, currency,
    listPrice: round(price * (r() > 0.7 ? 1.25 : 1), 2),
    core: r() > 0.45,
    season: pick(r, SEASONS),
    market: pick(r, MARKETS.filter((m) => m.id !== 'global')).id,
    colors, sizes,
    values,
    bestseller, recommended,
    alignment, saturation,
    scoreDate: iso(TODAY),
    seenFrom, seenTo: iso(TODAY),
    rows: randInt(r, 2, 26),
    sources: randInt(r, 2, 5),
    trendIds: alignSrc.map((t) => t.id),
    url: `https://demo.example/${brand.id}/${slug(name)}`,
  };

  product.images = [0, 1, 2, 3, 4].map((v) => productImage(`${id}`, primary.hex, category.id, v));
  product.thumb = product.images[0];

  product.signals = {
    bestseller: BESTSELLER_SIGNALS.map((d) => ({
      key: d.key, label: d.label, weight: d.weight,
      score: values[d.key],
      contribution: round(values[d.key] * d.weight, 1),
      share: round((values[d.key] * d.weight) / Math.max(bestseller, 0.1) * 100, 0),
      note: signalNote(d, values[d.key]),
    })),
    recommended: RECOMMENDED_SIGNALS.map((d) => ({
      key: d.key, label: d.label, weight: d.weight,
      score: values[d.key],
      contribution: round(values[d.key] * d.weight, 1),
      share: round((values[d.key] * d.weight) / Math.max(recommended, 0.1) * 100, 0),
      note: signalNote(d, values[d.key]),
    })),
  };

  product.history = buildHistory(r, values, product);
  const first = product.history[0], last = product.history[product.history.length - 1];
  product.deltaBs = round(last.bs - first.bs, 1);
  product.deltaRec = round(last.rec - first.rec, 1);
  product.signals.bestseller.forEach((s) => { s.trend = trendArrow(last[s.key] - first[s.key]); s.delta = Math.round(last[s.key] - first[s.key]); });
  product.signals.recommended.forEach((s) => { s.trend = trendArrow(last[s.key] - first[s.key]); s.delta = Math.round(last[s.key] - first[s.key]); });

  product.timeline = buildTimeline(product.history, product);
  product.rawSignals = buildRawSignals(r, product, product.history);
  product.rows = product.rawSignals.length;

  product.whyIncluded = {
    rule: `${segment.name} segment rule · ${category.name}`,
    brandMatch: isMarketplace ? `${subBrand} / ${pick(r, brand.subBrands)}` : brand.name,
    brandNote: isMarketplace ? 'sub-brands' : `${brand.kind.toLowerCase()} own-label`,
    categoryMatch: `${category.name} → ${noun}`,
    attributeMatch: `${silhouette} · ${material}`,
    exact: r() > 0.12,
  };

  product.opportunityScore = Math.round(clamp(
    recommended * 0.42 + bestseller * 0.26 + (100 - saturation) * 0.18 + alignment * 0.14, 0, 100));

  return product;
}

export function buildProducts(trends) {
  const trendIdx = Object.fromEntries(trends.map((t) => [t.name.toLowerCase(), t]));  const list = [];
  let i = 1;
  BRANDS.forEach((brand) => {
    SEGMENTS.forEach((segment) => {
      const cats = CATEGORIES.filter((c) => c.segments.includes(segment.id));
      const n = ['kidswear', 'girls', 'boys', 'baby'].includes(segment.id) ? 3 : 6;
      cats.forEach((category) => {
        for (let k = 0; k < n; k++) list.push(makeProduct(i++, brand, segment, category, trendIdx));
      });
    });
  });

  /* ----- hero product: matches the reference interface example ----- */
  const hero = list.find((p) => p.brandId === 'mands' && p.categoryId === 'shirts');
  if (hero) {
    hero.name = 'Slim Fit Luxury Cotton Double Cuff Twill Shirt';
    hero.silhouette = 'Slim Fit';
    hero.material = 'Cotton Poplin';
    hero.detail = 'Double Cuff';
    hero.pattern = 'Solid';
    hero.subBrand = 'Autograph';
    hero.price = 49.0;
    hero.listPrice = 55.0;
    hero.currency = '£';
    hero.core = true;
    hero.market = 'uk';
    hero.segment = 'Menswear'; hero.segmentId = 'menswear';
    hero.values = {
      replenishment: 84, colorRenewal: 85, discountResistance: 91,
      stockoutPressure: 84, attributeAlignment: 70, competitionGap: 0, priceBandFit: 64,
    };
    hero.bestseller = weightedScore(BESTSELLER_SIGNALS, hero.values);   // 86.2
    hero.recommended = weightedScore(RECOMMENDED_SIGNALS, hero.values); // 66.5
    hero.signals.bestseller.forEach((s) => {
      s.score = hero.values[s.key];
      s.contribution = round(s.score * s.weight, 1);
      s.share = round((s.contribution / hero.bestseller) * 100, 0);
      s.note = signalNote(BESTSELLER_SIGNALS.find((d) => d.key === s.key), s.score);
    });
    hero.signals.recommended.forEach((s) => {
      s.score = hero.values[s.key];
      s.contribution = round(s.score * s.weight, 1);
      s.share = round((s.contribution / hero.recommended) * 100, 0);
      s.note = signalNote(RECOMMENDED_SIGNALS.find((d) => d.key === s.key), s.score);
      if (s.key === 'competitionGap') s.note = 'Competitors already cover this combination heavily. There is no room here.';
    });
    const r = rng(`hero|${hero.id}`);
    const heroColors = ['Ice Blue', 'Off White', 'Deep Navy', 'Pale Pink', 'Black'];
    hero.colors = heroColors.map((n, idx) => ({
      ...COLORS.find((c) => c.name === n),
      state: idx === 3 ? 'new' : idx === 4 ? 'renewed' : 'existing',
      isBestSelling: idx === 0,
    }));
    hero.sizes = SIZE_SETS.alpha.map((label, idx) => ({
      label, core: idx > 0 && idx < 5,
      state: idx === 3 ? 'replenished' : idx === 4 ? 'sold-out' : idx === 5 ? 'sold-out' : idx === 2 ? 'new' : 'existing',
    }));
    hero.images = [0, 1, 2, 3, 4].map((v) => productImage(`${hero.id}|hero`, '#BFD4E0', 'shirts', v));
    hero.thumb = hero.images[0];
    hero.history = buildHistory(r, hero.values, hero);
    hero.timeline = buildTimeline(hero.history, hero);
    hero.rawSignals = buildRawSignals(r, hero, hero.history);
    hero.rows = hero.rawSignals.length;
    const f = hero.history[0], l = hero.history[hero.history.length - 1];
    hero.deltaBs = round(l.bs - f.bs, 1); hero.deltaRec = round(l.rec - f.rec, 1);
    [...hero.signals.bestseller, ...hero.signals.recommended].forEach((s) => {
      s.trend = trendArrow(l[s.key] - f[s.key]); s.delta = Math.round(l[s.key] - f[s.key]);
    });
    hero.whyIncluded = {
      rule: 'Menswear segment rule · Shirts',
      brandMatch: 'Autograph / M&S Collection',
      brandNote: 'sub-brands',
      categoryMatch: 'Shirts → Double Cuff Shirt',
      attributeMatch: 'Slim Fit · Cotton Poplin',
      exact: true,
    };
    hero.opportunityScore = 78;
    hero.isHero = true;
    // re-link the hero to the trends implied by its overridden attributes
    hero.trendIds = ['Slim Fit', 'Cotton Poplin', 'Ice Blue', 'Shirts']
      .map((a) => trendIdx[a.toLowerCase()]?.id).filter(Boolean);
    const heroAlign = hero.trendIds.map((tid) => trends.find((t) => t.id === tid)).filter(Boolean);
    hero.alignment = Math.round(heroAlign.reduce((s, t) => s + t.score, 0) / Math.max(heroAlign.length, 1));
    hero.saturation = Math.round(heroAlign.reduce((s, t) => s + t.saturation, 0) / Math.max(heroAlign.length, 1));
  }

  return list;
}

/* Segment counters shown above the ranking table */
export function segmentStats(products, segmentId, shown) {
  const inSeg = products.filter((p) => p.segmentId === segmentId);
  return {
    candidates: inSeg.length * 14 + 3,
    exact: inSeg.length * 14 + 3 - Math.round(inSeg.length * 0.6),
    shown,
  };
}
