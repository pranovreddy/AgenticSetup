# Regulator Dashboard Metrics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Align Complaints, Assets, Scrubbing, and Telco dashboards with the approved regulator metrics design in the existing self-contained HTML prototype.

**Architecture:** Add a canonical in-file mock data model and shared filter state, then render each dashboard from filtered aggregations. Preserve the existing visual tokens and ECharts infrastructure while replacing widgets whose semantics conflict with the source specification.

**Tech Stack:** Static HTML, CSS, vanilla JavaScript, ECharts.

---

### Task 1: Shared regulator controls and metric model

**Files:**
- Modify: `regulator-portal-migration-dashboard 2.html`
- Temporary test: structural assertions executed from `/tmp`

- [ ] Add a test that asserts shared filter controls, canonical regulator data, feasibility badges, filter state, aggregation helpers, and no-data handling are absent.
- [ ] Run the test and confirm it fails for the missing regulator model.
- [ ] Add shared CSS, canonical mock records, filter state, aggregation helpers, filter rendering, and refresh dispatch.
- [ ] Run the test and confirm it passes.
- [ ] Exercise two filter combinations and verify deterministic metric output.

### Task 2: Complaints 360

**Files:**
- Modify: `regulator-portal-migration-dashboard 2.html`
- Temporary test: structural and browser-free behavior assertions executed from `/tmp`

- [ ] Add failing assertions for the UTM/RTM, TAP/OAP, and Traffic/Consent controls; five canonical KPIs; PMR funnels; transfer matrix; complaint quality/taxonomy widgets; consent-family widgets; map; offender table; and cross-links.
- [ ] Run the assertions and confirm failure against the old Complaints page.
- [ ] Replace Complaints markup and initialization with filtered KPI, chart, table, map, insight, feasibility, and cross-link rendering.
- [ ] Run the assertions and confirm they pass.
- [ ] Verify UTM is the default and each complaint toggle changes the scoped values.

### Task 3: Assets 360

**Files:**
- Modify: `regulator-portal-migration-dashboard 2.html`
- Temporary test: structural assertions executed from `/tmp`

- [ ] Add failing assertions for the five canonical KPIs, orphan alert, type×status, approval mix, dual coverage, industry, funnel/TAT, quota, risk, map, and leaderboard widgets.
- [ ] Run the assertions and confirm failure against the old Assets page.
- [ ] Replace Assets markup and initialization with the spec-aligned filtered views.
- [ ] Run the assertions and confirm they pass.
- [ ] Verify orphan-risk map and leaderboard use orphan counts rather than asset-volume proxies.

### Task 4: Scrubbing 360

**Files:**
- Modify: `regulator-portal-migration-dashboard 2.html`
- Temporary test: structural assertions executed from `/tmp`

- [ ] Add failing assertions for the five canonical KPIs, block reasons, header mismatch, volume/rate trend, TAP/channel comparisons, latency, suppression, map, leaderboard, and complaint/revocation links.
- [ ] Run the assertions and confirm failure against the old Scrubbing page.
- [ ] Replace Scrubbing markup and initialization with the spec-aligned filtered views.
- [ ] Run the assertions and confirm they pass.
- [ ] Verify block-reason cross-links retain active filter context.

### Task 5: Replace Channel Owners with Telco 360

**Files:**
- Modify: `regulator-portal-migration-dashboard 2.html`
- Temporary test: structural assertions executed from `/tmp`

- [ ] Add failing assertions for Telco naming, All Telcos default, TAP selection, five canonical KPIs, ecosystem-median benchmarks, PMR A–M scorecard/completeness, TAP→OAP flow, SLA, migration, self-service, delivery failures, consistency, map, and scorecard.
- [ ] Run the assertions and confirm failure against the Channel Owners lifecycle implementation.
- [ ] Replace Channel Owners navigation/page/renderers with Telco 360 and filtered PMR views.
- [ ] Run the assertions and confirm they pass.
- [ ] Verify all-telco and individual-TAP scopes produce coherent benchmark changes.

### Task 6: Integration, responsive behavior, and verification

**Files:**
- Modify: `regulator-portal-migration-dashboard 2.html`
- Temporary tests: syntax and integration assertions executed from `/tmp`

- [ ] Add failing integration assertions for filter propagation, chart refresh, no-data states, cross-dashboard context, active-filter export, and removal of obsolete Channel Owners lifecycle behavior.
- [ ] Run the assertions and confirm any remaining integration gaps.
- [ ] Complete integration wiring and responsive CSS without changing unrelated dashboards.
- [ ] Run JavaScript syntax checks and all structural/behavior assertions.
- [ ] Open the HTML in a browser-compatible local server and inspect all four dashboards at desktop and narrow widths.
- [ ] Confirm the browser console has no errors and all ECharts instances resize correctly.
- [ ] Confirm `git diff -- regulator-portal-migration-dashboard 2.html` contains the only production change.
