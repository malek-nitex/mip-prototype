/* =============================================================
   components/charts.js — lightweight inline-SVG charting
   Every chart returns an HTML string; tooltips are wired
   globally through [data-tip] in app.js.
   ============================================================= */
import { clamp, round, esc, fmtDateShort } from '../core/util.js';

const uid = (() => { let n = 0; return () => `c${++n}`; })();

function scale(v, min, max, lo, hi) {
  if (max === min) return (lo + hi) / 2;
  return lo + ((v - min) / (max - min)) * (hi - lo);
}

/* ------------------------------------------------------------------
   Sparkline
   ------------------------------------------------------------------ */
export function sparkline(values, { w = 120, h = 32, color = 'var(--ink-3)', fill = true, strokeWidth = 1.5 } = {}) {
  if (!values || values.length < 2) return '';
  const min = Math.min(...values), max = Math.max(...values);
  const pad = (max - min) * 0.15 || 1;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * w,
    h - scale(v, min - pad, max + pad, 2, h - 2),
  ]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const id = uid();
  const area = `M0 ${h} L${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L')} L${w} ${h} Z`;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" aria-hidden="true">
    ${fill ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>
    </linearGradient></defs><path d="${area}" fill="url(#${id})"/>` : ''}
    <path d="${d}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

/* ------------------------------------------------------------------
   Trend chart: historical (solid) + forecast (dashed w/ confidence band)
   points: [{ label, value, forecast?:bool, lo?:number, hi?:number }]
   ------------------------------------------------------------------ */
export function trendChart(points, {
  h = 250, color = 'var(--bs)', bandColor = 'rgba(217,180,95,.14)',
  yLabel = 'Trend score', unit = '', nowLabel = 'Now', showAxis = true,
} = {}) {
  const W = 760, H = h;
  const P = { l: showAxis ? 32 : 6, r: 10, t: 16, b: 26 };
  const vals = points.flatMap((p) => [p.value, p.lo, p.hi].filter((v) => v != null));
  let min = Math.min(...vals), max = Math.max(...vals);
  const pad = Math.max((max - min) * 0.18, 4);
  min = Math.max(0, min - pad); max = Math.min(100, max + pad);
  const X = (i) => scale(i, 0, points.length - 1, P.l, W - P.r);
  const Y = (v) => scale(v, min, max, H - P.b, P.t);

  const firstF = points.findIndex((p) => p.forecast);
  const histPts = firstF === -1 ? points : points.slice(0, firstF);
  const fcPts = firstF === -1 ? [] : points.slice(Math.max(0, firstF - 1));
  const fcOffset = firstF === -1 ? 0 : Math.max(0, firstF - 1);

  const line = (arr, off) => arr.map((p, i) => `${i ? 'L' : 'M'}${X(i + off).toFixed(1)} ${Y(p.value).toFixed(1)}`).join(' ');
  const bandTop = fcPts.map((p, i) => `${i ? 'L' : 'M'}${X(i + fcOffset).toFixed(1)} ${Y(p.hi ?? p.value).toFixed(1)}`).join(' ');
  const bandBottom = fcPts.slice().reverse().map((p, i) => `L${X(fcPts.length - 1 - i + fcOffset).toFixed(1)} ${Y(p.lo ?? p.value).toFixed(1)}`).join(' ');

  const gid = uid();
  const gridVals = [0, 0.25, 0.5, 0.75, 1].map((t) => min + (max - min) * t);

  const hits = points.map((p, i) => `<g>
      <circle cx="${X(i).toFixed(1)}" cy="${Y(p.value).toFixed(1)}" r="2.4" fill="${p.forecast ? 'var(--bg-0)' : color}" stroke="${color}" stroke-width="1"/>
      <rect class="dot-hit" x="${(X(i) - 8).toFixed(1)}" y="${P.t}" width="16" height="${H - P.t - P.b}"
        data-tip="${esc(`${p.label}|${p.forecast ? 'Forecast' : 'Observed'} ${round(p.value, 1)}${unit}${p.lo != null ? ` · band ${round(p.lo, 0)}–${round(p.hi, 0)}` : ''}`)}"></rect>
    </g>`).join('');

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="${esc(yLabel)}">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${gridVals.map((v) => `<line class="grid-line" x1="${P.l}" x2="${W - P.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/>
      ${showAxis ? `<text class="axis-label" x="4" y="${(Y(v) + 3).toFixed(1)}">${Math.round(v)}</text>` : ''}`).join('')}
    ${histPts.length ? `<path d="${line(histPts, 0)} L${X(histPts.length - 1).toFixed(1)} ${H - P.b} L${X(0).toFixed(1)} ${H - P.b} Z" fill="url(#${gid})"/>` : ''}
    ${fcPts.length ? `<path d="${bandTop} ${bandBottom} Z" fill="${bandColor}"/>` : ''}
    ${histPts.length ? `<path class="series-line" d="${line(histPts, 0)}" stroke="${color}"/>` : ''}
    ${fcPts.length ? `<path class="series-line series-line--dash" d="${line(fcPts, fcOffset)}" stroke="${color}" stroke-opacity=".85"/>` : ''}
    ${firstF > 0 ? `<line x1="${X(firstF - 1).toFixed(1)}" x2="${X(firstF - 1).toFixed(1)}" y1="${P.t - 6}" y2="${H - P.b}" stroke="var(--line-3)" stroke-dasharray="3 3"/>
      <text class="axis-label" x="${(X(firstF - 1) + 5).toFixed(1)}" y="${P.t - 4}">${esc(nowLabel)}</text>` : ''}
    ${hits}
    <text class="axis-label" x="${P.l}" y="${H - 8}">${esc(points[0]?.label || '')}</text>
    <text class="axis-label" x="${W - P.r}" y="${H - 8}" text-anchor="end">${esc(points[points.length - 1]?.label || '')}</text>
  </svg>`;
}

/* ------------------------------------------------------------------
   Multi-series line (e.g. Recommended vs Bestseller history)
   series: [{ name, color, points:[{label, value}], dashed }]
   ------------------------------------------------------------------ */
export function multiLine(series, { h = 220, unit = '', showAxis = true, yMin, yMax } = {}) {
  const W = 760, H = h;
  const P = { l: showAxis ? 32 : 6, r: 12, t: 16, b: 26 };
  const all = series.flatMap((s) => s.points.map((p) => p.value));
  let min = yMin != null ? yMin : Math.min(...all);
  let max = yMax != null ? yMax : Math.max(...all);
  const pad = Math.max((max - min) * 0.2, 3);
  if (yMin == null) min = Math.max(0, min - pad);
  if (yMax == null) max = max + pad;
  const n = Math.max(...series.map((s) => s.points.length));
  const X = (i) => scale(i, 0, n - 1, P.l, W - P.r);
  const Y = (v) => scale(v, min, max, H - P.b, P.t);
  const gridVals = [0, 0.33, 0.66, 1].map((t) => min + (max - min) * t);
  const xTicks = [...new Set([0, 0.25, 0.5, 0.75, 1].map((t) => Math.round((n - 1) * t)))];

  const paths = series.map((s) => {
    const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.value).toFixed(1)}`).join(' ');
    return `<path class="series-line ${s.dashed ? 'series-line--dash' : ''}" d="${d}" stroke="${s.color}"/>
      ${s.points.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.value).toFixed(1)}" r="2.6" fill="var(--bg-0)" stroke="${s.color}" stroke-width="1.4"/>`).join('')}`;
  }).join('');

  const hits = Array.from({ length: n }, (_, i) => {
    const tip = [series[0].points[i]?.label || '', ...series.map((s) => `${s.name} ${round(s.points[i]?.value ?? 0, 1)}${unit}`)].join('|');
    return `<rect class="dot-hit" x="${(X(i) - 10).toFixed(1)}" y="${P.t}" width="20" height="${H - P.t - P.b}" data-tip="${esc(tip)}"></rect>`;
  }).join('');

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img">
    ${gridVals.map((v) => `<line class="grid-line" x1="${P.l}" x2="${W - P.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/>
      ${showAxis ? `<text class="axis-label" x="4" y="${(Y(v) + 3).toFixed(1)}">${Math.round(v)}</text>` : ''}`).join('')}
    ${paths}${hits}
    ${showAxis ? xTicks.map((i) => `<text class="axis-label" x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(series[0].points[i]?.label || '')}</text>`).join('') : ''}
  </svg>`;
}

export function chartLegend(items) {
  return `<div class="chartlegend">${items.map((i) => `<span style="color:${i.color}"><i class="${i.dashed ? 'dashed' : ''}" style="background:${i.dashed ? '' : i.color}"></i><span class="muted">${esc(i.label)}</span></span>`).join('')}</div>`;
}

/* ------------------------------------------------------------------
   Horizontal bar list
   ------------------------------------------------------------------ */
export function barList(items, { max, color = 'var(--ink-2)', valueFmt = (v) => round(v, 0), variant = '', labelWidth = 116 } = {}) {
  const m = max || Math.max(...items.map((i) => Math.abs(i.value)), 1);
  return `<div class="barlist">${items.map((i) => `
    <div class="barrow" style="grid-template-columns:${labelWidth}px 1fr 54px">
      <span class="barrow__label" title="${esc(i.label)}">${esc(i.label)}</span>
      <span class="meter ${variant}"><i style="width:${clamp((Math.abs(i.value) / m) * 100, 2, 100)}%;${i.color ? `background:${i.color}` : variant ? '' : `background:${color}`}"></i></span>
      <span class="barrow__val">${valueFmt(i.value)}</span>
    </div>`).join('')}</div>`;
}

/* ------------------------------------------------------------------
   Score ring (gauge)
   ------------------------------------------------------------------ */
export function ring(value, { size = 96, stroke = 7, color = 'var(--bs)', track = 'var(--bg-3)', label = '', sub = '' } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - clamp(value, 0, 100) / 100);
  return `<div class="ringwrap" style="position:relative;width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
        stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"
        transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>
    <div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center">
      <div class="display" style="font-size:${size * 0.26}px;line-height:1">${Math.round(value)}<span style="font-size:${size * 0.13}px;color:var(--ink-4)">${label}</span></div>
      ${sub ? `<div class="xsmall muted-2" style="margin-top:2px">${esc(sub)}</div>` : ''}
    </div>
  </div>`;
}

/* ------------------------------------------------------------------
   Contribution bar — how signals stack into a score
   ------------------------------------------------------------------ */
export function contributionBar(signals, { color = 'var(--bs)' } = {}) {
  const total = signals.reduce((s, x) => s + x.contribution, 0) || 1;
  const shades = ['1', '.78', '.58', '.42', '.3'];
  return `<div style="display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--bg-3)">
    ${signals.map((s, i) => `<span title="${esc(`${s.label}: ${s.contribution} pts`)}" data-tip="${esc(`${s.label}|${s.contribution} pts of ${round(total, 1)}|${s.score}/100 × weight ${s.weight}`)}"
      style="width:${(s.contribution / 100) * 100}%;background:${color};opacity:${shades[i] || '.25'}"></span>`).join('')}
  </div>`;
}

/* ------------------------------------------------------------------
   Demand vs saturation quadrant
   items: [{ label, x (saturation 0-100), y (demand 0-100), color, href }]
   ------------------------------------------------------------------ */
export function quadrant(items, {
  xLabel = 'Saturation', yLabel = 'Demand',
  corners = ['High demand · Low saturation', 'High demand · High saturation', 'Low demand · Low saturation', 'Low demand · High saturation'],
} = {}) {
  return `<div class="quadrantwrap">
    <div class="quadrant">
      <div class="quadrant__grid">
        <span style="left:50%;top:0;bottom:0;width:1px"></span>
        <span style="top:50%;left:0;right:0;height:1px"></span>
      </div>
      <div class="quadrant__q" style="left:0;top:0">${esc(corners[0])}</div>
      <div class="quadrant__q" style="right:0;top:0;text-align:right">${esc(corners[1])}</div>
      <div class="quadrant__q" style="left:0;bottom:0">${esc(corners[2])}</div>
      <div class="quadrant__q" style="right:0;bottom:0;text-align:right">${esc(corners[3])}</div>
      ${items.map((i) => `<a class="quadrant__pt" href="${i.href || 'javascript:void(0)'}"
          style="left:${clamp(i.x, 2, 98)}%;bottom:${clamp(i.y, 2, 98)}%;background:${i.color || 'var(--bs)'}"
          data-tip="${esc(`${i.label}|Demand ${Math.round(i.y)} · Saturation ${Math.round(i.x)}${i.extra ? `|${i.extra}` : ''}`)}"></a>`).join('')}
    </div>
    <div class="quadrant__xlabel">${esc(xLabel)} →</div>
    <div class="quadrant__ylabel">${esc(yLabel)} →</div>
  </div>`;
}

/* ------------------------------------------------------------------
   Small stacked availability strip (size states over time)
   ------------------------------------------------------------------ */
export function availabilityStrip(history) {
  return `<div style="display:flex;gap:3px;align-items:flex-end;height:44px">
    ${history.map((h) => {
      const pct = clamp(h.availability, 3, 100);
      const color = pct > 66 ? 'var(--up)' : pct > 33 ? 'var(--warn)' : 'var(--down)';
      return `<span data-tip="${esc(`${fmtDateShort(h.date)}|Availability ${h.availability}%|${h.sizesIn}/${h.sizesTotal} sizes`)}"
        style="flex:1;height:${pct}%;background:${color};opacity:.55;border-radius:2px"></span>`;
    }).join('')}
  </div>`;
}

/* ------------------------------------------------------------------
   Grouped vertical bars — several series per x-axis group.
   groups:  [{ label, tip? }]
   series:  [{ name, color, values:[per group], fmt? }]
   ------------------------------------------------------------------ */
export function groupedBars(groups, series, { h = 200, unit = '', max, valueFmt } = {}) {
  const top = max || Math.max(...series.flatMap((s) => s.values), 1);
  const ticks = 4;
  const fmt = valueFmt || ((v) => `${round(v, 0)}${unit}`);
  const grid = Array.from({ length: ticks + 1 }, (_, i) => {
    const val = (top / ticks) * (ticks - i);
    return `<div class="gbars__grid-row"><span class="gbars__tick">${round(val, 0)}</span></div>`;
  }).join('');
  const cols = groups.map((g, gi) => `
    <div class="gbars__group">
      <div class="gbars__bars">
        ${series.map((s) => {
          const v = s.values[gi] || 0;
          return `<span class="gbars__bar" style="height:${clamp((v / top) * 100, 1, 100)}%;background:${s.color}"
            data-tip="${esc(`${s.name} · ${g.label}|${fmt(v)}`)}"></span>`;
        }).join('')}
      </div>
      <div class="gbars__xlabel">${esc(g.label)}</div>
    </div>`).join('');
  return `<div class="gbars">
    <div class="gbars__plot" style="height:${h}px">
      <div class="gbars__grid">${grid}</div>
      <div class="gbars__cols">${cols}</div>
    </div>
    ${chartLegend(series.map((s) => ({ label: s.name, color: s.color })))}
  </div>`;
}

/* ------------------------------------------------------------------
   Horizontal stacked bar — one row per item, segments within.
   rows: [{ label, sub?, segments:[{label,value,color}] }]
   Bar length is normalised to the widest row so totals compare.
   ------------------------------------------------------------------ */
export function hStackBar(rows, { unit = '' } = {}) {
  const totals = rows.map((r) => r.segments.reduce((s, x) => s + x.value, 0));
  const max = Math.max(...totals, 1);
  return `<div class="hstack">${rows.map((r, ri) => {
    const total = totals[ri];
    return `<div class="hstack__row">
      <div class="hstack__label"><b>${esc(r.label)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</div>
      <div class="hstack__track">
        <div class="hstack__bar" style="width:${(total / max) * 100}%">
          ${r.segments.filter((s) => s.value > 0).map((s) => `<span class="hstack__seg"
            style="flex:${s.value};background:${s.color}"
            data-tip="${esc(`${s.label}|${round(s.value, 0)}${unit} · ${Math.round((s.value / Math.max(total, 1)) * 100)}%`)}"></span>`).join('')}
        </div>
        <span class="hstack__total">${round(total, 0)}${unit}</span>
      </div>
    </div>`;
  }).join('')}</div>`;
}

/* ------------------------------------------------------------------
   Multi-segment donut.
   segments: [{ label, value, color }]
   ------------------------------------------------------------------ */
export function donut(segments, { size = 132, stroke = 18, centerTop = '', centerBottom = '' } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let offset = 0;
  const arcs = segments.filter((s) => s.value > 0).map((s) => {
    const frac = s.value / total;
    const len = frac * c;
    const dash = `${len.toFixed(2)} ${(c - len).toFixed(2)}`;
    const arc = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none"
      stroke="${s.color}" stroke-width="${stroke}" stroke-dasharray="${dash}"
      stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"
      data-tip="${esc(`${s.label}|${round(s.value, 0)} · ${Math.round(frac * 100)}%`)}"></circle>`;
    offset += len;
    return arc;
  }).join('');
  return `<div class="donut" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--bg-3)" stroke-width="${stroke}"/>
      ${arcs}
    </svg>
    ${(centerTop || centerBottom) ? `<div class="donut__center">
      ${centerTop ? `<div class="donut__top">${centerTop}</div>` : ''}
      ${centerBottom ? `<div class="donut__bottom">${esc(centerBottom)}</div>` : ''}
    </div>` : ''}
  </div>`;
}
