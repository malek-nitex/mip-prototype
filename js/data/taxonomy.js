/* =============================================================
   data/taxonomy.js — fashion vocabulary for the demo dataset
   All values are synthetic / illustrative.
   ============================================================= */

export const SEGMENTS = [
  { id: 'menswear', name: 'Menswear', gender: 'Men' },
  { id: 'womenswear', name: 'Womenswear', gender: 'Women' },
  { id: 'kidswear', name: 'Kidswear', gender: 'Kids' },
  { id: 'girls', name: 'Girls', gender: 'Girls' },
  { id: 'boys', name: 'Boys', gender: 'Boys' },
  { id: 'baby', name: 'Baby', gender: 'Baby' },
];

export const BRANDS = [
  { id: 'zalando', name: 'Zalando', kind: 'Marketplace', subBrands: ['Pier One', 'YOURTURN', 'Even&Odd', 'Anna Field'], country: 'Germany', tier: 'Mass', price: 2 },
  { id: 'lefties', name: 'Lefties', kind: 'Retailer', subBrands: ['Lefties Basics', 'Lefties Studio'], country: 'Spain', tier: 'Value', price: 1 },
  { id: 'pullbear', name: 'Pull & Bear', kind: 'Retailer', subBrands: ['P&B Denim', 'P&B Sport'], country: 'Spain', tier: 'Mass', price: 2 },
  { id: 'mands', name: 'Marks & Spencer', kind: 'Retailer', subBrands: ['Autograph', 'M&S Collection', 'Goodmove'], country: 'United Kingdom', tier: 'Mid', price: 3 },
  { id: 'cos', name: 'COS', kind: 'Retailer', subBrands: ['COS Atelier'], country: 'Sweden', tier: 'Premium', price: 4 },
  { id: 'arket', name: 'Arket', kind: 'Retailer', subBrands: ['Arket Studio'], country: 'Sweden', tier: 'Premium', price: 4 },
  { id: 'massimo', name: 'Massimo Dutti', kind: 'Retailer', subBrands: ['Limited Edition'], country: 'Spain', tier: 'Premium', price: 4 },
  { id: 'uniqlo', name: 'Uniqlo', kind: 'Retailer', subBrands: ['U', 'Uniqlo C'], country: 'Japan', tier: 'Mass', price: 2 },
];

export const CATEGORIES = [
  { id: 'shirts', name: 'Shirts', segments: ['menswear', 'womenswear'] },
  { id: 'tshirts', name: 'T-Shirts', segments: ['menswear', 'womenswear', 'kidswear', 'girls', 'boys', 'baby'] },
  { id: 'knitwear', name: 'Knitwear', segments: ['menswear', 'womenswear'] },
  { id: 'tailoring', name: 'Tailoring', segments: ['menswear', 'womenswear'] },
  { id: 'outerwear', name: 'Outerwear', segments: ['menswear', 'womenswear', 'kidswear', 'girls', 'boys', 'baby'] },
  { id: 'denim', name: 'Denim', segments: ['menswear', 'womenswear', 'kidswear', 'girls', 'boys'] },
  { id: 'trousers', name: 'Trousers', segments: ['menswear', 'womenswear'] },
  { id: 'dresses', name: 'Dresses', segments: ['womenswear'] },
  { id: 'skirts', name: 'Skirts', segments: ['womenswear'] },
  { id: 'sets', name: 'Co-ords & Sets', segments: ['womenswear', 'kidswear', 'girls', 'boys', 'baby'] },
];

export const SILHOUETTES = [
  'Oversized', 'Relaxed', 'Boxy', 'Slim Fit', 'Regular Fit', 'Straight',
  'Wide Leg', 'Cropped', 'Column', 'A-Line', 'Utility', 'Draped',
];

export const MATERIALS = [
  'Linen', 'Cotton Poplin', 'Organic Cotton', 'Merino Wool', 'Tencel Twill',
  'Recycled Polyester', 'Denim 12oz', 'Viscose Crepe', 'Corduroy', 'Cotton Jersey', 'Wool Blend', 'Seersucker',
];

export const PATTERNS = [
  'Solid', 'Micro Stripe', 'Bengal Stripe', 'Check', 'Windowpane', 'Floral Print',
  'Abstract Print', 'Placement Print', 'Colour Block', 'Herringbone', 'Polka Dot',
];

export const DETAILS = [
  'Double Cuff', 'Patch Pocket', 'Dropped Shoulder', 'Pleated Front', 'Raw Hem',
  'Contrast Stitch', 'Elasticated Waist', 'Notch Lapel', 'Half Placket', 'Belted Waist',
];

export const PRINTS = ['Floral Print', 'Abstract Print', 'Placement Print', 'Micro Geometric', 'Botanical Sketch', 'Marine Stripe'];

/* Colour library — hex + MIP reference code (fictional, Pantone-style formatting) */
export const COLORS = [
  { name: 'Plum', hex: '#6D395E', code: 'MIP 19-2620', family: 'Purple' },
  { name: 'Butter', hex: '#E8D08A', code: 'MIP 12-0721', family: 'Yellow' },
  { name: 'Sand', hex: '#CDBBA0', code: 'MIP 14-1112', family: 'Neutral' },
  { name: 'Deep Navy', hex: '#1F2A44', code: 'MIP 19-4024', family: 'Blue' },
  { name: 'Sage', hex: '#8FA089', code: 'MIP 16-0110', family: 'Green' },
  { name: 'Terracotta', hex: '#B4674B', code: 'MIP 17-1345', family: 'Orange' },
  { name: 'Off White', hex: '#EFEAE1', code: 'MIP 11-0602', family: 'Neutral' },
  { name: 'Black', hex: '#15161A', code: 'MIP 19-4005', family: 'Neutral' },
  { name: 'Pale Pink', hex: '#E3C6C6', code: 'MIP 13-1904', family: 'Pink' },
  { name: 'Cobalt', hex: '#2C4EA8', code: 'MIP 18-4148', family: 'Blue' },
  { name: 'Olive', hex: '#5C5C3D', code: 'MIP 18-0527', family: 'Green' },
  { name: 'Ecru', hex: '#DED5C4', code: 'MIP 12-0704', family: 'Neutral' },
  { name: 'Cherry Red', hex: '#96222B', code: 'MIP 19-1664', family: 'Red' },
  { name: 'Ice Blue', hex: '#BFD4E0', code: 'MIP 13-4304', family: 'Blue' },
  { name: 'Chocolate', hex: '#4A3428', code: 'MIP 19-1218', family: 'Brown' },
  { name: 'Mint Frost', hex: '#BFD8C6', code: 'MIP 13-0117', family: 'Green' },
  { name: 'Charcoal', hex: '#3A3D42', code: 'MIP 19-3906', family: 'Grey' },
  { name: 'Marigold', hex: '#D99A2B', code: 'MIP 15-1058', family: 'Yellow' },
];

/* `code` is used instead of flag emoji: regional-indicator pairs do not
   render as flags on Windows, so a typeset country code is used instead. */
export const MARKETS = [
  { id: 'global', name: 'Global', code: 'WW', region: 'Global' },
  { id: 'uk', name: 'United Kingdom', code: 'UK', region: 'Europe' },
  { id: 'de', name: 'Germany', code: 'DE', region: 'Europe' },
  { id: 'fr', name: 'France', code: 'FR', region: 'Europe' },
  { id: 'es', name: 'Spain', code: 'ES', region: 'Europe' },
  { id: 'us', name: 'USA', code: 'US', region: 'Americas' },
  { id: 'jp', name: 'Japan', code: 'JP', region: 'APAC' },
  { id: 'kr', name: 'South Korea', code: 'KR', region: 'APAC' },
];

export const SEASONS = ['SS26', 'AW26', 'SS27'];
export const LIFECYCLE = ['Emerging', 'Growing', 'Peak', 'Stable', 'Declining'];

export const SIZE_SETS = {
  alpha: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  waist: ['28', '30', '32', '34', '36', '38'],
  numeric: ['34', '36', '38', '40', '42', '44'],
  kids: ['3-4y', '5-6y', '7-8y', '9-10y', '11-12y'],
};

/* Signal definitions — the existing MIP score contributions.
   `note` is shown when the signal is strong, `low` when it is weak.
   Wording is deliberately plain: the UI should explain itself. */
export const BESTSELLER_SIGNALS = [
  {
    key: 'replenishment', label: 'Replenishment', weight: 0.42,
    note: 'The brand keeps restocking it. Brands restock what sells.',
    low: 'We have seen little or no restocking in this period.',
  },
  {
    key: 'colorRenewal', label: 'Colour Renewal', weight: 0.31,
    note: 'New colours keep being added, which usually follows good sell-through.',
    low: 'The colour range has not changed at all in this period.',
  },
  {
    key: 'discountResistance', label: 'Discount Resistance', weight: 0.27,
    note: 'It is holding full price while similar products are being marked down.',
    low: 'It is being discounted, which suggests demand needs help.',
  },
];

export const RECOMMENDED_SIGNALS = [
  {
    key: 'stockoutPressure', label: 'Stockout Pressure', weight: 0.28,
    note: 'Core sizes are selling out faster than others in this segment.',
    low: 'Sizes stay in stock — there is no sign of scarcity.',
  },
  {
    key: 'colorRenewal', label: 'Colour Renewal', weight: 0.18,
    note: 'New colours are extending how long this style stays commercial.',
    low: 'No new colours have been added.',
  },
  {
    key: 'attributeAlignment', label: 'Attribute Alignment', weight: 0.24,
    note: 'Its shape, fabric and colour match what is trending in this market.',
    low: 'Its shape, fabric and colour are drifting away from what is trending.',
  },
  {
    key: 'competitionGap', label: 'Competition Gap', weight: 0.13,
    note: 'Few competitors offer this combination at this price. There is room here.',
    low: 'Competitors already cover this combination heavily. There is no room here.',
  },
  {
    key: 'priceBandFit', label: 'Price Band Fit', weight: 0.17,
    note: 'It sits in the price range where similar products sell best.',
    low: 'It sits outside the price range where similar products sell best.',
  },
];

export const SIGNAL_LOOKUP = Object.fromEntries(
  [...BESTSELLER_SIGNALS, ...RECOMMENDED_SIGNALS].map((s) => [s.key, s])
);

export const PRODUCT_NOUNS = {  shirts: ['Poplin Shirt', 'Twill Shirt', 'Linen Shirt', 'Overshirt', 'Double Cuff Shirt', 'Camp Collar Shirt'],
  tshirts: ['Print T-Shirt', 'Heavyweight T-Shirt', 'Boxy T-Shirt', 'Long Sleeve Tee', 'Pocket T-Shirt'],
  knitwear: ['Crew Neck Jumper', 'Merino Cardigan', 'Cable Knit Jumper', 'Fine Gauge Polo', 'Knitted Vest'],
  tailoring: ['Single Breasted Blazer', 'Tailored Trousers', 'Relaxed Suit Jacket', 'Pleated Trousers', 'Waistcoat'],
  outerwear: ['Cotton Trench', 'Quilted Jacket', 'Wool Overcoat', 'Field Jacket', 'Bomber Jacket'],
  denim: ['Straight Leg Jeans', 'Wide Leg Jeans', 'Denim Jacket', 'Barrel Leg Jeans', 'Denim Shirt'],
  trousers: ['Cargo Trousers', 'Chino Trousers', 'Drawstring Trousers', 'Utility Trousers'],
  dresses: ['Midi Shirt Dress', 'Column Slip Dress', 'Poplin Maxi Dress', 'Knitted Midi Dress'],
  skirts: ['Bias Cut Skirt', 'Pleated Midi Skirt', 'Denim Maxi Skirt'],
  sets: ['Linen Co-ord Set', 'Knitted Set', 'Utility Co-ord'],
};

/* Which silhouettes and fabrics are plausible for each category.
   Keeps generated product names credible to a fashion audience. */
export const CATEGORY_FIT = {
  shirts:    { sil: ['Oversized', 'Relaxed', 'Slim Fit', 'Regular Fit', 'Boxy', 'Utility'], mat: ['Linen', 'Cotton Poplin', 'Organic Cotton', 'Tencel Twill', 'Seersucker', 'Corduroy'] },
  tshirts:   { sil: ['Oversized', 'Relaxed', 'Boxy', 'Regular Fit', 'Cropped'], mat: ['Cotton Jersey', 'Organic Cotton', 'Recycled Polyester'] },
  knitwear:  { sil: ['Oversized', 'Relaxed', 'Boxy', 'Cropped', 'Regular Fit'], mat: ['Merino Wool', 'Wool Blend', 'Organic Cotton'] },
  tailoring: { sil: ['Oversized', 'Relaxed', 'Slim Fit', 'Straight', 'Wide Leg', 'Column'], mat: ['Wool Blend', 'Merino Wool', 'Linen', 'Tencel Twill'] },
  outerwear: { sil: ['Oversized', 'Relaxed', 'Utility', 'Straight', 'Boxy'], mat: ['Wool Blend', 'Recycled Polyester', 'Corduroy', 'Organic Cotton'] },
  denim:     { sil: ['Straight', 'Wide Leg', 'Relaxed', 'Slim Fit', 'Cropped'], mat: ['Denim 12oz'] },
  trousers:  { sil: ['Wide Leg', 'Straight', 'Relaxed', 'Cropped', 'Utility'], mat: ['Organic Cotton', 'Corduroy', 'Tencel Twill', 'Recycled Polyester', 'Linen'] },
  dresses:   { sil: ['Column', 'A-Line', 'Relaxed', 'Draped', 'Oversized'], mat: ['Viscose Crepe', 'Cotton Poplin', 'Linen', 'Tencel Twill'] },
  skirts:    { sil: ['A-Line', 'Column', 'Draped', 'Wide Leg'], mat: ['Viscose Crepe', 'Denim 12oz', 'Wool Blend', 'Cotton Poplin'] },
  sets:      { sil: ['Relaxed', 'Oversized', 'Boxy', 'Cropped'], mat: ['Linen', 'Merino Wool', 'Cotton Jersey', 'Viscose Crepe'] },
};

/* Nouns that already carry a fabric reference � the fabric is then
   omitted from the generated product name. */
export const FABRIC_IN_NAME = /linen|denim|merino|cotton|poplin|twill|knit|jersey|cord|wool|cable|chino|seersucker|jeans/i;