# Donut Chart Design Language — `donutChart()`

**Date:** 2026-07-14  
**File:** `regulator-portal-migration-dashboard 2.html`  
**Status:** Approved for planning

## Goal

Make every ECharts pie rendered via shared `donutChart()` match the Subscribers **DND vs Non-DND Split** visual language: chart left, HTML legend right with absolute + %, row dividers, and blue monochrome slices with the total in the center.

## Decisions (locked)

| Topic | Decision |
|-------|----------|
| Scope | Option A — only `donutChart()` call sites |
| Center | Always the total (`center` argument) |
| Colors | Always remap to blue monochrome; ignore caller `itemStyle.color` |
| Approach | Upgrade `donutChart()` in place (Approach 1) |

## Out of scope

- Notification / delivery donuts (`notifyStatusChart`, engage-outcome stats)
- `subscriberDonutChart()` (already matches)
- CSS-only `mig-donut-card` migration donuts
- Non-pie charts (bars, funnels, maps)

## Architecture

### Shared color ramp

```
DONUT_BLUE = ['#1D4ED8', '#2563EB', '#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE']
```

Assign by slice index (`i % 6`). Overwrite any inbound `itemStyle.color`.

### Layout contract

Each `donutChart(id, …)` target must end up in:

```
.notify-delivery-combo.notify-delivery-side   (or equivalent donut combo)
  .notify-delivery-chart
    #id.echart
  .notify-delivery-key
    [data-donut-stats="id"]   ← HTML legend
```

**Auto-wrap:** If `#id` is not already inside a left/right combo with a stats slot, `donutChart` wraps the existing chart node in that structure (insert sibling key column). Prefer reusing existing combo/key if present.

### Chart (ECharts)

- `legend: { show: false }`
- Series center `['50%','50%']`, radius approximately `['50%','90%']` (match subscriber donut proportions when the chart column is constrained)
- Center graphic: single text = `String(center)` when provided
- Borders / emphasis unchanged from current donut styling (white segment gaps, blue glow)

### Legend (HTML)

Render into `[data-donut-stats="id"]` (or existing compatible stats host):

- Row: swatch + name | **formatted absolute** + `%`
- `%` = `round(value / sum * 100)`
- Absolute formatting: `opts.valueFmt` if provided, else infer from values (`fmtShort` / existing formatter used by call sites where obvious); default `inComma` for raw counts
- CSS: reuse `mig-donut-list` / `mig-donut-row` with `border-bottom` dividers between rows (last row no border) — same treatment as notification / subscriber side legends

### API compatibility

```
donutChart(id, data, center, page, opts?)
```

- Preserve signature so call sites do not need argument changes
- `opts.legendValues` and `opts.compactLegend` become no-ops (legend always shows absolute + %)
- `opts.valueFmt` continues to format legend absolutes when set

## Call sites (must pick up new look via helper only)

Representative list — any `donutChart(` in this file:

- Dashboard: `ec-dash-status`
- Consent: `ec-c-revreason`, `ec-c-rev-method`, migration engage/fail donuts, writing failure donuts
- Complaints: invalid reasons, source, resolution, priority, enforcement, UTM/RTM split, consent source/outcome
- Enterprise overview / entity detail: consent mix donuts (`ec-ed-consent`, `ec-ep-consent`)

No per-call color arrays need to remain for correctness; leaving them is fine (they will be overwritten).

## Error / empty handling

- Missing chart element: no-op (current behavior)
- Empty data: render empty legend; do not throw
- Sum `0`: treat as `1` for % math to avoid NaN; show `0%` rows or skip — prefer show `0%` with zero absolutes

## Testing / verification

1. Hard-refresh local preview (`localhost:8765`)
2. Spot-check Complaints 360 Traffic donuts (source, resolution, priority, enforcement)
3. Spot-check Consent revocation reason/method
4. Spot-check Migration writing telco failure expand donut
5. Confirm legends show absolute + % with dividers; center shows total; all blues
6. Confirm Subscribers DND card still identical (untouched helper)

## Non-goals

- Redesigning card headers/icons
- Changing KPI or bar chart palettes
- Unlocking out-of-scope donut families in this pass
