/* =============================================================
   components/validation.js — "here is the score, and here is
   why you can trust it" journey (drawer + inline block)
   ============================================================= */
import { esc, round, fmtDate, fmtDateShort, daysBetween } from '../core/util.js';
import { drawerHead, openDrawer, trustStrip, meter, delta } from './ui.js';
import { multiLine } from './charts.js';

function formulaBlock(signals, score, color) {
  return `<div class="formula">
    ${signals.map((s) => `<div><span class="v">${String(s.score).padStart(3, ' ')}</span><span class="op"> × </span><span class="w">${s.weight.toFixed(2)}</span><span class="op"> = </span>${s.contribution.toFixed(1)}<span class="op">  ${esc(s.label)}</span></div>`).join('')}
    <div style="border-top:1px solid var(--line-2);margin-top:8px;padding-top:8px">
      <span class="op">total = </span><span class="res" style="color:${color}">${round(score, 1)}</span><span class="op"> out of 100</span>
    </div>
  </div>`;
}

function rawTable(rows, limit = 14) {
  return `<div style="border:1px solid var(--line);border-radius:7px;overflow:auto;max-height:330px">
    <table class="rawtbl">
      <thead><tr><th>When</th><th>Source</th><th>What changed</th><th>From</th><th>To</th><th>Conf.</th></tr></thead>
      <tbody>${rows.slice(0, limit).map((r) => `<tr>
        <td>${esc(r.ts.slice(0, 10))}</td><td>${esc(r.source)}</td><td>${esc(r.field)}</td>
        <td class="muted">${esc(r.from)}</td><td>${esc(r.to)}</td><td>${r.confidence}%</td>
      </tr>`).join('')}</tbody>
    </table>
  </div>`;
}

export function validationSteps(p, kind = 'bs') {
  const isBs = kind === 'bs';
  const signals = isBs ? p.signals.bestseller : p.signals.recommended;
  const score = isBs ? p.bestseller : p.recommended;
  const color = isBs ? 'var(--bs)' : 'var(--rec)';
  const label = isBs ? 'Bestseller Score' : 'Recommended Score';

  const steps = [
    {
      title: `The score: ${round(score, 1)}%`,
      desc: `Worked out on ${fmtDate(p.scoreDate)} from ${signals.length} signals we observed between ${fmtDate(p.seenFrom)} and ${fmtDate(p.seenTo)}.`,
      body: `<div class="scorepair" style="grid-template-columns:1fr">
        <div class="scorebox ${isBs ? 'scorebox--bs' : 'scorebox--rec'}">
          <div class="scorebox__label">${label}</div>
          <div class="scorebox__value">${round(score, 1)}<span>%</span></div>
          <div class="scorebox__meta">${delta(isBs ? p.deltaBs : p.deltaRec, { unit: ' pts' })}<span class="muted-2">since ${fmtDateShort(p.history[0].date)}</span></div>
        </div></div>`,
    },
    {
      title: 'What went into it',
      desc: 'Each signal is scored out of 100, then counted by how much it matters. Add those up and you get the score — nothing else is involved.',
      body: `<div style="border:1px solid var(--line);border-radius:7px;overflow:hidden">
        <table class="rawtbl">
          <thead><tr><th>Signal</th><th>Score</th><th>Counts for</th><th>Adds</th></tr></thead>
          <tbody>${signals.map((s) => `<tr>
            <td style="font-family:var(--f-sans);font-size:12.5px">${esc(s.label)}</td>
            <td>${s.score} / 100</td><td>${Math.round(s.weight * 100)}%</td><td>${s.contribution.toFixed(1)}</td>
          </tr>`).join('')}</tbody>
        </table></div>
        <div class="mt-sm">${formulaBlock(signals, score, color)}</div>`,
    },
    {
      title: 'The raw observations',
      desc: `${p.rawSignals.length} individual things we recorded from ${p.sources} sources. These are the plain facts everything above is built from.`,
      body: rawTable(p.rawSignals),
    },
    {
      title: 'Where it came from',
      desc: `${p.brand}${p.subBrand ? ` · ${p.subBrand}` : ''} — ${p.name} (${p.id}). Here is why it counts as ${p.segment}.`,
      body: `<div class="row" style="gap:14px;align-items:flex-start">
        <img src="${p.thumb}" alt="" style="width:74px;border-radius:7px;border:1px solid var(--line)">
        <div style="min-width:0">
          <div class="small"><b>${esc(p.whyIncluded.rule)}</b></div>
          <div class="xsmall muted mt-xs">Brand: ${esc(p.whyIncluded.brandMatch)} (${esc(p.whyIncluded.brandNote)})</div>
          <div class="xsmall muted">Category: ${esc(p.whyIncluded.categoryMatch)}</div>
          <div class="xsmall muted">Attributes: ${esc(p.whyIncluded.attributeMatch)}</div>
          <div class="row gap-xs mt-sm">
            <a class="btn btn--sm" href="#/products/${p.id}">Open product</a>
            <a class="btn btn--sm" href="${p.url}" target="_blank" rel="noopener">Brand page ↗</a>
          </div>
        </div></div>`,
    },
    {
      title: 'The same sum, every week',
      desc: 'We re-run this calculation on every saved snapshot. A score is only trustworthy if its path is reproducible.',
      body: `${multiLine([
        { name: 'Bestseller', color: 'var(--bs)', points: p.history.map((s) => ({ label: fmtDateShort(s.date), value: s.bs })) },
        { name: 'Recommended', color: 'var(--rec)', points: p.history.map((s) => ({ label: fmtDateShort(s.date), value: s.rec })) },
      ], { h: 170, unit: '%' })}
      <div class="mt-sm">${trustStrip(p)}</div>`,
    },
    {
      title: 'What could be wrong',
      desc: 'Reasons to treat this score with care.',
      body: `<ul class="evidence">
        <li><i>·</i><span>We have watched this for ${daysBetween(p.seenFrom, p.seenTo)} days. Shorter periods react faster but are noisier.</span></li>
        <li><i>·</i><span>${p.rows} observations support it. Anything under 8 is flagged as thin evidence.</span></li>
        <li><i>·</i><span>${signals.filter((s) => s.score < 35).length} signal(s) scored under 35 and are pulling this score down.</span></li>
        <li><i>·</i><span>Everything here is synthetic demo data and must not be read as real market data.</span></li>
      </ul>`,
    },
  ];

  return `<div class="journey">${steps.map((s, i) => `
    <div class="jstep">
      <div class="jstep__rail"><span class="jstep__num">${i + 1}</span>${i < steps.length - 1 ? '<span class="jstep__line"></span>' : ''}</div>
      <div class="jstep__body">
        <div class="jstep__title">${s.title}</div>
        <div class="jstep__desc">${s.desc}</div>
        <div class="mt-sm">${s.body}</div>
      </div>
    </div>`).join('')}</div>`;
}

export function openValidation(p, kind = 'bs') {
  const label = kind === 'bs' ? 'Bestseller Score' : 'Recommended Score';
  openDrawer(`
    ${drawerHead(esc(p.name), `Where this score comes from`, `
      <div class="seg seg--sm" data-vkind>
        <button class="${kind === 'bs' ? 'is-on' : ''}" data-vk="bs">Bestseller</button>
        <button class="${kind === 'rec' ? 'is-on' : ''}" data-vk="rec">Recommended</button>
      </div>`)}
    <div class="drawer__sec">
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <span class="chip chip--bs">Bestseller ${round(p.bestseller, 1)}%</span>
        <span class="chip chip--rec">Recommended ${round(p.recommended, 1)}%</span>
        <span class="chip">${esc(p.brand)}</span>
        <span class="tag tag--demo">Demo data</span>
      </div>
      <p class="small muted mt-sm">Follow the ${label} from the final number all the way back to the raw observations. Every figure below can be reproduced from saved snapshots.</p>
    </div>
    <div class="drawer__sec" data-validation-body data-pid="${p.id}">${validationSteps(p, kind)}</div>
  `);
}
