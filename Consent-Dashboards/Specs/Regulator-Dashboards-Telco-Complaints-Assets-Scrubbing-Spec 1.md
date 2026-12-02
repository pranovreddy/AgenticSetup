# Regulator Portal — Dashboard Specification

**Purpose:** Design handover for four new regulator (TRAI) dashboards on the Consent OS platform: **Assets 360, Complaints 360, Telco 360, and Scrubbing 360**.

**Scope of this document:** metrics, their calculation logic, data feasibility, and a suggested chart per drill-down. Visual design (styling, exact chart components, layout polish) is owned by the design team and their design system — chart suggestions here are directional, not prescriptive.

---

## 1. Shared framework

All four dashboards follow the same page pattern (consistent with the existing Subscribers 360 / Migration dashboards):

1. **Page header** — title + one-line description + export action.
2. **KPI strip** — **4–5 KPI cards**. The first card is the *hero* metric; risk metrics use an *alert* treatment. Every card carries a trend indicator (sparkline / change chip).
3. **Insight strip** *(optional)* — a single "Wise Albert" style callout highlighting the most important anomaly.
4. **Drill-downs** — a set of chart/table widgets below the strip.
5. **Footer widgets** — a **state/circle map** + a **top-10 leaderboard**, present on every dashboard (ranking metric differs per page).

### Global filters (shared across all four)
`Telco / TAP` · `Industry Category` · `Geography / Circle` · `Time period`.
In **Telco 360** the TAP selector is promoted to a **page-level switcher** (it is the subject of the page); "All Telcos" = overall/ecosystem view.

### Design principle: one metric, one definition
Each metric has a single canonical definition. Where the same metric appears on more than one dashboard (e.g. complaints by TAP), it is the **same number shown at a different scope**, never re-derived. This keeps the four pages consistent.

---

## 2. Key concepts (glossary for the design team)

Complaint labelling drives much of the Complaints and Telco dashboards, so these distinctions matter:

| Term | Meaning |
|---|---|
| **UCC** | Unsolicited Commercial Communication — the **offense** (a message/call sent without valid consent or against DND/preferences). |
| **RTM** | Registered Telemarketer — a sender **registered** on the platform (has registered headers/templates/consent). |
| **UTM** | Unregistered Telemarketer — a sender **not** on the platform, communicating illegally. |
| **TAP** | Terminating Access Provider — the telco whose subscriber **received** the message / raised the complaint. |
| **OAP** | Originating Access Provider — the telco through which the sender **originated** the message; responsible for resolution. |

**UCC is the parent; RTM-UCC and UTM-UCC are subsets** (registered vs unregistered offender). All complaints in the regulatory return are UCC complaints.

### Two families of complaint
- **Complaints on traffic (UCC):** about a **message/call** received (spam, promo, fraud). This is the bulk of the regulatory return.
- **Complaints on consent:** about a **consent record itself** — that it exists, is wrong, or isn't honored — independent of any message.

> **Note on importance:** By volume, UTM dominates (~96% in sample data). But for a *consent* platform, **RTM-UCC / consent-violation UCC** is the sharpest efficacy signal, because those are violations the platform is designed to prevent and can enforce against. Complaints 360 therefore defaults its RTM/UTM toggle to **UTM** (volume monitoring) while carrying **Consent-violation UCC** as a dedicated KPI (enforcement focus).

---

## 3. Legend (used in all metric tables)

**Feasibility:** ✅ computable from existing data · 🟡 partial (gaps/caveats today) · 🔵 future (needs new instrumentation).

**Data sources:** `Ledger` = DLT consent ledger · `CR` = complaint records (PMR / DND-app / Chakshu) · `CC` = consent-complaint channel (wallet/app) · `SL` = scrub logs · `REG` = asset/header/template registry · `TS` = event timestamps.

**PMR codes** (A–M) reference the TRAI monthly UCC Performance Monitoring Report each telco submits (see Appendix A).

---

## 4. Complaints 360

**Toggles:** RTM / UTM (default **UTM**) · TAP / OAP role.
**Two families:** traffic (UCC) and consent.

### KPI strip

| # | Metric | Calculation / Formula | Feasibility | Suggested chart |
|---|--------|----------------------|-------------|-----------------|
| K1 | UCC complaints received *(hero)* | `COUNT(traffic complaints)`; PMR **A** (TAP) / **E** (OAP) | ✅ CR | KPI + sparkline |
| K2 | Consent-violation UCC | `COUNT(valid UCC WHERE sender=RTM AND (no active consent OR revoked OR header/template mismatch) at send)` | 🟡 CR×Ledger×SL | KPI + trend |
| K3 | Complaints on consent | `COUNT(consent-record complaints)`; rate = `÷ active_consents × 1e6` | 🟡 CC | KPI + trend |
| K4 | Valid-complaint resolution rate | `resolved_valid ÷ total_valid`; gross closure `J ÷ G` shown only as secondary context (see critique §10.1) | 🟡 CR/PMR (needs valid/invalid split) | KPI + ring |
| K5 | Enforcement actions *(alert)* | `COUNT(actions)` by type: Warning · Header block · Template block · Trust-score cut · Consent revocation · Suspension · Disconnection (**L**) · Blacklisting (**M**) `[confirm ladder]` | 🟡 OAP-reported (L/M only today) | KPI (flag if 0) |

### Drill-downs — traffic (UCC)

| Metric | Calculation / Formula | Feasibility | Suggested chart |
|--------|----------------------|-------------|-----------------|
| Intake funnel | stages **A → B → C → D** | ✅ CR/PMR | Funnel |
| Resolution funnel | **G → J / K → L / M** | 🟡 L/M partial | Funnel |
| TAP → OAP transfer matrix | `COUNT` by originating-OAP × terminating-TAP; **C(i–viii)** | ✅ PMR | Chord / heatmap |
| UTM vs RTM split | **H** vs **I**; RTM → I(i) SMS-header, I(ii) 140/1600 | 🟡 UTM by exclusion | Stacked bar → donut |
| Channel mode | **A(i)** SMS vs **A(ii)** Voice | ✅ CR | Donut |
| Priority / severity lens | `Severity(category) × Validity × Attributability × RepeatFactor` | 🟡 needs severity weights | Ranked bar / matrix |
| Complaint type / nature | `COUNT` by type: Unrequested OTP · Promo via service header · Service message · Unconsented promotional · Fraud / phishing · `[other — placeholder, confirm taxonomy]` | 🟡 needs content classifier | Stacked bar |
| Quality-of-closure | `COUNT(closed='Not a UCC' AND content=promo) ÷ COUNT(closed='Not a UCC')` | 🟡 NLP classifier | Bullet gauge |
| Invalid-reason breakdown | `COUNT(invalid)` by reason: Not a UCC · Customer not in DND · CDR not matched · Incomplete info (B(i)) · UCC > 7 days old (B(ii)) · Preference not blocked · Duplicate / Old · `[other — placeholder]` | 🟡 closure codes need standardising | Horizontal bar |
| UCC / unregistered-sender detection | `COUNT(detected UCC events from unregistered senders)` (CMP-011) | 🟡 needs detection feed | Trend line + table |
| Header / entity concentration | cumulative-% vs rank (top 10/25/50/100) | 🟡 RTM ✅, UTM weak | Pareto / Lorenz curve |
| Attribution completeness | `records with telemarketer_id & category ÷ total` | ✅ | Gauge |
| Stage-wise timing | `PERCENTILE(stage_end − stage_start)` p50/p75/p90 | ✅ TS | Range (floating) bar |
| Senders with 10+ complaints | `COUNT(DISTINCT sender WHERE complaints ≥ 10)` | 🟡 RTM ✅, UTM partial | Ranked bar + threshold |
| Reduction post-onboarding | `(rate_pre − rate_post) ÷ rate_pre` | 🟡 needs baseline | Before/after bar |
| State / circle map | `COUNT(complaints)` by circle | 🟡 UTM partial | Choropleth |
| Top-10 offenders | `RANK(entity/header BY complaints, rate)` | 🟡 UTM partial | Table + inline bars |

### Drill-downs — consent

| Metric | Calculation / Formula | Feasibility | Suggested chart |
|--------|----------------------|-------------|-----------------|
| Consent complaints by sub-type | `COUNT` by disputed / unauthorized-migration / deemed-dispute / revoke-not-honored / scope-mismatch | 🟡 CC | Stacked bar / donut |
| Consent complaints by source | `COUNT` by migration / acquisition / deemed | 🟡 CC×Ledger | Bar |
| Consent dispute outcome | `COUNT` by upheld (consent revoked/corrected) vs rejected | 🟡 CC | Funnel |
| Consent complaints by entity | `RANK(entity BY consent_complaints)` | 🟡 CC | Table + bars |

### Cross-family — deterrence

| Metric | Calculation / Formula | Feasibility | Suggested chart |
|--------|----------------------|-------------|-----------------|
| Trust score & enforcement ladder | weighted index (complaint rate, repeat, revocation, deemed share, consent complaints, enforcement history) → 0–100 → tier | 🔵 formula sign-off + history | Gauge + funnel |
| Mean time to resolution | `MEAN(closed_at − registered_at)` (target 1h) | ✅ | KPI + trend |
| CSAT post-closure | `AVG(post-closure survey score)` | 🔵 new survey | KPI + trend |

---

## 5. Telco 360

**Page-level TAP switcher.** "All Telcos" = overall/ecosystem; selecting a telco re-scopes the whole page and adds a "vs ecosystem median" benchmark.

### KPI strip

| # | Metric | Calculation / Formula | Feasibility | Suggested chart |
|---|--------|----------------------|-------------|-----------------|
| K1 | Consent base on network *(hero)* | `COUNT(active consent WHERE tap = X)` | ✅ Ledger | KPI + sparkline |
| K2 | Notification delivery rate | `delivered ÷ dispatched` (by TAP) | ✅ receipts | KPI + ring |
| K3 | Revocation rate | `revoked ÷ active_base` (by TAP) | ✅ Ledger | KPI + trend |
| K4 | Complaints *(alert)* | received **A** (TAP) · to-resolve **G** (OAP) · closure **J ÷ G** | ✅ PMR | KPI (dual) |
| K5 | Sender enforcement *(alert)* | senders disconnected (**L**) + blacklisted (**M**) after investigation, as OAP | ✅ PMR | KPI (flag if 0) |

### Drill-downs

| Metric | Calculation / Formula | Feasibility | Suggested chart |
|--------|----------------------|-------------|-----------------|
| PMR complaint scorecard | full **A–M** return, per telco | ✅ PMR | Statement table |
| PMR reporting completeness | `fields_populated ÷ required_fields` (flags blanks e.g. L/M) | ✅ PMR | Table + flags |
| TAP → OAP transfer matrix | grouped **C / E** flows | ✅ PMR | Chord / Sankey |
| Complaint closure SLA | `J / K` + `PERCENTILE(resolution_time)` | ✅ CR/PMR | Funnel + range bar |
| Migration throughput | `written_to_dlt ÷ dispatched` vs target | ✅ Ledger | Line + target band |
| Subscriber self-service | `COUNT(logins/actions)` by TAP | 🔵 wallet telemetry | Line trend |
| Delivery failure reasons | `COUNT(failed)` by reason: Invalid number · Handset off · DND block · Operator reject · Expired · `[other — placeholder]` | ✅ delivery logs | Stacked bar |
| Cross-TAP consistency | `1 − mismatched ÷ shared_records` (same entity / header / consent state across networks) | 🔵 needs reconciliation feed | Reconciliation scoreboard |
| State / circle map | metric by circle for TAP | ✅ | Choropleth |
| Telco scorecard *(overall mode)* | per-TAP normalised composite grade | ✅ derived | Graded table + radar |

---

## 6. Assets 360

### KPI strip

| # | Metric | Calculation / Formula | Feasibility | Suggested chart |
|---|--------|----------------------|-------------|-----------------|
| K1 | Templates mapped % *(hero)* | `templates_with_lob ÷ approved_promo_templates` | ✅ REG | KPI + ring |
| K2 | Registered enterprises | `COUNT(DISTINCT entity)` by status: Active · Suspended · Blacklisted · Under-review | ✅ REG | KPI + sparkline |
| K3 | Headers / Sender IDs | `COUNT(DISTINCT header)` by type: Promotional · Transactional · Service `[confirm]` | ✅ REG | KPI |
| K4 | Content templates | `COUNT(DISTINCT template)` by status: Approved · Pending · Rejected · Blacklisted | ✅ REG | KPI |
| K5 | Orphaned assets *(alert)* | `COUNT(asset WHERE required_parent IS NULL)` by type: templates w/o LOB · headers w/o template · LOBs w/o brand | ✅ REG | KPI + trend |

### Drill-downs

| Metric | Calculation / Formula | Feasibility | Suggested chart |
|--------|----------------------|-------------|-----------------|
| Headers by type & status | `COUNT(header)` grouped type (Promotional · Transactional · Service) × status (Approved · Pending · Rejected · Blacklisted) | ✅ REG | Stacked bar |
| Template approval mix | `COUNT(template) ÷ total` by status: Approved · Pending · Rejected · Blacklisted | ✅ REG | Donut |
| Mapping coverage | template→LOB `%`; header→brand `%` | ✅ REG | Dual gauge |
| Enterprises by industry | `COUNT(entity)` by industry: BFSI (Banking · NBFC · Insurance) · Retail / E-comm · Healthcare · Telecom · Government · Manufacturing · Education · Real Estate · F&B `[confirm full taxonomy]` | ✅ REG | Treemap |
| Approval funnel & TAT | stage counts + `median(approved_at − submitted_at)` | ✅ REG+TS | Funnel + TAT bars |
| Registration trend | `COUNT(new registrations)` per period | ✅ REG+TS | Multi-line |
| Upload-threshold utilisation | `uploaded ÷ allocated_quota` | 🟡 needs quota data | Bullet bar |
| Complaint-weighted header risk | `complaints ÷ active_header` (REG × CR) | 🟡 needs attribution | Scatter (bubble) |
| State map · top-10 orphan risk | `RANK(entity BY orphan_count)` | ✅ REG | Choropleth + table |

---

## 7. Scrubbing 360

### KPI strip

| # | Metric | Calculation / Formula | Feasibility | Suggested chart |
|---|--------|----------------------|-------------|-----------------|
| K1 | Messages scrubbed *(hero)* | `COUNT(scrub_txn)` | ✅ SL | KPI + sparkline |
| K2 | Block rate | `blocked ÷ scrubbed` | ✅ SL | KPI + ring |
| K3 | Consent-match rate | `matched ÷ scrubbed` | ✅ SL×Ledger | KPI |
| K4 | Scrubbing coverage | `scrub_active_entities ÷ onboarded` | ✅ SL×REG | KPI + trend |
| K5 | Block-rate anomalies *(alert)* | `COUNT(entity WHERE block_rate z-score > threshold)` | 🟡 needs baseline | KPI (count) |

### Drill-downs

| Metric | Calculation / Formula | Feasibility | Suggested chart |
|--------|----------------------|-------------|-----------------|
| Block-reason breakdown | `COUNT(blocked)` by reason: No consent · Consent revoked · DND · Preference mismatch · Expired consent · Scope mismatch · Unregistered header / template · `[other — placeholder]` | ✅ SL | Horizontal bar |
| Header-category mismatch | `COUNT(send WHERE content_category ≠ header_category)` (e.g. promotional content on a service / transactional header) | 🟡 needs content classifier | Stacked bar |
| Volume & block-rate trend | daily `COUNT` + `blocked ÷ scrubbed` | ✅ SL | Dual-axis line |
| Block rate by TAP | `blocked ÷ scrubbed` by TAP | ✅ SL | Bar + benchmark |
| Block rate by channel | `blocked ÷ scrubbed` by channel: SMS · Voice · RCS `[+ WhatsApp, confirm]` | ✅ SL | Grouped bar |
| Scrub latency p50/p90 | `PERCENTILE(scrub_decision_ms)` | ✅ SL | Range bar |
| Post-revocation suppression | `revoked_no_post_send ÷ total_revoked` + `PERCENTILE(suppressed_at − revoked_at)` | 🟡 revoke→send linkage | Gauge + histogram |
| State map · top-10 blocked | `RANK(entity BY blocked)` | ✅ SL | Choropleth + table |

---

## 8. Cross-dashboard linking

Regulator investigations move across dashboards. The following links should be wired so a user can pivot seamlessly:

- **Scrubbing "consent revoked" block** → **Complaints** root cause + **Subscribers** revocations (proof an entity ignores opt-outs).
- **Telco 360 delivery failures / cross-TAP mismatch** → **Complaints** on that network.
- **Assets orphans / header-category mismatch** → **Scrubbing** unregistered-header blocks + **Complaints** spoofing/misuse.
- **Every top-10 leaderboard** drills to the **same entity 360** detail view.
- **All telco-scoped widgets** share one TAP filter.

---

## 9. Feasibility summary (for build planning)

- **Buildable today (✅):** all Assets metrics; all Scrubbing volume/block metrics; all Telco consent/delivery metrics; the entire **PMR block (A–M)** in Complaints.
- **Partial (🟡) — recurring gaps:** UTM attribution (telemarketer info largely missing); message-content classification (complaint type, quality-of-closure, header-category mismatch); entity baselines (upload quotas, pre-onboarding complaint rates); consent-dispute intake channel.
- **Future (🔵) — needs new instrumentation:** CSAT survey; Trust Score (formula sign-off + history); cross-TAP reconciliation; wallet self-service telemetry.

Recommendation: render 🔵 items as "coming soon" placeholders or hide until data exists (design team's call on treatment).

---

## 10. Metric critique & rationale (regulator lens)

A review of the metrics from the regulator's point of view, and the changes made as a result:

1. **Closure rate is a vanity metric on its own.** In the sample PMR, closure ≈ 99.98% (120,525 / 120,544) — because bulk UTM complaints are auto-closed as "Not a UCC." A near-perfect number hides whether *valid* violations were actioned. **Change:** Complaints **K4** now leads with **valid-complaint resolution rate**; gross closure (`J ÷ G`) is kept only as context and paired with the *quality-of-closure* drill-down.

2. **Enforcement was too narrow.** `L + M` (disconnected / blacklisted) is only the last rung. A regulator wants the full **graduated ladder**. **Change:** Complaints **K5** now spans Warning → Header/Template block → Trust-score cut → Consent revocation → Suspension → Disconnection → Blacklisting. Because L/M were **blank** in the sample return, **PMR reporting completeness** is added as a Telco 360 drill-down — non-reporting is itself a compliance signal.

3. **KPI strips should be launch-ready, not half-empty.** Telco 360's K5 was *cross-TAP consistency* (🔵, no data feed yet) and would ship blank. **Change:** promoted **sender enforcement (L + M)** (✅ from PMR) to **K5**, and moved cross-TAP consistency down to a drill-down.

4. **Detection of unregistered senders was missing.** UTM is ~96% of volume, yet nothing surfaced *detection* of illegal senders. **Change:** added **UCC / unregistered-sender detection** (CMP-011) as a Complaints drill-down.

5. **Scale vs compliance.** Some hero metrics (Telco *consent base*, Assets *enterprise count*) measure scale, not compliance. They are retained as context heroes, but every strip also carries a compliance/harm/alert metric so a page can never look "green" while harm is high.

6. **Category taxonomies made explicit.** All "by reason / status / type / industry" breakdowns now enumerate their categories inline, with `[placeholder — confirm taxonomy]` where the list still needs product / regulatory sign-off.

7. **Near-duplicate signals, retained intentionally.** Scrubbing *block-rate* and *consent-match rate* are related but not inverse (block also covers DND / preference / expired), so both are kept. *Complaints by TAP* appears in both Complaints and Telco 360 by design — same number, different scope (see §1, "one metric, one definition").

> Open items for product/regulatory confirmation: the enforcement ladder rungs (§4-K5), the complaint-type and invalid-reason taxonomies, the full industry taxonomy, and whether **Complaints on consent** should also surface as a Telco 360 KPI (consent disputes are TAP/OAP-attributable).

---

## Appendix A — TRAI UCC PMR field reference

Monthly Performance Monitoring Report each telco submits, in two roles.

**As TAP (received the complaint):**
- **A** — Total complaints received (A(i) SMS, A(ii) Voice)
- **B** — Rejected/invalid at intake (B(i) missing sender/header/date; B(i)(a) customers informed; B(ii) older than 7 days)
- **C** — Transferred to OAPs, C(i)–C(viii) per operator (Airtel, BSNL, MTNL, QTL, RJIL, Rcom, TTL, VIL, STPL …)
- **D** — Pending to transfer (A − C)

**As OAP (must resolve):**
- **E** — Received from TAPs; **F** — backlog from previous month; **G** — to resolve (E + F)
- **H** — against UTM; **I** — against RTM (I(i) SMS headers, I(ii) 140/1600 resources)
- **J** — closed; **K** — pending
- **L** — senders disconnected after investigation; **M** — senders blacklisted after investigation

---

## Appendix B — Source documents

- Master Metric Catalogue v2 (`AST-*`, `CMP-*`, `TAP-*`, `SCR-*`, `CST-*`, `REV-*`, `COM-*` families) — metric definitions and drill-down dimensions.
- Complaints Analysis (June 2026) — complaint thesis; problem statement, past-data analysis, current vs future framework, deterrence/trust score, KPI framework.
- VIL UCC PMR (Apr'26) — regulatory return format (Appendix A).
