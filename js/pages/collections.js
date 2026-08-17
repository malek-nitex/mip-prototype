/* =============================================================
   pages/collections.js — My Collections (folders)
   view()   → grid of collection folders
   detail() → the designs inside one collection
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc } from '../core/util.js';
import { productCard, pageHead, demoTag, emptyState, note } from '../components/ui.js';

function folderCard(col) {
  const items = col.items.map((id) => DB.product(id)).filter(Boolean);
  const thumbs = items.slice(0, 4);
  const empty = thumbs.length === 0;
  return `<a class="folder" href="#/collections/${col.id}">
    <div class="folder__thumbs ${empty ? 'is-empty' : ''}">
      ${empty
        ? '<span class="folder__emptyicon"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 7h6l2 2h10v10H3z"/></svg></span>'
        : thumbs.map((p) => `<span class="folder__thumb"><img loading="lazy" src="${p.thumb}" alt=""></span>`).join('')}
    </div>
    <div class="folder__body">
      <div class="folder__name">${esc(col.name)}</div>
      <div class="folder__meta">${col.items.length} design${col.items.length === 1 ? '' : 's'}</div>
    </div>
    <div class="folder__actions">
      <button class="iconbtn" data-rename-collection="${col.id}" title="Rename" aria-label="Rename collection" onclick="event.preventDefault()">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20h4L18 10l-4-4L4 16z"/><path d="M13 5l4 4"/></svg>
      </button>
      <button class="iconbtn iconbtn--danger" data-del-collection="${col.id}" title="Delete" aria-label="Delete collection" onclick="event.preventDefault()">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 7h14M10 7V5h4v2M6 7l1 13h10l1-13"/></svg>
      </button>
    </div>
  </a>`;
}

export function view() {
  const cols = store.get('collections') || [];

  if (!cols.length) {
    return `
    ${pageHead({
      title: 'My Collections',
      cls: 'pagehead--feed',
      aside: `${demoTag()}<button class="btn btn--primary" data-new-collection>New collection</button>`,
    })}
    ${emptyState(
      'No collections yet',
      'Create a collection, then tap the heart on any design in the Product Feed or Best Sellers to file it here.',
      '<button class="btn btn--primary" data-new-collection>Create your first collection</button><a class="btn" href="#/products">Open Product Feed</a>',
    )}`;
  }

  const totalSaved = store.savedCount();
  return `
  ${pageHead({
    title: 'My Collections',
    cls: 'pagehead--feed',
    aside: `${demoTag()}<button class="btn btn--primary" data-new-collection>New collection</button>`,
  })}
  ${note(`${cols.length} collection${cols.length === 1 ? '' : 's'} · ${totalSaved} saved design${totalSaved === 1 ? '' : 's'}. Open a folder to see what is inside, or tap the heart on any design to file it.`, { variant: 'info' })}
  <div class="foldergrid">
    ${cols.map(folderCard).join('')}
    <button class="folder folder--new" data-new-collection>
      <span class="folder__plus">+</span>
      <span class="folder__newlabel">New collection</span>
    </button>
  </div>`;
}

export function detail({ id }) {
  const col = store.collection(id);
  if (!col) return emptyState('Collection not found', 'This collection is not in your workspace.', '<a class="btn" href="#/collections">Back to collections</a>');

  const items = col.items.map((pid) => DB.product(pid)).filter(Boolean);

  return `
  <div class="row gap-xs" style="margin-bottom:16px">
    <a class="small muted" href="#/collections">← All collections</a><span class="spacer"></span>${demoTag()}
  </div>
  ${pageHead({
    eyebrow: 'Collection',
    title: esc(col.name),
    desc: `${items.length} design${items.length === 1 ? '' : 's'} saved. Tap a filled heart to move a design between collections or remove it.`,
    aside: `<button class="btn" data-rename-collection="${col.id}">Rename</button>
      <button class="btn" data-del-collection="${col.id}">Delete</button>
      <button class="btn btn--primary" data-export="collection">Export</button>`,
  })}
  ${items.length
    ? `<div class="pgrid">${items.map((p) => productCard(p)).join('')}</div>`
    : emptyState('This collection is empty', 'Open the Product Feed or Best Sellers and tap the heart on a design to add it here.', '<a class="btn btn--primary" href="#/products">Open Product Feed</a>')}
  `;
}

export default { view, detail };
