/* =============================================================
   pages/bestSellers.js — Best Sellers
   Top 10 products per brand, one section per brand.
   ============================================================= */
import DB from '../data/db.js';
import { esc, sortBy, initials } from '../core/util.js';
import { productCard, pageHead, demoTag, delta, help } from '../components/ui.js';

const RANK_BY = [
  ['bestseller', 'Bestseller Score'],
  ['recommended', 'Recommended Score'],
];

export function view(params, query = {}) {
  const by = RANK_BY.some(([k]) => k === query.by) ? query.by : 'bestseller';
  const brands = sortBy(DB.brands, (b) => (by === 'recommended' ? b.avgRec : b.avgBs));

  const jump = brands.map((b) => `<a class="bs-jump" href="#bs-${b.id}">${esc(b.name)}</a>`).join('');

  const sections = brands.map((b) => {
    const top = sortBy(DB.products.filter((p) => p.brandId === b.id), (p) => p[by]).slice(0, 10);
    return `<section class="sec bs-section" id="bs-${b.id}">
      <div class="bs-head">
        <div class="row" style="gap:12px">
          <span class="brandlogo">${initials(b.name)}</span>
          <div>
            <h2 style="margin:0">${esc(b.name)}</h2>
            <div class="xsmall muted-2">${esc(b.kind)} · ${esc(b.country)} · ${b.products} tracked products</div>
          </div>
        </div>
        <div class="row gap-xs">
          <button class="btn bs-viewall" type="button">View all</button>
        </div>
      </div>
      <div class="pgrid">${top.map((p, i) => productCard(p, i + 1, '', { scores: true })).join('')}</div>
    </section>`;
  }).join('');

  return `
  ${pageHead({
    title: 'Best Sellers',
    cls: 'pagehead--feed',
    aside: `${demoTag()}<button class="btn btn--primary" data-export="best-sellers">Export</button>`,
  })}

  <div class="bs-bar">
    <div class="field field--auto">
      <label>Rank each brand by ${help('whyTwoScores')}</label>
      <div class="seg">
        ${RANK_BY.map(([k, l]) => `<a class="${by === k ? 'is-on' : ''}" href="#/best-sellers?by=${k}">${l.replace(' Score', '')}</a>`).join('')}
      </div>
    </div>
    <div class="bs-jumps">${jump}</div>
  </div>

  ${sections}
  `;
}

export default { view };
