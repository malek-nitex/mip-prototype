/* =============================================================
   data/images.js — procedural editorial product imagery (SVG)
   No external assets: every product visual is generated locally
   from the product's own attributes, so the prototype is offline.
   ============================================================= */
import { rng, hexToRgb, mix, readableOn } from '../core/util.js';

const BACKDROPS = [
  ['#f4f4f1', '#e8e8e3'], ['#f6f5f2', '#eae9e4'], ['#f2f3f4', '#e6e7e9'],
  ['#f5f3f0', '#e9e6e1'], ['#f3f4f2', '#e7e8e5'], ['#f6f4f4', '#eae7e7'],
];

function shade(hex, t) { return mix(hex, '#000000', t); }
function tint(hex, t) { return mix(hex, '#ffffff', t); }

/* ---------- garment silhouettes on a 300 x 400 canvas ---------- */
function garment(kind, c) {
  // On a light backdrop the garment reads best slightly deepened,
  // with shading derived from the colourway itself.
  const base = readableOn(c) === '#f4f2ee' ? c : mix(c, '#000000', 0.06);
  const dark = shade(base, 0.3), mid = shade(base, 0.12), light = tint(base, 0.16);
  const seam = `stroke="${shade(base, 0.42)}" stroke-width="1.1" fill="none" stroke-opacity=".5"`;
  const cc = base;

  switch (kind) {
    case 'tshirt':
      return `
        <path d="M112 92 L88 104 L64 150 L88 168 L104 140 L104 316 Q150 326 196 316 L196 140 L212 168 L236 150 L212 104 L188 92 Q150 112 112 92 Z" fill="${cc}"/>
        <path d="M112 92 Q150 112 188 92 L180 88 Q150 104 120 88 Z" fill="${dark}"/>
        <path d="M104 140 L104 316 Q127 321 150 322 L150 140 Z" fill="${mid}" opacity=".45"/>
        <path d="M150 112 L150 322" ${seam}/>`;
    case 'shirt':
      return `
        <path d="M116 90 L86 102 L60 156 L86 174 L104 144 L104 320 Q150 330 196 320 L196 144 L214 174 L240 156 L214 102 L184 90 L150 118 Z" fill="${cc}"/>
        <path d="M116 90 L150 118 L184 90 L172 84 L150 106 L128 84 Z" fill="${dark}"/>
        <path d="M143 118 L143 320 M157 118 L157 320" ${seam}/>
        <circle cx="150" cy="168" r="2.4" fill="${shade(base, .45)}"/><circle cx="150" cy="212" r="2.4" fill="${shade(base, .45)}"/>
        <circle cx="150" cy="256" r="2.4" fill="${shade(base, .45)}"/><circle cx="150" cy="300" r="2.4" fill="${shade(base, .45)}"/>
        <path d="M104 144 L104 320 Q127 325 150 326 L150 144 Z" fill="${mid}" opacity=".3"/>`;
    case 'knit':
      return `
        <path d="M110 96 L80 110 L58 172 L84 188 L102 152 L102 312 Q150 324 198 312 L198 152 L216 188 L242 172 L220 110 L190 96 Q150 118 110 96 Z" fill="${cc}"/>
        <path d="M110 96 Q150 118 190 96 L186 86 Q150 106 114 86 Z" fill="${dark}"/>
        <g stroke="${shade(base, .3)}" stroke-width=".9" opacity=".5">
          <path d="M118 152 L118 312 M134 152 L134 316 M150 152 L150 318 M166 152 L166 316 M182 152 L182 312"/>
        </g>
        <path d="M102 300 Q150 312 198 300 L198 312 Q150 324 102 312 Z" fill="${dark}" opacity=".7"/>`;
    case 'outer':
      return `
        <path d="M108 88 L74 104 L54 190 L82 202 L98 156 L98 340 L202 340 L202 156 L218 202 L246 190 L226 104 L192 88 L150 128 Z" fill="${cc}"/>
        <path d="M108 88 L150 128 L124 340 L98 340 L98 130 Z" fill="${mid}"/>
        <path d="M192 88 L150 128 L176 340 L202 340 L202 130 Z" fill="${light}" opacity=".55"/>
        <path d="M150 128 L150 340" ${seam}/>
        <rect x="120" y="238" width="26" height="4" rx="2" fill="${shade(base, .42)}" opacity=".7"/>
        <rect x="154" y="238" width="26" height="4" rx="2" fill="${shade(base, .42)}" opacity=".7"/>`;
    case 'tailoring':
      return `
        <path d="M110 90 L78 106 L58 186 L84 198 L100 158 L100 336 L200 336 L200 158 L216 198 L242 186 L222 106 L190 90 L150 134 Z" fill="${cc}"/>
        <path d="M110 90 L150 134 L132 90 Z" fill="${dark}"/>
        <path d="M190 90 L150 134 L168 90 Z" fill="${dark}"/>
        <path d="M150 134 L138 336 M150 134 L162 336" ${seam}/>
        <circle cx="150" cy="248" r="2.6" fill="${shade(base, .45)}"/>`;
    case 'trousers':
      return `
        <path d="M104 108 L196 108 L204 168 L192 348 L158 348 L150 208 L142 348 L108 348 L96 168 Z" fill="${cc}"/>
        <path d="M104 108 L150 108 L150 208 L142 348 L108 348 L96 168 Z" fill="${mid}" opacity=".45"/>
        <rect x="104" y="108" width="92" height="14" fill="${dark}"/>
        <path d="M150 122 L150 208" ${seam}/>`;
    case 'dress':
      return `
        <path d="M118 96 L94 108 L78 152 L100 164 L112 140 L96 340 Q150 356 204 340 L188 140 L200 164 L222 152 L206 108 L182 96 Q150 116 118 96 Z" fill="${cc}"/>
        <path d="M118 96 Q150 116 182 96 L176 88 Q150 106 124 88 Z" fill="${dark}"/>
        <path d="M112 140 L96 340 Q123 348 150 350 L150 140 Z" fill="${mid}" opacity=".38"/>
        <path d="M150 140 L150 350" ${seam}/>`;
    case 'skirt':
      return `
        <path d="M112 130 L188 130 L214 336 Q150 350 86 336 Z" fill="${cc}"/>
        <rect x="112" y="122" width="76" height="16" rx="3" fill="${dark}"/>
        <g stroke="${shade(base, .32)}" stroke-width="1" opacity=".55">
          <path d="M131 138 L118 338 M150 138 L150 344 M169 138 L182 338"/>
        </g>`;
    default:
      return `<rect x="96" y="110" width="108" height="220" rx="10" fill="${cc}"/>`;
  }
}

const KIND_BY_CATEGORY = {
  shirts: 'shirt', tshirts: 'tshirt', knitwear: 'knit', tailoring: 'tailoring',
  outerwear: 'outer', denim: 'trousers', trousers: 'trousers', dresses: 'dress',
  skirts: 'skirt', sets: 'dress',
};

/**
 * Build an editorial product image as an SVG data URI.
 * @param {string} seed  stable seed (product id + variant)
 * @param {string} hex   colourway hex
 * @param {string} category taxonomy category id
 * @param {number} variant image index (0 = front, others reframe the shot)
 */
export function productImage(seed, hex = '#CDBBA0', category = 'shirts', variant = 0) {
  const r = rng(`${seed}|${variant}`);
  const [b1, b2] = BACKDROPS[Math.floor(r() * BACKDROPS.length)];
  const kind = KIND_BY_CATEGORY[category] || 'shirt';
  const zoom = variant === 0 ? 1 : 1.1 + r() * 0.5;
  const dx = variant === 0 ? 0 : (r() - 0.5) * 60;
  const dy = variant === 0 ? 0 : (r() - 0.5) * 60;
  const rot = variant === 0 ? 0 : (r() - 0.5) * 5;
  const { r: rr, g: gg, b: bb } = hexToRgb(hex);
  const glow = `rgba(${rr},${gg},${bb},0.10)`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1">
    <stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/>
  </linearGradient>
  <radialGradient id="hl" cx="0.32" cy="0.2" r="0.75">
    <stop offset="0" stop-color="${glow}"/><stop offset="1" stop-color="rgba(0,0,0,0)"/>
  </radialGradient>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${Math.floor(r() * 999)}"/>
    <feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.03"/></feComponentTransfer></filter>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<rect width="300" height="400" fill="url(#bg)"/>
<rect width="300" height="400" fill="url(#hl)"/>
<ellipse cx="150" cy="352" rx="82" ry="14" fill="rgba(26,26,25,.13)" filter="url(#soft)"/>
<g transform="translate(${150 + dx} ${200 + dy}) scale(${zoom.toFixed(3)}) rotate(${rot.toFixed(2)}) translate(-150 -200)">
  ${garment(kind, hex)}
</g>
<rect width="300" height="400" filter="url(#grain)" opacity=".5"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Abstract editorial visual used for trend / report covers. */
export function trendImage(seed, hexes = ['#6D395E', '#CDBBA0']) {
  const r = rng(seed);
  const w = 400, h = 240;
  const blobs = Array.from({ length: 3 }, (_, i) => {
    const c = hexes[i % hexes.length];
    const cx = 60 + r() * (w - 120), cy = 30 + r() * (h - 60);
    const rx = 70 + r() * 120, ry = 50 + r() * 90;
    const rot = r() * 180;
    return `<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" transform="rotate(${rot.toFixed(0)} ${cx.toFixed(0)} ${cy.toFixed(0)})" fill="${c}" opacity="${(0.22 + r() * 0.2).toFixed(2)}"/>`;
  }).join('');
  // sharp editorial rules over the soft field
  const rules = Array.from({ length: 4 }, (_, i) => {
    const y = 30 + i * (h / 5) + r() * 12;
    return `<line x1="0" y1="${y.toFixed(0)}" x2="${w}" y2="${(y + (r() - 0.5) * 40).toFixed(0)}" stroke="rgba(26,26,25,.1)" stroke-width=".8"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs><filter id="b"><feGaussianBlur stdDeviation="18"/></filter></defs>
<rect width="${w}" height="${h}" fill="#f6f6f4"/>
<g filter="url(#b)">${blobs}</g>
${rules}
<rect x="16" y="16" width="${w - 32}" height="${h - 32}" fill="none" stroke="rgba(26,26,25,.13)" stroke-width=".9"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
