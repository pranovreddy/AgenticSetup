# Dashboard Chart Toggle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a header toggle so the migration approvals dashboard shows either the LOB cost chart or the LOB consent chart, never both at once.

**Architecture:** Keep the behavior local to `LobSplitChart` in `src/routes/migration-approvals.tsx`. Add a `cost`/`consents` chart mode state, derive ECharts option values from that state, and use a segmented button group in the card header.

**Tech Stack:** React 19, TypeScript, TanStack Router route file, ECharts, Tailwind utility classes, ESLint.

---

### Task 1: Chart Mode Toggle

**Files:**
- Modify: `src/routes/migration-approvals.tsx`

- [ ] **Step 1: Write the failing test or verify test harness availability**

Check whether this project has an existing test runner. If no test runner exists in `package.json`, document that automated interaction coverage cannot be added without introducing test tooling, then proceed with implementation and lint/build verification.

Run: `npm run lint`

Expected before implementation: existing lint may pass or fail, but there is no chart toggle UI yet.

- [ ] **Step 2: Add chart mode state and mode metadata**

Inside `LobSplitChart`, add:

```tsx
type LobChartMode = "cost" | "consents";

const lobChartModes: { value: LobChartMode; label: string; subtitle: string }[] = [
  { value: "cost", label: "Cost", subtitle: "Status cost breakdown by business line" },
  { value: "consents", label: "Consents", subtitle: "Status consent breakdown by business line" },
];
```

Then initialize `const [chartMode, setChartMode] = useState<LobChartMode>("cost");`.

- [ ] **Step 3: Derive chart formatting from mode**

Inside the chart effect, derive:

```tsx
const isCostMode = chartMode === "cost";
const valueFormatter = (value: number) =>
  isCostMode ? formatCurrency(value) : `${value.toLocaleString("en-IN")} consents`;
```

Use `valueFormatter` in the tooltip and use mode-specific `yAxis.axisLabel.formatter`.

- [ ] **Step 4: Switch series data by mode**

Change series data to:

```tsx
data: lobRows.map((lob) =>
  chartMode === "cost" ? lob.statusCosts[segment.status] : lob.statusTotals[segment.status],
),
```

Add `chartMode` to the effect dependency array.

- [ ] **Step 5: Add segmented toggle in the card header**

Render a compact button group before the legend. Each button calls `setChartMode(mode.value)`, sets `aria-pressed`, and visually highlights the active mode.

- [ ] **Step 6: Verify**

Run: `npm run lint`

Expected: lint completes without new errors.

Run: `npm run build`

Expected: production build completes.
