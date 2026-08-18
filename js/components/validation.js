/* =============================================================
   components/validation.js — "Signal evidence" readout.
   A plain-language, scannable explanation of where a score comes
   from: a buyer readout, the weighted score contribution, and a
   history of the signals we observed.
   ============================================================= */
import { esc, round, fmtDate, fmtDateShort } from '../core/util.js';
import { drawerHead, openDrawer } from './ui.js';

/* ---- one score-contribution column ---- */
function contribCol({ title, score, tag, signals, accent }) {
  return `<div class="ev-contrib__col ev-contrib__col--${accent}">
    <div class="ev-contrib__head">
      <div>
        <div class="ev-card__label">${esc(title)}</div>
        <div class="ev-contrib__score">${round(score, 1)}<span>%</span></div>
      </div>
      <span class="ev-tag ev-tag--${tag === 'SELECTED' ? 'sel' : 'ctx'}">${tag}</span>
    </div>
    <div class="ev-contrib__lines">
      ${signals.map((s) => `<div class="ev-line">
        <div class="ev-line__name">${esc(s.label)}</div>
        <div class="ev-line__points"><b>${Number(s.score).toFixed(1)}</b> <span>/ 100</span></div>
        <p class="ev-line__note">${esc(s.note)}</p>
      </div>`).join('')}
    </div>
  </div>`;
}

/* ---- turn a raw timeline event into a compact signal-timeline row ---- */
function timelineRow(ev) {
  const t = ev.text;
  const count = Number(t.match(/^(\d+)/)?.[1]) || 0;
  if (/new colourway/i.test(t)) {
    return { signal: 'New colour', detail: t, count: `${count} colour${count === 1 ? '' : 's'}` };
  }
  if (/colourway removed/i.test(t)) {
    return { signal: 'Colour removed', detail: t, count: `${count} colour${count === 1 ? '' : 's'}` };
  }
  if (/restocked|newly available/i.test(t)) {
    return { signal: 'Restock', detail: t, count: `${count} size${count === 1 ? '' : 's'}` };
  }
  if (/sold out/i.test(t)) {
    return { signal: 'Stockout', detail: t, count: `${count} size${count === 1 ? '' : 's'}` };
  }
  if (/discount depth (increased|reduced)/i.test(t)) {
    return { signal: 'Markdown', detail: t, count: 'Price signal' };
  }
  if (/price moved/i.test(t)) {
    return { signal: 'Price change', detail: t, count: 'Price signal' };
  }
  return null;
}

export function validationSteps(p, kind = 'bs') {
  const isBs = kind === 'bs';
  const score = isBs ? p.bestseller : p.recommended;
  const scoreLabel = isBs ? 'Bestseller Score' : 'Recommended Score';

  /* readout figures, all grounded in the product record */
  const history = p.history || [];
  const lastDate = history.length ? history[history.length - 1].date : p.scoreDate;
  const events = (p.timeline || []).flatMap((t) => t.events.map((e) => ({ ...e, date: t.date })));
  const restockCount = events.filter((e) => /restocked|newly available/i.test(e.text)).length;
  const colorCount = events.filter((e) => /colourway/i.test(e.text)).length;
  const markdownCount = events.filter((e) => /discount depth increased/i.test(e.text)).length;

  const readout = `<div class="ev-summary">
    <div class="ev-summary__facts">
      <div><span>Selection</span><b>${isBs ? 'Bestseller' : 'Recommended'}</b></div>
      <div><span>Signal window</span><b>${fmtDateShort(p.seenFrom)} – ${fmtDateShort(p.seenTo)}</b></div>
      <div><span>${esc(scoreLabel)}</span><b class="ev-summary__score ev-summary__score--${isBs ? 'bs' : 'rec'}">${round(score, 1)}%</b></div>
      <div><span>Latest price read</span><b>Listed · ${fmtDateShort(lastDate)}</b></div>
    </div>
    <p class="ev-summary__note">${isBs
      ? 'Demand evidence is supported by the observed product signals below.'
      : 'Recommendation evidence combines observed signals with market-fit context.'}</p>
    <div class="ev-summary__signals">
      <span><b>${restockCount}x</b> Replenishment</span>
      <span><b>${colorCount}x</b> Colour movement</span>
      <span><b>${markdownCount}x</b> Markdown event${markdownCount === 1 ? '' : 's'}</span>
    </div>
  </div>`;

  const bsCol = { title: 'Bestseller Score', score: p.bestseller, tag: isBs ? 'SELECTED' : 'CONTEXT', signals: p.signals.bestseller, accent: 'bs' };
  const recCol = { title: 'Recommended Score', score: p.recommended, tag: isBs ? 'CONTEXT' : 'SELECTED', signals: p.signals.recommended, accent: 'rec' };
  const cols = isBs ? [bsCol, recCol] : [recCol, bsCol];

  const rows = events.map((ev) => {
    const r = timelineRow(ev);
    return r ? { ...r, date: ev.date } : null;
  }).filter(Boolean)
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .slice(0, 8);

  return `<div class="ev">
    <section class="ev-sec">
      <div class="ev-sec__head"><span class="ev-sec__title">Buyer readout</span><span class="ev-sec__meta">${p.rawSignals.length} signals</span></div>
      ${readout}
    </section>

    <section class="ev-sec">
      <div class="ev-sec__head"><span class="ev-sec__title">Score contribution</span><span class="ev-sec__meta">Weighted points</span></div>
      <div class="ev-contrib">${cols.map(contribCol).join('')}</div>
    </section>

    <section class="ev-sec">
      <div class="ev-sec__head"><span class="ev-sec__title">Signal timeline</span><span class="ev-sec__meta">${fmtDateShort(p.seenFrom)} – ${fmtDateShort(p.seenTo)}</span></div>
      ${rows.length ? `<div class="ev-timeline">
        ${rows.map((r) => `<div class="ev-timeline__row">
          <time>${esc(fmtDateShort(r.date))}</time>
          <b>${esc(r.signal)}</b>
          <span>${esc(r.detail)}</span>
          <em>${esc(r.count)}</em>
        </div>`).join('')}
      </div>` : '<p class="small muted">No notable signal changes were recorded in this window.</p>'}
    </section>
  </div>`;
}

export function openValidation(p, kind = 'bs') {
  openDrawer(`
    ${drawerHead(esc(p.name), `${esc(p.brand)} / ${esc(p.segment)} / ${kind === 'bs' ? 'Bestseller' : 'Recommended'} / ID ${esc(p.id)}`, `
      <div class="seg seg--sm" data-vkind>
        <button class="${kind === 'bs' ? 'is-on' : ''}" data-vk="bs">Bestseller</button>
        <button class="${kind === 'rec' ? 'is-on' : ''}" data-vk="rec">Recommended</button>
      </div>`)}
    <div class="drawer__sec">
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <span class="chip chip--bs">Bestseller ${round(p.bestseller, 1)}%</span>
        <span class="chip chip--rec">Recommended ${round(p.recommended, 1)}%</span>
        <span class="tag tag--demo">Demo data</span>
      </div>
    </div>
    <div class="drawer__sec" data-validation-body data-pid="${p.id}">${validationSteps(p, kind)}</div>
  `);
}
