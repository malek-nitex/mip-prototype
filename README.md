# MIP — Market Intelligence Platform

A design prototype for a fashion **market intelligence, forecasting, product scoring and decision-support** platform.
Built with HTML5, CSS3 and vanilla JavaScript (ES modules). No frameworks, no build step, no backend.

> **All data in this prototype is synthetic demo data**, generated deterministically in the browser.
> It must never be presented as real market data.

## Run it

Any static server works — ES modules require `http://`, not `file://`:

```powershell
cd d:\project\mip-ui
python -m http.server 8123
```

Then open <http://127.0.0.1:8123/index.html>.

## The core concept

```
MARKET → SIGNALS → TRENDS → FORECAST → PRODUCTS
      → BESTSELLER SCORE + RECOMMENDED SCORE
      → EVIDENCE → OPPORTUNITY → DECISION
```

The **Bestseller Score** answers *"is this selling right now?"* The **Recommended Score** answers
*"should we back this next?"* They are two separate numbers and are never merged — a product can
score high on one and low on the other, and that gap is usually the most useful thing on the page.

| Score | Signals behind it | Weights |
| --- | --- | --- |
| Bestseller | Replenishment · Colour Renewal · Discount Resistance | 42 / 31 / 27% |
| Recommended | Stockout Pressure · Attribute Alignment · Colour Renewal · Price Band Fit · Competition Gap | 28 / 24 / 18 / 17 / 13% |

Every score is the sum of each signal × its weight. The **See the evidence** drawer shows that
arithmetic, the raw observation rows, the source product and the historical snapshots behind it.

## Designed to explain itself

The interface is built so a first-time user needs no training:

- **`?` help popovers** on every metric, score and signal — plain-language definitions from a single
  glossary (`js/components/glossary.js`)
- **Plain-language panel subtitles** — "Is this product selling right now?" rather than
  "observed bestseller behaviour"
- **"Reading it:" notes under charts** explaining what the marks and shaded bands mean
- **A five-step "How to use MIP"** panel on the Overview
- **Score verdicts in words** — each score prints a sentence like "Behaving strongly like a bestseller"
- **Descriptive navigation groups** — *Explore the market · Score the products · Decide and act*
- **Helpful empty states** that suggest the fix, not just report the absence

## Screens

| Area | Routes |
| --- | --- |
| Explore the market | `#/overview` · `#/markets` · `#/markets/:id` · `#/trends` · `#/trends/:id` · `#/forecast` |
| Score the products | `#/products` · `#/products/:id` · `#/brands` · `#/brands/:id` · `#/brand-compare` · `#/attributes` (Silhouettes, Colours, Fabrics, Prints, Details, Categories) |
| Decide and act | `#/opportunities` · `#/opportunities/:id` · `#/validation` · `#/reports` · `#/alerts` · `#/insights` |
| System | `#/admin` |

Shortcuts: `Ctrl/Cmd + K` or `/` opens global search, `Esc` closes any overlay.

## Structure

```
index.html            app shell: sidebar, topbar, drawer/modal/palette hosts
css/
  tokens.css          light-theme colour, type, spacing, radius, shadow tokens
  base.css            reset, typography, layout utilities
  layout.css          shell: sidebar, topbar, overlays, responsive rules
  components.css      panels, tables, scores, signals, help popovers, notes, charts
  pages.css           page-specific layouts (hero, PDP, colour grid, opportunities...)
js/
  app.js              nav, routes, global interactions, tooltips, help popovers, search
  core/               util (seeded RNG, formatting, DOM), store (state), router (hash)
  data/               taxonomy, procedural SVG imagery, trends, products, db assembly
  components/         charts (SVG), shared UI builders, glossary, evidence drawer
  pages/              one module per route, plus shared page fragments
```

## Design language

- **Light theme**: white canvas, warm off-white surfaces, quiet hairline borders (`#ebebe7`)
- Editorial serif for display type, humanist sans for UI, monospace for figures and evidence
- Restrained accents chosen for legibility on white: bronze `#a2761a` (Bestseller),
  ink blue `#2f6f9e` (Recommended), green `#3f7d54` (Opportunity)
- Minimal chrome: flat panels, no gradients or glows, generous whitespace, one accent per idea
- Every product visual is generated locally as an SVG from the product's own attributes, so the
  prototype runs fully offline with no external assets
- Charts are hand-built inline SVG: forecast periods are always dashed with a widening confidence
  band, visually separated from observed periods by a "Now" divider

## Information hierarchy

Every screen answers the same six questions in the same order:
**What happened** → **How strong** → **Why** → **What next** → **Why it matters** → **What to do**.
