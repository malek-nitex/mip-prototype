/* =============================================================
   core/router.js — hash router with :params support
   ============================================================= */
import { $ } from './util.js';

const routes = [];
let notFound = () => '<div class="empty"><h4>Not found</h4></div>';
let afterRender = () => {};

export function route(pattern, handler, meta = {}) {
  const keys = [];
  const rx = new RegExp('^' + pattern.replace(/:[^/]+/g, (m) => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$');
  routes.push({ pattern, rx, keys, handler, meta });
}

export function setNotFound(fn) { notFound = fn; }
export function onAfterRender(fn) { afterRender = fn; }

export function currentPath() {
  const h = location.hash.replace(/^#/, '');
  return h || '/products';
}

export function navigate(path) {
  if (location.hash === `#${path}`) { render(); return; }
  location.hash = path;
}

export function match(path) {
  const clean = path.split('?')[0];
  for (const r of routes) {
    const m = clean.match(r.rx);
    if (m) {
      const params = {};
      r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      const query = Object.fromEntries(new URLSearchParams(path.split('?')[1] || ''));
      return { route: r, params, query, path: clean };
    }
  }
  return null;
}

let currentMatch = null;
let lastPath = null;
export const getMatch = () => currentMatch;

export function render() {
  const path = currentPath();
  const m = match(path);
  currentMatch = m;
  const view = $('#view');
  let html;
  try {
    html = m ? m.route.handler(m.params, m.query) : notFound(path);
  } catch (err) {
    console.error(err);
    html = `<div class="empty"><h4>Something went wrong</h4><p class="small">${err.message}</p></div>`;
  }
  view.innerHTML = html;
  /* Only jump to top when the route actually changed — in-page re-renders
     (filters, toggles, dropdowns) should preserve the scroll position. */
  if (path !== lastPath) {
    /* Play the fade-up entrance only on real navigation, not in-page
       re-renders (filters/dropdowns/typing) which would flash the page. */
    view.classList.remove('view--enter');
    void view.offsetWidth; /* restart the animation */
    view.classList.add('view--enter');
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    lastPath = path;
  }
  afterRender(m, view);
}

export function start() {
  window.addEventListener('hashchange', render);
  render();
}
