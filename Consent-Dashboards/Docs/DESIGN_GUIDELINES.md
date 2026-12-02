# ConsentOS / Regulator Dashboards — Design Guidelines

**Purpose:** the single reference for anyone building or extending dashboards in this repo (Telecom / Channel Owner, GTM Partner, Enterprise, and the enterprise migration surfaces). Follow it so every dashboard looks and behaves like one product.

These guidelines are **descriptive of the existing builds** (`consentos-stakeholder-dashboards.html`, `EnterpriseDashboard.html`, `enterprise-migration-dashboard.html`, the migration `*-window.html` files) and **prescriptive for new work**. When in doubt, open one of those files and match it.

> **Golden rule:** never hardcode a colour, font, radius, or shadow. Everything comes from the design tokens in the `:root` block below. If a value isn't in the tokens, question whether you actually need it.

---

## 1. Design language in one paragraph

A **light, calm "command-center"** aesthetic for regulators and operators. White cards float on a cool grey canvas, separated by hairline borders and very soft shadows. Type is **Geist** (UI) and **Geist Mono** (labels, numbers, metadata). A single **blue** carries all primary emphasis; green / amber / red are reserved strictly for status. Density is high but never cramped: generous card padding, tabular numbers, uppercase mono micro-labels. Charts are flat, thin-stroked, and share one ECharts theme so a line chart on the Telecom dashboard reads identically to one on the Enterprise dashboard.

---

## 2. Design tokens (copy this verbatim)

Every build shares this exact `:root`. Paste it once, then reference variables everywhere. **Do not fork these values per dashboard.**

```css
:root{
  /* surfaces */
  --bg:#EEF1F6;        /* app canvas */
  --panel:#FFFFFF;     /* sidebar, topbar, cards */
  --card:#FFFFFF;
  --card2:#F4F7FD;     /* subtle fill: table headers, hover rows, chips */
  --cardhi:#EEF4FF;    /* highlighted fill */

  /* lines */
  --line:#E4E8F0;      /* default hairline border */
  --line2:#DCE6F8;     /* slightly bluer border for emphasis */

  /* primary (blue is the ONLY brand accent) */
  --pri:#2563EB;
  --pri2:#1D4ED8;      /* hover / active / stronger */
  --pridim:#EEF4FF;    /* tint background for active nav, chips */

  /* text */
  --text:#0B1A33;      /* headings & values */
  --muted:#5C6781;     /* body / secondary */
  --dim:#8590A8;       /* micro-labels, captions */

  /* status (semantic only — never decorative) */
  --ok:#15814C;   --okbg:#E0F1E7;
  --warn:#8A6D2A; --warnbg:#FFF4DA;
  --bad:#DC2626;  --badbg:#FEE2E2;

  --accent:#1D4ED8;
  --violet:#7C3AED;    /* rare: "direct" lane / special tag only */

  /* type */
  --f-disp:"Geist",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --f:"Geist",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --f-mono:"Geist Mono",ui-monospace,monospace;

  /* layout & elevation */
  --sbw:252px;   /* sidebar width (240–252px acceptable) */
  --tbh:61px;    /* topbar height */
  --rad:12px;    /* card / KPI radius */
  --rad-s:8px;   /* small controls */
  --sh:0 4px 8px rgba(11,26,51,.06), 0 1px 2px rgba(11,26,51,.04);
}
```

Load the fonts in `<head>`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap" rel="stylesheet">
```

Base reset:

```css
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0;height:100%}
body{font-family:var(--f);font-size:14px;line-height:1.5;color:var(--text);background:var(--bg);-webkit-font-smoothing:antialiased}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-thumb{background:#DCE6F8;border-radius:8px;border:2px solid transparent;background-clip:padding-box}
```

---

## 3. Colour usage rules

| Intent | Token | Rule |
|---|---|---|
| Brand / interactive / selected | `--pri`, `--pri2`, `--pridim` | The only accent. Active nav, primary chips, chart series 1, links, focus. |
| Text hierarchy | `--text` → `--muted` → `--dim` | Values/headings → body → captions/mono labels. Never put body text in `--dim`. |
| Success / on-track | `--ok` / `--okbg` | Positive deltas, "closed within SLA", pass. |
| Caution / watch | `--warn` / `--warnbg` | Approaching SLA, pending, disputed. |
| Failure / breach | `--bad` / `--badbg` | Past SLA, failed, breach, negative delta, alert KPI. |
| Special "direct" lane | `--violet` | Only for the direct telecom↔enterprise tag. Not a general accent. |

**Hard rules**
- Status colours are **semantic**, never decorative. A number turns red only if it's actually bad.
- Backgrounds for status are the `*bg` tints; text uses the solid status colour. Don't invent mid-tones.
- Delta / trend indicators are direction-aware: up-good = green, down-bad = red; flip for metrics where down is good (e.g. complaints, latency).

---

## 4. Typography

| Role | Family | Size / weight | Notes |
|---|---|---|---|
| Page title (`h1`) | Geist | 32px / 600, `letter-spacing:-.64px`, `line-height:1.05` | One per view. |
| Card title (`h3`) | Geist | 15px / 600 | |
| Body / subtitles | Geist | 11.5–13px / 400–500, colour `--muted` | |
| KPI value | Geist | 26px / 600, `letter-spacing:-.8px`, `line-height:1` | |
| Micro-labels (KPI label, table `th`, section headers, badges) | **Geist Mono** | 9–10px / 600, `text-transform:uppercase`, `letter-spacing:.8–1.5px`, colour `--muted`/`--dim` | This uppercase-mono label is a signature of the system — use it consistently. |
| Numbers in tables/axes | Geist Mono | tabular | `font-variant-numeric:tabular-nums` on numeric cells. |

**Number formatting:** always Indian digit grouping.

```js
const formatNum = (n) => n.toLocaleString('en-IN');                 // 1,00,000
const formatINR = (rupees) => '₹' + rupees.toLocaleString('en-IN', {
  maximumFractionDigits: rupees >= 100000 ? 0 : 2
});                                                                 // ₹1,00,000
```

---

## 5. App shell & layout

Every dashboard uses the same three-region grid: fixed sidebar, topbar, scrolling main.

```css
.shell{display:grid;grid-template-columns:var(--sbw) 1fr;grid-template-rows:var(--tbh) 1fr;height:100vh}
.sb  {grid-row:1/span 2;background:var(--panel);border-right:1px solid var(--line);display:flex;flex-direction:column;min-height:0}
.tb  {grid-row:1;grid-column:2;border-bottom:1px solid var(--line);background:var(--panel);display:flex;align-items:center;gap:14px;padding:0 22px}
.main{grid-row:2;grid-column:2;overflow-y:auto;padding:32px 40px 48px}
```

- **Sidebar:** brand block at top, scrollable nav (mono uppercase section headers + icon rows), user/footer pinned at bottom. Active item: `--pridim` fill, `--pri2` text, 3px `--pri` left border.
- **Topbar:** breadcrumb + live indicator on the left, role/org switchers on the right, `--tb-sp` spacer between. Height `--tbh`.
- **Main:** page header (`eye` mono kicker → `h1` → subtitle), then tabs, then widget grid.
- **Nav icons:** inline SVG, `17px`, `stroke:currentColor; fill:none; stroke-width:1.9; stroke-linecap/linejoin:round`. Icons live in `assets/nav/`.

### Page header pattern

```html
<div class="ph">
  <div>
    <div class="eye">Operations · Live</div>       <!-- mono kicker with leading rule -->
    <h1>Airtel Channel Owner</h1>
    <p class="ph-sub">One-line scope description, max ~680px.</p>
  </div>
  <span class="scope-pill">Own network only</span>  <!-- optional scope tag -->
</div>
```

---

## 6. Navigation & tabs

- **Surface tabs** (`Operations` / `Analysis` / `Business`) are the default cadence tabs: OPS = live/daily, AN = weekly, BIZ = monthly. Underline-style, `--text` active with 2px bottom border; optional mono count badge.
- **Phase steppers** (`.co-phase-stepper` / `.co-phase-btn`) replace surface tabs where a workflow has ordered phases (e.g. migration Phase A/B/C). Card-style buttons with a mono uppercase kicker, title, and one-line description; active state uses the blue gradient + `--pri` border.
- Persist the selected role / org / surface / phase in `localStorage` (demo convenience).
- Re-render charts whenever role, org, surface, or phase changes.

---

## 7. Grid system

Widgets sit in a gap-14 grid. Use the helper classes; they collapse to a single column at ≤1280px.

```css
.widget-grid{display:grid;gap:14px;margin-bottom:18px}
.wg-1{grid-template-columns:1fr}
.wg-2{grid-template-columns:1fr 1fr}
.wg-3{grid-template-columns:repeat(3,1fr)}
.wg-2-1{grid-template-columns:2fr 1fr}
.wg-1-2{grid-template-columns:1fr 2fr}
@media(max-width:1280px){.wg-2,.wg-3,.wg-2-1,.wg-1-2{grid-template-columns:1fr}}

/* KPI rows */
.kgrid{display:grid;gap:14px}
.k4{grid-template-columns:repeat(4,1fr)}
.k3{grid-template-columns:repeat(3,1fr)}
.k2{grid-template-columns:repeat(2,1fr)}
@media(max-width:1100px){.k4{grid-template-columns:repeat(2,1fr)}}
@media(max-width:900px){.k4,.k3,.k2{grid-template-columns:1fr}}
```

**Responsive contract:** design for **1280px+ primary**, degrade gracefully to **1024px**. Breakpoints in use: `1280` (widget grids), `1100` (k4 → 2col, steppers/funnels stack), `900` (everything single column). No dedicated mobile layout.

---

## 8. Component kit

Build these once and reuse. Class names below are the canonical ones already in the builds.

### 8.1 Card (`WidgetShell`)

Header / body / optional footer. Footer commonly carries a mono traceability badge (e.g. GQM ref).

```html
<div class="card">
  <div class="card-h">
    <div>
      <h3>Widget title</h3>
      <div class="sub">Optional subtitle</div>
    </div>
    <span class="gqm-badge">T1-Q2</span>
  </div>
  <div class="card-b"><!-- chart / table / content --></div>
  <div class="card-f"><span>footer note</span><span class="gqm">T1-Q2</span></div>
</div>
```

```css
.card{background:var(--panel);border:1px solid rgba(0,0,0,.07);box-shadow:var(--sh);border-radius:var(--rad);overflow:hidden}
.card-h{padding:14px 18px;border-bottom:1px solid var(--line);display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.card-h h3{font-size:15px;font-weight:600;margin:0}
.card-h .sub{font-size:11.5px;color:var(--muted);margin-top:3px}
.card-b{padding:18px}
.card-f{padding:10px 18px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;font-size:10.5px;color:var(--muted)}
```

### 8.2 KPI stat

```html
<div class="kpi">
  <div class="kpi-l">Subscribers covered</div>
  <div class="kpi-v">1,42,380<span class="u">users</span></div>
  <span class="chip g">▲ 2.4% d/d</span>
</div>
```

```css
.kpi{background:var(--panel);border:1px solid rgba(0,0,0,.07);box-shadow:var(--sh);border-radius:var(--rad);padding:16px 17px;display:flex;flex-direction:column;min-height:110px}
.kpi-l{font-family:var(--f-mono);font-size:9.5px;letter-spacing:1.3px;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:11px}
.kpi-v{font-weight:600;font-size:26px;letter-spacing:-.8px;line-height:1}
.kpi-v .u{font-size:14px;color:var(--muted);font-weight:500;margin-left:3px}
.kpi-d{font-size:11px;color:var(--muted);margin-top:8px}
.kpi.hero{background:linear-gradient(180deg,#EEF4FF 0%,#FFFFFF 62%)}   /* feature metric */
.kpi.hero .kpi-v{color:var(--pri)}
.kpi.alert{background:linear-gradient(180deg,#FEE2E2 0%,#FFFFFF 62%)}  /* breach metric */
.kpi.alert .kpi-v{color:var(--bad)}
```

Use `.hero` for the one headline metric per row; `.alert` only when the value is genuinely in breach.

### 8.3 Chips & status pills

```css
.chip{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;padding:2px 8px;border-radius:20px;margin-top:9px;width:max-content}
.chip.g{background:var(--okbg);color:var(--ok)}
.chip.r{background:var(--badbg);color:var(--bad)}
.chip.a{background:var(--warnbg);color:var(--warn)}
.chip.b{background:var(--pridim);color:var(--pri)}

.pill{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;padding:2px 9px;border-radius:20px;white-space:nowrap}
.pill.green{background:var(--okbg);color:var(--ok)}
.pill.amber{background:var(--warnbg);color:var(--warn)}
.pill.red{background:var(--badbg);color:var(--bad)}
.pill.neutral{background:var(--card2);color:var(--muted)}
.pill.dot::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
```

### 8.4 Data table

```css
.tbl{width:100%;border-collapse:collapse;font-size:12.5px}
.tbl th{text-align:left;font-family:var(--f-mono);font-size:9.5px;letter-spacing:.8px;text-transform:uppercase;color:var(--muted);font-weight:600;padding:9px 12px;border-bottom:1px solid var(--line);background:var(--card2);white-space:nowrap}
.tbl td{padding:11px 12px;border-bottom:1px solid var(--line)}
.tbl th.num,.tbl td.num{text-align:right;font-variant-numeric:tabular-nums}  /* right-align all numerics */
.tbl tbody tr:hover{background:var(--card2)}
.tbl tbody tr:last-child td{border-bottom:0}
.tbl .nm{font-weight:600}
.tbl .muted{color:var(--muted)}
```

Rules: mono uppercase headers, numerics right-aligned + tabular, status via `.pill`, first column is the entity name (`.nm`). Make sortable where it helps.

### 8.5 Progress / funnel / heatmap / split

```css
/* progress bar */
.prog-t{height:8px;border-radius:5px;background:var(--bg);overflow:hidden}
.prog-f{height:100%;border-radius:5px;background:var(--pri);transition:width .8s ease}

/* heatmap cells: colour by intensity, white text, mono */
.heatmap-cell{border-radius:4px;padding:8px 6px;text-align:center;font-family:var(--f-mono);font-weight:600;color:#fff;min-height:36px;display:flex;align-items:center;justify-content:center}

/* split target-vs-actual bars */
.split-bar i.tgt{background:#93C5FD}   /* target = light blue */
.split-bar i.act{background:var(--pri)}/* actual = primary blue */
```

Funnels use a `[label | bar | value]` grid (`.funnel-row`), stacking to one column at ≤1100px.

### 8.6 AI insight strip

A recurring "assistant summary" banner above the grid.

```css
.ai-strip{display:flex;gap:13px;align-items:flex-start;padding:14px 17px;border-radius:var(--rad);background:linear-gradient(180deg,#EEF4FF,#FFFFFF);border:1px solid var(--line2);box-shadow:var(--sh);margin-bottom:20px}
.ai-orb{width:30px;height:30px;border-radius:9px;background:var(--pri);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:17px;flex-shrink:0}
.ai-strip .tag{font-family:var(--f-mono);font-size:9px;letter-spacing:1px;text-transform:uppercase;color:var(--pri);font-weight:600;display:block;margin-bottom:3px}
```

### 8.7 Buttons & small controls

- Disabled/demo actions: `.btn-sm` (28px, `cursor:not-allowed;opacity:.7`). Primary variant tints with `--pridim` + `--pri` border.
- Toggles (trend 30/60/90): small pill buttons, active = `--pridim` fill + `--pri` border.
- Range sliders: `accent-color:var(--pri)`.

---

## 9. Charts (ECharts)

All charts use the shared **`regulator-dash`** ECharts theme in this repo. **Do not restyle charts inline** beyond data-specific series options.

**Files:** `echarts-theme-regulator-dash.js` (UMD, registers the theme) and `echarts-theme-regulator-dash.export.json` (raw theme object).

```html
<script src="https://cdn.jsdelivr.net/npm/echarts@5.6.0/dist/echarts.min.js"></script>
<script src="./echarts-theme-regulator-dash.js"></script>
<script>
  const chart = echarts.init(document.getElementById('c-top1'), 'regulator-dash');
  chart.setOption({ /* series + data only */ });
  window.addEventListener('resize', () => chart.resize());
</script>
```

Theme guarantees (already baked in — don't override):
- **Palette** (categorical): `#1D4ED8, #2563EB, #3B82F6, #60A5FA, #93C5FD, #BFDBFE …` — a blue monochrome ramp. Series 1 is always the darkest blue.
- **Sequential/visualMap ramp:** `#E8F0FF → #AECBFF → #5C93F2 → #3B82F6 → #1D4ED8`.
- Fonts: Geist for text/legend/tooltip, **Geist Mono** for axis labels (10px).
- Lines: smooth, 2.5px, `emptyCircle` symbols; area fills use `rgba(37,99,235,.08)`.
- Grid lines: value axis `--line` **dashed**; category axis has no split lines.
- Tooltip: white, `--line` border, 8px radius, soft shadow.
- Candlestick / up-down semantics: up `#DC2626`, down `#15814C` (finance convention retained).

Standard heights:

```css
.echart{width:100%;height:260px}
.echart.sm{height:200px}
.echart.tall{height:300px}
```

Conventions:
- SLA / threshold lines: dashed `--bad` `markLine` with a small mono label.
- Legends: bottom, 10–11px, `roundRect` icons.
- Keep charts flat — no 3D, no drop shadows on series, no gradients except the defined area fill.

---

## 10. States: loading, empty, degraded

Every widget must handle all three (this is a build requirement, not a nice-to-have):

1. **Loading** — skeleton placeholder, not a spinner over an empty card.
2. **Empty** — friendly zero-state via `.empty-state` (centered, `--muted`, 13px). Never a blank card.
3. **Degraded** — support a `?degraded=1` query flag that randomly nulls ~20% of widget data to demo graceful failure. Widgets must render coherently with missing data.

```css
.empty-state{padding:32px;text-align:center;color:var(--muted);font-size:13px}
```

---

## 11. Content & copy

- **Fictional org names only.** Never real brands (no Jio/Vi/BSNL etc.) except where a spec explicitly scopes a build to one named channel owner (e.g. the Airtel CO migration build). Suggested fictional sets are in `ConsentOS_Dashboards_Build_Spec.md` §2.
- **Mask MSISDNs** everywhere (`98XXXX1234`) except a telecom viewing its own subscribers. One `maskMsisdn()` util.
- Currency always `₹` with Indian grouping; accrued/billable values are pre-settlement only unless a spec says otherwise.
- Micro-labels are uppercase mono; sentence case for titles and body.
- Keep subtitles to one line (~680px max) — they orient, they don't explain.

---

## 12. Role / visibility discipline (product-critical)

These dashboards encode a strict visibility matrix. Design must never leak data across roles:

- **Partner share-blindness:** partners see only their own absolute volumes — never percentages, peer identities, or enterprise totals.
- **Telecom rate-blindness:** telecoms never see partner↔enterprise rates.
- **Four-telecom partition:** a telecom view is scoped to its own subscribers/network.
- **Complaint ownership:** complaint workflow UI exists only in the Telecom dashboard; others see read-only status at most.

If a widget could expose a forbidden field, it doesn't belong in that role's dashboard. See `ConsentOS_Dashboards_Build_Spec.md` §1 & §8 for the full matrix and the audit rules.

---

## 13. Checklist before you ship a dashboard / widget

- [ ] Uses only `:root` tokens — no literal hex, px radii, or shadows outside tokens.
- [ ] Geist / Geist Mono loaded; mono used for micro-labels, numbers, axis labels.
- [ ] Sits in the `.shell` grid with the standard sidebar + topbar + scrolling main.
- [ ] Cards use `card / card-h / card-b (/ card-f)`; KPIs use the `kpi` pattern.
- [ ] All numbers use `toLocaleString('en-IN')`; numeric table cells right-aligned + tabular.
- [ ] Status colours are semantic; blue is the only accent.
- [ ] Charts init with the `regulator-dash` theme and resize on window resize.
- [ ] Loading, empty, and `?degraded=1` states all render coherently.
- [ ] Layout holds from 1280px down to 1024px; grids collapse via the helper breakpoints.
- [ ] No cross-role data leakage (§12); MSISDNs masked where required.
- [ ] Fictional org names (unless the spec scopes to a named entity).

---

## 14. Reference files in this repo

| File | What it gives you |
|---|---|
| `consentos-stakeholder-dashboards.html` | Cleanest, smallest reference for the full component kit + shell. **Start here.** |
| `EnterpriseDashboard.html` | Larger enterprise example of the same system. |
| `enterprise-migration-dashboard.html` + `migration-*-window.html` | Migration surfaces, phase steppers, richer patterns. |
| `echarts-theme-regulator-dash.js` / `.export.json` | The shared chart theme — always use it. |
| `ConsentOS_Dashboards_Build_Spec.md` | Widget catalog, data model, visibility matrix, definition of done. |
| `CO_Dashboard_Metric_Spec.md` | Channel-owner metric definitions by phase & persona. |
| `docs/superpowers/specs/…-design.md` | Worked example of a design/build spec for one dashboard. |
| `assets/nav/` | Navigation icon set (SVG). |
