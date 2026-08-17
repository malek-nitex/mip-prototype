/* =============================================================
   core/util.js — deterministic randomness, formatting, DOM
   ============================================================= */

/* ---------- deterministic pseudo-random ---------- */
export function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** mulberry32 — stable across reloads for the same seed */
export function rng(seed) {
  let a = typeof seed === 'string' ? hashStr(seed) : seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rand = (r, min, max) => min + r() * (max - min);
export const randInt = (r, min, max) => Math.floor(rand(r, min, max + 1));
export const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
export function pickN(r, arr, n) {
  const copy = arr.slice(), out = [];
  while (copy.length && out.length < n) out.push(copy.splice(Math.floor(r() * copy.length), 1)[0]);
  return out;
}
export function shuffle(r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- math ---------- */
export const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + f(x), 0);
export const avg = (arr, f = (x) => x) => (arr.length ? sum(arr, f) / arr.length : 0);
export const round = (v, d = 0) => { const m = 10 ** d; return Math.round(v * m) / m; };

/* ---------- formatting ---------- */
export const fmtNum = (v, d = 0) => Number(v).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtPct = (v, d = 0) => `${fmtNum(v, d)}%`;
export const fmtSigned = (v, d = 0) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmtNum(Math.abs(v), d)}%`;
export const fmtMoney = (v, cur = '£') => `${cur}${fmtNum(v, 2)}`;
export const fmtK = (v) => (v >= 1000 ? `${round(v / 1000, 1)}k` : `${v}`);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function iso(d) {
  const dt = d instanceof Date ? d : new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
export function fmtDate(d) {
  const dt = d instanceof Date ? d : new Date(d);
  return `${MONTHS[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
}
export function fmtDateShort(d) {
  const dt = d instanceof Date ? d : new Date(d);
  return `${MONTHS[dt.getMonth()]} ${dt.getDate()}`;
}
export function fmtMonth(d) {
  const dt = d instanceof Date ? d : new Date(d);
  return `${MONTHS[dt.getMonth()]} ${String(dt.getFullYear()).slice(2)}`;
}
export function addDays(d, n) {
  const dt = new Date(d instanceof Date ? d.getTime() : new Date(d).getTime());
  dt.setDate(dt.getDate() + n);
  return dt;
}
export function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}
export function relTime(d) {
  const diff = daysBetween(d, TODAY);
  if (diff <= 0) return 'today';
  if (diff === 1) return 'yesterday';
  if (diff < 7) return `${diff}d ago`;
  if (diff < 30) return `${Math.round(diff / 7)}w ago`;
  return `${Math.round(diff / 30)}mo ago`;
}

/** Fixed "today" for the prototype so demo data stays coherent. */
export const TODAY = new Date(2026, 7, 15); // 2026-08-15

/* ---------- strings ---------- */
export function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const titleCase = (s) => String(s).replace(/\b\w/g, (c) => c.toUpperCase());
export const initials = (s) => String(s).split(/[\s&]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/* ---------- DOM ---------- */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export function on(root, evt, sel, fn) {
  root.addEventListener(evt, (e) => {
    const t = e.target.closest(sel);
    if (t && root.contains(t)) fn(e, t);
  });
}
export function html(strings, ...vals) {
  return strings.reduce((out, s, i) => out + s + (vals[i] == null ? '' : vals[i]), '');
}

/* ---------- colors ---------- */
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
export function readableOn(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? '#101317' : '#f4f2ee';
}
export function mix(hexA, hexB, t) {
  const a = hexToRgb(hexA), b = hexToRgb(hexB);
  const c = (k) => Math.round(lerp(a[k], b[k], t));
  return `#${[c('r'), c('g'), c('b')].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/* ---------- misc ---------- */
export function debounce(fn, ms = 160) {
  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
export function groupBy(arr, keyFn) {
  return arr.reduce((m, x) => { const k = keyFn(x); (m[k] = m[k] || []).push(x); return m; }, {});
}
export function uniq(arr) { return Array.from(new Set(arr)); }
export function sortBy(arr, f, dir = 'desc') {
  return arr.slice().sort((a, b) => {
    const va = f(a), vb = f(b);
    if (typeof va === 'string') return dir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
    return dir === 'asc' ? va - vb : vb - va;
  });
}
