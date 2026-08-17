/* =============================================================
   components/collectionPicker.js — "add to collection" modal
   ============================================================= */
import store from '../core/store.js';
import DB from '../data/db.js';
import { esc, fmtNum } from '../core/util.js';

let pop = null;
let bound = false;
const ctx = {
  productId: null,
  onChange: null,
  creating: false,
  originalIds: new Set(),
  selectedIds: new Set(),
  createdIds: new Set(),
};

function ensure() {
  if (pop) return pop;
  pop = document.createElement('div');
  pop.className = 'colpop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-modal', 'true');
  pop.setAttribute('aria-label', 'Add to Collection');
  pop.style.display = 'none';
  document.body.appendChild(pop);
  pop.addEventListener('click', onClick);
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-newname]')) { e.preventDefault(); commitNew(); }
  });
  if (!bound) {
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    bound = true;
  }
  return pop;
}

function draw() {
  const cols = store.get('collections') || [];
  const product = DB.product(ctx.productId);
  const selectedCount = ctx.selectedIds.size;
  pop.innerHTML = `
    <div class="colpop__panel">
      <header class="colpop__head">
        <div>
          <h2>Add to Collection</h2>
          <p>Select collections or create a new one to organize your products</p>
        </div>
        <button class="colpop__close" type="button" data-close aria-label="Close">×</button>
      </header>

      ${product ? `<div class="colpop__product">
        <img src="${product.thumb}" alt="">
        <div>
          <span>${esc(product.brand)}</span>
          <strong>${esc(product.name)}</strong>
          <b>${product.currency}${fmtNum(product.price, 2)}</b>
        </div>
      </div>` : ''}

      <div class="colpop__body">
        <div class="colpop__new">
          ${ctx.creating
            ? `<div class="colpop__newrow">
                <input class="input" data-newname placeholder="Collection name" autofocus />
                <button class="btn btn--primary" type="button" data-create>Create</button>
                <button class="btn" type="button" data-cancelnew>Cancel</button>
              </div>`
            : `<button class="colpop__add" type="button" data-startnew>
                <span class="colpop__plus">+</span>
                <span><strong>Create New Collection</strong><small>Start a new collection to organize your products</small></span>
              </button>`}
        </div>

        <div class="colpop__label">
          <span>Your Collections</span>
          <small>Select one or more collections</small>
        </div>
        <div class="colpop__list">
          ${cols.length ? cols.map((c) => `
            <button class="colpop__row" type="button" data-toggle="${c.id}" aria-pressed="${ctx.selectedIds.has(c.id)}">
              <span class="colpop__check ${ctx.selectedIds.has(c.id) ? 'is-on' : ''}">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5L19 7"/></svg>
              </span>
              <svg class="colpop__folder" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 6.5h6l2 2h10v9H3z"/></svg>
              <span class="colpop__name">
                <strong>${esc(c.name)}</strong>
                <small>${c.items.length} ${c.items.length === 1 ? 'item' : 'items'} · Created ${new Date(c.createdAt).toLocaleDateString('en-GB')}</small>
              </span>
            </button>`).join('') : '<div class="colpop__empty">No collections yet. Create your first collection above.</div>'}
        </div>
      </div>

      <footer class="colpop__foot">
        <span>${selectedCount} ${selectedCount === 1 ? 'collection' : 'collections'} selected</span>
        <div>
          <button class="btn" type="button" data-close>Cancel</button>
          <button class="btn btn--primary" type="button" data-confirm>Add to Collection</button>
        </div>
      </footer>
    </div>`;
  if (ctx.creating) { const inp = pop.querySelector('[data-newname]'); if (inp) inp.focus(); }
}

function commitNew() {
  const inp = pop.querySelector('[data-newname]');
  const name = inp ? inp.value : '';
  if (!name.trim()) {
    inp && inp.focus();
    return;
  }
  const id = store.createCollection(name);
  ctx.selectedIds.add(id);
  ctx.createdIds.add(id);
  ctx.creating = false;
  draw();
}

function confirm() {
  const allIds = new Set([...ctx.originalIds, ...ctx.selectedIds]);
  allIds.forEach((id) => {
    if (ctx.originalIds.has(id) !== ctx.selectedIds.has(id)) {
      store.toggleInCollection(id, ctx.productId);
    }
  });
  ctx.createdIds.clear();
  ctx.onChange && ctx.onChange();
  close(true);
}

function onClick(e) {
  if (e.target === pop || e.target.closest('[data-close]')) { close(); return; }
  const row = e.target.closest('[data-toggle]');
  if (row) {
    const id = row.dataset.toggle;
    if (ctx.selectedIds.has(id)) ctx.selectedIds.delete(id);
    else ctx.selectedIds.add(id);
    draw();
    return;
  }
  if (e.target.closest('[data-startnew]')) { ctx.creating = true; draw(); return; }
  if (e.target.closest('[data-cancelnew]')) { ctx.creating = false; draw(); return; }
  if (e.target.closest('[data-create]')) { commitNew(); return; }
  if (e.target.closest('[data-confirm]')) confirm();
}

export function openCollectionPicker(_anchor, productId, onChange) {
  ensure();
  ctx.productId = productId;
  ctx.onChange = onChange;
  ctx.creating = !(store.get('collections') || []).length;
  ctx.originalIds = new Set(store.collectionsOf(productId));
  ctx.selectedIds = new Set(ctx.originalIds);
  ctx.createdIds = new Set();
  pop.style.display = 'grid';
  document.body.classList.add('has-colpop');
  draw();
}

export function close(confirmed = false) {
  if (!pop || pop.style.display === 'none') return;
  if (!confirmed) ctx.createdIds.forEach((id) => store.deleteCollection(id));
  pop.style.display = 'none';
  document.body.classList.remove('has-colpop');
  ctx.creating = false;
  ctx.createdIds.clear();
}

export default { openCollectionPicker, close };
