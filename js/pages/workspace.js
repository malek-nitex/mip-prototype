/* =============================================================
   pages/workspace.js — My Workspace (personal landing)
   A single hub for the user's saved work: collections summary,
   saved designs count and quick links into the workspace.
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc } from '../core/util.js';
import { pageHead, demoTag, emptyState } from '../components/ui.js';

function stat(label, value, sub) {
  return `<div class="ws-stat">
    <div class="ws-stat__value">${value}</div>
    <div class="ws-stat__label">${esc(label)}</div>
    ${sub ? `<div class="ws-stat__sub">${esc(sub)}</div>` : ''}
  </div>`;
}

function collectionRow(col) {
  const items = col.items.map((id) => DB.product(id)).filter(Boolean);
  const thumbs = items.slice(0, 4);
  return `<a class="ws-col" href="#/collections/${col.id}">
    <div class="ws-col__thumbs">
      ${thumbs.length
        ? thumbs.map((p) => `<span class="ws-col__thumb"><img loading="lazy" src="${p.thumb}" alt=""></span>`).join('')
        : '<span class="ws-col__empty"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 7h6l2 2h10v10H3z"/></svg></span>'}
    </div>
    <div class="ws-col__body">
      <div class="ws-col__name">${esc(col.name)}</div>
      <div class="ws-col__meta">${col.items.length} design${col.items.length === 1 ? '' : 's'}</div>
    </div>
    <svg class="ws-col__arrow" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 6l6 6-6 6"/></svg>
  </a>`;
}

export function view() {
  const cols = store.get('collections') || [];
  const totalSaved = store.savedCount();

  return `
  ${pageHead({
    title: 'My Workspace',
    cls: 'pagehead--feed',
    aside: `${demoTag()}<button class="btn btn--primary" data-new-collection>New collection</button>`,
  })}

  <div class="ws-stats">
    ${stat('Collections', cols.length, 'folders in your workspace')}
    ${stat('Saved designs', totalSaved, 'across all collections')}
    ${stat('Tracked products', DB.products.length, 'available in the feed')}
  </div>

  <section class="sec">
    <div class="between ws-head">
      <span class="eyebrow">My Collections</span>
      <a class="small muted" href="#/collections">View all collections →</a>
    </div>
    ${cols.length
      ? `<div class="ws-collist">${cols.slice(0, 6).map(collectionRow).join('')}</div>`
      : emptyState(
        'No collections yet',
        'Create a collection, then tap the heart on any design in the Product Feed or Best Sellers to file it here.',
        '<button class="btn btn--primary" data-new-collection>Create your first collection</button>',
      )}
  </section>`;
}

export default { view };
