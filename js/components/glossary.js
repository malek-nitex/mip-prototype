/* =============================================================
   components/glossary.js — plain-language explanations
   Every metric the platform shows can explain itself. This is
   the single source of truth for that wording.
   ============================================================= */

export const GLOSSARY = {
  bestseller: {
    title: 'Bestseller Score',
    what: 'How strongly this product is already behaving like a bestseller, based on what we can observe in the market.',
    how: 'Built from three signals: whether it is being restocked, whether its colours are being refreshed, and whether it holds full price.',
    read: 'Higher means the product is selling now.',
  },
  recommended: {
    title: 'Recommended Score',
    what: 'How strongly we would recommend this product, based on context and opportunity rather than current sales.',
    how: 'Built from five signals: scarcity, colour renewal, how well its attributes match rising trends, how crowded the market is, and price fit.',
    read: 'Higher means the product is worth backing next.',
  },
  whyTwoScores: {
    title: 'Why two scores?',
    what: 'A product can sell well today but be a poor bet tomorrow — or barely sell yet and be a strong opportunity.',
    how: 'Keeping the two scores separate makes that difference visible instead of averaging it away.',
    read: 'Compare them: a big gap is the interesting case.',
  },
  opportunity: {
    title: 'Opportunity Score',
    what: 'How attractive a gap in the market is, out of 100.',
    how: 'Blends demand, how uncrowded the market is, growth rate and forecast confidence.',
    read: 'Above 80 is a strong candidate.',
  },
  brandCompare: {
    title: 'Brand Comparison',
    what: 'One target brand lined up against its rivals across assortment, price and creative choices.',
    how: 'Pick a target, add up to four brands to compare, then read each panel side by side. Green rows are attributes the target also carries; red rows are unique to a rival.',
    read: 'Use it to spot where a competitor is doing something the target is not.',
  },
  trendScore: {
    title: 'Trend Score',
    what: 'How present and strong a trend is right now, on a 0–100 scale.',
    how: 'Derived from how many tracked products carry the attribute and how that has moved week to week.',
    read: 'Above 70 means it is well established.',
  },
  growth: {
    title: 'Growth (12 weeks)',
    what: 'How much the trend score has changed over the last twelve observation weeks.',
    how: 'Compares the current week against the week twelve observations ago.',
    read: 'Positive means gaining ground; negative means losing it.',
  },
  momentum: {
    title: 'Momentum',
    what: 'The pace of change, in words rather than numbers.',
    how: 'High, Moderate, Steady or Cooling, derived from the growth rate.',
    read: 'High momentum trends move fastest and need decisions sooner.',
  },
  forecast: {
    title: 'Forecast',
    what: 'Where the trend is projected to go next.',
    how: 'Extends the observed trajectory forward, damped by the lifecycle stage.',
    read: 'Always read alongside the confidence figure.',
  },
  confidence: {
    title: 'Confidence',
    what: 'How much to trust the forecast.',
    how: 'Reflects how much evidence supports it and how consistent the trajectory has been.',
    read: 'Below 75% means treat the projection as directional only.',
  },
  lifecycle: {
    title: 'Lifecycle stage',
    what: 'Where a trend sits in its natural arc: Emerging → Growing → Peak → Stable → Declining.',
    how: 'Assigned from the shape of the trajectory, not just its current level.',
    read: 'The same score means different things at different stages.',
  },
  penetration: {
    title: 'Market penetration',
    what: 'What share of the assortments we track already carry this attribute.',
    how: 'Counted across every tracked product in the current filter.',
    read: 'Low penetration plus high growth is the classic early opportunity.',
  },
  demandSaturation: {
    title: 'Demand vs saturation',
    what: 'Demand is how much the market wants it. Saturation is how many competitors already offer it.',
    how: 'Each attribute trend is plotted on both axes.',
    read: 'Top-left — wanted but not yet crowded — is the strongest position.',
  },
  saturation: {
    title: 'Saturation',
    what: 'How crowded the market already is for this attribute combination.',
    how: 'Measured from how many tracked competitor products cover it.',
    read: 'Lower is better — it means less competition.',
  },
  scoreDate: {
    title: 'Score date',
    what: 'The day this score was calculated.',
    how: 'Scores are recalculated weekly and never back-dated silently.',
    read: 'If this is old, the score is stale.',
  },
  observationWindow: {
    title: 'Observation window',
    what: 'The period the signals were gathered from.',
    how: 'From the first time we saw the product in this window to the most recent check.',
    read: 'Shorter windows react faster but are noisier.',
  },
  rawRows: {
    title: 'Raw rows',
    what: 'The number of individual observations behind the score.',
    how: 'Each row is one recorded change: a price move, a restock, a new colour.',
    read: 'Fewer than 8 rows is flagged as low evidence.',
  },
  core: {
    title: 'Core products',
    what: 'Products that are carried permanently rather than being seasonal drops.',
    how: 'Flagged from how long and how consistently they stay in the assortment.',
    read: 'Filter them out to see only seasonal newness.',
  },
  segment: {
    title: 'Segment',
    what: 'The slice of the market being scored — Menswear, Womenswear or Kidswear.',
    how: 'Products are matched in by a rule combining gender, category and brand scope.',
    read: 'Candidates are evaluated; exact matches pass the rule cleanly.',
  },
  candidates: {
    title: 'Candidates vs exact vs shown',
    what: 'Candidates were evaluated against the segment rule. Exact passed it cleanly. Shown survived your current filters.',
    how: 'The three numbers narrow from left to right.',
    read: 'A big drop from exact to shown means your filters are tight.',
  },
  whyIncluded: {
    title: 'Why included',
    what: 'The reason this product appears in the selected segment.',
    how: 'Shows the brand or sub-brand match, the category match and the attribute match.',
    read: 'Use it to sanity-check that the segment rule is behaving.',
  },
  weight: {
    title: 'Signal weight',
    what: 'How much a signal counts toward the final score.',
    how: 'Each signal is scored 0–100 then multiplied by its weight; the weights total 1.00.',
    read: 'Score = the sum of every signal × its weight. Nothing else is added.',
  },
  replenishment: {
    title: 'Replenishment',
    what: 'Whether the product is being restocked or made available again.',
    how: 'Counted from size availability returning across snapshots.',
    read: 'Brands restock what sells — this is the strongest bestseller signal.',
  },
  colorRenewal: {
    title: 'Colour Renewal',
    what: 'Whether new colourways are being added to the style.',
    how: 'Counted from colours entering and leaving the offer over time.',
    read: 'Brands extend colours on styles that work. It feeds both scores.',
  },
  discountResistance: {
    title: 'Discount Resistance',
    what: 'Whether the product holds full price while comparable products discount.',
    how: 'Compares its markdown behaviour against its segment.',
    read: 'Holding price is evidence of real demand.',
  },
  stockoutPressure: {
    title: 'Stockout Pressure',
    what: 'Whether core sizes are selling out faster than the segment norm.',
    how: 'Measured from sizes moving out of stock between snapshots.',
    read: 'Scarcity suggests demand is outrunning supply.',
  },
  attributeAlignment: {
    title: 'Attribute Alignment',
    what: 'How well the silhouette, fabric and colour match what is trending in the selected market.',
    how: 'Averages the trend scores of the attributes the product carries.',
    read: 'High alignment means the product is riding the market, not fighting it.',
  },
  competitionGap: {
    title: 'Competition Gap',
    what: 'Whether there is white space — few competitors at this attribute and price combination.',
    how: 'Inverse of how saturated the market is for that combination.',
    read: 'A score of 0 means the space is already crowded.',
  },
  priceBandFit: {
    title: 'Price Band Fit',
    what: 'Whether the price sits in the band where comparable products perform best.',
    how: 'Compares its price against the converting range for its category and tier.',
    read: 'Being outside the band caps the recommendation.',
  },
  validation: {
    title: 'Validation journey',
    what: 'The full evidence trail behind a score.',
    how: 'Walks from the final number, through the weighted signals, down to the raw observations and the source product.',
    read: 'Open it whenever a score looks surprising.',
  },
  forecastBand: {
    title: 'Confidence band',
    what: 'The shaded area around a forecast line.',
    how: 'Shows the range the value is likely to fall within; it widens further into the future.',
    read: 'A wide band means low certainty — do not over-read the exact line.',
  },
  demoData: {
    title: 'Demo data',
    what: 'Every figure in this prototype is synthetic.',
    how: 'Generated in your browser to demonstrate the interface.',
    read: 'Nothing here should be read as real market data.',
  },
};

export const LIFECYCLE_DESC = {
  Emerging: 'Just appearing. Low volume, early signal.',
  Growing: 'Gaining share quickly. The action window.',
  Peak: 'At its strongest. Still good, but nearing the top.',
  Stable: 'Established and steady. Low risk, low upside.',
  Declining: 'Losing ground. Review existing exposure.',
};
