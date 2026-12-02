# Donut Chart Design Language Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade shared `donutChart()` so every ECharts pie it renders matches the DND reference — chart left, HTML legend right with absolute + %, row dividers, blue monochrome, total in center.

**Architecture:** Keep the existing `donutChart(id, data, center, page, opts)` signature. Inside the helper: (1) force a blue color ramp, (2) auto-wrap bare chart nodes into a left/right combo + `[data-donut-stats]` host when missing, (3) render chart with ECharts legend off and total center graphic, (4) fill HTML legend rows. Call sites need no argument changes.

**Tech Stack:** Single-file HTML dashboard (`regulator-portal-migration-dashboard 2.html`), ECharts, existing `mig-donut-*` / `notify-delivery-*` CSS.

**Spec:** `docs/superpowers/specs/2026-07-14-donut-chart-design-language.md`

---

## File map

| File | Responsibility |
|------|----------------|
| `regulator-portal-migration-dashboard 2.html` | CSS tweak for combo charts; rewrite `donutChart` + small helpers (`ensureDonutCombo`, `paintDonutStats`, `DONUT_BLUE`) |
| `docs/superpowers/specs/2026-07-14-donut-chart-design-language.md` | Source of truth (already committed) — do not change unless behavior drifts |

No new files for runtime code. This HTML app has no unit-test runner; verification is DOM/console + visual spot-check.

---

### Task 1: Add shared blue ramp + ensure combo wrapper

**Files:**
- Modify: `regulator-portal-migration-dashboard 2.html` (near `donutChart`, ~lines 3716–3750)
- Modify: same file CSS near `.notify-delivery-combo` / `.mig-donut-list` (~lines 386–392 and 1471)

- [ ] **Step 1: Add CSS so auto-wrapped `donutChart` combos inherit divider legend styling**

In the stylesheet (near other `notify-delivery` rules), add:

```css
.donut-chart-combo.notify-delivery-side{
  display:grid;
  grid-template-columns:minmax(0,1fr) minmax(148px,220px);
  gap:16px 18px;
  align-items:center;
  width:100%;
  padding-top:2px;
}
.donut-chart-combo .notify-delivery-chart{
  min-width:0;
  display:flex;
  align-items:center;
  justify-content:center;
}
.donut-chart-combo .notify-delivery-chart .echart,
.donut-chart-combo .notify-delivery-chart .echart.sm{
  width:100%;
  max-width:220px;
  height:200px;
  margin:0 auto;
}
.donut-chart-combo .mig-donut-list{gap:0}
.donut-chart-combo .mig-donut-row{
  display:grid;
  grid-template-columns:1fr auto;
  align-items:center;
  gap:8px 12px;
  padding:8px 0;
  border-bottom:1px solid var(--line);
}
.donut-chart-combo .mig-donut-row:last-child{border-bottom:0;padding-bottom:0}
.donut-chart-combo .mig-donut-val{
  flex-direction:row;
  align-items:baseline;
  gap:6px;
  line-height:1.2;
}
@media (max-width:1180px){
  .donut-chart-combo.notify-delivery-side{grid-template-columns:1fr}
}
```

- [ ] **Step 2: Add constants and `ensureDonutCombo(id)` helper immediately above `donutChart`**

Replace / insert just before `function donutChart` (keep `PIE_TIP` etc.):

```javascript
const DONUT_BLUE=['#1D4ED8','#2563EB','#3B82F6','#60A5FA','#93C5FD','#BFDBFE'];
function ensureDonutCombo(id){
  const chartEl=document.getElementById(id);
  if(!chartEl) return null;
  let statsEl=document.querySelector(`[data-donut-stats="${id}"]`);
  if(statsEl) return {chartEl, statsEl};
  // Already inside a combo with a notify/subscriber stats host — adopt it
  const combo=chartEl.closest('.notify-delivery-combo, .donut-chart-combo, .subscriber-donut-combo');
  if(combo){
    statsEl=combo.querySelector(`[data-donut-stats="${id}"], [data-notify-stats="${id}"], [data-subscriber-donut-stats="${id}"]`);
    if(statsEl){
      if(!statsEl.hasAttribute('data-donut-stats')) statsEl.setAttribute('data-donut-stats', id);
      return {chartEl, statsEl};
    }
  }
  const parent=chartEl.parentNode;
  if(!parent) return {chartEl, statsEl:null};
  const wrap=document.createElement('div');
  wrap.className='notify-delivery-combo notify-delivery-side donut-chart-combo';
  const chartCol=document.createElement('div');
  chartCol.className='notify-delivery-chart';
  const keyCol=document.createElement('div');
  keyCol.className='notify-delivery-key';
  statsEl=document.createElement('div');
  statsEl.className='notify-stats mig-donut-list';
  statsEl.setAttribute('data-donut-stats', id);
  parent.insertBefore(wrap, chartEl);
  chartCol.appendChild(chartEl);
  keyCol.appendChild(statsEl);
  wrap.appendChild(chartCol);
  wrap.appendChild(keyCol);
  if(parent.classList.contains('card-b') && !parent.classList.contains('notify-delivery-body')){
    parent.classList.add('notify-delivery-body');
  }
  return {chartEl, statsEl};
}
function paintDonutStats(statsEl, data, sum, valueFmt){
  if(!statsEl) return;
  const denom=sum>0?sum:1;
  statsEl.classList.add('mig-donut-list');
  if(!data.length){ statsEl.innerHTML=''; return; }
  statsEl.innerHTML=data.map(d=>{
    const color=(d.itemStyle&&d.itemStyle.color)||DONUT_BLUE[0];
    const pct=Math.round((d.value||0)/denom*100);
    return `<div class="mig-donut-row"><div class="mig-donut-name"><i class="mig-donut-dot" style="--c:${color}"></i><span>${d.name}</span></div><div class="mig-donut-val"><b>${valueFmt(d.value)}</b><span>${pct}%</span></div></div>`;
  }).join('');
}
```

- [ ] **Step 3: Commit wrappers**

```bash
git add "regulator-portal-migration-dashboard 2.html"
git commit -m "Add donutChart combo wrapper helpers and blue ramp constants."
```

---

### Task 2: Rewrite `donutChart()` to use HTML legend + forced blues

**Files:**
- Modify: `regulator-portal-migration-dashboard 2.html` — `function donutChart` (~3728–3750)

- [ ] **Step 1: Replace the body of `donutChart` with the following implementation**

```javascript
function donutChart(id, data, center, page, opts){
  opts=opts||{};
  const el=document.getElementById(id);
  if(!el) return null;
  const raw=Array.isArray(data)?data:[];
  const painted=raw.map((d,i)=>({
    name:d.name,
    value:d.value||0,
    itemStyle:{color:DONUT_BLUE[i%DONUT_BLUE.length]}
  }));
  const sum=painted.reduce((s,d)=>s+(d.value||0),0);
  const valueFmt=opts.valueFmt||(v=>inComma(v));
  const {statsEl}=ensureDonutCombo(id);
  const opt={
    tooltip:Object.assign({}, PIE_TIP, {valueFormatter:valueFmt}),
    legend:{show:false},
    series:[{type:'pie', radius:['50%','90%'], center:['50%','50%'], avoidLabelOverlap:true,
      itemStyle:{borderColor:'#FFFFFF', borderWidth:3, borderRadius:4}, label:{show:false}, labelLine:{show:false},
      emphasis:{scale:true, scaleSize:6, itemStyle:{shadowBlur:14, shadowColor:'rgba(37,99,235,.22)'}},
      data:painted}]
  };
  if(center!=null && center!==''){
    opt.graphic=[{type:'text', left:'center', top:'middle', style:{
      text:String(center), textAlign:'center', textVerticalAlign:'middle',
      fill:'#0B1A33', fontSize:15, fontWeight:800, fontFamily:'Geist', lineHeight:18
    }}];
  }
  const chart=mk(id, opt, page);
  paintDonutStats(statsEl, painted, sum, valueFmt);
  return chart;
}
```

Notes for the implementer:
- Do **not** remove `PIE_LEGEND_SIDE` / `PIE_DONUT_*` if other functions still reference them (e.g. `entSideDonut` paths, ad-hoc pies around ~5066). Only `donutChart` changes layout.
- `opts.legendValues` and `opts.compactLegend` intentionally unused (no-ops).

- [ ] **Step 2: Console smoke check after hard-refresh**

Open `http://localhost:8765/regulator-portal-migration-dashboard%202.html?page=complaints360` (or navigate Complaints 360), hard-refresh, then in DevTools:

```javascript
(() => {
  const id='ec-cmp-source';
  const combo=document.getElementById(id)?.closest('.donut-chart-combo, .notify-delivery-combo');
  const stats=document.querySelector(`[data-donut-stats="${id}"]`);
  const rows=stats?.querySelectorAll('.mig-donut-row')||[];
  console.assert(!!combo, 'combo missing');
  console.assert(!!stats, 'stats missing');
  console.assert(rows.length>=2, 'expected legend rows');
  console.assert([...rows].every(r=>r.querySelector('.mig-donut-val b') && r.querySelector('.mig-donut-val span')), 'abs+% required');
  console.log('donut smoke OK', {rows:rows.length});
})();
```

Expected: `donut smoke OK` with no assertion failures; chart left, legend right; slices blue.

- [ ] **Step 3: Commit**

```bash
git add "regulator-portal-migration-dashboard 2.html"
git commit -m "Rewrite donutChart for side HTML legend and blue monochrome."
```

---

### Task 3: Visual verification across key call sites

**Files:** none (verification only)

- [ ] **Step 1: Complaints 360 Traffic**

Navigate `?page=complaints360`. Confirm these IDs render with the new language: `ec-cmp-source`, `ec-cmp-resolution`, `ec-cmp-priority`, `ec-cmp-enforcement`, `ec-cmp-invalid`, `ec-cmp-split`. Centers show totals; legends show absolute + `%` with dividers; no non-blue slice colors.

- [ ] **Step 2: Consent revocation**

Navigate Consent 360 → Revocation (or page region with `ec-c-revreason` / `ec-c-rev-method`). Confirm both donuts match.

- [ ] **Step 3: Migration writing failure expand**

Set migration phase to Writing, expand a telco row that mounts a failure donut (`donutChart(failId, …)`). Confirm auto-wrap works inside the expanded panel (not broken layout).

- [ ] **Step 4: Regression — Subscribers DND**

Navigate Subscribers / Users 360 → **DND vs Non-DND Split** (`ec-u-dnd-donut`). Confirm unchanged (still `subscriberDonutChart`), not double-wrapped.

- [ ] **Step 5: Commit only if Task 2 needed follow-up fixes; otherwise mark verification done**

If fixes were required:

```bash
git add "regulator-portal-migration-dashboard 2.html"
git commit -m "Fix donutChart combo layout edge cases after visual QA."
```

---

### Task 4: Optional cleanup of dead legend opts at call sites

**Files:**
- Modify: `regulator-portal-migration-dashboard 2.html` complaints calls ~6240–6241

- [ ] **Step 1: Remove no-op opts for clarity (optional, YAGNI — skip if timeboxed)**

Change:

```javascript
donutChart('ec-cmp-priority',priorityData,fmtShort(priorityTotal),'complaints360',{legendValues:true});
donutChart('ec-cmp-enforcement',complaintEnforcementSlices(metrics),fmtShort(metrics.enforcement),'complaints360',{legendValues:true,compactLegend:true});
```

To:

```javascript
donutChart('ec-cmp-priority',priorityData,fmtShort(priorityTotal),'complaints360');
donutChart('ec-cmp-enforcement',complaintEnforcementSlices(metrics),fmtShort(metrics.enforcement),'complaints360');
```

Do **not** strip color arrays from maps — harmless and out of scope for markup hygiene.

- [ ] **Step 2: Commit if Step 1 done**

```bash
git add "regulator-portal-migration-dashboard 2.html"
git commit -m "Drop obsolete legendValues opts from Complaints donut calls."
```

---

## Spec coverage checklist

| Spec requirement | Task |
|------------------|------|
| Scope = `donutChart` only | Task 2 (helper rewrite); Task 3 regression |
| Center = total | Task 2 graphic |
| Force `DONUT_BLUE` | Task 1 constant + Task 2 remap |
| Chart left / HTML legend right | Task 1 `ensureDonutCombo` + CSS |
| Absolute + % + dividers | Task 1 `paintDonutStats` + CSS borders |
| Auto-wrap bare charts | Task 1 `ensureDonutCombo` |
| API signature preserved | Task 2 |
| Empty / zero-sum safe | Task 2 sum/`paintDonutStats` |
| Out-of-scope helpers untouched | Task 3 Step 4 |

## Self-review notes

- No TBD / placeholder steps.
- No separate test framework — console assert + visual QA substitutes for TDD in this single-file prototype.
- `PIE_DONUT_CENTER` left unused by new `donutChart`; other pies may still use it — leave constants.
