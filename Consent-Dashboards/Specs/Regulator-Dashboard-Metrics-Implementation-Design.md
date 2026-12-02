# Regulator Dashboard Metrics — Implementation Design

**Date:** 2026-07-10  
**Target:** `regulator-portal-migration-dashboard 2.html`  
**Source:** `Specs/Regulator-Dashboards-Telco-Complaints-Assets-Scrubbing-Spec 1.md`

## Goal

Bring Complaints 360, Assets 360, Scrubbing 360, and Telco 360 into alignment with the regulator dashboard specification while preserving the existing visual system and single-file prototype architecture.

## Confirmed decisions

- Replace the current Channel Owners dashboard with Telco 360.
- Implement the complete spec: KPI strips, controls, drill-downs, maps, leaderboards, and cross-dashboard links.
- Keep all production implementation in the target HTML file.
- Use one canonical mock-data model shared across all four dashboards.
- Make Telco, Industry, Geography/Circle, and Time filters functional.
- Show realistic mock values for partial and future metrics, with visible feasibility/source labels.
- Use the provisional taxonomies listed in the source spec and visibly mark them as unconfirmed.

## Architecture and data flow

The HTML will contain one canonical mock dataset organized by time period, TAP, industry, circle, complaints, registered assets, scrubbing events, consent state, and PMR A–M fields. A shared filter state will drive all dashboard aggregations.

Each page will have a page-specific renderer that derives KPI values, chart series, maps, tables, insight text, and benchmark comparisons from the same filtered dataset. Shared metrics will use shared aggregation functions so the same metric remains identical across dashboards at an equivalent scope.

Filter and toggle changes will update the current page without reloading. Cross-dashboard links will carry compatible active filter context to the destination page.

## Dashboard composition

### Complaints 360

- Controls: RTM/UTM, defaulting to UTM; TAP/OAP role; Traffic/Consent family.
- KPIs: UCC complaints received, consent-violation UCC, complaints on consent, valid-complaint resolution rate, and enforcement actions.
- Traffic drill-downs: PMR intake and resolution funnels, TAP→OAP matrix, UTM/RTM split, channel mode, severity, complaint type, quality of closure, invalid reasons, unregistered-sender detection, concentration, attribution completeness, stage timing, repeat offenders, and post-onboarding reduction.
- Consent drill-downs: subtype, source, outcome, and entity ranking.
- Cross-family views: enforcement ladder, resolution time, and future CSAT/trust-score treatment.
- Footer: complaint state/circle map and a single offender leaderboard.

### Assets 360

- KPIs: templates mapped, registered enterprises, headers/sender IDs, content templates, and orphaned assets.
- Drill-downs: header type×status, template approval mix, dual mapping coverage, enterprises by industry, approval funnel and TAT, registration trend, upload-quota use, and complaint-weighted header risk.
- Footer: orphan-risk map and entity leaderboard ranked by orphan count/risk.

### Scrubbing 360

- KPIs: messages scrubbed, block rate, consent-match rate, scrubbing coverage, and block-rate anomalies.
- Drill-downs: block reasons, header-category mismatch, volume/block trend, block rate by TAP and channel, latency p50/p90, and post-revocation suppression.
- Footer: blocked-send map and blocked-entity leaderboard.

### Telco 360

- Replace Channel Owners navigation, page markup, and lifecycle-tab model.
- Default to All Telcos, with individual TAP selection and ecosystem-median comparisons.
- KPIs: consent base, notification delivery rate, revocation rate, complaint handling, and sender enforcement.
- Drill-downs: PMR A–M scorecard, PMR completeness, TAP→OAP flow, closure SLA, migration throughput, subscriber self-service, delivery failures, and cross-TAP consistency.
- Footer: TAP-scoped state/circle map and all-telco scorecard.

## Interaction and states

- Every global filter updates all visible values and visualizations on the active page.
- Complaints-specific toggles update both KPI and drill-down scope.
- Telco selection changes the entire page scope; individual views show ecosystem-median benchmarks.
- Empty filter combinations show a clear no-data state rather than misleading zero values.
- Partial and future metrics display feasibility badges and source/tooltips.
- Provisional categories are marked as awaiting regulatory/product confirmation.
- Relevant charts and leaderboard rows link to related dashboards or entity detail while retaining filter context.
- Exports use the currently filtered mock view where practical.

## Verification

- Validate HTML and JavaScript syntax.
- Exercise navigation across all four dashboards.
- Test every filter, complaint toggle, Telco selector, cross-link, and no-data state.
- Confirm KPI, chart, map, leaderboard, and insight consistency after filter changes.
- Check ECharts initialization/resizing and browser console errors.
- Visually inspect desktop and narrow layouts.
- Stage only the target HTML for implementation; unrelated working-tree changes remain excluded.

## Scope boundaries

- No backend, API, build system, or external data integration.
- No unrelated refactoring of the single-file prototype.
- No production implementation outside `regulator-portal-migration-dashboard 2.html`.
