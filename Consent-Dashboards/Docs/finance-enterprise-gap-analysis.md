# Enterprise Finance — Gap Analysis vs Channel Owner Figma

**Reference design:** [Consent-OS · Finance – Direct Finance](https://www.figma.com/design/v6VQUvYZbG3jKvJRILt7OL/Consent-OS?node-id=875-141) (`875:141`)  
**Enterprise implementation:** `EnterpriseDashboard.html` → `#page-finance`  
**Compared:** 15 Jul 2026 · **Decisions locked:** 15 Jul 2026  

---

## 0. Locked product decisions

| # | Question | Decision |
|---|---|---|
| 1 | Hero primary metric | **Payable this month** — platform cannot know if an invoice was paid, so **Paid / Outstanding are out of scope** |
| 2 | Secondary breakdown charts | **All three:** By Brand · By LoB · By GTM |
| 3 | Registration phase tile | **Omit for now** |
| 4 | Home Billing tab | **Keep as-is** (phase KPIs + Spend Across Phases); do not fold into Finance redesign |
| 5 | FY projection | **Include** alongside YTD |
| 6 | Opted-out billable ₹ | **Still billed** (charged on billed inventory and acquisition splits) |
| 7 | “Month” bucket | **Calendar month** (not rolling 30d); MTD kept separate |
| 8 | Metric hierarchy | Primary = **Payable this month**; secondary = **upcoming costs** (refresh due 7/30/90d) |

**Implication:** Remove Collections / aging / outstanding hero from the target Finance IA. Finance is a **payable / spend analytics** workspace, not a cash-collections tracker.

---

## 1. Context (important)

The Figma screen is built for a **Channel Owner (CO) / Finance Admin** portal (Wisely Consent · Bharti Airtel).  
Enterprise Finance is built for a **Principal Entity (PE)** (HDFC Bank Group).

| | Channel Owner Figma | Enterprise target (decided) |
|---|---|---|
| Money story | **Net earnings** (inflows − outflows) | **Payable this month** (what PE owes for the period) |
| Hero framing | Revenue P&amp;L band | Payable · MoM/YoY · YTD · FY projection · phase/GTM breakdown |
| Dimension of drill | Enterprises, industries, line items | Brand · LoB · GTM · phases |
| Settlement status | N/A in this frame | **Not tracked** (no paid/outstanding) |

Gaps below are framed as **capabilities Enterprise still lacks**, with Enterprise-shaped adaptations (not a blind copy of CO labels).

---

## 2. What already maps (partial coverage)

| CO Figma pattern | Enterprise today | Notes vs target |
|---|---|---|
| Page title + Export CTA | Present | Rename CTA toward “Export Report”; strengthen settlement subcopy |
| Phase line-item tiles | Phase KPIs + phase lens | Keep Mig / Acq / Refresh / Scrubbing; **omit Registration**; add volume × rate |
| Month-wise spend chart | Spend Across Phases (+ hidden 12-mo trend) | Promote month chart; add line-item filter + CSV |
| Partner / channel attribution | GTM partner lens + GTM spend tab | Keep GTM; **add Brand + LoB** chart views |
| Collections / Outstanding | Collections lens + aging + invoices | **Deprecate on Finance page** per decision #1 |

---

## 3. Priority gaps (updated)

### P0 — Structure & money model

#### Gap A — Hero should be “Payable this month” (not Billed / Paid / Outstanding)
**Figma:** Net earnings · MoM/YoY · YTD · FY projection · three-flow breakdown.  
**Enterprise today:** Three cards — Billed / Paid / Outstanding.  
**Target:** One hero band:
- Primary: **Payable this month** (₹) · MoM + YoY deltas  
- Right: **YTD payable** · **Projection for FY27** (or current FY)  
- Bottom row: share breakdown e.g. **By phase totals** and/or **GTM-attributed share** (not paid/outstanding)

#### Gap B — Mode / dimension tabs
**Figma:** Direct / GTM / Cross-TAP money-flow tabs.  
**Enterprise today:** Partner / Phase / Collections.  
**Target:** Tabs that switch breakdown focus — e.g. **By phase · By Brand · By LoB · By GTM** — each showing the period payable amount. Drop Collections.

#### Gap C — Filter bar incomplete
**Figma:** Period · Industry · Enterprise · Line item + “Last refreshed”.  
**Enterprise today:** Period only (stub).  
**Target:** **Period · Brand · LoB · Phase/line item · GTM partner** + page-level **Last refreshed**.

---

### P1 — Analytics blocks

#### Gap D — Month chart + three breakdown charts
**Figma:** Month bars (line-item filter + CSV) \| By industry.  
**Enterprise today:** Stacked spend only; 12-mo trend hidden.  
**Target:**
1. Visible **Month-wise comparison** with phase/line-item filter + CSV  
2. Breakdown area supporting **By Brand · By LoB · By GTM** (tabs or segmented control — all three required)

#### Gap E — Phase tiles lack operational economics
**Figma:** ₹ + volume × unit rate per phase.  
**Enterprise today:** ₹ + % of total.  
**Target:** Four tiles only — **Migration · Acquisition · Refresh · Scrubbing** — each with volume × rate subcopy. No Registration.

#### Gap F — Dimensional breakdown table
**Figma:** Paginated enterprise table.  
**Enterprise today:** Invoice list (collections-oriented).  
**Target:** Table driven by active dimension tab:
- **Brand** rows (optional expand / “Show LoB-level rows”)  
- **LoB** rows (Brand · LoB)  
- **GTM** rows  
Columns: entity · Migration · Acquisition · Refresh · Scrubbing · Total · Search · CSV · pagination  

---

### P2 — Export & chrome

#### Gap G — Export surface
Export Report menu: summary CSV · phase spend · Brand/LoB · GTM attribution.

#### Gap H — Page narrative
Subcopy for payable period, filter context, and export purpose — **no** “unpaid invoices / outstanding” language.

#### Gap I — Drill destinations
Brand → LoB; GTM bar/row → partner detail stub; phase tile → filters chart to that line item.

---

## 4. Gap matrix (quick view)

| Capability | CO Figma | Enterprise today | Priority | Enterprise target |
|---|---|---|---|---|
| Primary hero metric | Net earnings | Billed / Paid / Outstanding | P0 | **Payable this month** |
| MoM + YoY | Yes | MoM only | P1 | Both |
| YTD + FY projection | Yes | No | P0 | **Both** (decided) |
| Paid / Outstanding | N/A | Yes | — | **Remove** (cannot know) |
| Collections / aging | N/A | Yes | — | **Remove** from Finance |
| Dimension tabs w/ ₹ | Money flows | Partner/Phase/Collections | P0 | Phase · Brand · LoB · GTM |
| Multi-filter bar | Yes | Period only | P0 | Brand · LoB · Phase · GTM |
| Last refreshed | Yes | Per-card | P2 | Page-level |
| Phase tiles + rates | 5 incl. Registration | 4 without rates | P1 | 4 phases + volume × rate |
| Month chart + CSV | Yes | Partial / hidden | P1 | Visible + filter + CSV |
| Breakdown charts | Industry | None | P1 | **Brand + LoB + GTM** |
| Dimensional table | Enterprises | Invoices | P1 | Brand / LoB / GTM table |
| Home Billing | N/A | Phase KPIs + spend | — | **Unchanged** |

---

## 5. Target IA for Enterprise Finance

```
#page-finance
├── Header (Finance · payable-period subcopy · Export Report)
├── Hero band
│     Payable this month (+ MoM / YoY)
│     YTD payable · FY projection
│     Optional bottom: phase or GTM share strip
├── Dimension tabs (By phase | By Brand | By LoB | By GTM) with ₹
├── Filter bar (Period · Brand · LoB · Phase · GTM · Last refreshed)
├── Phase economics tiles ×4 (Migration · Acquisition · Refresh · Scrubbing)
├── Row: Month-wise comparison | Breakdown chart (Brand / LoB / GTM per tab)
└── Dimensional table (matches active tab) + search + Show LoB rows + CSV + pagination

Home #panel-billing — KEEP AS TODAY (no Collections rewrite there either unless product asks)
```

**Remove from `#page-finance`:** Paid card · Outstanding card · Collections lens · aging bar · invoice action table · “Overdue / Disputed” foot links (unless relocated to a future Settlements module when payment status exists).

---

## 6. Recommended implementation order

1. **Replace hero** with Payable this month + MoM/YoY + YTD + FY projection; strip Paid/Outstanding/Collections UI.  
2. **Filter bar** + last refreshed.  
3. **Phase tiles ×4** with volume × rate (no Registration).  
4. **Month-wise chart** (visible) + breakdown chart with **Brand / LoB / GTM** toggle.  
5. **Dimensional table** syncing to Brand / LoB / GTM tab.  
6. **Export Report** menu (CSV stubs).  
7. Leave **Home → Billing** untouched.

---

## 7. Explicitly out of scope to copy from CO

- Direct enterprise revenue / 142 enterprises billed  
- Cross-TAP net / TAP payouts  
- Industry as the only secondary chart (Enterprise uses Brand · LoB · GTM)  
- Channel Owner admin nav chrome  
- Any UI that implies **invoice paid / outstanding balance** until the platform can source payment status

---

## 8. Product questions — closed

1. ~~Hero lead metric?~~ → **Payable this month** (no paid/outstanding).  
2. ~~Secondary chart?~~ → **By Brand, By LoB, and By GTM**.  
3. ~~Registration?~~ → **Omit**.  
4. ~~Home Billing?~~ → **Keep as-is**.  
5. ~~FY projection?~~ → **Include**.

---

*Source of truth for CO layout: Figma frame `Finance - Direct Finance` (875:141). Source of truth for PE implementation: `#page-finance` in `EnterpriseDashboard.html`.*
