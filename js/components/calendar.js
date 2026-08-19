/* =============================================================
   components/calendar.js — date-range popover
   Anchored to a trigger element; two-tap start/end selection,
   month navigation, "Apply Now" to commit the range.
   ============================================================= */
import { iso, fmtDate, TODAY } from '../core/util.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

let pop = null;
let outsideBound = false;
const state = { view: null, from: null, to: null, onApply: null };

const ymd = (d) => iso(d);
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const sameDay = (a, b) => a && b && ymd(a) === ymd(b);

function ensure() {
  if (pop) return pop;
  pop = document.createElement('div');
  pop.className = 'calpop';
  pop.style.display = 'none';
  document.body.appendChild(pop);
  pop.addEventListener('click', onClick);
  if (!outsideBound) {
    document.addEventListener('mousedown', (e) => {
      if (pop && pop.style.display !== 'none' && !pop.contains(e.target) && !e.target.closest('[data-custom-range]')) close();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    window.addEventListener('scroll', () => { if (pop && pop.style.display !== 'none') close(); }, true);
    outsideBound = true;
  }
  return pop;
}

function monthGrid(view) {
  const year = view.getFullYear();
  const month = view.getMonth();
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());   // back to Sunday
  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const inMonth = d.getMonth() === month;
    const isStart = sameDay(d, state.from);
    const isEnd = sameDay(d, state.to);
    const inRange = state.from && state.to && d > state.from && d < state.to;
    const cls = ['calpop__day'];
    if (!inMonth) cls.push('is-out');
    if (isStart) cls.push('is-start');
    if (isEnd) cls.push('is-end');
    if (inRange) cls.push('is-range');
    cells.push(`<button class="${cls.join(' ')}" data-day="${ymd(d)}">${d.getDate()}</button>`);
  }
  return cells.join('');
}

function draw() {
  const view = state.view;
  const rangeText = state.from
    ? `${fmtDate(state.from)}${state.to ? ` → ${fmtDate(state.to)}` : ' → …'}`
    : 'Pick a start and end date';
  pop.innerHTML = `
    <div class="calpop__head">
      <b>${MONTHS[view.getMonth()]} ${view.getFullYear()}</b>
      <div class="calpop__nav">
        <button class="calpop__arrow" data-move="-1" aria-label="Previous month"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 6l-6 6 6 6"/></svg></button>
        <button class="calpop__arrow" data-move="1" aria-label="Next month"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 6l6 6-6 6"/></svg></button>
      </div>
    </div>
    <div class="calpop__week">${WEEK.map((w) => `<span>${w}</span>`).join('')}</div>
    <div class="calpop__grid">${monthGrid(view)}</div>
    <div class="calpop__foot">
      <span class="calpop__range">${rangeText}</span>
      <button class="btn btn--primary calpop__apply" data-apply ${state.from && state.to ? '' : 'disabled'}>Apply Now</button>
    </div>`;
}

function onClick(e) {
  const move = e.target.closest('[data-move]');
  if (move) {
    state.view = new Date(state.view.getFullYear(), state.view.getMonth() + Number(move.dataset.move), 1);
    draw();
    return;
  }
  const day = e.target.closest('[data-day]');
  if (day) {
    const d = parse(day.dataset.day);
    if (!state.from || (state.from && state.to)) {
      state.from = d; state.to = null;
    } else if (d < state.from) {
      state.from = d;
    } else if (sameDay(d, state.from)) {
      state.to = d;
    } else {
      state.to = d;
    }
    draw();
    return;
  }
  if (e.target.closest('[data-apply]')) {
    if (state.from && state.to && state.onApply) state.onApply({ from: ymd(state.from), to: ymd(state.to) });
    close();
  }
}

function position(anchor) {
  const r = anchor.getBoundingClientRect();
  const viewport = window.visualViewport;
  const leftBound = viewport ? viewport.offsetLeft : 0;
  const topBound = viewport ? viewport.offsetTop : 0;
  const rightBound = leftBound + (viewport ? viewport.width : document.documentElement.clientWidth);
  const bottomBound = topBound + (viewport ? viewport.height : document.documentElement.clientHeight);
  const w = pop.getBoundingClientRect().width;
  // Align the popover's right edge with its trigger so it expands into the
  // available space to the left instead of overflowing from right-side controls.
  let left = r.right - w;
  left = Math.max(leftBound + 12, Math.min(left, rightBound - w - 12));
  let top = r.bottom + 8;
  const h = pop.getBoundingClientRect().height;
  if (top + h > bottomBound - 12) top = Math.max(topBound + 12, r.top - h - 8);
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}

export function openCalendarPopover(anchor, { from, to, onApply } = {}) {
  ensure();
  state.from = from ? parse(from) : null;
  state.to = to ? parse(to) : null;
  state.onApply = onApply;
  state.view = new Date((state.to || state.from || TODAY).getFullYear(), (state.to || state.from || TODAY).getMonth(), 1);
  pop.style.display = 'block';
  draw();
  position(anchor);
  requestAnimationFrame(() => {
    if (pop && pop.style.display !== 'none') position(anchor);
  });
}

export function close() { if (pop) pop.style.display = 'none'; }

export default { openCalendarPopover, close };
