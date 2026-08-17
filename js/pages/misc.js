/* =============================================================
   pages/misc.js — Validation, Reports, Alerts, AI Insights, Admin
   ============================================================= */
import DB from '../data/db.js';
import store from '../core/store.js';
import { esc, round, sortBy, fmtDate, fmtDateShort, daysBetween, avg } from '../core/util.js';
import { sparkline, barList } from '../components/charts.js';
import { pageHead, panel, sectionHead, delta, demoTag, meter, arrowLink, hierarchy, emptyState, trustStrip, help, note } from '../components/ui.js';
import { insightCard } from './overview.js';
import { BESTSELLER_SIGNALS, RECOMMENDED_SIGNALS } from '../data/taxonomy.js';
import { productMini } from './shared.js';

/* ---------------------------------------------------------------
   Validation
   --------------------------------------------------------------- */
export const validation = {
  view() {
    const recent = sortBy(DB.products, (p) => p.rows).slice(0, 10);
    const lowEvidence = DB.products.filter((p) => p.rows < 8).slice(0, 5);
    return `
    ${pageHead({
      eyebrow: 'Trust',
      title: 'Evidence',
      desc: 'Every score here can be traced back to the raw observations behind it. Nothing is hidden behind a final number.',
      aside: `${demoTag()}<a class="btn btn--primary" href="#/products">Check a product</a>`,
    })}

    ${note('Wherever you see a score in MIP, there is a <b>See the evidence</b> button next to it. It opens the full trail: the number, the signals, the raw observations, and the product they came from.', { variant: 'info' })}

    <div class="grid g4 mt-sm">
      <div class="card"><div class="stat"><span class="stat__label">Products scored</span><span class="stat__value">${DB.products.length}</span></div></div>
      <div class="card"><div class="stat"><span class="stat__label">Observations stored ${help('rawRows')}</span><span class="stat__value">${DB.products.reduce((s, p) => s + p.rows, 0).toLocaleString('en-GB')}</span></div></div>
      <div class="card"><div class="stat"><span class="stat__label">Average watch period ${help('observationWindow')}</span><span class="stat__value">${Math.round(avg(DB.products, (p) => daysBetween(p.seenFrom, p.seenTo)))}<small>days</small></span></div></div>
      <div class="card"><div class="stat"><span class="stat__label">Thin evidence</span><span class="stat__value">${DB.products.filter((p) => p.rows < 8).length}</span><span class="stat__sub">fewer than 8 observations</span></div></div>
    </div>

    <section class="sec">
      ${sectionHead('The six steps behind any score', 'The same trail is available from every score in the platform.')}
      ${panel({ body: `<div class="chain">
        ${['The score', 'What went into it', 'Raw observations', 'Where it came from', 'The same sum weekly', 'What could be wrong']
          .map((s, i, arr) => `<div class="chain__node"><div class="chain__kind">Step ${i + 1}</div><div class="chain__title">${s}</div></div>${i < arr.length - 1 ? '<div class="chain__arrow">→</div>' : ''}`).join('')}
      </div>
      <div class="mt-md">${hierarchy([
        ['Source', 'Which crawl or feed spotted the change, and when.'],
        ['Score date', 'The day the score was worked out. We never quietly back-date.'],
        ['Watch period', 'How long we have been observing this product.'],
        ['Observations', 'How many recorded facts support the score.'],
        ['Snapshots', 'Saved re-calculations of the same score over time.'],
        ['The sum', 'The actual arithmetic, shown as numbers rather than described in prose.'],
      ])}</div>` })}
    </section>

    <section class="sec">
      ${sectionHead('Best-evidenced products', 'The products we have watched most closely.', '<a class="btn btn--sm" href="#/products">All products</a>')}
      <div class="tablewrap"><div class="tablescroll"><table class="tbl">
        <thead><tr><th>Product</th><th>Brand</th><th>Scored</th><th>Watched for</th><th>Observations</th><th>Sources</th><th>Snapshots</th><th>Scores</th><th></th></tr></thead>
        <tbody>${recent.map((p) => `<tr>
          <td><a href="#/products/${p.id}">${esc(p.name)}</a><div class="xsmall muted-2 mono">${p.id}</div></td>
          <td class="muted">${esc(p.brand)}</td>
          <td class="xsmall">${fmtDate(p.scoreDate)}</td>
          <td class="xsmall muted">${daysBetween(p.seenFrom, p.seenTo)} days</td>
          <td class="num">${p.rows}</td><td class="num muted">${p.sources}</td><td class="num muted">${p.history.length}</td>
          <td><span class="chip chip--bs">${round(p.bestseller, 0)}%</span> <span class="chip chip--rec">${round(p.recommended, 0)}%</span></td>
          <td><button class="btn btn--sm" data-validate="${p.id}" data-kind="bs">Why?</button></td>
        </tr>`).join('')}</tbody>
      </table></div></div>
    </section>

    ${lowEvidence.length ? `<section class="sec">
      ${sectionHead('Treat these with caution', 'Fewer than eight observations support these scores, so they may move sharply.')}
      ${panel({ body: `<div class="movers">${lowEvidence.map((p) => productMini(p)).join('')}</div>` })}
    </section>` : ''}`;
  },
};

/* ---------------------------------------------------------------
   Reports
   --------------------------------------------------------------- */
export const reports = {
  view() {
    const types = ['Trend', 'Product Score', 'Brand', 'Market', 'Forecast', 'Opportunity'];
    return `
    ${pageHead({
      eyebrow: 'Distribution',
      title: 'Reports',
      desc: 'Packaged intelligence for teams that do not live inside the platform. View, save, export or share — every report carries its score date and data window.',
      aside: `${demoTag()}<button class="btn btn--primary" data-new-report>New report</button>`,
    })}

    <div class="filterbar">
      <div class="field field--auto"><label>Report type</label>
        <div class="seg"><button class="is-on">All</button>${types.map((t) => `<button>${t}</button>`).join('')}</div></div>
      <span class="spacer"></span>
      <div class="field field--auto"><label>Saved views</label><div class="row gap-xs" style="height:34px;align-items:center">
        ${DB.savedViews.map((v) => `<span class="chip chip--btn" data-tip="${esc(v.desc)}">${esc(v.name)}</span>`).join('')}</div></div>
    </div>

    <div class="grid g3">
      ${DB.reports.map((r) => `<article class="reportcard">
        <div class="reportcard__cover" style="background-image:url('${r.cover}');background-size:cover;background-position:center"></div>
        <div>
          <div class="eyebrow">${esc(r.type)} report</div>
          <h3 class="mt-xs" style="font-family:var(--f-display);font-size:18px;font-weight:400">${esc(r.title)}</h3>
          <p class="small muted mt-xs">${esc(r.desc)}</p>
        </div>
        <div class="between">
          <span class="xsmall muted-2">${esc(r.owner)} · ${fmtDate(r.updated)} · ${r.pages} pages</span>
        </div>
        <div class="row gap-xs">
          <button class="btn btn--sm" data-report-view="${r.id}">View</button>
          <button class="btn btn--sm" data-export="report">Export</button>
          <button class="btn btn--sm btn--ghost" data-share="${r.id}">Share</button>
        </div>
      </article>`).join('')}
    </div>

    <section class="sec">
      ${sectionHead('Scheduled delivery', 'Reports can be scheduled; recipients receive the score date and window with every send.')}
      ${panel({ body: `<div class="tablescroll"><table class="tbl" style="min-width:640px">
        <thead><tr><th>Report</th><th>Frequency</th><th>Recipients</th><th>Next send</th><th>Format</th><th></th></tr></thead>
        <tbody>
          ${DB.reports.slice(0, 4).map((r, i) => `<tr>
            <td>${esc(r.title)}</td><td class="muted">${['Weekly', 'Monthly', 'Weekly', 'Daily'][i]}</td>
            <td class="muted">${[6, 12, 4, 9][i]} people</td><td class="mono xsmall">${fmtDate(r.updated)}</td>
            <td class="muted">${['PDF', 'PDF + CSV', 'PDF', 'CSV'][i]}</td>
            <td><button class="btn btn--sm btn--ghost" data-export="report">Send now</button></td></tr>`).join('')}
        </tbody></table></div>` })}
    </section>`;
  },
};

/* ---------------------------------------------------------------
   Alerts
   --------------------------------------------------------------- */
export const alerts = {
  view() {
    const read = store.get('readAlerts');
    return `
    ${pageHead({
      eyebrow: 'Monitoring',
      title: 'Alerts',
      desc: 'Threshold crossings, score movements and new opportunities. Alerts link straight back to the evidence that raised them.',
      aside: `${demoTag()}<button class="btn" data-mark-read>Mark all read</button><button class="btn btn--primary" data-new-alert>New alert rule</button>`,
    })}

    <div class="grid g4">
      <div class="card"><div class="stat"><span class="stat__label">Active rules</span><span class="stat__value">7</span></div></div>
      <div class="card"><div class="stat"><span class="stat__label">Raised this week</span><span class="stat__value">${DB.alerts.length}</span></div></div>
      <div class="card"><div class="stat"><span class="stat__label">Unread</span><span class="stat__value">${DB.alerts.filter((a) => a.unread && !read.includes(a.id)).length}</span></div></div>
      <div class="card"><div class="stat"><span class="stat__label">Muted</span><span class="stat__value">2</span></div></div>
    </div>

    <section class="sec">
      ${sectionHead('Recent alerts', 'Newest first.')}
      <div class="panel">
        ${DB.alerts.map((a) => `<a class="alertrow ${a.unread && !read.includes(a.id) ? 'is-unread' : ''}" href="${a.href}">
          <span class="alertrow__icon" style="color:${a.severity === 'negative' ? 'var(--down)' : a.severity === 'positive' ? 'var(--up)' : 'var(--ice)'}">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 4l8 14H4z"/><path d="M12 10v4M12 16.5v.5"/></svg></span>
          <span><span class="alertrow__title">${esc(a.title)}</span>
            <span class="alertrow__meta"><span>${esc(a.meta)}</span><span>${fmtDate(a.date)}</span></span></span>
          <span class="chip">${esc(a.kind)}</span>
        </a>`).join('')}
      </div>
    </section>

    <section class="sec">
      ${sectionHead('Alert rules', 'What the platform is watching on your behalf.')}
      ${panel({ body: `<div class="tablescroll"><table class="tbl" style="min-width:700px">
        <thead><tr><th>Rule</th><th>Scope</th><th>Condition</th><th>Channel</th><th>Status</th></tr></thead>
        <tbody>
          ${[
            ['Bestseller Score jump', 'All products', 'Δ ≥ +5 pts week over week', 'In-app + email', 'Active'],
            ['Recommended Score drop', 'Menswear', 'Δ ≤ −5 pts week over week', 'In-app', 'Active'],
            ['Trend threshold', 'All trends', 'Trend score crosses 80', 'In-app', 'Active'],
            ['New opportunity', 'All markets', 'Opportunity score ≥ 85', 'Email', 'Active'],
            ['Stockout pressure', 'Core products', 'Stockout signal ≥ 75/100', 'In-app', 'Paused'],
          ].map((r) => `<tr><td><b>${r[0]}</b></td><td class="muted">${r[1]}</td><td class="mono xsmall">${r[2]}</td><td class="muted">${r[3]}</td>
            <td><span class="chip ${r[4] === 'Active' ? 'chip--up' : ''}">${r[4]}</span></td></tr>`).join('')}
        </tbody></table></div>` })}
    </section>`;
  },
};

/* ---------------------------------------------------------------
   AI Insights
   --------------------------------------------------------------- */
export const insights = {
  view() {
    return `
    ${pageHead({
      eyebrow: 'In plain language',
      title: 'AI Insights',
      desc: 'The signals already in the platform, written out as sentences. This layer only explains what the data shows — it never adds anything from outside.',
      aside: `${demoTag()}<button class="btn" data-export="insights">Export</button><a class="btn btn--primary" href="#/overview">Back to overview</a>`,
    })}

    ${note('Each insight names the evidence behind it and links straight to the record, so you can check any claim yourself.', { variant: 'info' })}

    <div class="grid g3 mt-sm">
      ${DB.insights.map(insightCard).join('')}
    </div>

    <section class="sec">
      ${sectionHead('The five kinds of insight', 'What each label means.')}
      ${panel({ body: hierarchy([
        ['Rising', 'A trend gaining score and momentum across the observation window.'],
        ['Warning', 'A trend or product losing momentum — worth reviewing what you already carry.'],
        ['Opportunity', 'A combination of attributes where demand is growing faster than competitors are arriving.'],
        ['Product', 'An explanation of why one specific product carries the scores it does.'],
        ['Market', 'A country or region-level movement worth attention this week.'],
        ['Limits', 'Insights only describe the tracked dataset. Everything here is synthetic demo data.'],
      ]) })}
    </section>`;
  },
};

/* ---------------------------------------------------------------
   Admin
   --------------------------------------------------------------- */
export const admin = {
  view() {
    return `
    ${pageHead({
      eyebrow: 'System',
      title: 'Admin',
      desc: 'Scoring weights, data sources, segment rules and workspace settings. Changing a weight in a production system would trigger a full score recomputation.',
      aside: `${demoTag()}<button class="btn btn--primary" data-save-settings>Save changes</button>`,
    })}

    <div class="grid g2">
      ${panel({
        title: 'Bestseller Score weights', sub: 'Must total 1.00',
        body: BESTSELLER_SIGNALS.map((s) => `<div class="weightrow">
          <label>${esc(s.label)}</label>
          <input class="range" type="range" min="0" max="100" value="${Math.round(s.weight * 100)}" data-weight>
          <span class="mono small">${s.weight.toFixed(2)}</span>
        </div>`).join('') + '<div class="xsmall muted-2 mt-sm">Total 1.00 · locked in prototype</div>',
      })}
      ${panel({
        title: 'Recommended Score weights', sub: 'Must total 1.00',
        body: RECOMMENDED_SIGNALS.map((s) => `<div class="weightrow">
          <label>${esc(s.label)}</label>
          <input class="range" type="range" min="0" max="100" value="${Math.round(s.weight * 100)}" data-weight>
          <span class="mono small">${s.weight.toFixed(2)}</span>
        </div>`).join('') + '<div class="xsmall muted-2 mt-sm">Total 1.00 · locked in prototype</div>',
      })}
    </div>

    <div class="grid g2 mt-md">
      ${panel({
        title: 'Data sources', sub: 'External and internal signal inputs — demo configuration',
        body: `<div class="tablescroll"><table class="tbl" style="min-width:520px">
          <thead><tr><th>Source</th><th>Type</th><th>Cadence</th><th>Status</th></tr></thead>
          <tbody>${[
            ['Brand site crawl', 'Retail products', 'Every 6 hours', 'Healthy'],
            ['Marketplace feed', 'Retail products', 'Daily', 'Healthy'],
            ['Sitemap diff', 'Product launches', 'Daily', 'Healthy'],
            ['Category crawl', 'Assortment structure', 'Weekly', 'Healthy'],
            ['Social trend index', 'Social signals', 'Weekly', 'Sample data'],
            ['Search interest index', 'Search trends', 'Weekly', 'Sample data'],
            ['Influencer signal set', 'Influencer signals', 'Weekly', 'Sample data'],
          ].map((r) => `<tr><td><b>${r[0]}</b></td><td class="muted">${r[1]}</td><td class="muted">${r[2]}</td>
            <td><span class="chip ${r[3] === 'Healthy' ? 'chip--up' : 'chip--warn'}">${r[3]}</span></td></tr>`).join('')}
          </tbody></table></div>
          <p class="xsmall muted-2 mt-sm">External signal sources are conceptual in this prototype and clearly labelled as sample data.</p>`,
      })}
      ${panel({
        title: 'Workspace settings',
        body: `
          <div class="settingrow"><div><b class="small">Show both scores everywhere</b><p>Bestseller and Recommended Scores are never merged into a single number.</p></div>
            <label class="switch"><input type="checkbox" checked disabled><i></i></label></div>
          <div class="settingrow"><div><b class="small">Flag low-evidence scores</b><p>Warn when fewer than 8 raw rows support a score.</p></div>
            <label class="switch"><input type="checkbox" checked><i></i></label></div>
          <div class="settingrow"><div><b class="small">Show forecast confidence bands</b><p>Always display the interval alongside the projection.</p></div>
            <label class="switch"><input type="checkbox" checked><i></i></label></div>
          <div class="settingrow"><div><b class="small">Demo data banner</b><p>Label every surface as prototype data.</p></div>
            <label class="switch"><input type="checkbox" checked disabled><i></i></label></div>
          <div class="settingrow"><div><b class="small">Reset local workspace state</b><p>Clears filters, selections and watchlist stored in this browser.</p></div>
            <button class="btn btn--sm" data-reset-all>Reset</button></div>`,
      })}
    </div>

    <section class="sec">
      ${sectionHead('Segment rules', 'How products are matched into a segment before scoring.')}
      ${panel({ body: `<div class="tablescroll"><table class="tbl" style="min-width:620px">
        <thead><tr><th>Segment</th><th>Rule</th><th>Brand scope</th><th>Candidates</th><th>Exact</th></tr></thead>
        <tbody>${[
          ['Menswear', 'gender ∈ {men, unisex} AND category ∈ menswear set', 'All brands + sub-brands', '3,455', '3,455'],
          ['Womenswear', 'gender ∈ {women, unisex} AND category ∈ womenswear set', 'All brands + sub-brands', '4,120', '4,061'],
          ['Kidswear', 'gender = kids AND age band mapped', 'Selected brands', '1,206', '1,180'],
        ].map((r) => `<tr><td><b>${r[0]}</b></td><td class="mono xsmall">${r[1]}</td><td class="muted">${r[2]}</td>
          <td class="num">${r[3]}</td><td class="num">${r[4]}</td></tr>`).join('')}
        </tbody></table></div>` })}
    </section>`;
  },
};

export default { validation, reports, alerts, insights, admin };
